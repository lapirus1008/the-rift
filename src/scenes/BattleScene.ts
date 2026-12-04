import Phaser from 'phaser';
import { Bag, shuffle } from '../core/Bag';
import { Board, Stackable } from '../core/Board';
import { load, persist, awakenOf, bagLevel } from '../core/save';
import { UNITS, UnitDef, starMul, starMarks, levelMul, awakenMul, RARITY_COLOR } from '../data/units';
import { ENEMIES, EnemyDef } from '../data/enemies';
import { STAGES, StageDef, recommendedLevel } from '../data/stages';
import { W, H, C, txt, button, panel, toast, starsText, hex } from '../ui/theme';
import { adsAvailable, adsLeft, showRewarded } from '../core/ads';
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
/** 용사 몸통 반경(px) — 적은 이 원을 피해 돌아간다 */
const HERO_R = 40;
/** 근접 적이 용사를 발견하고 달려드는 거리 */
const AGGRO = 190;

const laneX = (c: number) => CELL_W * (c + 0.5);
const cellY = (r: number) => BOARD_BOTTOM - (r + 0.5) * CELL_H;

type Phase = 'intro' | 'place' | 'fight' | 'revive' | 'over';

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
  x: number;
  y: number;
  /** 목표가 없을 때 향하는 가로 위치 (계속 흔들림 → 자유롭게 돌아다니는 느낌) */
  homeX: number;
  target?: UnitRt;
  cd: number;
  slow: number;
  dead: boolean;
  seed: number;
  view: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
}

interface Pos {
  x: number;
  y: number;
  col: number;
  row: number;
}

export class BattleScene extends Phaser.Scene {
  private stage!: StageDef;
  private board!: Board<UnitRt>;
  private bag!: Bag<string>;
  private units: UnitRt[] = [];
  private enemies: EnemyRt[] = [];
  private pos = new Map<UnitRt, Pos>();
  private uidSeq = 0;

  private phase: Phase = 'intro';
  private waveIdx = 0;
  private baseHp = 20;
  /** 이번 전투에서 광고 이어하기를 썼는지 (전투당 1회) */
  private revived = false;
  private speed = 1;
  private paused = false;

  // 배치 상태
  private current: string | null = null;
  private hold: string | null = null;
  private holdUsed = false;
  private drawsLeft = 0;
  private placeTimer = 0;
  private placeTimeMax = 0;
  private hoverCol = -1;

  // 전투 상태
  private spawnQueue: { id: string; x: number }[] = [];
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
  private wavePreview?: Phaser.GameObjects.Container;
  private pauseLayer?: Phaser.GameObjects.Container;

  constructor() {
    super('Battle');
  }

