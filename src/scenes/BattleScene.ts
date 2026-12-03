import Phaser from 'phaser';
import { Bag, shuffle } from '../core/Bag';
import { Board, Stackable } from '../core/Board';
import { load, persist } from '../core/save';
import { UNITS, UnitDef, starMul, levelMul } from '../data/units';
import { ENEMIES, EnemyDef } from '../data/enemies';
import { STAGES, StageDef } from '../data/stages';
import { W, H, C, txt, button, panel, toast, starsText, hex } from '../ui/theme';
import { texKey } from './BootScene';

// ── 레이아웃 ─────────────────────────────────────────────
export const COLS = 5;
export const ROWS = 4;
const CELL_W = W / COLS; // 144
const CELL_H = 112;
const BOARD_BOTTOM = 1050;
const BOARD_TOP = BOARD_BOTTOM - ROWS * CELL_H; // 602
const HUD_H = 96;
const SPAWN_Y = 120;
const PANEL_TOP = 1062;
const UNIT_SIZE = 92;

const laneX = (c: number) => CELL_W * (c + 0.5);
const cellY = (r: number) => BOARD_BOTTOM - (r + 0.5) * CELL_H;

type Phase = 'intro' | 'place' | 'fight' | 'over';

interface UnitRt extends Stackable {
  uid: number;
  def: UnitDef;
  hp: number;
  maxHp: number;
  atk: number;
  cd: number;
  dead: boolean;
  buffAtk: number;
  buffSpd: number;
  view: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
  starTxt: Phaser.GameObjects.Text;
}

interface EnemyRt {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  atk: number;
  lane: number;
  x: number;
  y: number;
  cd: number;
  slow: number;
  dead: boolean;
  view: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
}

export class BattleScene extends Phaser.Scene {
  private stage!: StageDef;
  private board!: Board<UnitRt>;
  private bag!: Bag<string>;
  private units: UnitRt[] = [];
  private enemies: EnemyRt[] = [];
  private uidSeq = 0;

  private phase: Phase = 'intro';
  private waveIdx = 0;
  private baseHp = 20;
  private speed = 1;
  private paused = false;

  // 배치 상태
  private current: string | null = null;
  private hold: string | null = null;
  private holdUsed = false;
  private drawsLeft = 0;
  private placeTimer = 0;
  private hoverCol = -1;

  // 전투 상태
  private spawnQueue: { id: string; lane: number }[] = [];
  private lanePreview?: Phaser.GameObjects.Container;
  private spawnTimer = 0;

  // UI
  private gBoard!: Phaser.GameObjects.Graphics;
  private ghost!: Phaser.GameObjects.Image;
  private ghostLabel!: Phaser.GameObjects.Text;
  private hudWave!: Phaser.GameObjects.Text;
  private hudBase!: Phaser.GameObjects.Text;
  private gBaseBar!: Phaser.GameObjects.Graphics;
  private placeUi!: Phaser.GameObjects.Container;
  private fightUi!: Phaser.GameObjects.Container;
  private gTimer!: Phaser.GameObjects.Graphics;
  private curImg!: Phaser.GameObjects.Image;
  private curName!: Phaser.GameObjects.Text;
  private curTrait!: Phaser.GameObjects.Text;
  private nextImgs: Phaser.GameObjects.Image[] = [];
  private holdImg!: Phaser.GameObjects.Image;
  private drawsTxt!: Phaser.GameObjects.Text;
  private discardBtn!: ReturnType<typeof button>;
  private speedBtn!: ReturnType<typeof button>;
  private fightInfo!: Phaser.GameObjects.Text;

  constructor() {
    super('Battle');
  }

  init(data: { stageId: number }) {
    this.stage = STAGES.find((s) => s.id === data.stageId) ?? STAGES[0];
    this.board = new Board<UnitRt>(COLS, ROWS);
    this.bag = new Bag(load().bag);
    this.units = [];
    this.enemies = [];
    this.phase = 'intro';
    this.waveIdx = 0;
    this.baseHp = this.stage.baseHp;
    this.hold = null;
    this.current = null;
    this.paused = false;
    this.speed = (this.registry.get('speed') as number) ?? 1;
    this.nextImgs = [];
  }

  create() {
    this.add.image(W / 2, H / 2, 'bg');
    this.gBoard = this.add.graphics().setDepth(1);
    this.drawBoard();

    this.ghost = this.add.image(0, 0, 'px').setAlpha(0.45).setVisible(false).setDepth(400);
    this.ghostLabel = txt(this, 0, 0, '', 22, C.gold, true).setDepth(401).setVisible(false);

    this.buildHud();
    this.buildPlaceUi();
    this.buildFightUi();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onPointer(p, false));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onPointer(p, false));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onPointer(p, true));

    this.banner(`STAGE ${this.stage.id}`, this.stage.name, () => this.startPlacement());
  }

  // ── 보드/HUD 그리기 ─────────────────────────────────────
  private drawBoard() {
    const g = this.gBoard;
    g.clear();
    for (let c = 0; c < COLS; c++) {
      const hl = this.phase === 'place' && c === this.hoverCol;
      g.fillStyle(hl ? 0xb48ae0 : 0xffffff, hl ? 0.14 : 0.03);
      g.fillRect(c * CELL_W + 3, hl ? HUD_H : BOARD_TOP, CELL_W - 6, hl ? BOARD_BOTTOM - HUD_H : ROWS * CELL_H);
      for (let r = 0; r < ROWS; r++) {
        g.lineStyle(2, 0x5a4790, 0.45);
        g.strokeRoundedRect(c * CELL_W + 8, BOARD_TOP + (ROWS - 1 - r) * CELL_H + 6, CELL_W - 16, CELL_H - 12, 10);
      }
    }
    // 레인 구분선 (점선)
    g.fillStyle(0xffffff, 0.06);
    for (let c = 1; c < COLS; c++) for (let y = HUD_H + 20; y < BOARD_TOP; y += 24) g.fillRect(c * CELL_W - 1, y, 2, 12);
    // 기지 방벽
    g.fillStyle(0x5a4790, 1).fillRect(0, BOARD_BOTTOM + 2, W, 10);
    g.fillStyle(0xb48ae0, 1);
    for (let x = 0; x < W; x += 24) g.fillRect(x, BOARD_BOTTOM + 2, 12, 4);
  }

  private buildHud() {
    const g = this.add.graphics().setDepth(900);
    g.fillStyle(0x0d0916, 0.75).fillRect(0, 0, W, HUD_H);
    txt(this, 120, 30, `${this.stage.id}. ${this.stage.name}`, 22, C.dim).setDepth(901);
    this.hudWave = txt(this, 120, 64, '', 26, C.white, true).setDepth(901);
    this.gBaseBar = this.add.graphics().setDepth(901);
    this.hudBase = txt(this, 395, 64, '', 20, C.white, true).setDepth(902);
    txt(this, 395, 30, '기지 내구도', 18, C.dim).setDepth(901);
    const pause = button(this, 660, 48, 84, 64, 'II', () => this.togglePause(), C.panelLight, 26);
    pause.root.setDepth(950);
    this.refreshHud();
  }

  private refreshHud() {
    this.hudWave.setText(`웨이브 ${Math.min(this.waveIdx + 1, this.stage.waves.length)}/${this.stage.waves.length}`);
    const g = this.gBaseBar;
    const ratio = Math.max(0, this.baseHp / this.stage.baseHp);
    g.clear();
    g.fillStyle(0x000000, 0.6).fillRoundedRect(265, 50, 260, 28, 8);
    g.fillStyle(ratio > 0.5 ? C.good : ratio > 0.25 ? C.gold : C.bad, 1).fillRoundedRect(267, 52, 256 * ratio, 24, 7);
    this.hudBase.setText(`${Math.max(0, this.baseHp)} / ${this.stage.baseHp}`);
  }

  private buildPlaceUi() {
    const c = (this.placeUi = this.add.container(0, 0).setDepth(800));
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0916, 0.92).fillRect(0, PANEL_TOP, W, H - PANEL_TOP);
    bg.lineStyle(3, C.line).lineBetween(0, PANEL_TOP, W, PANEL_TOP);
    c.add(bg);
    this.gTimer = this.add.graphics();
    c.add(this.gTimer);

    // HOLD
    c.add(panel(this, 80, 1190, 124, 140, 0x1b1430));
    c.add(txt(this, 80, 1140, 'HOLD', 20, C.dim, true));
    this.holdImg = this.add.image(80, 1200, 'px').setVisible(false);
    c.add(this.holdImg);
    const hz = this.add.zone(80, 1190, 124, 140).setInteractive({ useHandCursor: true });
    hz.on('pointerup', () => this.doHold());
    c.add(hz);

    // 현재 캐릭터
    c.add(panel(this, 268, 1190, 236, 140, 0x2a1f48, C.gold));
    this.curImg = this.add.image(212, 1190, 'px');
    this.curName = txt(this, 322, 1160, '', 24, C.white, true);
    this.drawsTxt = txt(this, 322, 1200, '', 20, C.gold);
    c.add([this.curImg, this.curName, this.drawsTxt]);
    this.curTrait = txt(this, W / 2, 1092, '', 20, C.accent).setDepth(801);
    c.add(this.curTrait);

    // NEXT
    c.add(panel(this, 548, 1190, 296, 140, 0x1b1430));
    c.add(txt(this, 548, 1140, 'NEXT', 20, C.dim, true));
    for (let i = 0; i < 3; i++) {
      const img = this.add.image(460 + i * 88, 1200, 'px');
      this.nextImgs.push(img);
      c.add(img);
    }
    this.discardBtn = button(this, 322, 1236, 110, 36, '버리기', () => this.discardCurrent(), 0x6b2a2a, 18);
    c.add(this.discardBtn.root);
    c.setVisible(false);
  }

  private buildFightUi() {
    const c = (this.fightUi = this.add.container(0, 0).setDepth(800));
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0916, 0.92).fillRect(0, PANEL_TOP, W, H - PANEL_TOP);
    bg.lineStyle(3, C.line).lineBetween(0, PANEL_TOP, W, PANEL_TOP);
    c.add(bg);
    this.fightInfo = txt(this, 250, 1150, '', 24, C.white, true);
    c.add(this.fightInfo);
    this.speedBtn = button(this, 600, 1150, 160, 80, `x${this.speed}`, () => {
      this.speed = this.speed === 1 ? 2 : 1;
      this.registry.set('speed', this.speed);
      this.speedBtn.setText(`x${this.speed}`);
    }, C.panelLight, 30);
    c.add(this.speedBtn.root);
    c.setVisible(false);
  }

  private setSprite(img: Phaser.GameObjects.Image, id: string | null, size: number) {
    if (!id) return img.setVisible(false);
    return img.setTexture(texKey(id)).setDisplaySize(size, size).setVisible(true).clearTint();
  }

  // ── 배치 단계 ───────────────────────────────────────────
  private startPlacement() {
    const wave = this.stage.waves[this.waveIdx];
    this.phase = 'place';
    this.drawsLeft = wave.draw;
    this.placeTimer = this.stage.placeTime;
    this.holdUsed = false;
    this.current = this.bag.next();
    this.spawnQueue = this.makePlan();
    this.showLanePreview();
    this.placeUi.setVisible(true);
    this.fightUi.setVisible(false);
    this.refreshHud();
    this.refreshPlaceUi();
    toast(this, `캐릭터 ${wave.draw}개를 열에 떨어뜨리세요`, 420, C.gold);
  }

  private refreshPlaceUi() {
    this.setSprite(this.curImg, this.current, 84);
    if (this.current) {
      const d = UNITS[this.current];
      this.curName.setText(d.name);
      this.curTrait.setText(d.trait);
    }
    this.drawsTxt.setText(`남은 배치 ${this.drawsLeft}`);
    this.bag.peek(3).forEach((id, i) => this.setSprite(this.nextImgs[i], id, i === 0 ? 72 : 58).setAlpha(i === 0 ? 1 : 0.7));
    this.setSprite(this.holdImg, this.hold, 80);
    if (this.hold) this.holdImg.setAlpha(this.holdUsed ? 0.4 : 1);
    const stuck = !!this.current && this.board.validColumns(this.current).length === 0;
    this.discardBtn.root.setVisible(stuck);
    this.updateGhost();
  }

  private onPointer(p: Phaser.Input.Pointer, released: boolean) {
    if (this.phase !== 'place' || this.paused) return;
    const inField = p.y > HUD_H && p.y < PANEL_TOP;
    const col = inField ? Phaser.Math.Clamp(Math.floor(p.x / CELL_W), 0, COLS - 1) : -1;
    if (col !== this.hoverCol) {
      this.hoverCol = col;
      this.drawBoard();
      this.updateGhost();
    }
    if (released && col >= 0) this.dropAt(col);
  }

  private updateGhost() {
    if (this.phase !== 'place' || this.hoverCol < 0 || !this.current) {
      this.ghost.setVisible(false);
      this.ghostLabel.setVisible(false);
      return;
    }
    const r = this.board.preview(this.hoverCol, this.current);
    const x = laneX(this.hoverCol);
    if (r.kind === 'blocked') {
      this.ghost.setVisible(false);
      this.ghostLabel.setText('가득 참').setPosition(x, BOARD_TOP - 30).setColor(hex(C.bad)).setVisible(true);
      return;
    }
    this.setSprite(this.ghost, this.current, UNIT_SIZE).setAlpha(0.45).setPosition(x, cellY(r.row));
    this.ghostLabel
      .setText(r.kind === 'merge' ? '합체! ★UP' : '')
      .setPosition(x, cellY(r.row) - 62)
      .setColor(hex(C.gold))
      .setVisible(r.kind === 'merge');
  }

  private dropAt(col: number) {
    const id = this.current;
    if (!id) return;
    const res = this.board.drop(col, id, () => this.makeUnit(id, col), (u) => this.onMerge(u));
    if (res.kind === 'blocked') {
      this.cameras.main.shake(120, 0.004);
      return;
    }
    if (res.kind === 'place') this.animateDrop(this.board.at(col, res.row)!);
    this.afterPlaced();
  }

  private afterPlaced() {
    this.drawsLeft--;
    this.holdUsed = false;
    if (this.drawsLeft > 0) {
      this.current = this.bag.next();
      this.refreshPlaceUi();
    } else {
      this.current = null;
      this.endPlacement();
    }
  }

  private discardCurrent() {
    if (this.phase !== 'place' || !this.current) return;
    toast(this, `${UNITS[this.current].name} 소멸`, 900, C.bad);
    this.afterPlaced();
  }

  private doHold() {
    if (this.phase !== 'place' || !this.current) return;
    if (this.holdUsed) return toast(this, '한 번에 한 번만 보관할 수 있어요', 1000, C.bad);
    const prev = this.hold;
    this.hold = this.current;
    this.current = prev ?? this.bag.next();
    this.holdUsed = true;
    this.refreshPlaceUi();
  }

  private autoPlaceRest() {
    while (this.phase === 'place' && this.current) {
      const cols = this.board.validColumns(this.current);
      if (cols.length) this.dropAt(Phaser.Utils.Array.GetRandom(cols));
      else this.discardCurrent();
    }
  }

  private endPlacement() {
    this.phase = 'intro';
    this.hoverCol = -1;
    this.drawBoard();
    this.updateGhost();
    this.placeUi.setVisible(false);
    const n = this.waveIdx + 1;
    const last = n === this.stage.waves.length;
    this.time.delayedCall(350, () =>
      this.banner(last ? 'FINAL WAVE' : `WAVE ${n}`, last ? '마지막 웨이브!' : '', () => this.startFight()),
    );
  }

  // ── 유닛 ───────────────────────────────────────────────
  private makeUnit(defId: string, col: number): UnitRt {
    const def = UNITS[defId];
    const view = this.add.container(laneX(col), BOARD_TOP - 160).setDepth(100);
    const img = this.add.image(0, -6, texKey(defId)).setDisplaySize(UNIT_SIZE, UNIT_SIZE);
    const bar = this.add.graphics();
    const starTxt = txt(this, -46, -46, '', 18, C.gold, true).setOrigin(0, 0.5);
    view.add([img, bar, starTxt]);
    const u: UnitRt = {
      uid: ++this.uidSeq, defId, def, star: 1, hp: 0, maxHp: 0, atk: 0, cd: 0, dead: false,
      buffAtk: 1, buffSpd: 1, view, img, bar, starTxt,
    };
    this.applyStats(u, true);
    this.units.push(u);
    return u;
  }

  private applyStats(u: UnitRt, full: boolean) {
    const m = starMul(u.star) * levelMul(load().levels[u.defId] ?? 1);
    u.maxHp = Math.round(u.def.hp * m);
    u.atk = u.def.atk * m;
    if (full) u.hp = u.maxHp;
    u.starTxt.setText(u.star > 1 ? '★'.repeat(u.star) : '');
    u.img.setDisplaySize(UNIT_SIZE + (u.star - 1) * 8, UNIT_SIZE + (u.star - 1) * 8);
    this.drawUnitBar(u);
  }

  private onMerge(u: UnitRt) {
    this.applyStats(u, true);
    this.flash(u.view.x, u.view.y, C.gold, 90);
    this.tweens.add({ targets: u.view, scale: 1.25, yoyo: true, duration: 140 });
    toast(this, `${u.def.name} ★${u.star}!`, u.view.y - 80, C.gold);
  }

  private animateDrop(u: UnitRt) {
    const pos = this.board.rowOf(u)!;
    this.tweens.add({
      targets: u.view, y: cellY(pos.row), duration: 320, ease: 'Bounce.out',
      onComplete: () => this.dust(u.view.x, u.view.y + 40),
    });
  }

  /** 중력: 열 정리 후 모든 유닛을 제자리로 */
  private layoutUnits() {
    this.board.columns.forEach((col, c) =>
      col.forEach((u, r) => {
        const ty = cellY(r);
        if (Math.abs(u.view.y - ty) > 1 || Math.abs(u.view.x - laneX(c)) > 1) {
          this.tweens.add({ targets: u.view, x: laneX(c), y: ty, duration: 260, ease: 'Bounce.out' });
        }
        u.view.setDepth(100 + (ROWS - r));
      }),
    );
  }

  private drawUnitBar(u: UnitRt) {
    const g = u.bar;
    const w = 84;
    g.clear();
    g.fillStyle(0x000000, 0.7).fillRect(-w / 2 - 2, 40, w + 4, 10);
    g.fillStyle(u.hp / u.maxHp > 0.35 ? C.good : C.bad, 1).fillRect(-w / 2, 42, (w * Math.max(0, u.hp)) / u.maxHp, 6);
  }

  // ── 전투 단계 ───────────────────────────────────────────
  private startFight() {
    this.phase = 'fight';
    this.fightUi.setVisible(true);
    this.lanePreview?.destroy();
    this.spawnTimer = 0.3;
    this.refreshHud();
  }

  /** 이번 웨이브 적의 등장 순서와 열을 미리 정한다 → 배치 단계에서 예고 */
  private makePlan(): { id: string; lane: number }[] {
    const wave = this.stage.waves[this.waveIdx];
    const ids = shuffle(wave.spawns.flatMap(([id, n]) => Array<string>(n).fill(id)));
    const bi = ids.findIndex((id) => ENEMIES[id].boss);
    if (bi >= 0) ids.push(...ids.splice(bi, 1)); // 보스는 마지막
    // 웨이브마다 적이 몰려오는 '주력 열' 2개를 정해 편중시킨다 → 어느 열에 쌓을지 고민거리
    const hot = shuffle([0, 1, 2, 3, 4]).slice(0, 2);
    return ids.map((id) => ({
      id,
      lane: ENEMIES[id].boss
        ? Phaser.Math.Between(1, COLS - 2)
        : Math.random() < 0.55 ? Phaser.Utils.Array.GetRandom(hot) : Phaser.Math.Between(0, COLS - 1),
    }));
  }

  private showLanePreview() {
    this.lanePreview?.destroy();
    const c = (this.lanePreview = this.add.container(0, 0).setDepth(350));
    for (let lane = 0; lane < COLS; lane++) {
      const counts = new Map<string, number>();
      for (const s of this.spawnQueue) if (s.lane === lane) counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
      const total = [...counts.values()].reduce((a, b) => a + b, 0);
      const x = laneX(lane);
      const heat = Math.min(1, total / 6);
      const g = this.add.graphics();
      g.fillStyle(C.bad, 0.06 + heat * 0.22).fillRect(lane * CELL_W + 3, HUD_H + 40, CELL_W - 6, BOARD_TOP - HUD_H - 50);
      c.add(g);
      c.add(txt(this, x, HUD_H + 70, total ? `${total}` : '-', 30, total >= 5 ? C.bad : C.white, true));
      [...counts.entries()].forEach(([id, n], i) => {
        const y = HUD_H + 130 + i * 70;
        c.add(this.add.image(x - 14, y, texKey(id)).setDisplaySize(56, 56).setAlpha(0.9));
        c.add(txt(this, x + 34, y + 14, `x${n}`, 22, C.white, true));
      });
    }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
  }

  private spawnEnemy(id: string, lane: number) {
    const def = ENEMIES[id];
    const x = laneX(lane) + (def.boss ? 0 : Phaser.Math.Between(-12, 12));
    const view = this.add.container(x, SPAWN_Y).setDepth(def.flying ? 300 : 200);
    const img = this.add.image(0, 0, texKey(id)).setDisplaySize(def.size, def.size);
    const bar = this.add.graphics();
    view.add([img, bar]);
    const p = this.stage.power;
    const e: EnemyRt = {
      def, hp: def.hp * p, maxHp: def.hp * p, atk: def.atk * p, lane, x, y: SPAWN_Y,
      cd: def.cd * 0.5, slow: 0, dead: false, view, img, bar,
    };
    if (def.boss) {
      this.cameras.main.shake(400, 0.01);
      toast(this, `${def.name} 출현!`, 300, C.bad);
    }
    view.setAlpha(0).setScale(0.4);
    this.tweens.add({ targets: view, alpha: 1, scale: 1, duration: 220 });
    this.enemies.push(e);
    this.drawEnemyBar(e);
  }

  private drawEnemyBar(e: EnemyRt) {
    const g = e.bar;
    const w = Math.max(50, e.def.size * 0.8);
    const y = -e.def.size / 2 - 8;
    g.clear();
    if (e.hp >= e.maxHp && !e.def.boss) return;
    g.fillStyle(0x000000, 0.7).fillRect(-w / 2 - 2, y - 2, w + 4, 9);
    g.fillStyle(e.def.boss ? 0xb48ae0 : C.bad, 1).fillRect(-w / 2, y, (w * Math.max(0, e.hp)) / e.maxHp, 5);
  }

  update(_t: number, deltaMs: number) {
    if (this.paused) return;
    const realDt = Math.min(deltaMs, 50) / 1000;

    if (this.phase === 'place') {
      this.placeTimer -= realDt;
      const g = this.gTimer;
      const ratio = Math.max(0, this.placeTimer / this.stage.placeTime);
      g.clear();
      g.fillStyle(0x000000, 0.6).fillRect(0, PANEL_TOP + 2, W, 10);
      g.fillStyle(ratio > 0.3 ? C.accent : C.bad, 1).fillRect(0, PANEL_TOP + 2, W * ratio, 10);
      if (this.placeTimer <= 0) {
        toast(this, '시간 초과! 남은 캐릭터 자동 배치', 420, C.bad);
        this.autoPlaceRest();
      }
      return;
    }
    if (this.phase !== 'fight') return;

    const dt = realDt * this.speed;
    this.tweens.timeScale = this.speed;

    // 스폰
    this.spawnTimer -= dt;
    if (this.spawnQueue.length && this.spawnTimer <= 0) {
      const s = this.spawnQueue.shift()!;
      this.spawnEnemy(s.id, s.lane);
      this.spawnTimer = this.stage.waves[this.waveIdx].interval;
    }

    this.computeBuffs();
    for (const e of this.enemies) if (!e.dead) this.updateEnemy(e, dt);
    for (const u of this.units) if (!u.dead) this.updateUnit(u, dt);
    this.cleanup();

    const remain = this.spawnQueue.length + this.enemies.length;
    this.fightInfo.setText(`남은 적 ${remain}`);

    if (this.baseHp <= 0) return this.finish(false);
    if (remain === 0) this.waveCleared();
  }

  private computeBuffs() {
    for (const u of this.units) {
      u.buffAtk = 1;
      u.buffSpd = 1;
    }
    this.board.columns.forEach((col, c) =>
      col.forEach((u, r) => {
        if (u.def.id === 'archer' && r === 0) u.buffSpd *= 1.5;
        if (u.def.id !== 'bard') return;
        const amt = 0.25 + 0.1 * u.star;
        for (const n of [this.board.at(c - 1, r), this.board.at(c + 1, r)]) {
          if (!n) continue;
          n.buffAtk += amt;
          n.buffSpd += 0.2;
        }
      }),
    );
  }

  private updateEnemy(e: EnemyRt, dt: number) {
    const slowMul = e.slow > 0 ? 0.55 : 1;
    e.slow = Math.max(0, e.slow - dt);
    e.img.setTint(e.slow > 0 ? 0x9fdfff : 0xffffff);
    const half = e.def.size * 0.42;

    let blocker: UnitRt | undefined;
    if (!e.def.flying) blocker = this.board.front(e.lane);
    if (blocker && !blocker.dead) {
      const pos = this.board.rowOf(blocker)!;
      const top = cellY(pos.row) - CELL_H / 2 + 10;
      const stopY = top - half - e.def.range;
      if (e.y < stopY) {
        e.y = Math.min(stopY, e.y + e.def.speed * slowMul * dt);
      } else {
        e.cd -= dt * slowMul;
        if (e.cd <= 0) {
          e.cd = e.def.cd;
          this.enemyAttack(e, blocker, pos.col, pos.row);
        }
      }
    } else {
      e.y += e.def.speed * slowMul * dt;
      if (e.y - half > BOARD_BOTTOM) {
        e.dead = true;
        this.baseHp -= e.def.leak;
        this.cameras.main.shake(160, 0.006);
        this.cameras.main.flash(120, 120, 20, 30);
        this.refreshHud();
      }
    }
    e.view.setPosition(e.x, e.y + (e.def.flying ? Math.sin(this.time.now / 120) * 6 : 0));
    e.view.setDepth((e.def.flying ? 300 : 200) + e.y / 10);
  }

  private enemyAttack(e: EnemyRt, target: UnitRt, col: number, row: number) {
    if (e.def.boss) {
      // 내려찍기: 대상 + 같은 높이 좌우까지
      this.tweens.add({ targets: e.view, y: e.y + 30, yoyo: true, duration: 140 });
      this.cameras.main.shake(220, 0.012);
      this.flash(e.x, e.y + 80, 0xb48ae0, 160);
      for (const u of [target, this.board.at(col - 1, row), this.board.at(col + 1, row)]) if (u) this.damageUnit(u, e.atk);
      return;
    }
    if (e.def.range > 0) {
      this.projectile(e.x, e.y, target.view.x, target.view.y, 'orb', 0xff6a6a, 260, () => this.damageUnit(target, e.atk));
      return;
    }
    this.tweens.add({ targets: e.img, y: 14, yoyo: true, duration: 90 });
    this.damageUnit(target, e.atk);
  }

  private damageUnit(u: UnitRt, dmg: number) {
    if (u.dead) return;
    if (u.def.id === 'knight' && this.board.front(this.board.rowOf(u)?.col ?? -1) === u) dmg *= 0.65;
    u.hp -= dmg;
    this.drawUnitBar(u);
    u.img.setTint(0xff8080);
    this.time.delayedCall(80, () => u.img.active && u.img.clearTint());
    if (u.hp <= 0) u.dead = true;
  }

  private updateUnit(u: UnitRt, dt: number) {
    u.cd -= dt * u.buffSpd;
    if (u.cd > 0) return;
    const pos = this.board.rowOf(u);
    if (!pos) return;
    const { col, row } = pos;

    if (u.def.id === 'priest') {
      const amt = 16 * starMul(u.star) * levelMul(load().levels.priest ?? 1);
      const f = this.board.inFront(col, row);
      const target = f ?? u;
      const heal = f ? amt : amt * 0.5;
      if (target.hp < target.maxHp) {
        target.hp = Math.min(target.maxHp, target.hp + heal);
        this.drawUnitBar(target);
        this.floatText(target.view.x, target.view.y - 40, `+${Math.round(heal)}`, C.good);
        u.cd = u.def.cd;
      }
      return;
    }

    const top = cellY(row) - CELL_H / 2 + 10;
    const rangePx = u.def.range * CELL_H;
    const lanes = u.def.id === 'mage' ? [col - 1, col, col + 1] : [col];
    const targets = this.enemies
      .filter((e) => !e.dead && lanes.includes(e.lane) && e.y < cellY(row) + 30)
      .map((e) => ({ e, d: Math.max(0, top - (e.y + e.def.size * 0.42)) }))
      .filter((t) => t.d <= rangePx)
      .sort((a, b) => a.d - b.d);
    if (!targets.length) return;
    u.cd = u.def.cd;
    const dmg = u.atk * u.buffAtk;
    const t = targets[0].e;
    const sx = u.view.x;
    const sy = u.view.y - 30;

    switch (u.def.id) {
      case 'archer':
        this.projectile(sx, sy, t.x, t.y, 'arrow', 0xffffff, 700, () => this.damageEnemy(t, dmg));
        break;
      case 'bard':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0xe8803a, 500, () => this.damageEnemy(t, dmg));
        break;
      case 'frost':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0x7fe3f0, 520, () => {
          this.damageEnemy(t, dmg);
          t.slow = 2;
        });
        break;
      case 'mage':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0xc08aff, 420, () => {
          this.flash(t.x, t.y, 0xb48ae0, 110);
          for (const e of this.enemies) if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, t.x, t.y) < 110) this.damageEnemy(e, dmg);
        });
        break;
      case 'spear':
        this.tweens.add({ targets: u.img, y: -26, yoyo: true, duration: 90 });
        this.slash(t.x, t.y + 20, 0xffffff);
        targets.slice(0, 2).forEach((x) => this.damageEnemy(x.e, dmg));
        break;
      default:
        this.tweens.add({ targets: u.img, y: -20, yoyo: true, duration: 80 });
        this.slash(t.x, t.y + 20, 0xfff2a0);
        this.damageEnemy(t, dmg);
    }
  }

  private damageEnemy(e: EnemyRt, dmg: number) {
    if (e.dead) return;
    e.hp -= dmg;
    this.drawEnemyBar(e);
    this.floatText(e.x + Phaser.Math.Between(-14, 14), e.y - 20, `${Math.round(dmg)}`, C.white, 18);
    if (e.hp <= 0) e.dead = true;
  }

  private cleanup() {
    // 죽은 적
    const deadE = this.enemies.filter((e) => e.dead);
    if (deadE.length) {
      for (const e of deadE) {
        this.dust(e.x, e.y, e.def.boss ? 30 : 8);
        this.tweens.add({ targets: e.view, alpha: 0, scale: 0.3, duration: 180, onComplete: () => e.view.destroy() });
      }
      this.enemies = this.enemies.filter((e) => !e.dead);
    }
    // 죽은 유닛 → 중력으로 앞 유닛이 내려옴
    if (!this.units.some((u) => u.dead)) return;
    const removed = this.board.removeWhere((u) => u.dead);
    for (const u of removed) {
      if (u.def.id === 'bomber') this.explode(u);
      this.dust(u.view.x, u.view.y, 10);
      this.tweens.add({ targets: u.view, alpha: 0, angle: 90, duration: 220, onComplete: () => u.view.destroy() });
    }
    this.units = this.units.filter((u) => !u.dead);
    this.layoutUnits();
  }

  private explode(u: UnitRt) {
    const x = u.view.x;
    const y = u.view.y;
    this.flash(x, y, 0xff9a3a, 190);
    this.cameras.main.shake(250, 0.012);
    const dmg = u.atk * 12;
    for (const e of this.enemies) if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, x, y) < 190) this.damageEnemy(e, dmg);
  }

  private waveCleared() {
    this.phase = 'intro';
    this.fightUi.setVisible(false);
    this.tweens.timeScale = 1;
    for (const u of this.units) {
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.3);
      this.drawUnitBar(u);
    }
    this.waveIdx++;
    if (this.waveIdx >= this.stage.waves.length) return this.finish(true);
    this.banner('WAVE CLEAR', '생존 유닛 30% 회복', () => this.startPlacement());
  }

  // ── 결과 ───────────────────────────────────────────────
  private finish(win: boolean) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.tweens.timeScale = 1;
    this.placeUi.setVisible(false);
    this.fightUi.setVisible(false);
    const save = load();
    const prevStars = save.stars[this.stage.id] ?? 0;
    let stars = 0;
    let gold: number;
    if (win) {
      const r = this.baseHp / this.stage.baseHp;
      stars = r >= 1 ? 3 : r >= 0.5 ? 2 : 1;
      gold = Math.round(this.stage.reward * (0.4 + 0.2 * stars) * (prevStars ? 0.5 : 1));
      save.stars[this.stage.id] = Math.max(prevStars, stars);
    } else {
      gold = Math.round(this.stage.reward * 0.25 * (this.waveIdx / this.stage.waves.length));
    }
    save.gold += gold;
    persist();

    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setDepth(3000).setInteractive();
    shade.setAlpha(0);
    this.tweens.add({ targets: shade, alpha: 1, duration: 250 });
    const d = 3001;
    panel(this, W / 2, 620, 580, 520, C.panel, win ? C.gold : C.bad).setDepth(d);
    txt(this, W / 2, 430, win ? 'STAGE CLEAR' : 'DEFEAT', 56, win ? C.gold : C.bad, true).setDepth(d);
    if (win) txt(this, W / 2, 520, starsText(stars), 64, C.gold, true).setDepth(d);
    else txt(this, W / 2, 520, `웨이브 ${this.waveIdx}/${this.stage.waves.length} 돌파`, 28).setDepth(d);
    txt(this, W / 2, 600, `+${gold} 골드`, 34, C.gold, true).setDepth(d);
    const unlockedNow = win && !prevStars ? Object.values(UNITS).filter((u) => u.unlockStage === this.stage.id) : [];
    if (unlockedNow.length) txt(this, W / 2, 650, `새 캐릭터 해금: ${unlockedNow.map((u) => u.name).join(', ')}`, 22, C.good).setDepth(d);

    button(this, W / 2 - 140, 760, 240, 80, '로비', () => this.scene.start('Menu'), C.panelLight, 28).root.setDepth(d);
    const next = STAGES.find((s) => s.id === this.stage.id + 1);
    if (win && next) button(this, W / 2 + 140, 760, 240, 80, '다음 스테이지', () => this.scene.start('Battle', { stageId: next.id }), 0x3d6b4a, 24).root.setDepth(d);
    else button(this, W / 2 + 140, 760, 240, 80, '다시 하기', () => this.scene.start('Battle', { stageId: this.stage.id }), 0x3d6b4a, 26).root.setDepth(d);
  }

  /** 안드로이드 뒤로가기 / 백그라운드 전환 */
  onBackButton(onlyPause = false) {
    if (this.phase === 'over') return void (onlyPause || this.scene.start('Menu'));
    if (!this.paused) this.togglePause();
    else if (!onlyPause) this.togglePause();
  }

  private togglePause() {
    if (this.phase === 'over') return;
    this.paused = !this.paused;
    this.paused ? this.tweens.pauseAll() : this.tweens.resumeAll();
    if (!this.paused) return this.pauseLayer?.destroy();
    const c = (this.pauseLayer = this.add.container(0, 0).setDepth(4000));
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6).setInteractive());
    c.add(panel(this, W / 2, 600, 460, 360));
    c.add(txt(this, W / 2, 480, '일시정지', 40, C.white, true));
    c.add(button(this, W / 2, 590, 300, 80, '계속하기', () => this.togglePause(), 0x3d6b4a, 28).root);
    c.add(button(this, W / 2, 690, 300, 80, '포기하고 나가기', () => this.scene.start('Menu'), 0x6b2a2a, 24).root);
  }
  private pauseLayer?: Phaser.GameObjects.Container;

  // ── 연출 헬퍼 ───────────────────────────────────────────
  private banner(title: string, sub: string, done: () => void) {
    const t = txt(this, W / 2, 380, title, 64, C.white, true).setDepth(2000).setAlpha(0).setScale(1.6);
    const s = txt(this, W / 2, 450, sub, 26, C.accent).setDepth(2000).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 260, ease: 'Back.out' });
    this.tweens.add({ targets: s, alpha: 1, duration: 260, delay: 120 });
    this.time.delayedCall(1150, () => {
      this.tweens.add({ targets: [t, s], alpha: 0, duration: 200, onComplete: () => (t.destroy(), s.destroy()) });
      done();
    });
  }

  private projectile(x: number, y: number, tx: number, ty: number, key: string, tint: number, speed: number, hit: () => void) {
    const p = this.add.image(x, y, key).setTint(tint).setDepth(500);
    if (key === 'orb') p.setScale(1.3);
    p.setRotation(Math.atan2(ty - y, tx - x) + Math.PI / 2);
    const dur = (Phaser.Math.Distance.Between(x, y, tx, ty) / speed) * 1000;
    this.tweens.add({ targets: p, x: tx, y: ty, duration: Math.max(60, dur), onComplete: () => (p.destroy(), hit()) });
  }

  private slash(x: number, y: number, color: number) {
    const g = this.add.graphics().setDepth(500);
    g.lineStyle(5, color, 1);
    g.beginPath();
    g.arc(0, 0, 30, Math.PI * 1.1, Math.PI * 1.9);
    g.strokePath();
    g.setPosition(x, y);
    this.tweens.add({ targets: g, alpha: 0, scale: 1.4, duration: 160, onComplete: () => g.destroy() });
  }

  private flash(x: number, y: number, color: number, r: number) {
    const c = this.add.circle(x, y, r, color, 0.55).setDepth(600);
    this.tweens.add({ targets: c, alpha: 0, scale: 1.3, duration: 260, onComplete: () => c.destroy() });
  }

  private dust(x: number, y: number, n = 6) {
    for (let i = 0; i < n; i++) {
      const p = this.add.image(x, y, 'px').setScale(2).setTint(0xd9c8ff).setDepth(550);
      this.tweens.add({
        targets: p, x: x + Phaser.Math.Between(-50, 50), y: y + Phaser.Math.Between(-40, 20), alpha: 0,
        duration: 300 + Math.random() * 200, onComplete: () => p.destroy(),
      });
    }
  }

  private floatText(x: number, y: number, s: string, color: number, size = 20) {
    const t = txt(this, x, y, s, size, color, true).setDepth(700);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 520, onComplete: () => t.destroy() });
  }
}