  init(data: { stageId: number }) {
    this.stage = STAGES.find((s) => s.id === data.stageId) ?? STAGES[0];
    this.board = new Board<UnitRt>(COLS, ROWS);
    this.board.wildcards.add('riftchild');
    this.bag = new Bag(load().bag);
    this.units = [];
    this.enemies = [];
    this.pos = new Map();
    this.phase = 'intro';
    this.waveIdx = 0;
    this.baseHp = this.stage.baseHp;
    this.revived = false;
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
      if (hl) g.fillStyle(0xb48ae0, 0.16).fillRect(c * CELL_W + 3, BOARD_TOP - 40, CELL_W - 6, ROWS * CELL_H + 40);
      for (let r = 0; r < ROWS; r++) {
        g.fillStyle(0xffffff, 0.03).fillRoundedRect(c * CELL_W + 8, BOARD_TOP + (ROWS - 1 - r) * CELL_H + 6, CELL_W - 16, CELL_H - 12, 10);
        g.lineStyle(2, 0x5a4790, 0.45);
        g.strokeRoundedRect(c * CELL_W + 8, BOARD_TOP + (ROWS - 1 - r) * CELL_H + 6, CELL_W - 16, CELL_H - 12, 10);
      }
    }
    // 기지 방벽
    g.fillStyle(0x5a4790, 1).fillRect(0, BOARD_BOTTOM + 2, W, 10);
    g.fillStyle(0xb48ae0, 1);
    for (let x = 0; x < W; x += 24) g.fillRect(x, BOARD_BOTTOM + 2, 12, 4);
  }

  private buildHud() {
    const g = this.add.graphics().setDepth(900);
    g.fillStyle(0x0d0916, 0.75).fillRect(0, 0, W, HUD_H);
    txt(this, 120, 30, `${this.stage.id}. ${this.stage.name}`, 20, C.dim).setDepth(901);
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

    // 현재 용사
    c.add(panel(this, 268, 1190, 236, 140, 0x2a1f48, C.gold));
    this.curImg = this.add.image(212, 1190, 'px');
    this.curName = txt(this, 322, 1160, '', 24, C.white, true);
    this.drawsTxt = txt(this, 322, 1200, '', 20, C.gold);
    c.add([this.curImg, this.curName, this.drawsTxt]);
    this.curTrait = txt(this, W / 2, 1092, '', 20, C.accent).setDepth(801);
    c.add(this.curTrait);

    // NEXT (점성술사가 있으면 5개)
    c.add(panel(this, 548, 1190, 296, 140, 0x1b1430));
    c.add(txt(this, 548, 1140, 'NEXT', 20, C.dim, true));
    for (let i = 0; i < 5; i++) {
      const img = this.add.image(0, 1200, 'px');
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
      this.speed = this.speed >= 3 ? 1 : this.speed + 1;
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

  private hasOnBoard(defId: string) {
    return this.units.some((u) => u.defId === defId && !u.dead);
  }

  // ── 배치 단계 ───────────────────────────────────────────
  private startPlacement() {
    const wave = this.stage.waves[this.waveIdx];
    this.phase = 'place';
    this.drawsLeft = wave.draw;
    this.placeTimeMax = this.stage.placeTime + (this.hasOnBoard('oracle') ? 4 : 0);
    this.placeTimer = this.placeTimeMax;
    this.holdUsed = false;
    this.current = this.bag.next();
    this.spawnQueue = this.makePlan();
    this.showWavePreview();
    this.placeUi.setVisible(true);
    this.fightUi.setVisible(false);
    this.refreshHud();
    this.refreshPlaceUi();
    toast(this, `용사 ${wave.draw}명을 열에 떨어뜨리세요`, 520, C.gold);
  }

  private refreshPlaceUi() {
    this.setSprite(this.curImg, this.current, 84);
    if (this.current) {
      const d = UNITS[this.current];
      this.curName.setText(d.name).setColor(hex(d.rarity === 'common' ? C.white : RARITY_COLOR[d.rarity]));
      this.curTrait.setText(d.trait);
    }
    this.drawsTxt.setText(`남은 배치 ${this.drawsLeft}`);
    const n = this.hasOnBoard('oracle') ? 5 : 3;
    const step = n === 5 ? 56 : 88;
    const peek = this.bag.peek(n);
    this.nextImgs.forEach((img, i) => {
      if (i >= n) return img.setVisible(false);
      const size = n === 5 ? (i === 0 ? 56 : 46) : i === 0 ? 72 : 58;
      this.setSprite(img, peek[i], size).setAlpha(i === 0 ? 1 : 0.7).setX(548 - ((n - 1) * step) / 2 + i * step);
    });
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
    const top = this.board.top(this.hoverCol);
    const wild = r.kind === 'merge' && top!.defId !== this.current;
    this.ghostLabel
      .setText(wild ? `만능 합체! ${top!.star + 1}성` : `합체! ${top ? top.star + 1 : 2}성`)
      .setPosition(x, cellY(r.row) - 62)
      .setColor(hex(wild ? RARITY_COLOR.legend : C.gold))
      .setVisible(r.kind === 'merge');
  }

  /** 실제 낙하. 성공하면 true */
  private dropUnit(col: number, id: string): boolean {
    const res = this.board.drop(col, id, () => this.makeUnit(id, col), (u) => this.onMerge(u), (gone, into) => this.onAbsorb(gone, into));
    if (res.kind === 'blocked') return false;
    if (res.kind === 'place') this.animateDrop(this.board.at(col, res.row)!);
    return true;
  }

  private dropAt(col: number) {
    const id = this.current;
    if (!id) return;
    if (!this.dropUnit(col, id)) {
      this.cameras.main.shake(120, 0.004);
      return;
    }
    // 쌍둥이 검사: 옆 열에도 한 명 더
    if (id === 'twin') {
      const side = [col + 1, col - 1].find((c) => c >= 0 && c < COLS && this.board.preview(c, 'twin').kind !== 'blocked');
      if (side !== undefined) {
        this.time.delayedCall(120, () => this.dropUnit(side, 'twin'));
        toast(this, '쌍둥이 합류!', BOARD_TOP - 80, RARITY_COLOR.epic);
      }
    }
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

  // ── 용사 ───────────────────────────────────────────────
  private makeUnit(defId: string, col: number): UnitRt {
    const def = UNITS[defId];
    const view = this.add.container(laneX(col), BOARD_TOP - 160).setDepth(100);
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (def.rarity !== 'common') {
      // 특별 용사는 등급 색 오라 → 보드 위에서 눈에 띄게 (갖고 싶게 만드는 장치)
      const aura = this.add.image(0, -4, 'orb').setTint(RARITY_COLOR[def.rarity]).setScale(5.2).setAlpha(0.45);
      this.tweens.add({ targets: aura, alpha: 0.2, scale: 4.6, yoyo: true, repeat: -1, duration: 700 });
      parts.push(aura);
    }
    const img = this.add.image(0, -6, texKey(defId)).setDisplaySize(UNIT_SIZE, UNIT_SIZE);
    const bar = this.add.graphics();
    const starTxt = txt(this, -46, -46, '', 18, C.gold, true).setOrigin(0, 0.5);
    view.add([...parts, img, bar, starTxt]);
    const u: UnitRt = {
      uid: ++this.uidSeq, defId, def, star: 1, hp: 0, maxHp: 0, atk: 0, cd: 0, dead: false,
      buffAtk: 1, buffSpd: 1, view, img, bar, starTxt,
    };
    this.applyStats(u, true);
    this.units.push(u);
    return u;
  }

  private applyStats(u: UnitRt, full: boolean) {
    const save = load();
    const m = starMul(u.star) * levelMul(save.levels[u.defId] ?? 1) * awakenMul(awakenOf(save, u.defId));
    u.maxHp = Math.round(u.def.hp * m);
    u.atk = u.def.atk * m;
    if (full) u.hp = u.maxHp;
    u.starTxt.setText(starMarks(u.star)).setColor(hex(u.star >= 4 ? 0xff7ad9 : C.gold));
    u.img.setDisplaySize(UNIT_SIZE + (u.star - 1) * 7, UNIT_SIZE + (u.star - 1) * 7);
    this.drawUnitBar(u);
  }

  private onMerge(u: UnitRt) {
    this.applyStats(u, true);
    this.flash(u.view.x, u.view.y, C.gold, 90);
    this.tweens.add({ targets: u.view, scale: 1.25, yoyo: true, duration: 140 });
    const max = u.star >= 4;
    toast(this, max ? `${u.def.name} 4성 완성!!` : `${u.def.name} ${u.star}성!`, u.view.y - 80, max ? 0xff7ad9 : C.gold);
    if (max) {
      this.cameras.main.flash(250, 255, 180, 240);
      this.flash(u.view.x, u.view.y, 0xff7ad9, 180);
    }
  }

  /** 연쇄 합체: 위 유닛이 아래 유닛으로 빨려 들어간다 */
  private onAbsorb(gone: UnitRt, into: UnitRt) {
    this.units = this.units.filter((x) => x !== gone);
    this.tweens.add({
      targets: gone.view, x: into.view.x, y: into.view.y, scale: 0.4, alpha: 0, duration: 200,
      onComplete: () => gone.view.destroy(),
    });
  }

  private animateDrop(u: UnitRt) {
    const p = this.board.rowOf(u)!;
    this.tweens.add({
      targets: u.view, y: cellY(p.row), duration: 320, ease: 'Bounce.out',
      onComplete: () => this.dust(u.view.x, u.view.y + 40),
    });
  }

  /** 중력: 열 정리 후 모든 용사를 제자리로 */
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

  // ── 웨이브 예고 ─────────────────────────────────────────
  /** 이번 웨이브 적의 등장 순서와 진입 위치를 미리 정한다 → 배치 단계에서 예고 */
  private makePlan(): { id: string; x: number }[] {
    const wave = this.stage.waves[this.waveIdx];
    const ids = shuffle(wave.spawns.flatMap(([id, n]) => Array<string>(n).fill(id)));
    const bi = ids.findIndex((id) => ENEMIES[id].boss);
    if (bi >= 0) ids.push(...ids.splice(bi, 1)); // 보스는 마지막
    // 웨이브마다 적이 주로 쏟아져 나오는 '균열 지점' 2곳 → 어느 쪽을 두껍게 쌓을지 고민거리
    const hot = shuffle([0, 1, 2, 3, 4]).slice(0, 2);
    return ids.map((id) => {
      const seg = ENEMIES[id].boss ? 2 : Math.random() < 0.6 ? Phaser.Utils.Array.GetRandom(hot) : Phaser.Math.Between(0, 4);
      return { id, x: laneX(seg) + Phaser.Math.Between(-40, 40) };
    });
  }

  private showWavePreview() {
    this.wavePreview?.destroy();
    const c = (this.wavePreview = this.add.container(0, 0).setDepth(350));
    // 진입 지점 세기
    for (let seg = 0; seg < COLS; seg++) {
      const n = this.spawnQueue.filter((s) => Math.floor(s.x / CELL_W) === seg).length;
      if (!n) continue;
      const heat = Math.min(1, n / 8);
      const g = this.add.graphics();
      g.fillStyle(C.bad, 0.1 + heat * 0.3).fillTriangle(seg * CELL_W + 20, HUD_H + 34, (seg + 1) * CELL_W - 20, HUD_H + 34, laneX(seg), HUD_H + 34 + 40 + heat * 90);
      c.add(g);
      c.add(txt(this, laneX(seg), HUD_H + 54, `${n}`, 26, heat > 0.6 ? C.bad : C.white, true));
    }
    // 적 구성
    const counts = new Map<string, number>();
    for (const s of this.spawnQueue) counts.set(s.id, (counts.get(s.id) ?? 0) + 1);
    const entries = [...counts.entries()];
    const step = 130;
    entries.forEach(([id, n], i) => {
      const x = W / 2 - ((entries.length - 1) * step) / 2 + i * step;
      const y = 330;
      c.add(this.add.image(x - 20, y, texKey(id)).setDisplaySize(64, 64));
      c.add(txt(this, x + 34, y + 16, `x${n}`, 24, ENEMIES[id].boss ? C.bad : C.white, true));
      if (ENEMIES[id].flying) c.add(txt(this, x - 20, y - 44, '비행', 16, C.accent));
      if (ENEMIES[id].range) c.add(txt(this, x - 20, y - 44, '원거리', 16, C.accent));
    });
    c.add(txt(this, W / 2, 270, '이번 웨이브', 20, C.dim));
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
  }

  // ── 전투 단계 ───────────────────────────────────────────
  private startFight() {
    this.phase = 'fight';
    this.fightUi.setVisible(true);
    this.wavePreview?.destroy();
    this.spawnTimer = 0.3;
    this.refreshHud();
  }

  private spawnEnemy(id: string, x: number) {
    const def = ENEMIES[id];
    const view = this.add.container(x, SPAWN_Y).setDepth(def.flying ? 300 : 200);
    // 어두운 몬스터(골렘·박쥐)도 배경에서 보이도록 + 아군 오라와 구분되는 붉은 기운
    const glow = this.add.image(0, 2, 'orb').setTint(def.boss ? 0xb04dff : 0xff4a4a).setScale((def.size * 1.05) / 20).setAlpha(0.32);
    const img = this.add.image(0, 0, texKey(id)).setDisplaySize(def.size, def.size);
    const bar = this.add.graphics();
    view.add([glow, img, bar]);
    const p = this.stage.power;
    const e: EnemyRt = {
      def, hp: def.hp * p, maxHp: def.hp * p, atk: def.atk * p, x, y: SPAWN_Y, homeX: x,
      cd: def.cd * 0.5, slow: 0, dead: false, seed: Math.random() * 1000, view, img, bar,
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
      const ratio = Math.max(0, this.placeTimer / this.placeTimeMax);
      g.clear();
      g.fillStyle(0x000000, 0.6).fillRect(0, PANEL_TOP + 2, W, 10);
      g.fillStyle(ratio > 0.3 ? C.accent : C.bad, 1).fillRect(0, PANEL_TOP + 2, W * ratio, 10);
      if (this.placeTimer <= 0) {
        toast(this, '시간 초과! 남은 용사 자동 배치', 520, C.bad);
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
      this.spawnEnemy(s.id, s.x);
      this.spawnTimer = this.stage.waves[this.waveIdx].interval;
    }

    this.computePositions();
    this.computeBuffs();
    for (const e of this.enemies) if (!e.dead) this.updateEnemy(e, dt);
    this.separate();
    for (const u of this.units) if (!u.dead) this.updateUnit(u, dt);
    this.cleanup();

    const remain = this.spawnQueue.length + this.enemies.length;
    this.fightInfo.setText(`남은 적 ${remain}`);

    if (this.baseHp <= 0) {
      if (!this.revived && adsAvailable() && adsLeft('revive') > 0) return this.offerRevive();
      return this.finish(false);
    }
    if (remain === 0) this.waveCleared();
  }

  private computePositions() {
    this.pos.clear();
    this.board.columns.forEach((col, c) => col.forEach((u, r) => this.pos.set(u, { x: laneX(c), y: cellY(r), col: c, row: r })));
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

  /** 근접 적이 붙잡을 용사를 고른다. 용사마다 붙잡을 수 있는 수(block)가 차면 다른 용사/빈틈으로 빠져나간다 */
  private findTarget(e: EnemyRt): UnitRt | undefined {
    const ranged = e.def.range > 0;
    const reach = ranged ? e.def.range + AGGRO : e.def.boss ? AGGRO + 80 : AGGRO;
    let best: UnitRt | undefined;
    let bestD = Infinity;
    for (const [u, p] of this.pos) {
      if (u.dead) continue;
      const d = Phaser.Math.Distance.Between(e.x, e.y, p.x, p.y);
      if (d > reach || d >= bestD) continue;
      if (!ranged && !e.def.boss) {
        const engaged = this.enemies.filter((o) => o !== e && !o.dead && o.target === u && !o.def.range).length;
        if (engaged >= u.def.block) continue;
      }
      best = u;
      bestD = d;
    }
    return best;
  }

  private updateEnemy(e: EnemyRt, dt: number) {
    const slowMul = e.slow > 0 ? 0.55 : 1;
    e.slow = Math.max(0, e.slow - dt);
    e.img.setTint(e.slow > 0 ? 0x9fdfff : 0xffffff);
    const half = e.def.size * 0.42;
    const sp = e.def.speed * slowMul;
    const t = this.time.now / 1000 + e.seed;

    // 목표 없을 때 향하는 위치가 천천히 흔들린다 → 줄지어 내려오지 않고 자유롭게 퍼짐
    e.homeX = Phaser.Math.Clamp(e.homeX + Math.sin(t * 0.9) * 40 * dt, 40, W - 40);

    if (e.def.flying) {
      e.x += Phaser.Math.Clamp(e.homeX - e.x, -1, 1) * sp * 0.5 * dt + Math.cos(t * 3) * 30 * dt;
      e.y += sp * dt;
    } else {
      if (e.target && (e.target.dead || !this.pos.has(e.target))) e.target = undefined;
      if (!e.target) e.target = this.findTarget(e);
      const p = e.target && this.pos.get(e.target);
      if (e.target && p) {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = e.def.range > 0 ? e.def.range : HERO_R + half;
        if (d > reach) {
          e.x += (dx / d) * sp * dt;
          e.y += (dy / d) * sp * dt;
        } else {
          e.cd -= dt * slowMul;
          if (e.cd <= 0) {
            e.cd = e.def.cd;
            this.enemyAttack(e, e.target, p);
          }
        }
      } else {
        e.x += Phaser.Math.Clamp(e.homeX - e.x, -1, 1) * sp * 0.6 * dt;
        e.y += sp * dt;
      }
    }

    if (e.y - half > BOARD_BOTTOM) {
      e.dead = true;
      e.target = undefined;
      this.baseHp -= e.def.leak;
      this.cameras.main.shake(160, 0.006);
      this.cameras.main.flash(120, 120, 20, 30);
      this.refreshHud();
    }
  }

  /** 적끼리 겹치지 않게, 용사 몸을 뚫지 않게 밀어낸다 */
  private separate() {
    const list = this.enemies.filter((e) => !e.dead && !e.def.flying);
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const min = (a.def.size + b.def.size) * 0.3;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= min || d === 0) continue;
        const push = (min - d) / 2;
        const wa = a.def.boss ? 0.1 : 1;
        const wb = b.def.boss ? 0.1 : 1;
        a.x -= (dx / d) * push * wa;
        a.y -= (dy / d) * push * wa;
        b.x += (dx / d) * push * wb;
        b.y += (dy / d) * push * wb;
      }
      for (const p of this.pos.values()) {
        const min = HERO_R + a.def.size * 0.3;
        const dx = a.x - p.x;
        const dy = a.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d >= min || d === 0) continue;
        a.x += (dx / d) * (min - d);
        a.y += (dy / d) * (min - d);
      }
    }
    for (const e of this.enemies) {
      e.x = Phaser.Math.Clamp(e.x, 30, W - 30);
      e.view.setPosition(e.x, e.y + (e.def.flying ? Math.sin(this.time.now / 120 + e.seed) * 6 : 0));
      e.view.setDepth((e.def.flying ? 300 : 200) + e.y / 10);
      e.img.setFlipX(e.target ? (this.pos.get(e.target)?.x ?? e.x) < e.x : false);
    }
  }

  private enemyAttack(e: EnemyRt, target: UnitRt, p: Pos) {
    if (e.def.boss) {
      // 내려찍기: 대상 주변 용사 모두
      this.tweens.add({ targets: e.img, y: 30, yoyo: true, duration: 140 });
      this.cameras.main.shake(220, 0.012);
      this.flash(p.x, p.y, 0xb48ae0, 160);
      for (const [u, q] of this.pos) if (Phaser.Math.Distance.Between(q.x, q.y, p.x, p.y) < 160) this.damageUnit(u, e.atk);
      return;
    }
    if (e.def.range > 0) {
      this.projectile(e.x, e.y, p.x, p.y, 'orb', 0xff6a6a, 260, () => this.damageUnit(target, e.atk));
      return;
    }
    const dx = Math.sign(p.x - e.x) * 10;
    const dy = Math.sign(p.y - e.y) * 10;
    this.tweens.add({ targets: e.img, x: dx, y: dy, yoyo: true, duration: 90 });
    this.damageUnit(target, e.atk);
  }

  private damageUnit(u: UnitRt, dmg: number) {
    if (u.dead) return;
    const p = this.pos.get(u);
    if (p) {
      if (u.def.id === 'knight' && this.board.front(p.col) === u) dmg *= 0.65;
      const guardNear = [this.board.at(p.col - 1, p.row), this.board.at(p.col + 1, p.row)].some((n) => n?.defId === 'guard');
      if (guardNear) dmg *= 0.75;
    }
    u.hp -= dmg;
    this.drawUnitBar(u);
    u.img.setTint(0xff8080);
    this.time.delayedCall(80, () => u.img.active && u.img.clearTint());
    if (u.hp <= 0) u.dead = true;
  }

  private updateUnit(u: UnitRt, dt: number) {
    u.cd -= dt * u.buffSpd;
    if (u.cd > 0) return;
    const p = this.pos.get(u);
    if (!p) return;
    const { col, row } = p;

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

    const rangePx = u.def.range * CELL_H + HERO_R * 0.5;
    const targets = this.enemies
      .filter((e) => !e.dead)
      .map((e) => ({ e, d: Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) - e.def.size * 0.42 }))
      .filter((t) => t.d <= rangePx)
      .sort((a, b) => a.d - b.d);
    if (!targets.length) return;
    u.cd = u.def.cd;
    let dmg = u.atk * u.buffAtk;
    const t = targets[0].e;
    const sx = p.x;
    const sy = p.y - 30;

    switch (u.def.id) {
      case 'archer':
        this.projectile(sx, sy, t.x, t.y, 'arrow', 0xffffff, 700, () => this.damageEnemy(t, dmg));
        break;
      case 'sniper': {
        const big = targets.reduce((a, b) => (b.e.hp > a.e.hp ? b : a)).e;
        if (row === 0) dmg *= 2;
        this.projectile(sx, sy, big.x, big.y, 'arrow', 0x9aa6bb, 1800, () => {
          this.damageEnemy(big, dmg);
          this.flash(big.x, big.y, 0xffffff, 40);
        });
        break;
      }
      case 'bard':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0xe8803a, 500, () => this.damageEnemy(t, dmg));
        break;
      case 'frost':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0x7fe3f0, 520, () => {
          this.damageEnemy(t, dmg);
          t.slow = 2;
        });
        break;
      case 'oracle':
        this.projectile(sx, sy, t.x, t.y, 'orb', 0x6f9bff, 520, () => this.damageEnemy(t, dmg));
        break;
      case 'mage':
      case 'riftchild': {
        const r = u.def.id === 'mage' ? 110 : 80;
        const color = u.def.id === 'mage' ? 0xc08aff : 0xe0b8ff;
        this.projectile(sx, sy, t.x, t.y, 'orb', color, 420, () => {
          this.flash(t.x, t.y, color, r);
          for (const e of this.enemies) if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, t.x, t.y) < r) this.damageEnemy(e, dmg);
        });
        break;
      }
      case 'spear':
        this.lunge(u, t);
        this.slash(t.x, t.y, 0xffffff);
        targets.slice(0, 2).forEach((x) => this.damageEnemy(x.e, dmg));
        break;
      case 'dragon':
        if (this.board.front(col) === u) {
          // 화염 브레스: 앞쪽 넓은 범위
          u.cd = u.def.cd * 2.2;
          dmg *= 1.6;
          this.cameras.main.shake(120, 0.005);
          for (let i = 1; i <= 3; i++) this.flash(p.x + (i - 2) * 90, p.y - 90 - i * 30, 0xff7a2a, 70 + i * 10);
          for (const e of this.enemies) {
            if (e.dead || e.y > p.y + 10) continue;
            if (Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y) < 300) this.damageEnemy(e, dmg);
          }
          break;
        }
      // eslint-disable-next-line no-fallthrough
      default:
        this.lunge(u, t);
        this.slash(t.x, t.y, 0xfff2a0);
        this.damageEnemy(t, dmg);
    }
  }

  private lunge(u: UnitRt, t: EnemyRt) {
    const p = this.pos.get(u)!;
    const a = Math.atan2(t.y - p.y, t.x - p.x);
    this.tweens.add({ targets: u.img, x: Math.cos(a) * 16, y: -6 + Math.sin(a) * 16, yoyo: true, duration: 80 });
  }

  private damageEnemy(e: EnemyRt, dmg: number) {
    if (e.dead) return;
    e.hp -= dmg;
    this.drawEnemyBar(e);
    this.floatText(e.x + Phaser.Math.Between(-14, 14), e.y - 20, `${Math.round(dmg)}`, C.white, 18);
    if (e.hp <= 0) e.dead = true;
  }

  private cleanup() {
    const deadE = this.enemies.filter((e) => e.dead);
    if (deadE.length) {
      for (const e of deadE) {
        this.dust(e.x, e.y, e.def.boss ? 30 : 8);
        this.tweens.add({ targets: e.view, alpha: 0, scale: 0.3, duration: 180, onComplete: () => e.view.destroy() });
      }
      this.enemies = this.enemies.filter((e) => !e.dead);
    }
    // 쓰러진 용사 → 중력으로 앞 용사가 내려옴
    if (!this.units.some((u) => u.dead)) return;
    const removed = this.board.removeWhere((u) => u.dead);
    for (const u of removed) {
      if (u.def.id === 'bomber') this.explode(u);
      this.dust(u.view.x, u.view.y, 10);
      this.tweens.add({ targets: u.view, alpha: 0, angle: 90, duration: 220, onComplete: () => u.view.destroy() });
    }
    this.units = this.units.filter((u) => !u.dead);
    for (const e of this.enemies) if (e.target?.dead) e.target = undefined;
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
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.4);
      this.drawUnitBar(u);
    }
    this.waveIdx++;
    if (this.waveIdx >= this.stage.waves.length) return this.finish(true);
    this.banner('WAVE CLEAR', '생존 용사 40% 회복', () => this.startPlacement());
  }

  // ── 결과 ───────────────────────────────────────────────
  /** 기지가 무너졌을 때: 광고 보고 이어하기 (전투당 1회) */
  private offerRevive() {
    this.phase = 'revive';
    this.tweens.timeScale = 1;
    const layer = this.add.container(0, 0).setDepth(3000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6).setInteractive());
    layer.add(panel(this, W / 2, 600, 560, 420, C.panel, C.bad));
    layer.add(txt(this, W / 2, 460, '기지가 무너졌다!', 40, C.bad, true));
    layer.add(txt(this, W / 2, 530, '광고를 보면 기지 내구도 50%로 이어하기', 22));
    layer.add(txt(this, W / 2, 565, '(몬스터를 뒤로 밀어냄 · 전투당 1회)', 18, C.dim));
    let busy = false;
    layer.add(button(this, W / 2, 650, 380, 84, '광고 보고 이어하기', async () => {
      if (busy) return;
      busy = true;
      const r = await showRewarded('revive');
      busy = false;
      if (!r.ok) return toast(this, r.reason ?? '광고 오류', 420, C.bad);
      this.revived = true;
      this.baseHp = Math.ceil(this.stage.baseHp * 0.5);
      for (const e of this.enemies) {
        e.y = Math.max(SPAWN_Y, e.y - 320);
        e.view.y = e.y;
        e.target = undefined;
      }
      for (const u of this.units) if (!u.dead) {
        u.hp = u.maxHp;
        this.drawUnitBar(u);
      }
      layer.destroy();
      this.refreshHud();
      toast(this, '다시 싸우자!', 500, C.good);
      this.phase = 'fight';
    }, 0x3d6b4a, 28).root);
    layer.add(button(this, W / 2, 750, 260, 64, '포기', () => {
      layer.destroy();
      this.phase = 'fight';
      this.finish(false);
    }, C.panelLight, 24).root);
  }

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
    let gems = 0;
    if (win) {
      const r = this.baseHp / this.stage.baseHp;
      stars = r >= 1 ? 3 : r >= 0.5 ? 2 : 1;
      // 반복 클리어도 골드 60% → '노가다'로 강화 재료를 모을 수 있게
      gold = Math.round(this.stage.reward * (0.4 + 0.2 * stars) * (prevStars ? 0.8 : 1));
      // 보석: 첫 클리어 + 첫 ★3 보너스만 (반복 파밍 불가 → 소환은 진행/구매로)
      gems = prevStars ? 0 : this.stage.gems;
      if (stars === 3 && prevStars < 3) gems += 20;
      save.stars[this.stage.id] = Math.max(prevStars, stars);
    } else {
      gold = Math.round(this.stage.reward * 0.25 * (this.waveIdx / this.stage.waves.length));
    }
    save.gold += gold;
    save.gems += gems;
    persist();

    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setDepth(3000).setInteractive();
    shade.setAlpha(0);
    this.tweens.add({ targets: shade, alpha: 1, duration: 250 });
    const d = 3001;
    panel(this, W / 2, 620, 580, 540, C.panel, win ? C.gold : C.bad).setDepth(d);
    txt(this, W / 2, 420, win ? 'STAGE CLEAR' : 'DEFEAT', 56, win ? C.gold : C.bad, true).setDepth(d);
    if (win) txt(this, W / 2, 505, starsText(stars), 64, C.gold, true).setDepth(d);
    else txt(this, W / 2, 505, `웨이브 ${this.waveIdx}/${this.stage.waves.length} 돌파`, 28).setDepth(d);
    const goldTxt = txt(this, W / 2, 580, `+${gold} 골드`, 32, C.gold, true).setDepth(d);
    if (gems) txt(this, W / 2, 625, `+${gems} 보석`, 32, RARITY_COLOR.rare, true).setDepth(d);
    const unlockedNow = win && !prevStars ? Object.values(UNITS).filter((x) => x.rarity === 'common' && x.unlockStage === this.stage.id) : [];
    if (unlockedNow.length) txt(this, W / 2, 670, `새 용사 해금: ${unlockedNow.map((x) => x.name).join(', ')}`, 22, C.good).setDepth(d);

    if (!win) {
      // 막혔을 때: 강화/상점으로 자연스럽게 안내
      txt(this, W / 2, 668, `권장 Lv.${recommendedLevel(this.stage)}  ·  내 가방 Lv.${bagLevel(save)}`, 22, C.accent).setDepth(d);
      button(this, W / 2 - 140, 860, 240, 72, '용사 강화', () => this.scene.start('BagEdit'), 0x7a4a1a, 24).root.setDepth(d);
      button(this, W / 2 + 140, 860, 240, 72, '상점', () => this.scene.start('Shop'), 0x3a4a8a, 24).root.setDepth(d);
    }
    if (win && gold > 0 && adsAvailable() && adsLeft('doubleGold') > 0) {
      let busy = false;
      const ad = button(this, W / 2, 860, 380, 72, `광고 보고 골드 2배 (+${gold})`, async () => {
        if (busy) return;
        busy = true;
        const r = await showRewarded('doubleGold');
        if (!r.ok) {
          busy = false;
          return toast(this, r.reason ?? '광고 오류', 960, C.bad);
        }
        const s = load();
        s.gold += gold;
        persist();
        goldTxt.setText(`+${gold * 2} 골드 (2배!)`);
        ad.setText('받기 완료');
        ad.setEnabled(false);
      }, 0x3d6b4a, 22);
      ad.root.setDepth(d);
    }
    button(this, W / 2 - 140, 770, 240, 80, '로비', () => this.scene.start('Menu'), C.panelLight, 28).root.setDepth(d);
    const next = STAGES.find((s) => s.id === this.stage.id + 1);
    if (win && next) button(this, W / 2 + 140, 770, 240, 80, '다음 스테이지', () => this.scene.start('Battle', { stageId: next.id }), 0x3d6b4a, 24).root.setDepth(d);
    else button(this, W / 2 + 140, 770, 240, 80, '다시 하기', () => this.scene.start('Battle', { stageId: this.stage.id }), 0x3d6b4a, 26).root.setDepth(d);
  }

  /** 안드로이드 뒤로가기 / 백그라운드 전환 */
  onBackButton(onlyPause = false) {
    if (this.phase === 'over') return void (onlyPause || this.scene.start('Menu'));
    // 이어하기 화면: 광고가 뜨면 앱이 백그라운드로 가므로 자동 일시정지하지 않는다
    if (this.phase === 'revive') return;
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
