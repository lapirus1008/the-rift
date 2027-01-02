import Phaser from 'phaser';
import { Bag, shuffle } from '../core/Bag';
import { Board, Stackable, bingoAtk, bingoSpd, BINGO_MAX } from '../core/Board';
import { load, persist, awakenOf, clearedStage, addMission, addStat, recordEndless, useSupport, useRaid, addRaidRun, raidLeft, upgradable, addWinCards } from '../core/save';
import { bagPower } from '../core/power';
import { Support, supportName, publish } from '../core/friends';
import { UNITS, UnitDef, starMul, starMarks, starName, levelMul, awakenMul, RARITY_COLOR } from '../data/units';
import { flushRaid } from '../core/guild';
import { RAID_TIME, RAID_UNLOCK, raidStage } from '../data/raid';
import { ENEMIES, EnemyDef, Element, ELEMENTS, WEAK_MUL, SHIELD_BLOCK, RAID_BOSS, HORDE, horde } from '../data/enemies';
import { SKILLS, SkillDef, SkillId, cleanSkills, SLOT_UNLOCK } from '../data/skills';
import { DMG_FONT } from '../art/fx';
import { STAGES, StageDef, recommendedPower, endlessStage, endlessPower, endlessGold, ENDLESS_UNLOCK } from '../data/stages';
import { W, H, C, txt, button, panel, toast, starsText, hex, drawBar, fit } from '../ui/theme';
import { adsAvailable, adsLeft, showRewarded } from '../core/ads';
import { texKey, ensureBg, stageBg, endlessBg, loadStageBg } from './BootScene';
import { sfx, setMusicMode, vibrate } from '../core/sfx';
import { FEED_MAX, FEED_ATK, FEED_HP } from '../core/feed';
import { BlessId, Blessing, BLESS_BY_ID, rollBlessings } from '../data/blessings';

// ── 레이아웃 ─────────────────────────────────────────────
export const COLS = 5;
export const ROWS = 5;
/** 용사 진형: 화면 아래에 촘촘히 모은다 (옆은 성탑) */
const CELL_W = 114;
const CELL_H = 78;
const BOARD_X = (W - COLS * CELL_W) / 2; // 75
/** 용사 사거리 1칸의 px (칸을 좁혀도 사거리는 그대로) */
const RANGE_UNIT = 104;
/** 몬스터가 나오는 5구역의 폭 */
const SPAWN_W = W / 5;
const BOARD_BOTTOM = 990;
const BOARD_TOP = BOARD_BOTTOM - ROWS * CELL_H; // 600
/** 성벽: 보드 바로 아래. 몬스터가 여기에 닿으면 성벽을 내려치고 하트가 깎인다 */
const WALL_Y = BOARD_BOTTOM + 6;
const WALL_H = 60;
/** 하트 1칸 = 내구도 2 */
const HEARTS = 10;
const HUD_H = 96;
const SPAWN_Y = 120;
const PANEL_TOP = 1062;
const UNIT_SIZE = 84;
/** 지원군 버튼 자리 */
const SUP = { x: 646, y: 480, w: 124, h: 124 };
/** 용사 몸통 반경(px) — 적은 이 원을 피해 돌아간다 */
const HERO_R = 34;
/** 근접 적이 용사를 발견하고 달려드는 거리 */
const AGGRO = 190;
/** 가까이에 붙잡을 용사가 없으면 성벽으로 돌진하는 속도 배율 */
const RUSH = 1.3;
/** 출현이 끝난 뒤 이만큼(게임 초) 버틴 적은 광폭화 */
const ENRAGE_AFTER = 20;

/** 낙뢰 반경 / 통나무 폭 */
const SKILL_R = 140;
const LOG_W = 210;
/** 운석 반경 / 얼음 가시·빛기둥 폭 / 불길 높이 */
const METEOR_R = 165;
const SPIKE_W = 170;
const BEAM_W = 150;
const FIRE_H = 84;
/** 세로 줄 조준 스킬의 폭 */
const laneW = (id: SkillId) => (id === 'spike' ? SPIKE_W : id === 'beam' ? BEAM_W : LOG_W);
const SLOT_Y = 1172;
const slotX = (i: number) => 98 + i * 172;

const laneX = (c: number) => BOARD_X + CELL_W * (c + 0.5);
const spawnX = (seg: number) => SPAWN_W * (seg + 0.5);
/** 터치한 가로 위치 → 열 (진형 바깥은 가장 가까운 열) */
const colAt = (x: number) => Phaser.Math.Clamp(Math.floor((x - BOARD_X) / CELL_W), 0, COLS - 1);
/** 가로 줄 조준: 몬스터가 지나는 길 안으로 제한 */
const rowY = (y: number) => Phaser.Math.Clamp(y, SPAWN_Y + 60, BOARD_TOP - 20);
const cellY = (r: number) => BOARD_BOTTOM - (r + 0.5) * CELL_H;

/** 아래로 갈수록 길이 좁아져 몬스터가 진형 앞으로 모인다 */
const fieldEdge = (y: number) => 40 + Phaser.Math.Clamp((y - 420) / (BOARD_TOP - 420), 0, 1) * (BOARD_X - 10);

type Phase = 'intro' | 'place' | 'fight' | 'bless' | 'revive' | 'over';
type Affix = 'giant' | 'swift';

interface UnitRt extends Stackable {
  uid: number;
  def: UnitDef;
  /** 강화 레벨 / 각성 (지원군은 친구의 값) */
  lv: number;
  aw: number;
  support?: boolean;
  hp: number;
  maxHp: number;
  atk: number;
  cd: number;
  dead: boolean;
  buffAtk: number;
  buffSpd: number;
  /** 축복 [공명]: 합체 횟수만큼 공격력 보너스 */
  res: number;
  /** 가득 찬 열에서 흡수(훈련)한 횟수 */
  fed: number;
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
  /** 붙잡을 용사가 없어 성벽으로 돌진 중 / 앞을 막은 용사를 비켜 가는 쪽(-1·0·1) */
  rush: boolean;
  side: number;
  /** 가로 이동 속도의 평균 (바라보는 쪽이 파르르 바뀌지 않게) */
  vx: number;
  /** 불붙은 남은 시간 / 초당 피해 */
  burn: number;
  burnDps: number;
  target?: UnitRt;
  cd: number;
  slow: number;
  /** 멈춤(감전·빙결·넘어짐) 남은 시간 / 통나무에 밀려 올라갈 남은 거리(px) */
  stun: number;
  push: number;
  dead: boolean;
  /** 기지에 닿아서 사라짐 (처치 아님) */
  leaked: boolean;
  /** 정예 몬스터 특성 */
  affix?: Affix;
  speedMul: number;
  /** 원거리 적이 사격 위치에 머문 시간(초) → 오래 버티면 점점 다가온다 (교착 방지) */
  engaged: number;
  seed: number;
  /** 성벽 앞에서 공격을 준비하는 시간(초) — 이 사이에 처치하면 피해 없음 */
  windup: number;
  /** 출현이 끝난 뒤 오래 버틴 적 → 광폭화 (사제 혼자 있는 열 같은 무한 대치 방지) */
  enraged?: boolean;
  /** 특수 행동(치유·소환)까지 남은 시간 */
  skillCd: number;
  /** 피격 효과 (흰색 번쩍 / 살짝 밀림) — 화면 연출 전용 */
  hitT: number;
  kick: number;
  /** 걷기 애니메이션 위상 */
  walk: number;
  lastX: number;
  lastY: number;
  baseSX: number;
  baseSY: number;
  view: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Container;
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  bar: Phaser.GameObjects.Graphics;
}

interface SkillRt {
  def: SkillDef;
  charge: number;
  ready: boolean;
  root: Phaser.GameObjects.Container;
  icon: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  cover: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
}

interface LogRt {
  x: number;
  y: number;
  dmg: number;
  hit: Set<EnemyRt>;
  puff: number;
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

interface Pos {
  x: number;
  y: number;
  col: number;
  row: number;
}

/** 스킬 3개가 생긴 만큼 적을 단단하게 (docs/LEVEL_DESIGN.md) */
const TOUGH = 1.45;
/** 처치할 때 튀는 조각 색 */
const GORE: Record<string, number> = {
  slime: 0x9be86a, goblin: 0x86c95a, orc: 0x8fb85a, skeleton: 0xf0ead8, bat: 0xb58af0, golem: 0xb79af0, shielder: 0x9ab87a, shaman: 0xa8e07a, splitter: 0xf07ad0, slimelet: 0xf07ad0, boneking: 0xe8f0c8, voideye: 0xff7a8a,
};

export class BattleScene extends Phaser.Scene {
  private stage!: StageDef;
  /** 무한 균열 모드 */
  endless = false;
  /** 길드 레이드: 'real' = 하루 횟수를 쓰고 길드에 합산, 'practice' = 연습 */
  raid: false | 'real' | 'practice' = false;
  /** 보스에게 준 피해 / 보스전이 흐른 게임 시간 */
  raidDmg = 0;
  raidT = 0;
  private raidUi?: { dmg: Phaser.GameObjects.Text; time: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics };
  private endlessGems = 0;
  private endlessNew = false;
  /** 지원군: 판당 한 번, 배치 횟수를 쓰지 않고 부른다 */
  support?: Support;
  supportUsed = false;
  /** 지금 손에 든 용사가 지원군이면, 잠시 치워 둔 원래 용사 */
  private stash: string | null = null;
  holdingSupport = false;
  private supportBtn?: Phaser.GameObjects.Container;
  private board!: Board<UnitRt>;
  private bag!: Bag<string>;
  private units: UnitRt[] = [];
  private enemies: EnemyRt[] = [];
  private pos = new Map<UnitRt, Pos>();
  private uidSeq = 0;

  private phase: Phase = 'intro';
  private waveIdx = 0;
  private fieldImg!: Phaser.GameObjects.Image;
  private baseHp = 20;
  /** 이번 전투에서 광고 이어하기를 썼는지 (전투당 1회) */
  private revived = false;
  private speed = 1;
  private paused = false;

  // 균열 축복 / 균열 낙뢰
  bless: Partial<Record<BlessId, number>> = {};
  blessChoices: Blessing[] = [];
  private blessLayer?: Phaser.GameObjects.Container;
  private pendingWild = 0;
  skills: SkillRt[] = [];
  /** 조준 중인 스킬 번호 (-1 = 없음) */
  private aiming = -1;
  private logs: LogRt[] = [];
  private skillReadyShown = false;
  private aimLane!: Phaser.GameObjects.Container;
  private shardFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  private soulCount = 0;
  /** 짧은 시간에 이어서 처치한 수 */
  private combo = 0;
  private comboT = 0;
  private comboTxt!: Phaser.GameObjects.Text;
  private aimHint!: Phaser.GameObjects.Text;
  private aimRing!: Phaser.GameObjects.Container;
  private aimRow!: Phaser.GameObjects.Rectangle;
  private wallImg!: Phaser.GameObjects.Image;
  private wallCracks!: Phaser.GameObjects.Graphics;
  private hearts: Phaser.GameObjects.Image[] = [];
  /** 첫 플레이 안내 (1~3스테이지를 처음 할 때만) */
  private tutorial = false;
  private tipDrop?: Phaser.GameObjects.Container;
  private tipMergeShown = false;

  // 배치 상태
  private current: string | null = null;
  private hold: string | null = null;
  private holdUsed = false;
  private drawsLeft = 0;
  private placeTimer = 0;
  private placeTimeMax = 0;
  private hoverCol = -1;
  private colHl!: Phaser.GameObjects.Image;
  private portals?: Phaser.GameObjects.Container;
  /** 누름이 배치 단계에서 시작됐을 때만 놓기 (축복 고르기·배너 탭이 그대로 배치되는 것 방지) */
  private pressArmed = false;
  /** 출현이 다 끝난 뒤 흐른 게임 시간 (광폭화 기준) */
  private lingerT = 0;
  /** 자동 검수용: 손으로 놓은 횟수 */
  playerDrops = 0;
  /** 합체 연출 중 (입력·시간 멈춤) */
  private mergeBusy = false;
  /** 한 번 떨어뜨릴 때 이어지는 연쇄 합체 순번 → 연출 시간차 */
  private mergeSeq = 0;

  /** 완성된 빙고 줄 수와 그 줄들 (배치가 끝날 때의 수가 이번 웨이브 내내 간다) */
  bingo = 0;
  private bingoKeys = new Set<string>();
  private bingoG!: Phaser.GameObjects.Graphics;
  private bingoStrip!: Phaser.GameObjects.Image;
  private bingoTxt!: Phaser.GameObjects.Text;

  // 전투 상태
  private fires: { y: number; t: number; tick: number; dmg: number; view: Phaser.GameObjects.Container }[] = [];
  /** [수호 방패] 남은 시간 */
  private guardT = 0;
  private guardFx?: Phaser.GameObjects.Image;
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
  private nextTxts: [Phaser.GameObjects.Text, Phaser.GameObjects.Text][] = [];
  private holdImg!: Phaser.GameObjects.Image;
  private holdTxt!: Phaser.GameObjects.Text;
  private drawsTxt!: Phaser.GameObjects.Text;
  private discardBtn!: ReturnType<typeof button>;
  private speedBtn!: ReturnType<typeof button>;
  private fightInfo!: Phaser.GameObjects.Text;
  private wavePreview?: Phaser.GameObjects.Container;
  private pauseLayer?: Phaser.GameObjects.Container;

  constructor() {
    super('Battle');
  }

  /** 지금 웨이브의 적 배율 */
  private get power() {
    return this.endless ? endlessPower(this.waveIdx + 1) : this.stage.power;
  }

  init(data: { stageId?: number; mode?: 'endless' | 'raid' | 'practice'; support?: Support }) {
    const s0 = load();
    const raid = data?.mode === 'raid' ? 'real' : data?.mode === 'practice' ? 'practice' : false;
    // 남은 횟수가 없으면 연습으로
    this.raid = raid && clearedStage(s0) >= RAID_UNLOCK && (raid === 'real' && useRaid(s0) ? 'real' : 'practice');
    this.raidDmg = 0;
    this.raidT = 0;
    this.raidUi = undefined;
    this.endless = data?.mode === 'endless' && clearedStage(load()) >= ENDLESS_UNLOCK;
    this.endlessGems = 0;
    this.endlessNew = false;
    this.support = data?.support;
    this.supportUsed = false;
    this.stash = null;
    this.holdingSupport = false;
    this.supportBtn = undefined;
    // 잠긴 스테이지는 열 수 없다 (화면 밖 경로로 들어와도 다음 스테이지까지만)
    const maxId = Math.min(STAGES.length, clearedStage(load()) + 1);
    const id = Math.min(maxId, Math.max(1, Math.floor(Number(data?.stageId) || 1)));
    this.stage = this.raid ? raidStage(bagPower(s0)) : this.endless ? endlessStage() : STAGES.find((s) => s.id === id) ?? STAGES[0];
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
    this.nextTxts = [];
    this.hearts = [];
    this.colHl = undefined!;
    this.portals = undefined;
    this.pressArmed = false;
    this.bingo = 0;
    this.bingoKeys = new Set();
    this.fires = [];
    this.guardT = 0;
    this.guardFx = undefined;
    this.playerDrops = 0;
    this.mergeBusy = false;
    this.mergeSeq = 0;
    this.bless = {};
    this.blessChoices = [];
    this.pendingWild = 0;
    this.skills = cleanSkills(s0.skills, clearedStage(s0)).map((k) => ({ def: SKILLS[k], charge: 0, ready: false }) as SkillRt);
    this.aiming = -1;
    this.logs = [];
    this.soulCount = 0;
    this.combo = 0;
    this.comboT = 0;
    this.skillReadyShown = false;
    this.tutorial = !this.endless && !this.raid && this.stage.id <= 3 && !(load().stars[this.stage.id] > 0);
    this.tipDrop = undefined;
    this.tipMergeShown = false;
  }

  private b(id: BlessId) {
    return this.bless[id] ?? 0;
  }

  private get bgId() {
    if (this.raid) return endlessBg(99);
    return this.endless ? endlessBg(this.waveIdx) : stageBg(this.stage.chapter, this.stage.id, this.stage.boss);
  }

  preload() {
    loadStageBg(this, this.bgId);
  }

  create() {
    setMusicMode('battle');
    this.fieldImg = this.add.image(W / 2, H / 2, this.bakeField(ensureBg(this, this.bgId)));
    this.gBoard = this.add.graphics().setDepth(1);
    this.drawBoard();
    this.buildWall();

    this.ghost = this.add.image(0, 0, 'px').setAlpha(0.45).setVisible(false).setDepth(400);
    this.ghostLabel = txt(this, 0, 0, '', 22, C.gold, true).setDepth(401).setVisible(false);

    this.shardFx = this.add.particles(0, 0, 'shard', {
      emitting: false, lifespan: { min: 260, max: 620 }, speed: { min: 90, max: 340 }, gravityY: 620, rotate: { start: 0, end: 360 }, scale: { start: 1.3, end: 0.2 }, alpha: { start: 1, end: 0.2 }, maxAliveParticles: 260,
    }).setDepth(560);
    this.comboTxt = txt(this, W - 24, 250, '', 34, C.gold, true).setOrigin(1, 0.5).setDepth(905).setAlpha(0);
    // 아래 칸 바탕은 늘 깔아 둔다 (웨이브 사이에 배경이 드러나지 않게)
    this.add.image(0, PANEL_TOP, 'panel_bottom').setOrigin(0, 0).setDepth(799);
    this.bingoG = this.add.graphics().setDepth(4);
    // 밝은 바닥에서도 읽히게 어두운 띠를 깐다
    this.bingoStrip = this.add.image(W / 2, BOARD_TOP - 34, 'strip').setDisplaySize(700, 60).setDepth(3);
    this.bingoTxt = txt(this, W / 2, BOARD_TOP - 34, '', 21, C.gold, true).setDepth(402);
    this.buildHud();
    this.buildPlaceUi();
    this.buildFightUi();

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onPointer(p, false));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.pressArmed = (this.phase === 'place' && !this.mergeBusy) || (this.phase === 'fight' && this.aiming >= 0);
      this.onPointer(p, false);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const armed = this.pressArmed;
      this.pressArmed = false;
      this.onPointer(p, armed);
    });

    this.buildSupport();
    if (this.raid) this.banner('길드 레이드', this.raid === 'real' ? '3웨이브의 보스에게 최대한 큰 피해를!' : '연습 (기록에 더해지지 않아요)', () => this.startPlacement());
    else if (this.endless) this.banner('무한 균열', `최고 기록 ${load().endlessBest}웨이브`, () => this.startPlacement());
    else this.banner(`STAGE ${this.stage.id}`, this.stage.name, () => this.startPlacement());
  }

  // ── 보드/HUD 그리기 ─────────────────────────────────────
  /** 배경·발판·칸·성탑은 움직이지 않으므로 그림 한 장으로 합친다 → 매 프레임 겹쳐 그리지 않아 가볍다 */
  private bakeField(bg: string, keep = ''): string {
    const key = `field_${bg}`;
    if (this.textures.exists(key)) return key;
    for (const k of this.textures.getTextureKeys()) if (k.startsWith('field_') && k !== keep) this.textures.remove(k);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const c = cv.getContext('2d')!;
    const img = (k: string) => this.textures.get(k).getSourceImage() as HTMLCanvasElement;
    c.drawImage(img(bg), 0, 0, W, H);
    const deck = img('deck');
    c.drawImage(deck, (W - deck.width) / 2, BOARD_BOTTOM + 8 - deck.height);
    c.globalAlpha = 0.75;
    for (let col = 0; col < COLS; col++)
      for (let row = 0; row < ROWS; row++) c.drawImage(img('cell'), laneX(col) - (CELL_W - 6) / 2, cellY(row) - (CELL_H - 6) / 2, CELL_W - 6, CELL_H - 6);
    c.globalAlpha = 1;
    const tower = img('tower');
    const ty = WALL_Y + WALL_H - tower.height;
    c.drawImage(tower, 36 - tower.width / 2, ty);
    c.save();
    c.translate(W, 0);
    c.scale(-1, 1);
    c.drawImage(tower, 36 - tower.width / 2, ty);
    c.restore();
    this.textures.addCanvas(key, cv);
    return key;
  }

  /** 무한 균열: 8웨이브마다 다음 풍경을 불러와 서서히 바꾸고, 앞 그림은 메모리에서 지운다 */
  private shiftBg() {
    const id = this.bgId;
    const old = this.fieldImg;
    if (!this.endless || old.texture.key === `field_bg_${id}`) return;
    loadStageBg(this, id);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (!this.textures.exists(`bg_${id}`) || this.fieldImg !== old) return;
      const next = (this.fieldImg = this.add.image(W / 2, H / 2, this.bakeField(`bg_${id}`, old.texture.key)).setAlpha(0));
      this.children.moveAbove(next, old);
      this.tweens.add({
        targets: next, alpha: 1, duration: 1400,
        onComplete: () => {
          const k = old.texture.key;
          old.destroy();
          this.textures.remove(k);
        },
      });
    });
    this.load.start();
  }

  private drawBoard() {
    if (!this.colHl) this.colHl = this.add.image(0, BOARD_TOP - 40, 'col_hl').setOrigin(0.5, 0).setDisplaySize(CELL_W - 4, ROWS * CELL_H + 40).setDepth(3).setVisible(false);
    const hl = this.phase === 'place' && this.hoverCol >= 0;
    this.colHl.setVisible(hl);
    if (hl) this.colHl.setX(laneX(this.hoverCol));
  }

  /** 성벽 (하트가 줄수록 금이 간다) */
  private buildWall() {
    this.wallImg = this.add.image(W / 2, WALL_Y + WALL_H / 2, 'wall').setCrop(78, 0, W - 156, 64).setDisplaySize(W, WALL_H).setDepth(150);
    this.wallCracks = this.add.graphics().setDepth(151);
  }

  private drawWallDamage() {
    const g = this.wallCracks;
    g.clear();
    const lost = 1 - Math.max(0, this.baseHp) / this.stage.baseHp;
    const n = Math.floor(lost * 14);
    const rnd = new Phaser.Math.RandomDataGenerator([`wall${this.stage.id}`]);
    g.lineStyle(3, 0x1a0f0a, 0.85);
    for (let i = 0; i < n; i++) {
      let x = rnd.between(20, W - 20);
      let y = WALL_Y + rnd.between(14, 26);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += rnd.between(-14, 14);
        y += rnd.between(6, 12);
        g.lineTo(x, y);
      }
      g.strokePath();
    }
    this.wallImg.setTint(lost > 0.7 ? 0xd08080 : lost > 0.4 ? 0xe0b0a0 : 0xffffff);
  }

  private buildHud() {
    this.add.image(0, 0, 'hud_band').setOrigin(0, 0).setDepth(900);
    // 하트 뒤 은은한 붉은 빛
    this.add.image(395, 64, 'orb').setTint(0xff3a50).setScale(14, 2.2).setAlpha(0.18).setDepth(901);
    fit(txt(this, 124, 30, this.raid ? (this.raid === 'real' ? '길드 레이드' : '레이드 연습') : this.endless ? '무한 균열' : `${this.stage.id}. ${this.stage.name}`, 20, C.dim), 224).setDepth(901);
    this.hudWave = txt(this, 120, 64, '', 26, C.white, true).setDepth(901);
    this.gBaseBar = this.add.graphics().setDepth(901);
    this.hudBase = txt(this, 395, 28, '', 16, C.dim, true).setDepth(902);
    for (let i = 0; i < HEARTS; i++) this.hearts.push(this.add.image(278 + i * 26, 64, 'heart').setScale(0.85).setDepth(902));
    const pause = button(this, 660, 48, 84, 64, 'II', () => this.togglePause(), C.panelLight, 26);
    pause.root.setDepth(950);
    this.refreshHud();
  }

  private refreshHud() {
    const wn = Math.min(this.waveIdx + 1, this.stage.waves.length);
    this.hudWave.setText(this.endless ? `웨이브 ${wn}` : `웨이브 ${wn}/${this.stage.waves.length}`);
    // 하트 10칸 (반 칸 단위)
    const halves = Math.max(0, Math.ceil((this.baseHp / this.stage.baseHp) * HEARTS * 2));
    this.hearts.forEach((h, i) => {
      const k = halves - i * 2;
      const tex = k >= 2 ? 'heart' : k === 1 ? 'heart_half' : 'heart_empty';
      if (h.texture.key !== tex) {
        h.setTexture(tex);
        // 깨진 하트는 튀어 오르며 흔들림
        this.tweens.add({ targets: h, scale: 1.3, yoyo: true, duration: 120 });
      }
    });
    this.hudBase.setText(`성벽 ${Math.max(0, this.baseHp)} / ${this.stage.baseHp}`);
    if (this.wallCracks) this.drawWallDamage();
  }

  private buildPlaceUi() {
    const c = (this.placeUi = this.add.container(0, 0).setDepth(800));
    this.gTimer = this.add.graphics();
    c.add(this.gTimer);

    // 보관
    c.add(panel(this, 76, 1186, 128, 164, 0x26314c));
    c.add(txt(this, 76, 1124, '보관', 19, C.dim, true));
    this.holdImg = this.add.image(76, 1182, 'px').setVisible(false);
    this.holdTxt = txt(this, 76, 1246, '', 15, C.dim);
    c.add([this.holdImg, this.holdTxt]);
    const hz = this.add.zone(76, 1186, 128, 164).setInteractive({ useHandCursor: true });
    hz.on('pointerup', () => this.doHold());
    c.add(hz);

    // 지금 놓을 용사
    c.add(panel(this, 266, 1186, 232, 164, 0x4a4426, C.gold));
    c.add(txt(this, 266, 1124, '지금 놓을 용사', 19, C.gold, true));
    this.curImg = this.add.image(206, 1188, 'px');
    this.curName = txt(this, 318, 1170, '', 24, C.white, true);
    this.drawsTxt = txt(this, 318, 1208, '', 19, C.gold);
    c.add([this.curImg, this.curName, this.drawsTxt]);
    this.curTrait = txt(this, W / 2, 1091, '', 19, C.accent).setDepth(801);
    c.add(this.curTrait);

    // 다음 순서: 화살표를 따라 1 → 2 → 3 (점성술사가 있으면 5명)
    c.add(panel(this, 550, 1186, 316, 164, 0x26314c));
    c.add(txt(this, 550, 1124, '다음 순서', 19, C.dim, true));
    c.add(txt(this, 388, 1186, '◀', 24, C.gold, true));
    for (let i = 0; i < 5; i++) {
      const img = this.add.image(0, 1186, 'px');
      const no = txt(this, 0, 1152, `${i + 1}`, 15, i ? C.dim : C.gold, true);
      const name = txt(this, 0, 1246, '', 15, i ? C.dim : C.white, true);
      this.nextImgs.push(img);
      this.nextTxts.push([no, name]);
      c.add([img, no, name]);
    }
    this.discardBtn = button(this, 318, 1242, 110, 36, '버리기', () => this.discardCurrent(), 0xb04848, 18);
    c.add(this.discardBtn.root);
    c.setVisible(false);
  }

  private buildFightUi() {
    const c = (this.fightUi = this.add.container(0, 0).setDepth(800));
    this.fightInfo = txt(this, 622, 1112, '', 22, C.white, true);
    c.add(this.fightInfo);
    this.skills.forEach((sk, i) => this.buildSkillSlot(c, sk, i));

    this.aimHint = txt(this, W / 2, HUD_H + 124, '', 28, C.white, true).setDepth(950).setVisible(false);
    // 조준: 원(낙뢰)과 세로 줄(통나무)
    const fill = this.add.image(0, 0, 'glow').setDisplaySize(SKILL_R * 2.6, SKILL_R * 2.6).setTint(SKILLS.bolt.color).setAlpha(0.35);
    const outer = this.add.image(0, 0, 'magic').setDisplaySize(SKILL_R * 2.05, SKILL_R * 2.05).setAlpha(0.95);
    this.aimRing = this.add.container(0, 0, [fill, outer]).setDepth(940).setVisible(false);
    this.tweens.add({ targets: outer, angle: 360, repeat: -1, duration: 9000 });
    this.aimLane = this.add.container(0, 0, [
      this.add.rectangle(0, (HUD_H + WALL_Y) / 2, LOG_W, WALL_Y - HUD_H, SKILLS.log.color, 0.28).setStrokeStyle(4, 0xffe2b0, 0.9),
      this.add.image(0, WALL_Y - 60, 'sk_log').setDisplaySize(80, 80).setAlpha(0.9),
    ]).setDepth(940).setVisible(false);
    this.aimRow = this.add.rectangle(W / 2, 400, W, FIRE_H, SKILLS.firewall.color, 0.32).setStrokeStyle(4, 0xffe2b0, 0.9).setDepth(940).setVisible(false);
    this.refreshSkill();
    this.speedBtn = button(this, 622, 1190, 150, 84, `x${this.speed}`, () => {
      this.speed = this.speed >= 3 ? 1 : this.speed + 1;
      this.registry.set('speed', this.speed);
      this.speedBtn.setText(`x${this.speed}`);
    }, C.panelLight, 30);
    c.add(this.speedBtn.root);
  }

  // ── 스킬 ────────────────────────────────────────────────
  private buildSkillSlot(c: Phaser.GameObjects.Container, sk: SkillRt, i: number) {
    const x = slotX(i);
    const y = SLOT_Y;
    const root = (sk.root = this.add.container(x, y));
    sk.glow = this.add.image(0, -10, 'glow').setTint(sk.def.color).setDisplaySize(230, 230).setAlpha(0);
    const box = panel(this, 0, 0, 156, 172, 0x222c42, sk.def.color, 20);
    sk.icon = this.add.image(0, -18, `sk_${sk.def.id}`).setDisplaySize(108, 108);
    // 덜 찬 만큼 위에서부터 어둡게 덮는다
    sk.cover = this.add.graphics();
    sk.label = txt(this, 0, -18, '', 26, C.white, true);
    root.add([sk.glow, box, sk.icon, sk.cover, sk.label, fit(txt(this, 0, 60, sk.def.name, 17, C.white, true), 144)]);
    const z = this.add.zone(0, 0, 156, 172).setInteractive({ useHandCursor: true });
    let down = false;
    let cancel = false;
    z.on('pointerdown', () => {
      down = true;
      cancel = this.aiming === i;
      // 조준형은 누르는 순간 조준 시작 → 그대로 전장까지 끌어다 놓아도 된다
      if (sk.def.aim !== 'none' && !cancel && sk.charge >= sk.def.need && this.phase === 'fight' && !this.paused) this.setAim(i);
    });
    z.on('pointerout', () => (down = false));
    z.on('pointerup', () => {
      if (!down) return;
      down = false;
      if (this.phase !== 'fight' || this.paused) return;
      if (cancel) return this.setAim(-1);
      if (sk.charge < sk.def.need) return toast(this, `${sk.def.name}: 적을 ${Math.ceil(sk.def.need - sk.charge)}마리 더 처치하면 충전`, 1000, C.dim);
      if (sk.def.aim === 'none') this.castSkill(i);
    });
    root.add(z);
    c.add(root);
  }

  private refreshSkill() {
    this.skills.forEach((sk, i) => {
      const k = Math.min(1, sk.charge / sk.def.need);
      const ready = k >= 1;
      sk.cover.clear();
      if (!ready) sk.cover.fillStyle(0x0c1220, 0.72).fillRoundedRect(-54, -72, 108, Math.max(4, 108 * (1 - k)), 14);
      sk.label.setText(this.aiming === i ? '취소' : ready ? '' : `${Math.floor(k * 100)}%`);
      sk.icon.setAlpha(this.aiming === i ? 0.4 : 1);
      if (ready !== sk.ready) {
        sk.ready = ready;
        this.tweens.killTweensOf([sk.glow, sk.root]);
        sk.root.setScale(1);
        sk.glow.setAlpha(ready ? 0.8 : 0);
        if (ready) {
          this.tweens.add({ targets: sk.glow, alpha: 0.35, yoyo: true, repeat: -1, duration: 520 });
          this.tweens.add({ targets: sk.root, scale: 1.12, yoyo: true, duration: 130 });
        }
      }
    });
  }

  private addCharge(n: number) {
    if (this.phase !== 'fight' && this.phase !== 'place') return;
    let fresh = false;
    for (const sk of this.skills) {
      const was = sk.charge >= sk.def.need;
      sk.charge = Math.min(sk.def.need, sk.charge + n);
      if (!was && sk.charge >= sk.def.need) fresh = true;
    }
    if (fresh) {
      sfx.ready();
      if (!this.skillReadyShown) {
        this.skillReadyShown = true;
        toast(this, '스킬 준비! 아래 버튼을 누르세요', 1000, C.gold);
      }
    }
    this.refreshSkill();
  }

  private setAim(i: number) {
    this.aiming = i;
    this.aimHint.setVisible(i >= 0);
    if (i >= 0) {
      const d = this.skills[i].def;
      const r = d.id === 'meteor' ? METEOR_R : SKILL_R;
      this.aimRing.setScale(r / SKILL_R);
      (this.aimRing.list[0] as Phaser.GameObjects.Image).setTint(d.color);
      const [band, icon] = this.aimLane.list as [Phaser.GameObjects.Rectangle, Phaser.GameObjects.Image];
      band.setScale(laneW(d.id) / LOG_W, 1).setFillStyle(d.color, 0.28);
      icon.setTexture(`sk_${d.id}`).setDisplaySize(80, 80);
      this.aimRow.setFillStyle(d.color, 0.32);
    }
    if (i >= 0) this.aimHint.setText(this.skills[i].def.hint ?? '');
    this.aimRing.setVisible(false);
    this.aimLane.setVisible(false);
    this.aimRow.setVisible(false);
    this.refreshSkill();
  }

  /** 스킬 피해: 적 강도에 비례 → 후반에도 쓸모 있게 */
  skillDamage(def: SkillDef) {
    return def.dmg * this.power * (1 + 0.4 * this.b('skill'));
  }

  /** i번째 스킬 사용. 조준형은 (x, y) 가 필요하다. 쓸 수 없으면 false */
  castSkill(i: number, x = W / 2, y = 500): boolean {
    const sk = this.skills[i];
    if (this.phase !== 'fight' || !sk || sk.charge < sk.def.need) return false;
    const dmg = this.skillDamage(sk.def);
    const live = this.enemies.filter((e) => !e.dead);
    if (!live.length && sk.def.el && sk.def.aim !== 'lane' && sk.def.aim !== 'row') {
      toast(this, '아직 적이 없어요', 1000, C.dim);
      return false;
    }
    switch (sk.def.id) {
      case 'bolt': this.castBolt(x, y, dmg); break;
      case 'chain': this.castChain(live, dmg); break;
      case 'log': this.castLog(Phaser.Math.Clamp(x, LOG_W / 2, W - LOG_W / 2), dmg); break;
      case 'lance': this.castLance(live.reduce((a, b) => (b.def.id === RAID_BOSS || (a.def.id !== RAID_BOSS && b.hp > a.hp) ? b : a)), dmg); break;
      case 'frost': this.castFrost(live, dmg); break;
      case 'heal': this.castHeal(); break;
      case 'meteor': this.castMeteor(x, y, dmg); break;
      case 'cannon': this.castCannon(dmg); break;
      case 'spike': this.castSpike(Phaser.Math.Clamp(x, SPIKE_W / 2, W - SPIKE_W / 2), dmg); break;
      case 'firewall': this.castFirewall(rowY(y), dmg); break;
      case 'beam': this.castBeam(Phaser.Math.Clamp(x, BEAM_W / 2, W - BEAM_W / 2), dmg); break;
      case 'guard': this.castGuard(); break;
    }
    sk.charge = 0;
    this.setAim(-1);
    vibrate(30);
    this.skillName(sk.def);
    const s = load();
    addStat(s, 'skills');
    addMission(s, 'skill');
    return true;
  }

  /** 스킬 이름이 옆에서 미끄러져 들어온다 */
  private skillName(def: SkillDef) {
    const c = this.add.container(-200, 600).setDepth(960);
    c.add([this.add.image(0, 0, `sk_${def.id}`).setDisplaySize(64, 64), txt(this, 44, 0, def.name, 28, def.color, true).setOrigin(0, 0.5)]);
    this.tweens.add({ targets: c, x: 56, duration: 160, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 620, duration: 200, onComplete: () => c.destroy() });
  }

  /** 삐뚤빼뚤한 번개 한 줄기 (두꺼운 빛 + 흰 심) */
  private lightning(x0: number, y0: number, x1: number, y1: number, color: number, w = 16) {
    const g = this.add.graphics().setDepth(650);
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(d / 42));
    const pts = Array.from({ length: n + 1 }, (_, k) => {
      const j = k === 0 || k === n ? 0 : Phaser.Math.Between(-22, 22);
      return [x0 + ((x1 - x0) * k) / n + ((y1 - y0) / (d || 1)) * j, y0 + ((y1 - y0) * k) / n - ((x1 - x0) / (d || 1)) * j];
    });
    for (const [lw, c, a] of [[w, color, 0.35], [w * 0.5, color, 0.9], [w * 0.22, 0xffffff, 1]]) {
      g.lineStyle(lw, c, a).beginPath();
      pts.forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)));
      g.strokePath();
    }
    this.tweens.add({ targets: g, alpha: 0, delay: 150, duration: 240, onComplete: () => g.destroy() });
  }

  private castBolt(x: number, y: number, dmg: number) {
    sfx.skill();
    const stamp = this.add.image(x, y, 'magic').setDisplaySize(SKILL_R * 2, SKILL_R * 2).setTint(0xe4d8ff).setDepth(195);
    this.tweens.add({ targets: stamp, angle: 90, scale: stamp.scale * 1.25, alpha: 0, duration: 620, ease: 'Cubic.out', onComplete: () => stamp.destroy() });
    this.lightning(x + Phaser.Math.Between(-60, 60), HUD_H, x, y, 0x9a78ff, 34);
    this.lightning(x + Phaser.Math.Between(-90, 90), HUD_H, x, y, 0x7f9cff, 18);
    this.flash(x, y, 0xb9a0ff, SKILL_R);
    this.shards(x, y, 0xe4d8ff, 22);
    this.cameras.main.shake(200, 0.01);
    this.cameras.main.flash(90, 180, 200, 255);
    for (const e of this.enemies) {
      if (e.dead || Phaser.Math.Distance.Between(e.x, e.y, x, y) > SKILL_R + e.def.size * 0.3) continue;
      this.hitSkill(e, dmg, 'volt');
      this.flinch(e);
      e.slow = Math.max(e.slow, 1.5);
    }
  }

  private castChain(live: EnemyRt[], dmg: number) {
    sfx.chain();
    const left = [...live];
    let cur = left.splice(left.indexOf(live.reduce((a, b) => (b.y > a.y ? b : a))), 1)[0];
    let [px, py] = [W / 2, WALL_Y];
    for (let k = 0; k < 8 && cur; k++) {
      const t = cur;
      const d = dmg * Math.pow(0.93, k);
      const [fx, fy] = [px, py];
      this.time.delayedCall((k * 55) / this.speed, () => {
        this.lightning(fx, fy, t.x, t.y, 0x3fb4ff, 20);
        this.flash(t.x, t.y, 0x6fd0ff, 46);
        this.shards(t.x, t.y, 0xbfeaff, 5);
        this.hitSkill(t, d, 'volt');
        this.flinch(t);
        t.stun = Math.max(t.stun, 0.35);
      });
      [px, py] = [t.x, t.y];
      let bi = -1;
      let bd = 320;
      left.forEach((e, i) => {
        const dd = Phaser.Math.Distance.Between(e.x, e.y, px, py);
        if (dd < bd) [bi, bd] = [i, dd];
      });
      cur = bi >= 0 ? left.splice(bi, 1)[0] : (undefined as unknown as EnemyRt);
    }
    this.cameras.main.shake(160, 0.005);
  }

  private castLog(x: number, dmg: number) {
    sfx.log();
    const log = this.add.image(x, WALL_Y, 'log').setDisplaySize(LOG_W, 56).setDepth(420);
    const sh = this.add.image(x, WALL_Y + 26, 'glow').setDisplaySize(LOG_W * 1.1, 60).setTint(0x000000).setAlpha(0.35).setDepth(190);
    this.logs.push({ x, y: WALL_Y, dmg, hit: new Set(), img: log, shadow: sh, puff: 0 });
    this.cameras.main.shake(700, 0.003);
  }

  /** 굴러가는 통나무: 닿은 적을 앞으로 밀고 간다 */
  private updateLogs(dt: number) {
    for (const l of this.logs) {
      l.y -= 620 * dt;
      l.puff -= dt;
      l.img.setPosition(l.x, l.y - Math.abs(Math.sin(l.y / 26)) * 7).setFlipY(Math.floor(l.y / 40) % 2 === 0);
      l.shadow.setY(l.y + 26);
      if (l.puff <= 0) {
        l.puff = 0.05;
        this.dust(l.x + Phaser.Math.Between(-LOG_W / 2, LOG_W / 2), l.y + 34, 1);
      }
      for (const e of this.enemies) {
        if (e.dead || l.hit.has(e) || e.def.flying || Math.abs(e.x - l.x) > LOG_W / 2 + e.def.size * 0.25 || e.y < l.y - 40 || e.y > l.y + 60) continue;
        l.hit.add(e);
        this.shards(e.x, e.y, 0xe8b87e, 6);
        this.hitSkill(e, l.dmg, 'force');
        this.flinch(e);
        if (e.def.id === RAID_BOSS) continue;
        // 밀어내기: 보스는 조금만
        e.push = e.def.boss ? 60 : 230;
        e.stun = Math.max(e.stun, e.def.boss ? 0.2 : 0.7);
        e.target = undefined;
        if (e.windup > 0) this.cancelWindup(e);
      }
      if (l.y > SPAWN_Y) continue;
      l.shadow.destroy();
      this.shards(l.x, l.y, 0xa86a38, 16);
      this.tweens.add({ targets: l.img, alpha: 0, scaleY: l.img.scaleY * 1.4, duration: 180, onComplete: () => l.img.destroy() });
    }
    this.logs = this.logs.filter((l) => l.y > SPAWN_Y);
  }

  /** 성벽을 치려던 적이 밀려나면 준비 자세를 푼다 */
  private cancelWindup(e: EnemyRt) {
    e.windup = 0;
    this.tweens.killTweensOf(e.body);
    e.body.setAngle(0);
  }

  private castLance(t: EnemyRt, dmg: number) {
    sfx.lance();
    const mark = this.add.image(t.x, t.y, 'magic').setDisplaySize(150, 150).setTint(0xffe07a).setDepth(640);
    const spear = this.add.image(t.x, t.y - 760, 'lance').setOrigin(0.5, 1).setDepth(655).setScale(1.25);
    const tail = this.add.image(t.x, t.y - 760, 'glow').setTint(0xffe07a).setDisplaySize(70, 460).setOrigin(0.5, 1).setDepth(654).setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: mark, angle: 120, scale: mark.scale * 0.6, duration: 230 });
    this.tweens.add({
      targets: [spear, tail], y: () => t.y + 24, duration: 230, ease: 'Quad.in',
      onComplete: () => {
        const [x, y] = [t.x, t.y];
        mark.destroy();
        this.flash(x, y, 0xffe07a, 130);
        this.shards(x, y, 0xffe9a8, 26);
        this.cameras.main.shake(220, 0.012);
        sfx.boom();
        this.hitSkill(t, dmg, 'light', true);
        this.flinch(t);
        this.tweens.add({ targets: [spear, tail], alpha: 0, delay: 180, duration: 260, onComplete: () => (spear.destroy(), tail.destroy()) });
      },
    });
  }

  private castFrost(live: EnemyRt[], dmg: number) {
    sfx.frost();
    const veil = this.add.rectangle(W / 2, H / 2, W, H, 0xa8ecff, 0.4).setDepth(630);
    this.tweens.add({ targets: veil, alpha: 0, duration: 700, onComplete: () => veil.destroy() });
    const wave = this.add.image(W / 2, WALL_Y, 'ring').setTint(0xd8f8ff).setDisplaySize(200, 120).setDepth(631);
    this.tweens.add({ targets: wave, scale: 14, alpha: 0, duration: 620, ease: 'Cubic.out', onComplete: () => wave.destroy() });
    for (const e of live) {
      e.stun = Math.max(e.stun, e.def.boss ? 1 : 2);
      e.slow = Math.max(e.slow, 4);
      this.hitSkill(e, dmg, 'ice');
      const sz = e.def.size * 0.95;
      const ice = this.add.image(0, e.def.size * 0.12, 'ice').setDisplaySize(sz, sz).setAlpha(0.88);
      const base = ice.scale;
      e.view.add(ice.setScale(base * 0.2));
      this.tweens.add({ targets: ice, scale: base, duration: 160, ease: 'Back.out' });
      this.tweens.add({ targets: ice, alpha: 0, delay: e.def.boss ? 900 : 1900, duration: 200, onComplete: () => ice.destroy() });
    }
    this.shards(W / 2, 450, 0xd8f8ff, 40, 380);
  }

  private castHeal() {
    sfx.bless();
    for (const u of this.units) {
      if (u.dead) continue;
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.4);
      this.drawUnitBar(u);
      const beam = this.add.image(u.view.x, u.view.y + 44, 'glow').setOrigin(0.5, 0.85).setTint(0x86e89a).setDisplaySize(90, 230).setDepth(470).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: beam, alpha: 0, scaleY: beam.scaleY * 1.3, duration: 620, onComplete: () => beam.destroy() });
      this.floatText(u.view.x, u.view.y - 46, `+${Math.round(u.maxHp * 0.4)}`, C.good, 20);
    }
    this.shards(W / 2, (BOARD_TOP + BOARD_BOTTOM) / 2, 0xb8ffc8, 30, 300);
  }

  /** 스킬 피해. 속성이 약점과 맞으면 1.5배 */
  private hitSkill(e: EnemyRt, dmg: number, el: Element, big = false) {
    if (e.dead) return;
    const weak = e.def.weak === el;
    if (weak && Math.random() < 0.5) this.floatText(e.x, e.y - e.def.size * 0.6, '약점!', ELEMENTS[el].color, 20);
    this.damageEnemy(e, dmg * (weak ? WEAK_MUL : 1), false, big || weak);
  }

  /** 그림 파일이 오기 전에는 코드로 그린 그림을 쓴다 */
  private fxKey(id: string, fallback: string) {
    return this.textures.exists(texKey(`fx_${id}`)) ? texKey(`fx_${id}`) : fallback;
  }

  private castMeteor(x: number, y: number, dmg: number) {
    sfx.log();
    const mark = this.add.image(x, y, 'magic').setDisplaySize(METEOR_R * 2, METEOR_R * 2).setTint(0xff7a4a).setDepth(195).setAlpha(0.8);
    this.tweens.add({ targets: mark, angle: 60, duration: 620 });
    const rock = this.add.image(x + 40, y - 820, this.fxKey('meteor', 'meteor')).setOrigin(0.5, 0.8).setDisplaySize(190, 285).setDepth(655);
    this.tweens.add({
      targets: rock, x, y, duration: 560, ease: 'Quad.in',
      onComplete: () => {
        rock.destroy();
        this.tweens.add({ targets: mark, alpha: 0, duration: 400, onComplete: () => mark.destroy() });
        sfx.boom();
        this.flash(x, y, 0xff8a3a, METEOR_R);
        this.flash(x, y, 0xffe0a0, METEOR_R * 0.6);
        this.shards(x, y, 0xff9a5a, 30);
        this.dust(x, y, 14);
        this.cameras.main.shake(300, 0.014);
        for (const e of this.enemies) {
          if (e.dead || Phaser.Math.Distance.Between(e.x, e.y, x, y) > METEOR_R + e.def.size * 0.3) continue;
          this.hitSkill(e, dmg, 'fire');
          this.flinch(e);
          e.burn = 3;
          e.burnDps = Math.max(e.burnDps, dmg * 0.25);
        }
      },
    });
  }

  private castCannon(dmg: number) {
    const R = 95;
    for (let k = 0; k < 6; k++)
      this.time.delayedCall((k * 150) / this.speed, () => {
        // 쏘는 순간 가장 많이 모인 곳 (이미 노린 곳은 적이 죽어 줄어든다)
        const live = this.enemies.filter((e) => !e.dead);
        if (!live.length || this.phase !== 'fight') return;
        const crowd = (e: EnemyRt) => live.filter((o) => Phaser.Math.Distance.Between(o.x, o.y, e.x, e.y) < R).length + (e.def.boss ? 4 : 0) + Math.random() * 2;
        const t = live.map((e) => ({ e, n: crowd(e) })).reduce((a, b) => (b.n > a.n ? b : a)).e;
        const fx = k % 2 ? W - 36 : 36;
        const [tx, ty] = [t.x, t.y];
        sfx.log();
        this.flash(fx, WALL_Y - 150, 0xffc070, 50);
        const ball = this.add.image(fx, WALL_Y - 150, 'orb').setTint(0x2a2f3c).setScale(2.1).setDepth(650);
        this.tweens.add({ targets: ball, x: tx, duration: 380 });
        this.tweens.add({
          targets: ball, y: { value: ty, ease: 'Back.in' }, duration: 380,
          onComplete: () => {
            ball.destroy();
            sfx.boom();
            this.flash(tx, ty, 0xffb060, R);
            this.shards(tx, ty, 0xd8c0a0, 10);
            this.cameras.main.shake(120, 0.006);
            for (const e of this.enemies) if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, tx, ty) < R + e.def.size * 0.3) this.hitSkill(e, dmg, 'force');
          },
        });
      });
  }

  private castSpike(x: number, dmg: number) {
    sfx.frost();
    const key = this.fxKey('spike', 'ice');
    // 성벽 쪽에서 위로 차례로 솟는다
    for (let y = BOARD_TOP - 40, k = 0; y > SPAWN_Y; y -= 74, k++)
      this.time.delayedCall((k * 45) / this.speed, () => {
        for (const dx of [-44, 44]) {
          const ice = this.add.image(x + dx + Phaser.Math.Between(-10, 10), y + 34, key).setOrigin(0.5, 1).setDepth(200 + y / 10);
          ice.setDisplaySize(92, 104);
          const sy = ice.scaleY;
          ice.scaleY = 0.05;
          this.tweens.add({ targets: ice, scaleY: sy, duration: 110, ease: 'Back.out' });
          this.tweens.add({ targets: ice, alpha: 0, delay: 620, duration: 220, onComplete: () => ice.destroy() });
        }
      });
    this.cameras.main.shake(320, 0.005);
    for (const e of this.enemies) {
      if (e.dead || Math.abs(e.x - x) > SPIKE_W / 2 + e.def.size * 0.25) continue;
      this.hitSkill(e, dmg, 'ice');
      this.flinch(e);
      e.slow = Math.max(e.slow, 4);
      e.stun = Math.max(e.stun, 0.3);
    }
  }

  private castFirewall(y: number, dmg: number) {
    sfx.skill();
    const view = this.add.container(0, y).setDepth(205 + y / 10);
    view.add(this.add.image(W / 2, 8, 'glow').setDisplaySize(W * 1.3, FIRE_H * 2).setTint(0xff7a2a).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD));
    const key = this.fxKey('fire', 'flame');
    for (let i = 0; i < 9; i++) {
      const f = this.add.image(40 + i * 80, 36, key).setOrigin(0.5, 1).setDisplaySize(92, 104);
      view.add(f);
      this.tweens.add({ targets: f, scaleY: f.scaleY * 1.18, scaleX: f.scaleX * 0.92, yoyo: true, repeat: -1, duration: 150 + (i % 3) * 40 });
    }
    view.setAlpha(0);
    this.tweens.add({ targets: view, alpha: 1, duration: 150 });
    this.fires.push({ y, t: 5, tick: 0, dmg, view });
  }

  private updateFires(dt: number) {
    for (const f of this.fires) {
      f.t -= dt;
      if ((f.tick -= dt) <= 0) {
        f.tick = 0.5;
        for (const e of this.enemies) if (!e.dead && Math.abs(e.y - f.y) < FIRE_H / 2 + e.def.size * 0.25) this.hitSkill(e, f.dmg, 'fire');
      }
      if (f.t <= 0) this.tweens.add({ targets: f.view, alpha: 0, duration: 220, onComplete: () => f.view.destroy() });
    }
    this.fires = this.fires.filter((f) => f.t > 0);
  }

  private castBeam(x: number, dmg: number) {
    for (let k = 0; k < 4; k++)
      this.time.delayedCall((k * 190) / this.speed, () => {
        if (this.phase !== 'fight') return;
        sfx.lance();
        const beam = this.add.rectangle(x, (HUD_H + BOARD_TOP) / 2, BEAM_W, BOARD_TOP - HUD_H, 0xffe9a0, 0.6).setDepth(640).setBlendMode(Phaser.BlendModes.ADD);
        const core = this.add.rectangle(x, (HUD_H + BOARD_TOP) / 2, BEAM_W * 0.4, BOARD_TOP - HUD_H, 0xffffff, 0.8).setDepth(641).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: [beam, core], scaleX: 0.1, alpha: 0, duration: 260, onComplete: () => (beam.destroy(), core.destroy()) });
        this.cameras.main.shake(120, 0.006);
        for (const e of this.enemies) if (!e.dead && Math.abs(e.x - x) < BEAM_W / 2 + e.def.size * 0.25) this.hitSkill(e, dmg, 'light');
      });
  }

  private castGuard() {
    sfx.bless();
    this.endGuard();
    this.guardT = 6;
    this.guardFx = this.add.image(W / 2, (BOARD_TOP + WALL_Y + WALL_H) / 2, 'glow').setDisplaySize(W * 1.3, WALL_Y + WALL_H - BOARD_TOP + 220).setTint(0x8fb4ff).setDepth(460).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: this.guardFx, alpha: 0.3, yoyo: true, repeat: -1, duration: 420 });
    for (const u of this.units) if (!u.dead) this.flash(u.view.x, u.view.y, 0x8fb4ff, 50);
  }

  private endGuard() {
    this.guardT = 0;
    this.guardFx?.destroy();
    this.guardFx = undefined;
  }

  private setSprite(img: Phaser.GameObjects.Image, id: string | null, size: number) {
    if (!id) return img.setVisible(false);
    return img.setTexture(texKey(id)).setDisplaySize(size, size).setVisible(true).clearTint();
  }

  private hasOnBoard(defId: string) {
    return this.units.some((u) => u.defId === defId && !u.dead);
  }

  private startPlacement() {
    const wave = this.stage.waves[this.waveIdx];
    this.phase = 'place';
    this.drawsLeft = wave.draw + this.b('draw');
    this.placeTimeMax = this.stage.placeTime + (this.hasOnBoard('oracle') ? 4 : 0);
    this.placeTimer = this.placeTimeMax;
    this.holdUsed = false;
    if (this.pendingWild > 0) {
      // 축복 [균열 조각]: 이번 첫 용사는 조커
      this.pendingWild--;
      this.current = 'riftchild';
    } else this.current = this.bag.next();
    this.spawnQueue = this.makePlan();
    this.showWavePreview();
    this.placeUi.setVisible(true);
    this.fightUi.setVisible(false);
    this.refreshHud();
    this.refreshPlaceUi();
    if (this.tutorial && this.waveIdx === 0 && this.stage.id === 1) this.showDropTip();
    else toast(this, `용사 ${this.drawsLeft}명을 원하는 줄에 놓으세요`, 500, C.gold);
  }

  /** 첫 판 안내: 열을 터치하면 떨어진다 */
  private showDropTip() {
    const x = laneX(2);
    const c = (this.tipDrop = this.add.container(0, 0).setDepth(960));
    const box = panel(this, W / 2, BOARD_TOP - 54, 560, 88, 0x26314c, C.gold);
    c.add(box);
    c.add(txt(this, W / 2, BOARD_TOP - 70, '세로 열을 터치하면 용사가 떨어져요', 24, C.gold, true));
    c.add(txt(this, W / 2, BOARD_TOP - 36, '먼저 놓은 용사는 뒤, 나중 용사는 앞에 쌓여요', 18, C.white));
    const arrow = txt(this, x, BOARD_TOP + 20, '▼', 54, C.gold, true);
    c.add(arrow);
    this.tweens.add({ targets: arrow, y: BOARD_TOP + 50, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.inOut' });
  }

  /** 첫 합체 기회 안내 */
  private maybeMergeTip() {
    if (!this.tutorial || this.tipMergeShown || !this.current) return;
    const cols = this.board.validColumns(this.current).filter((c) => this.board.preview(c, this.current!).kind === 'merge');
    if (!cols.length) return;
    this.tipMergeShown = true;
    const x = laneX(cols[0]);
    const top = this.board.top(cols[0])!;
    const y = cellY(this.board.rowOf(top)?.row ?? 0);
    this.tipDrop?.destroy();
    // 용사를 놓거나 전투가 시작되면 사라진다
    const c = (this.tipDrop = this.add.container(0, 0).setDepth(960));
    c.add(panel(this, W / 2, BOARD_TOP - 54, 600, 88, 0x26314c, C.gold));
    c.add(txt(this, W / 2, BOARD_TOP - 70, '같은 용사 위에 떨어뜨리면 합체!', 24, C.gold, true));
    c.add(txt(this, W / 2, BOARD_TOP - 36, '같은 성급끼리 합체 → 별이 붙고 훨씬 강해져요', 18, C.white));
    const arrow = txt(this, x, y - 80, '▼', 54, C.gold, true);
    c.add(arrow);
    this.tweens.add({ targets: arrow, y: y - 56, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.inOut' });
    this.time.delayedCall(4500, () => c.active && c.destroy());
  }

  private refreshPlaceUi() {
    this.setSprite(this.curImg, this.current, 84);
    this.supportBtn?.setVisible(this.phase === 'place' && this.supportReady());
    if (this.current) {
      const d = UNITS[this.current];
      fit(this.curName.setText(d.name).setColor(hex(d.rarity === 'common' ? C.white : RARITY_COLOR[d.rarity])), 120);
      fit(this.curTrait.setText(d.trait), W - 30);
    }
    this.drawsTxt.setText(this.holdingSupport ? '지원군 (무료)' : `남은 배치 ${this.drawsLeft}`);
    fit(this.drawsTxt, 120);
    const n = this.hasOnBoard('oracle') ? 5 : 3;
    const step = n === 5 ? 59 : 96;
    const peek = this.bag.peek(n);
    this.nextImgs.forEach((img, i) => {
      const [no, name] = this.nextTxts[i];
      no.setVisible(i < n);
      name.setVisible(i < n);
      if (i >= n) return img.setVisible(false);
      const x = 550 - ((n - 1) * step) / 2 + i * step;
      this.setSprite(img, peek[i], n === 5 ? 54 : i === 0 ? 76 : 64).setAlpha(i === 0 ? 1 : 0.8).setX(x);
      no.setX(x - (n === 5 ? 18 : 34));
      fit(name.setText(UNITS[peek[i]].name).setX(x), step - 6);
    });
    this.setSprite(this.holdImg, this.hold, 80);
    fit(this.holdTxt.setText(this.hold ? (this.holdUsed ? '다음 번에' : '눌러서 교체') : '눌러서 보관'), 116);
    if (this.hold) this.holdImg.setAlpha(this.holdUsed ? 0.4 : 1);
    this.updateBingo();
    const stuck = !!this.current && this.board.validColumns(this.current).length === 0;
    this.discardBtn.root.setVisible(stuck);
    if (stuck) fit(this.curTrait.setText('판이 가득! 열을 누르면 맨 앞 용사가 흡수해 강해져요').setColor(hex(C.good)), W - 30);
    else this.curTrait.setColor(hex(C.white));
    this.updateGhost();
    this.maybeMergeTip();
  }

  /** 지원군 부르기 버튼 (판 오른쪽 위) */
  private buildSupport() {
    const sp = this.support;
    if (!sp) return;
    const c = (this.supportBtn = this.add.container(SUP.x, SUP.y).setDepth(820).setVisible(false));
    const glow = this.add.image(0, 0, 'orb').setTint(C.good).setScale(8).setAlpha(0.45);
    this.tweens.add({ targets: glow, alpha: 0.15, yoyo: true, repeat: -1, duration: 600 });
    c.add([glow, panel(this, 0, 0, SUP.w, SUP.h, 0x2f5f48, C.good), this.add.image(0, -14, texKey(sp.id)).setDisplaySize(72, 72)]);
    c.add(txt(this, 0, 40, '지원군', 17, C.good, true));
    const z = this.add.zone(0, 0, SUP.w, SUP.h).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => this.callSupport());
    c.add(z);
  }

  private supportReady() {
    return !!this.support && !this.supportUsed && !this.holdingSupport;
  }

  /** 지원군을 손에 든다 (배치 횟수를 쓰지 않음) */
  callSupport() {
    if (this.paused || this.phase !== 'place' || !this.current || this.mergeBusy || !this.supportReady()) return;
    this.pressArmed = false; // 버튼을 누른 손가락을 떼는 것이 그대로 배치로 이어지지 않게
    this.stash = this.current;
    this.current = this.support!.id;
    this.holdingSupport = true;
    sfx.ready();
    toast(this, `${supportName(this.support!)} 합류! 놓을 열을 누르세요`, 520, C.good);
    this.refreshPlaceUi();
  }

  private onPointer(p: Phaser.Input.Pointer, released: boolean) {
    if (this.paused) return;
    const onSupport = !!this.supportBtn?.visible && Math.abs(p.worldX - SUP.x) < SUP.w / 2 && Math.abs(p.worldY - SUP.y) < SUP.h / 2;
    const inField = p.worldY > HUD_H && p.worldY < PANEL_TOP && !onSupport;
    if (this.phase === 'fight' && this.aiming >= 0) {
      const { aim, id } = this.skills[this.aiming].def;
      const half = laneW(id) / 2;
      this.aimRing.setPosition(p.worldX, p.worldY).setVisible(inField && aim === 'point');
      this.aimLane.setX(Phaser.Math.Clamp(p.worldX, half, W - half)).setVisible(inField && aim === 'lane');
      this.aimRow.setY(rowY(p.worldY)).setVisible(inField && aim === 'row');
      if (released && inField) this.castSkill(this.aiming, p.worldX, p.worldY);
      return;
    }
    if (this.phase !== 'place') return;
    const col = inField ? colAt(p.worldX) : -1;
    if (col !== this.hoverCol) {
      this.hoverCol = col;
      this.drawBoard();
      this.updateGhost();
    }
    if (released && col >= 0) {
      this.playerDrops++;
      this.dropAt(col);
    }
  }

  /** 여기에 놓으면 새 빙고 줄이 생기나 */
  private completesBingo(col: number, id: string): boolean {
    const c = this.board.columns[col];
    const now = this.board.bingos().length;
    c.push({ defId: id, star: 1 } as UnitRt);
    const then = this.board.bingos().length;
    c.pop();
    return then > now;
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
      const t = this.board.top(this.hoverCol);
      const maxed = !!t && t.fed >= FEED_MAX;
      this.ghostLabel.setText(maxed ? '흡수: 체력 회복' : '흡수: 맨 앞 용사 강화').setPosition(Phaser.Math.Clamp(x, 140, W - 140), BOARD_TOP - 70).setColor(hex(maxed ? C.dim : C.good)).setVisible(true);
      return;
    }
    this.setSprite(this.ghost, this.current, UNIT_SIZE).setAlpha(0.45).setPosition(x, cellY(r.row));
    if (r.kind === 'place' && this.completesBingo(this.hoverCol, this.current)) {
      this.ghostLabel.setText('빙고!').setPosition(x, cellY(r.row) - 58).setColor(hex(C.gold)).setVisible(true);
      return;
    }
    const top = this.board.top(this.hoverCol);
    const wild = r.kind === 'merge' && top!.defId !== this.current;
    this.ghostLabel
      .setText(`${wild ? '조커 합체' : '합체'}! ${starName((top?.star ?? 1) + 1)}`)
      .setPosition(x, cellY(r.row) - 62)
      .setColor(hex(wild ? RARITY_COLOR.legend : C.gold))
      .setVisible(r.kind === 'merge');
  }

  /** 실제 낙하. 성공하면 true */
  private dropUnit(col: number, id: string, sp?: Support): boolean {
    const res = this.board.drop(
      col, id, () => this.makeUnit(id, col, sp),
      (u) => {
        // 지원군과 합체하면 더 높은 레벨을 이어받는다
        if (sp && u.defId === sp.id) (u.lv = Math.max(u.lv, sp.lv)), (u.aw = Math.max(u.aw, sp.aw));
        this.onMerge(u);
      },
      (gone, into) => {
        if (gone.defId === into.defId) (into.lv = Math.max(into.lv, gone.lv)), (into.aw = Math.max(into.aw, gone.aw));
        this.onAbsorb(gone, into);
      },
    );
    if (res.kind === 'blocked') return false;
    if (res.kind === 'place') this.animateDrop(this.board.at(col, res.row)!);
    return true;
  }

  private dropAt(col: number, instant = false) {
    const id = this.current;
    if (!id || this.mergeBusy) return;
    this.mergeSeq = 0;
    const top = this.board.top(col);
    if (!instant && top && this.board.preview(col, id).kind === 'merge') {
      // 합체: 떨어지는 용사가 앞 용사에 부딪히는 모습을 보여 주고, 연출이 끝날 때까지 잠시 멈춘다
      this.mergeBusy = true;
      this.hoverCol = -1;
      this.drawBoard();
      this.updateGhost();
      const fall = this.add.image(laneX(col), BOARD_TOP - 150, texKey(id)).setDisplaySize(UNIT_SIZE, UNIT_SIZE).setDepth(450);
      this.tweens.add({
        targets: fall, y: top.view.y - 18, duration: 240, ease: 'Quad.in',
        onComplete: () => {
          this.tweens.add({ targets: fall, scale: fall.scale * 0.2, alpha: 0, duration: 140, onComplete: () => fall.destroy() });
          this.placeDrop(col, id);
          const hold = 380 + this.mergeSeq * 380;
          this.time.delayedCall(hold, () => {
            this.mergeBusy = false;
            if (this.phase === 'place') this.afterPlaced();
          });
        },
      });
      return;
    }
    this.placeDrop(col, id);
  }

  /** 실제 배치 (+ 가득 찬 열 흡수, 쌍둥이). 합체 연출 경로에서는 afterPlaced 를 나중에 부른다 */
  private placeDrop(col: number, id: string) {
    const deferred = this.mergeBusy;
    const sp = this.holdingSupport ? this.support : undefined;
    if (!this.dropUnit(col, id, sp)) {
      // 가득 찬 열: 버리지 않고 맨 앞 용사가 흡수해서 강해진다
      if (!this.feed(col, id)) {
        this.cameras.main.shake(120, 0.004);
        return;
      }
      this.tipDrop?.destroy();
      this.tipDrop = undefined;
      if (!deferred) this.afterPlaced();
      return;
    }
    this.tipDrop?.destroy();
    this.tipDrop = undefined;
    // 쌍둥이 검사: 옆 열에도 한 명 더
    if (id === 'twin') {
      const side = [col + 1, col - 1].find((c) => c >= 0 && c < COLS && this.board.preview(c, 'twin').kind !== 'blocked');
      if (side !== undefined) {
        this.time.delayedCall(120, () => this.dropUnit(side, 'twin', sp));
        toast(this, '쌍둥이 합류!', BOARD_TOP - 80, RARITY_COLOR.epic);
      }
    }
    if (!deferred) this.afterPlaced();
  }

  private afterPlaced() {
    if (this.holdingSupport) {
      // 지원군: 배치 횟수를 쓰지 않고 원래 들고 있던 용사로 돌아간다
      this.holdingSupport = false;
      this.supportUsed = true;
      useSupport(load(), this.support!.code);
      this.current = this.stash;
      this.stash = null;
      return this.refreshPlaceUi();
    }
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
    if (this.phase !== 'place' || !this.current || this.mergeBusy) return;
    if (this.holdingSupport) return toast(this, '지원군은 바로 배치해 주세요', 1000, C.bad);
    if (this.holdUsed) return toast(this, '한 번에 한 번만 보관할 수 있어요', 1000, C.bad);
    const prev = this.hold;
    this.hold = this.current;
    this.current = prev ?? this.bag.next();
    this.holdUsed = true;
    this.refreshPlaceUi();
  }

  private autoPlaceRest() {
    if (this.mergeBusy) return;
    while (this.phase === 'place' && this.current) {
      const cols = this.board.validColumns(this.current);
      if (cols.length) this.dropAt(Phaser.Utils.Array.GetRandom(cols), true);
      else this.dropAt(this.bestFeedCol(), true);
    }
  }

  /** 흡수시킬 열: 훈련이 덜 된 맨 앞 용사 우선 */
  private bestFeedCol(): number {
    let best = 0;
    let bestFed = Infinity;
    for (let c = 0; c < COLS; c++) {
      const t = this.board.top(c);
      if (t && t.fed < bestFed) {
        best = c;
        bestFed = t.fed;
      }
    }
    return best;
  }

  /** 빙고 줄을 다시 세고, 새로 완성된 줄은 번쩍이며 알린다. 배치 단계와 전투 시작 때만 부른다 */
  private updateBingo() {
    const lines = this.board.bingos();
    const keys = new Map(lines.map((l) => [l.join('|'), l]));
    const fresh = [...keys].filter(([k]) => !this.bingoKeys.has(k)).map(([, l]) => l);
    const before = this.bingo;
    this.bingoKeys = new Set(keys.keys());
    this.bingo = lines.length;
    const g = this.bingoG.clear();
    for (const l of lines) {
      const [a, b] = [l[0], l[l.length - 1]];
      const pts: [number, number, number, number] = [laneX(a[0]), cellY(a[1]), laneX(b[0]), cellY(b[1])];
      g.lineStyle(16, 0xffd65a, 0.22).lineBetween(...pts);
      g.lineStyle(5, 0xffe9a0, 0.75).lineBetween(...pts);
      for (const [c, r] of l) g.lineStyle(3, 0xffd65a, 0.8).strokeRoundedRect(laneX(c) - CELL_W / 2 + 4, cellY(r) - CELL_H / 2 + 4, CELL_W - 8, CELL_H - 8, 12);
    }
    const n = this.bingo;
    const next = n < 3 ? '3줄: 공격속도 +20%' : n < BINGO_MAX ? '5줄: 스킬 모두 충전' : '';
    this.bingoTxt.setText(n ? `빙고 ${n}줄 · 공격 +${Math.round((bingoAtk(n) - 1) * 100)}%${n >= 3 ? ' · 공격속도 +20%' : ''}${next ? `   (${next})` : ''}` : '가로·세로·대각선 한 줄을 채우면 빙고!').setColor(hex(n ? C.gold : C.dim));
    fit(this.bingoTxt, 600);
    this.bingoStrip.setVisible(!!n || this.phase === 'place');
    this.bingoTxt.setVisible(!!n || this.phase === 'place');
    if (!fresh.length || n <= before) return;
    sfx.bingo();
    vibrate(40);
    for (const l of fresh)
      l.forEach(([c, r], i) => this.time.delayedCall(i * 60, () => {
        this.flash(laneX(c), cellY(r), 0xffd65a, 62);
        const u = this.board.at(c, r);
        if (u?.view.active) this.tweens.add({ targets: u.view, y: cellY(r) - 14, yoyo: true, duration: 110, ease: 'Quad.out', onComplete: () => u.view.active && u.view.setY(cellY(this.board.rowOf(u)?.row ?? r)) });
      }));
    const label = txt(this, W / 2, BOARD_TOP + 130, `빙고 ${n}줄!`, 54, C.gold, true).setDepth(720).setScale(0.3);
    this.tweens.add({ targets: label, scale: 1, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: label, y: label.y - 60, alpha: 0, delay: 620, duration: 320, onComplete: () => label.destroy() });
    if (n >= BINGO_MAX && before < BINGO_MAX) {
      for (const sk of this.skills) sk.charge = sk.def.need;
      this.refreshSkill();
      toast(this, '빙고 5줄! 스킬 모두 충전', 470, C.gold);
    }
  }

  private endPlacement() {
    this.phase = 'intro';
    this.updateBingo();
    this.hoverCol = -1;
    this.drawBoard();
    this.updateGhost();
    this.placeUi.setVisible(false);
    this.fightUi.setVisible(true);
    this.wavePreview?.destroy();
    this.fightInfo.setText(`남은 적 ${this.spawnQueue.length}`);
    this.supportBtn?.setVisible(false);
    const n = this.waveIdx + 1;
    const last = n === this.stage.waves.length;
    this.time.delayedCall(350, () =>
      this.banner(last ? 'FINAL WAVE' : `WAVE ${n}`, last ? '마지막 웨이브!' : '', () => this.startFight()),
    );
  }

  private makeUnit(defId: string, col: number, sp?: Support): UnitRt {
    const def = UNITS[defId];
    const save = load();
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
    if (sp) view.add(txt(this, 0, 56, sp.name, 16, C.good, true));
    const u: UnitRt = {
      uid: ++this.uidSeq, defId, def, lv: sp?.lv ?? save.levels[defId] ?? 1, aw: sp?.aw ?? awakenOf(save, defId), support: !!sp, star: 1, hp: 0, maxHp: 0, atk: 0, cd: 0, dead: false,
      buffAtk: 1, buffSpd: 1, res: 0, fed: 0, view, img, bar, starTxt,
    };
    this.applyStats(u, true);
    this.units.push(u);
    return u;
  }

  private applyStats(u: UnitRt, full: boolean) {
    const m = starMul(u.star) * levelMul(u.lv) * awakenMul(u.aw);
    const ratio = u.maxHp > 0 ? u.hp / u.maxHp : 1;
    u.maxHp = Math.round(u.def.hp * m * (1 + 0.2 * this.b('hp')) * Math.pow(1 + FEED_HP, u.fed));
    u.atk = u.def.atk * m * Math.pow(1 + FEED_ATK, u.fed);
    u.hp = full ? u.maxHp : Math.max(1, Math.round(u.maxHp * ratio));
    u.starTxt.setText(starMarks(u.star) + (u.fed ? ` +${u.fed}` : '')).setColor(hex(u.star >= 4 ? 0xff7ad9 : C.gold));
    // 공격 자세(넓은 캔버스)인 채로 크기를 재면 몸이 작아진다 → 기본 그림으로 되돌린 뒤 맞춘다
    u.img.setData('pose', ((u.img.getData('pose') as number) ?? 0) + 1).setTexture(texKey(u.def.id));
    u.img.setDisplaySize(UNIT_SIZE + (u.star - 1) * 7, UNIT_SIZE + (u.star - 1) * 7);
    this.drawUnitBar(u);
  }

  private onMerge(u: UnitRt) {
    if (this.b('merge')) u.res += this.b('merge');
    this.applyStats(u, true);
    addStat(load(), 'merges');
    if (u.star === 4) addStat(load(), 'star4');
    addMission(load(), 'merge');
    const star = u.star;
    this.time.delayedCall(this.mergeSeq++ * 380, () => this.mergeFx(u, star));
  }

  /** 합체 연출: 하얗게 번쩍 → 크게 부풀었다 돌아옴 + 금빛 마법진 고리 + 불꽃 + 별 표시 */
  private mergeFx(u: UnitRt, star: number) {
    if (!u.view.active) return;
    const max = star >= 4;
    const col = max ? 0xff7ad9 : C.gold;
    const { x, y } = u.view;
    sfx.merge(star);
    u.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(130, () => u.img.active && u.img.setTintMode(Phaser.TintModes.MULTIPLY).clearTint());
    this.tweens.add({ targets: u.view, scale: 1.45, duration: 170, ease: 'Back.out', yoyo: true, hold: 60 });
    const ring = this.add.image(x, y, 'magic').setDisplaySize(70, 70).setTint(col).setDepth(460).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: ring, scale: ring.scale * 3, angle: 120, alpha: 0, duration: 560, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    this.flash(x, y, col, 110);
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      const sp = this.add.image(x, y, 'orb').setTint(col).setScale(0.9).setDepth(461).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: sp, x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90, scale: 0.1, alpha: 0, duration: 480, ease: 'Quad.out', onComplete: () => sp.destroy() });
    }
    const label = txt(this, x, y - 40, max ? `${u.def.name} ${starName(star)} 완성!!` : `${starMarks(star)} ${u.def.name}!`, max ? 30 : 24, col, true).setDepth(700).setScale(0.3);
    this.tweens.add({ targets: label, scale: 1, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: label, y: y - 100, alpha: 0, delay: 520, duration: 420, onComplete: () => label.destroy() });
    this.cameras.main.shake(120, star >= 3 ? 0.008 : 0.004);
    vibrate(star >= 3 ? 40 : 20);
    if (max) this.cameras.main.flash(250, 255, 180, 240);
  }

  /** 가득 찬 열의 맨 앞 용사가 새 용사를 흡수 (공격력·체력 강화, 최대 FEED_MAX회) */
  private feed(col: number, id: string): boolean {
    const u = this.board.top(col);
    if (!u) return false;
    const grew = u.fed < FEED_MAX;
    if (grew) u.fed++;
    this.applyStats(u, true);
    // 떨어지는 용사가 빨려 들어가는 연출
    const ghost = this.add.image(laneX(col), BOARD_TOP - 120, texKey(id)).setDisplaySize(UNIT_SIZE, UNIT_SIZE).setDepth(450);
    this.tweens.add({ targets: ghost, x: u.view.x, y: u.view.y, scale: ghost.scale * 0.3, alpha: 0.2, duration: 240, ease: 'Quad.in', onComplete: () => ghost.destroy() });
    this.time.delayedCall(230, () => {
      if (!u.view.active) return;
      this.flash(u.view.x, u.view.y, 0x6fe0a0, 70);
      this.tweens.add({ targets: u.view, scale: 1.18, yoyo: true, duration: 120 });
      this.floatText(u.view.x, u.view.y - 56, grew ? `훈련 ${u.fed}/${FEED_MAX} 공격↑` : '체력 회복', grew ? C.good : C.white, 20);
      this.refreshFedMark(u);
      sfx.merge(1);
    });
    return true;
  }

  /** 훈련 횟수 표시 (별 옆 작은 숫자) */
  private refreshFedMark(u: UnitRt) {
    u.starTxt.setText(starMarks(u.star) + (u.fed ? ` +${u.fed}` : ''));
  }

  /** 연쇄 합체: 위 유닛이 아래 유닛으로 빨려 들어간다 */
  private onAbsorb(gone: UnitRt, into: UnitRt) {
    this.units = this.units.filter((x) => x !== gone);
    // 연쇄 합체: 앞 합체 연출이 끝난 뒤 위 용사가 아래로 빨려 들어간다
    this.tweens.add({
      targets: gone.view, x: into.view.x, y: into.view.y, scale: 0.35, alpha: 0, angle: 180, duration: 320, ease: 'Back.in',
      delay: this.mergeSeq * 380, onComplete: () => gone.view.destroy(),
    });
  }

  private animateDrop(u: UnitRt) {
    const p = this.board.rowOf(u)!;
    u.view.setDepth(100 + (ROWS - p.row)); // 아래(성벽 쪽) 용사가 앞에 보이게
    this.tweens.add({
      targets: u.view, y: cellY(p.row), duration: 320, ease: 'Bounce.out',
      onComplete: () => (this.dust(u.view.x, u.view.y + 40), sfx.drop()),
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
    const w = 72;
    g.clear();
    drawBar(g, -w / 2, 36, w, 5, Math.max(0, u.hp) / u.maxHp, u.hp / u.maxHp > 0.35 ? C.good : C.bad);
  }

  // ── 웨이브 예고 ─────────────────────────────────────────
  /** 이번 웨이브 적의 등장 순서와 진입 위치를 미리 정한다 → 배치 단계에서 예고 */
  private makePlan(): { id: string; x: number }[] {
    const wave = this.stage.waves[this.waveIdx];
    const ids = shuffle(wave.spawns.flatMap(([id, n]) => Array<string>(horde(id, n)).fill(id)));
    const bi = ids.findIndex((id) => ENEMIES[id].boss);
    if (bi >= 0) ids.push(...ids.splice(bi, 1)); // 보스는 마지막
    // 웨이브마다 적이 주로 쏟아져 나오는 '균열 지점' 2곳 → 어느 쪽을 두껍게 쌓을지 고민거리
    const hot = shuffle([0, 1, 2, 3, 4]).slice(0, 2);
    return ids.map((id) => {
      const seg = ENEMIES[id].boss ? 2 : Math.random() < 0.6 ? Phaser.Utils.Array.GetRandom(hot) : Phaser.Math.Between(0, 4);
      return { id, x: spawnX(seg) + Phaser.Math.Between(-54, 54) };
    });
  }

  private showWavePreview() {
    this.wavePreview?.destroy();
    const c = (this.wavePreview = this.add.container(0, 0).setDepth(350));
    // 진입 지점: 몰려나올 수만큼 크고 붉게 소용돌이치는 균열 포털 (전투 중에도 남아 있다가 다 나오면 닫힘)
    this.portals?.destroy();
    const pc = (this.portals = this.add.container(0, 0).setDepth(150));
    for (let seg = 0; seg < COLS; seg++) {
      const n = this.spawnQueue.filter((s) => Math.floor(s.x / SPAWN_W) === seg).length;
      if (!n) continue;
      const heat = Math.min(1, n / 8);
      const tint = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0x9fc4ff), Phaser.Display.Color.ValueToColor(0xff3a50), 100, Math.round(heat * 100));
      const col = Phaser.Display.Color.GetColor(tint.r, tint.g, tint.b);
      const x = spawnX(seg);
      const size = 86 + heat * 50;
      const glow = this.add.image(x, SPAWN_Y, 'orb').setTint(col).setScale(size / 12).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
      // 원을 돌리고 바깥 컨테이너를 세로로 눌러서 바닥에 누운 소용돌이처럼 보이게
      const p = this.add.image(0, 0, 'portal').setTint(col).setDisplaySize(size, size).setBlendMode(Phaser.BlendModes.ADD);
      const core = this.add.image(0, 0, 'portal').setTint(col).setDisplaySize(size * 0.6, size * 0.6).setAlpha(0.8);
      const vortex = this.add.container(x, SPAWN_Y, [p, core]).setScale(1, 0.62);
      this.tweens.add({ targets: glow, alpha: 0.18, yoyo: true, repeat: -1, duration: 600 + seg * 70 });
      this.tweens.add({ targets: p, angle: 360, repeat: -1, duration: 2400 - heat * 1000 });
      this.tweens.add({ targets: core, angle: -360, repeat: -1, duration: 1700 - heat * 700 });
      pc.add([glow, vortex]);
      const badge = this.add.image(x, SPAWN_Y + 50, 'badge').setTint(heat > 0.6 ? 0xffffff : 0xe8d8ff);
      pc.add(badge);
      pc.add(txt(this, x, SPAWN_Y + 48, `${n}`, 22, heat > 0.6 ? 0xffb0b8 : C.white, true));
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
    c.addAt(this.add.image(W / 2, 322, 'strip').setDisplaySize(W, 260), 0);
    c.add(txt(this, W / 2, 246, '이번 웨이브', 21, C.white, true));
    // 처음 만나는 몬스터는 특징을 알려 준다
    const fresh = entries.map(([id]) => id).find((id) => !load().kills[id] && id !== 'slime');
    if (fresh) c.add(fit(txt(this, W / 2, 396, `NEW ${ENEMIES[fresh].name}: ${ENEMIES[fresh].trait}`, 19, C.gold, true), W - 60));
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
  }

  // ── 전투 단계 ───────────────────────────────────────────
  private startFight() {
    this.phase = 'fight';
    this.tipDrop?.destroy();
    this.tipDrop = undefined;
    this.lingerT = 0;
    this.fightUi.setVisible(true);
    this.wavePreview?.destroy();
    this.spawnTimer = 0.3;
    this.refreshHud();
    this.refreshSkill();
    sfx.waveStart();
    // 초반: 목적을 분명히 (용사 = 성벽을 지키는 방어선)
    if (this.raid && this.waveIdx === 2) this.buildRaidUi();
    else if (!this.raid && !this.endless && this.stage.id <= 3 && this.waveIdx === 0) toast(this, '몬스터가 성벽을 내려치면 하트가 깎여요!\n용사로 막아내세요', WALL_Y - 60, C.gold);
  }

  private spawnEnemy(id: string, x: number, y = SPAWN_Y) {
    const def = ENEMIES[id];
    const view = this.add.container(x, y).setDepth(def.flying ? 300 : 200);
    // 발밑 그림자 (비행 몬스터는 땅에서 멀리 떨어진 작은 그림자)
    const shadow = this.add.ellipse(0, def.flying ? def.size * 0.75 : def.size * 0.4, def.size * (def.flying ? 0.45 : 0.7), def.size * 0.2, 0x101828, def.flying ? 0.22 : 0.34);
    // 보스와 정예만 기운을 두른다 (무리가 많아 다 켜면 무겁고 지저분하다)
    const glow = this.add.image(0, 2, 'orb').setTint(def.boss ? 0xb04dff : 0xff6a5a).setScale((def.size * 1.05) / 20).setAlpha(0.32).setVisible(!!def.boss);
    const img = this.add.image(0, 0, texKey(id)).setDisplaySize(def.size, def.size);
    const body = this.add.container(0, 0, [glow, img]);
    const bar = this.add.graphics();
    view.add([shadow, body, bar]);
    // 무리: 수가 늘어난 만큼 한 마리의 체력·공격은 낮춘다
    const p = (def.boss ? this.power : this.power / HORDE) * TOUGH;
    const e: EnemyRt = {
      def, hp: def.hp * p, maxHp: def.hp * p, atk: def.atk * p, x, y, rush: false, side: 0, vx: 0, burn: 0, burnDps: 0, skillCd: 2.5,
      cd: def.cd * 0.5, slow: 0, stun: 0, push: 0, dead: false, leaked: false, speedMul: 1, engaged: 0, seed: Math.random() * 1000,
      windup: 0, hitT: 0, kick: 0, walk: Math.random() * 6, lastX: x, lastY: y, baseSX: img.scaleX, baseSY: img.scaleY,
      view, body, img, shadow, bar,
    };
    // 정예 몬스터: 6스테이지부터 가끔 등장 (거대 = 단단함, 질주 = 빠름). 처치하면 낙뢰 충전 +3
    const rank = this.raid ? 0 : this.endless ? 5 + this.waveIdx * 2 : this.stage.id;
    const eliteChance = rank < 6 || def.boss || id === 'slimelet' ? 0 : Math.min(0.12, 0.03 + rank * 0.0015) / HORDE;
    if (Math.random() < eliteChance) {
      e.affix = def.flying || Math.random() < 0.5 ? 'swift' : 'giant';
      if (e.affix === 'giant') {
        e.hp = e.maxHp = e.maxHp * 3;
        e.atk *= 1.5;
        img.setDisplaySize(def.size * 1.35, def.size * 1.35);
        glow.setVisible(true).setScale((def.size * 1.45) / 20).setTint(0xff8a3a).setAlpha(0.45);
        e.baseSX = img.scaleX;
        e.baseSY = img.scaleY;
        shadow.setScale(1.35);
      } else {
        e.hp = e.maxHp = e.maxHp * 1.6;
        e.speedMul = 1.7;
        glow.setVisible(true).setTint(0xf0e04a).setAlpha(0.45);
      }
      const tag = txt(this, 0, def.size * 0.55 + 6, e.affix === 'giant' ? '거대' : '질주', 16, e.affix === 'giant' ? 0xff8a3a : 0xf0e04a, true);
      view.add(tag);
    }
    if (def.boss) {
      this.cameras.main.shake(400, 0.01);
      toast(this, `${def.name} 출현!`, 300, C.bad);
      sfx.boss();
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
    if (e.def.id === RAID_BOSS || (e.hp >= e.maxHp && !e.def.boss)) return;
    drawBar(g, -w / 2, y, w, 5, Math.max(0, e.hp) / e.maxHp, e.def.boss ? 0x9fc4ff : C.bad);
  }

  update(_t: number, deltaMs: number) {
    if (this.paused) return;
    const realDt = Math.min(deltaMs, 50) / 1000;

    if (this.phase === 'place') {
      if (!this.mergeBusy) this.placeTimer -= realDt;
      const g = this.gTimer;
      const ratio = Math.max(0, this.placeTimer / this.placeTimeMax);
      g.clear();
      drawBar(g, 2, PANEL_TOP + 7, W - 4, 8, ratio, ratio > 0.3 ? C.accent : C.bad);
      if (this.placeTimer <= 0 && !this.mergeBusy) {
        toast(this, '시간 초과! 남은 용사 자동 배치', 520, C.bad);
        this.autoPlaceRest();
      }
      return;
    }
    if (this.phase !== 'fight') return;

    // 낙뢰 조준 중에는 시간이 느려진다
    const dt = realDt * this.speed * (this.aiming >= 0 ? 0.25 : 1);
    this.tweens.timeScale = this.speed * (this.aiming >= 0 ? 0.25 : 1);

    // 스폰
    this.spawnTimer -= dt;
    if (this.spawnQueue.length && this.spawnTimer <= 0) {
      const s = this.spawnQueue.shift()!;
      this.spawnEnemy(s.id, s.x);
      this.spawnTimer = this.stage.waves[this.waveIdx].interval / HORDE;
      if (!this.spawnQueue.length && this.portals) {
        const pc = this.portals;
        this.portals = undefined;
        this.tweens.add({ targets: pc, alpha: 0, duration: 600, onComplete: () => pc.destroy() });
      }
    }

    // 광폭화: 출현이 끝났는데도 20초 넘게 버티는 적은 점점 강하고 빨라진다 → 어떤 배치라도 웨이브가 반드시 끝난다
    if (!this.spawnQueue.length && this.enemies.some((e) => !e.dead)) {
      this.lingerT += dt;
      if (this.raidUi) this.raidTick(dt);
      else if (this.lingerT > ENRAGE_AFTER) this.enrage(dt);
    }

    this.updateLogs(dt);
    this.updateFires(dt);
    if (this.guardT > 0 && (this.guardT -= dt) <= 0) this.endGuard();
    this.addCharge(dt * 0.25);
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
    this.computePositions();
    this.computeBuffs();
    for (const e of this.enemies) if (!e.dead) this.updateEnemy(e, dt);
    this.separate();
    for (const u of this.units) if (!u.dead) this.updateUnit(u, dt);
    this.cleanup();

    const remain = this.spawnQueue.length + this.enemies.length;
    this.fightInfo.setText(this.raidUi ? '보스 공격!' : `남은 적 ${remain}`);
    if (this.raidUi && this.raidT >= RAID_TIME) return this.finish(false);

    if (this.baseHp <= 0) {
      if (!this.revived && !this.raid && adsAvailable() && adsLeft('revive') > 0) return this.offerRevive();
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
    // 균열 축복
    const atk = 1 + 0.12 * this.b('atk');
    const spd = 1 + 0.12 * this.b('spd');
    const ranged = 1 + 0.25 * this.b('ranged');
    for (const u of this.units) {
      u.buffAtk *= atk * bingoAtk(this.bingo) * (1 + 0.08 * u.res) * (u.def.role === '원거리' || u.def.role === '마법' ? ranged : 1);
      u.buffSpd *= spd * bingoSpd(this.bingo);
    }
  }

  /** 근접 적이 붙잡을 용사를 고른다. 용사마다 붙잡을 수 있는 수(block)가 차면 다른 용사/빈틈으로 빠져나간다 */
  private findTarget(e: EnemyRt): UnitRt | undefined {
    const ranged = e.def.range > 0;
    const reach = ranged ? e.def.range + AGGRO : e.def.boss ? AGGRO + 80 : AGGRO;
    let best: UnitRt | undefined;
    let bestD = Infinity;
    const col = colAt(e.x);
    for (const [u, p] of this.pos) {
      if (u.dead || (!e.def.boss && Math.abs(p.col - col) > 1)) continue;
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

  /** 바로 앞(아래)을 막고 있는 용사 */
  private blocker(e: EnemyRt): Pos | undefined {
    const r = HERO_R + e.def.size * 0.3;
    for (const p of this.pos.values()) if (p.y > e.y && p.y - e.y < r + 26 && Math.abs(p.x - e.x) < r) return p;
    return undefined;
  }

  private updateEnemy(e: EnemyRt, dt: number) {
    const slowMul = e.slow > 0 ? 0.55 : 1;
    e.slow = Math.max(0, e.slow - dt);
    e.hitT = Math.max(0, e.hitT - dt);
    if (e.hitT > 0) e.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else e.img.setTint(e.slow > 0 ? 0x9fdfff : e.enraged ? 0xff8070 : 0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
    if (e.push > 0) {
      const d = Math.min(e.push, 700 * dt);
      e.push -= d;
      e.y = Math.max(SPAWN_Y, e.y - d);
    }
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    if (e.windup > 0) return this.wallAttack(e, dt);
    this.enemySkill(e, dt);
    const half = e.def.size * 0.42;
    const sp = e.def.speed * slowMul * e.speedMul;
    if (e.burn > 0) {
      const was = Math.ceil(e.burn * 2);
      e.burn -= dt;
      if (Math.ceil(e.burn * 2) < was) this.hitSkill(e, e.burnDps * 0.5, 'fire');
      if (e.burn <= 0) e.burnDps = 0;
      if (e.dead) return;
    }

    if (e.def.flying) {
      e.x += Math.cos(this.time.now / 700 + e.seed) * 12 * dt;
      e.y += sp * dt;
    } else {
      if (e.target && (e.target.dead || !this.pos.has(e.target))) e.target = undefined;
      if (!e.target) e.target = this.findTarget(e);
      const p = e.target && this.pos.get(e.target);
      if (e.target && p) {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        // 원거리 적: 사격하는 동안 사거리가 서서히 줄어 결국 아군 사거리 안으로 들어온다
        const reach = e.def.range > 0 ? Math.max(HERO_R + half, e.def.range * Math.max(0.3, 1 - e.engaged / 8)) : HERO_R + half;
        if (e.def.range > 0 && d <= e.def.range + 4) e.engaged += dt;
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
        // 붙잡을 용사가 없으면 곧게 내려가고, 바로 앞을 막은 용사만 한쪽으로 비켜 간다
        const deep = e.y > BOARD_TOP - AGGRO;
        e.rush = deep;
        const v = sp * (deep ? RUSH : 1);
        const block = deep ? this.blocker(e) : undefined;
        if (block) {
          e.side ||= e.x === block.x ? (e.seed % 2 < 1 ? -1 : 1) : Math.sign(e.x - block.x);
          if (e.x < BOARD_X + 20) e.side = 1;
          else if (e.x > W - BOARD_X - 20) e.side = -1;
          e.x += e.side * v * 0.8 * dt;
          e.y += v * 0.45 * dt;
        } else {
          e.side = 0;
          e.y += v * dt;
        }
      }
    }

    // 성벽에 닿으면 멈춰서 내려칠 준비 → 그 사이에 잡으면 피해 없음
    if (e.y + half * 0.6 >= WALL_Y) {
      e.y = WALL_Y - half * 0.6;
      e.target = undefined;
      e.windup = 0.3;
      this.pose(e.img, e.def.id);
      this.tweens.add({ targets: e.body, y: -14, angle: e.x < W / 2 ? -12 : 12, duration: 260, ease: 'Quad.out' });
      const warn = txt(this, e.x, e.y - e.def.size * 0.7, '!', 30, C.bad, true).setDepth(700);
      this.tweens.add({ targets: warn, y: warn.y - 14, alpha: 0, duration: 520, onComplete: () => warn.destroy() });
    }
  }

  /** 주술사 치유 / 해골왕 소환. 광폭화하면 멈춘다 (웨이브가 끝나지 않는 일 방지) */
  private enemySkill(e: EnemyRt, dt: number) {
    if (e.enraged || (e.def.id !== 'shaman' && e.def.id !== 'boneking')) return;
    e.skillCd -= dt;
    if (e.skillCd > 0) return;
    if (e.def.id === 'shaman') {
      e.skillCd = 2.5;
      const hurt = this.enemies.filter((o) => o !== e && !o.dead && o.hp < o.maxHp && Phaser.Math.Distance.Between(o.x, o.y, e.x, e.y) < 170);
      if (!hurt.length) return;
      this.pose(e.img, e.def.id);
      const ring = this.add.circle(e.x, e.y, 170, 0x5fd47a, 0.14).setStrokeStyle(3, 0x5fd47a, 0.8).setScale(0.2).setDepth(190);
      this.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
      for (const o of hurt) {
        const amt = o.maxHp * (o.def.boss ? 0.03 : 0.12);
        o.hp = Math.min(o.maxHp, o.hp + amt);
        this.drawEnemyBar(o);
        this.floatText(o.x, o.y - 24, `+${Math.round(amt)}`, C.good, 18);
      }
      return;
    }
    e.skillCd = 6;
    if (this.enemies.filter((o) => !o.dead && o.def.id === 'skeleton').length >= 5) return;
    this.pose(e.img, e.def.id);
    this.floatText(e.x, e.y - 90, '일어나라!', 0x9fe07a, 24);
    for (const dx of [-80, 80]) {
      const x = Phaser.Math.Clamp(e.x + dx, 40, W - 40);
      this.flash(x, e.y, 0x9fe07a, 50);
      this.spawnEnemy('skeleton', x, Math.max(SPAWN_Y, e.y - 10));
    }
  }

  /**
   * 공격 자세 그림이 있으면 잠깐 바꿔 보여 준다: <id>_atk0(힘 모으기) → <id>_atk1(중간) → <id>_atk(휘두르기) → <id>_atk3(끝 동작) → 기본.
   * <id>_atk20 → <id>_atk2 가 있으면 번갈아 쓴다. atk 말고는 없어도 된다. 자세 그림은 모두 기본 그림과 도트 크기가 같고 캔버스만 넓다
   * → 배율을 건드리지 않아야 몸 크기가 그대로다
   */
  private pose(img: Phaser.GameObjects.Image, id: string) {
    if (!img.active || !this.textures.exists(texKey(`${id}_atk`))) return;
    const n = ((img.getData('swing') as number) ?? 0) + 1;
    img.setData('swing', n);
    if (n % 2 === 0 && this.textures.exists(texKey(`${id}_atk2`))) return this.playPose(img, id, [['atk20', 200], ['atk2', 320]]);
    // 보스는 팔을 크게 들어 올리는 게 보이도록 조금 더 머문다
    this.playPose(img, id, [['atk0', ENEMIES[id]?.boss ? 240 : 80], ['atk1', 70], ['atk', this.textures.exists(texKey(`${id}_atk3`)) ? 130 : 220], ['atk3', 170]]);
  }

  /** 세게 맞으면 움찔한다. 공격하는 중에는 끊지 않는다 */
  private flinch(e: EnemyRt | UnitRt) {
    if (e.dead || !e.img.active || e.img.getData('busy') || !this.textures.exists(texKey(`${e.def.id}_hurt`))) return;
    this.playPose(e.img, e.def.id, [['hurt', 'boss' in e.def && e.def.boss ? 380 : 180]]);
  }

  /** 웨이브를 막아 내면 살아남은 용사들이 환호한다 */
  private cheer() {
    for (const u of this.units) if (!u.dead && u.img.active && this.textures.exists(texKey(`${u.def.id}_win`))) this.playPose(u.img, u.def.id, [['win', 1200]]);
  }

  /** 승리 결과 창 위에 이번 판에서 성급이 높은 용사 셋을 세운다 */
  private winners(depth: number) {
    const ids = [...new Set([...this.units].filter((u) => !u.dead).sort((a, b) => b.star - a.star).map((u) => u.def.id))].filter((id) => this.textures.exists(texKey(`${id}_win`))).slice(0, 3);
    ids.forEach((id, i) => {
      // 자세 그림의 발끝은 캔버스 5/6 높이 → 창 윗변에 선다
      const img = this.add.image(W / 2 + (i - (ids.length - 1) / 2) * 170, 356, texKey(`${id}_win`)).setOrigin(0.5, 5 / 6).setScale(2).setDepth(depth);
      this.tweens.add({ targets: img, y: 332, yoyo: true, repeat: -1, duration: 260, delay: i * 120, repeatDelay: 420, ease: 'Quad.out' });
    });
  }

  /** 자세 그림을 차례로 보여 주고 기본으로 돌아온다 (없는 그림은 건너뛴다) */
  private playPose(img: Phaser.GameObjects.Image, id: string, steps: [string, number][]) {
    const turn = ((img.getData('pose') as number) ?? 0) + 1;
    img.setData('pose', turn).setData('busy', true);
    const list = steps.filter(([k]) => this.textures.exists(texKey(`${id}_${k}`)));
    const next = (i: number) => {
      // 다음 자세가 먼저 시작됐으면 이전 예약은 무시
      if (!img.active || img.getData('pose') !== turn) return;
      if (i >= list.length) return void img.setTexture(texKey(id)).setData('busy', false);
      img.setTexture(texKey(`${id}_${list[i][0]}`));
      // 다음 그림은 이 그림이 나온 뒤에 예약한다 → 화면이 느려도 건너뛰지 않는다. 빠른 배속에서도 보이게 제곱근만큼만 줄인다
      this.time.delayedCall(list[i][1] / Math.sqrt(Math.max(1, this.speed)), () => next(i + 1));
    };
    next(0);
  }

  private enrage(dt: number) {
    let fresh = false;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (!e.enraged) {
        e.enraged = true;
        fresh = true;
        e.speedMul = Math.max(e.speedMul, 1.6);
        this.floatText(e.x, e.y - e.def.size * 0.6, '광폭화!', C.bad, 22);
      }
      e.atk *= 1 + 0.35 * dt; // 초당 약 +40% 복리
    }
    if (fresh) toast(this, '남은 몬스터가 광폭화했어요!', 470, C.bad);
  }

  /** 성벽 앞에서 힘을 모았다가 내려친다 */
  private wallAttack(e: EnemyRt, dt: number) {
    e.windup -= dt;
    if (e.windup > 0) return;
    // 레이드 보스는 사라지지 않고 성벽을 계속 내려친다
    if (e.def.id === RAID_BOSS) {
      e.windup = 1;
      this.pose(e.img, e.def.id);
    }
    else e.dead = e.leaked = true;
    if (this.guardT > 0) {
      // 수호 방패: 성벽 피해를 막는다
      this.flash(e.x, WALL_Y, 0x8fb4ff, 80);
      this.floatText(e.x, WALL_Y - 10, '막음!', 0x9fc4ff, 24);
      sfx.hit();
      return;
    }
    this.baseHp -= e.def.leak + (e.affix === 'giant' ? 1 : 0);
    sfx.leak();
    vibrate(60);
    this.tweens.add({ targets: e.body, y: 12, angle: 0, duration: 70 });
    this.flash(e.x, WALL_Y + 10, 0xff6a4a, 70);
    this.dust(e.x, WALL_Y + 6, 12);
    this.cameras.main.shake(180, 0.008);
    this.cameras.main.flash(120, 120, 20, 30);
    this.floatText(e.x, WALL_Y - 10, `-${e.def.leak + (e.affix === 'giant' ? 1 : 0)}`, C.bad, 26);
    this.tweens.add({ targets: this.wallImg, y: this.wallImg.y + 4, yoyo: true, duration: 60 });
    this.refreshHud();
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
        // 한 번에 조금씩만 밀어 좌우로 떨리지 않게
        const push = Math.min(1.5, (min - d) * 0.15);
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
    const now = this.time.now / 1000;
    for (const e of this.enemies) {
      const edge = fieldEdge(e.y) - 10;
      e.x = Phaser.Math.Clamp(e.x, edge, W - edge);
      // 걷기: 이동량만큼 발걸음 위상이 진행 → 통통 튀며 걷고, 멈추면 숨쉬기
      const moved = Math.hypot(e.x - e.lastX, e.y - e.lastY);
      e.vx = e.vx * 0.9 + (e.x - e.lastX) * 0.1;
      e.lastX = e.x;
      e.lastY = e.y;
      e.walk += moved * (e.def.boss ? 0.05 : 0.11);
      e.kick *= 0.82;
      let bob = 0;
      let squash = 0;
      if (e.def.flying) {
        bob = Math.sin(now * 8 + e.seed) * 7; // 날갯짓
        squash = Math.sin(now * 16 + e.seed) * 0.08;
      } else if (moved > 0.05) {
        bob = -Math.abs(Math.sin(e.walk)) * (e.def.boss ? 5 : 8);
        squash = Math.cos(e.walk * 2) * 0.07;
      } else {
        squash = Math.sin(now * 3 + e.seed) * 0.035;
      }
      e.view.setPosition(e.x, e.y - e.kick);
      // 걷기 그림이 있으면 발걸음에 맞춰 번갈아 보여 준다
      if (!e.img.getData('busy') && this.textures.exists(texKey(`${e.def.id}_walk1`))) {
        const step = e.def.flying ? Math.sin(now * 8 + e.seed) : moved > 0.05 ? Math.sin(e.walk) : 0;
        // 두 번째 걸음 그림이 없으면 기본 그림과 번갈아 쓴다
        const two = texKey(`${e.def.id}_walk2`);
        const key = step > 0 ? texKey(`${e.def.id}_walk1`) : step < 0 && this.textures.exists(two) ? two : texKey(e.def.id);
        if (e.img.texture.key !== key) e.img.setTexture(key);
      }
      if (e.windup <= 0) e.body.y = bob;
      e.img.setScale(e.baseSX * (1 - squash * 0.6), e.baseSY * (1 + squash));
      e.shadow.setScale((e.affix === 'giant' ? 1.35 : 1) * (1 + bob / 40));
      e.view.setDepth((e.def.flying ? 300 : 200) + e.y / 10);
      if (e.target) e.img.setFlipX((this.pos.get(e.target)?.x ?? e.x) < e.x);
      else if (Math.abs(e.vx) > 0.35) e.img.setFlipX(e.vx < 0);
    }
  }

  private enemyAttack(e: EnemyRt, target: UnitRt, p: Pos) {
    this.pose(e.img, e.def.id);
    if (e.def.id === 'voideye') {
      // 광선: 예고선이 번쩍인 뒤 그 열 전체를 꿰뚫는다
      const x = laneX(p.col);
      const warn = this.add.rectangle(x, (e.y + WALL_Y) / 2, 14, WALL_Y - e.y, 0xff3a50, 0.5).setDepth(610);
      this.tweens.add({
        targets: warn, alpha: 0.15, yoyo: true, repeat: 1, duration: 130,
        onComplete: () => {
          warn.destroy();
          if (e.dead || this.phase !== 'fight') return;
          const beam = this.add.rectangle(x, (e.y + WALL_Y) / 2, 70, WALL_Y - e.y, 0xff5a70, 0.85).setDepth(611).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: beam, scaleX: 0.1, alpha: 0, duration: 300, onComplete: () => beam.destroy() });
          this.cameras.main.shake(180, 0.008);
          for (const u of [...(this.board.columns[p.col] ?? [])]) this.damageUnit(u, e.atk);
        },
      });
      return;
    }
    if (e.def.boss) {
      // 내려찍기: 대상 주변 용사 모두
      this.tweens.add({ targets: e.img, y: 30, yoyo: true, duration: 140 });
      this.cameras.main.shake(220, 0.012);
      this.flash(p.x, p.y, 0x9fc4ff, 160);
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
      if (u.def.role === '탱커' || u.def.role === '근접') dmg *= Math.pow(0.85, this.b('tank'));
    }
    if (this.guardT > 0) dmg *= 0.5;
    u.hp -= dmg;
    this.drawUnitBar(u);
    if (dmg > u.maxHp * 0.06) this.flinch(u);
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
      const amt = 16 * starMul(u.star) * levelMul(u.lv);
      const f = this.board.inFront(col, row);
      const target = f ?? u;
      const heal = f ? amt : amt * 0.5;
      if (target.hp < target.maxHp) {
        target.hp = Math.min(target.maxHp, target.hp + heal);
        this.drawUnitBar(target);
        this.floatText(target.view.x, target.view.y - 40, `+${Math.round(heal)}`, C.good);
        u.cd = u.def.cd;
        this.pose(u.img, u.def.id);
      }
      return;
    }

    const rangePx = u.def.range * RANGE_UNIT + HERO_R * 0.5;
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
    this.pose(u.img, u.def.id);
    u.img.setFlipX(this.textures.exists(texKey(`${u.def.id}_atk`)) && t.x < p.x);

    switch (u.def.id) {
      case 'archer':
        this.projectile(sx, sy, t.x, t.y, 'arrow', 0xffffff, 700, () => this.damageEnemy(t, dmg, true));
        break;
      case 'sniper': {
        const big = targets.reduce((a, b) => (b.e.hp > a.e.hp ? b : a)).e;
        if (row === 0) dmg *= 2;
        this.projectile(sx, sy, big.x, big.y, 'arrow', 0x9aa6bb, 1800, () => {
          this.damageEnemy(big, dmg, true);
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

  /** arrow: 화살 피해 (방패병이 막음) */
  private damageEnemy(e: EnemyRt, dmg: number, arrow = false, big = false) {
    if (e.dead) return;
    const blocked = arrow && e.def.id === 'shielder';
    if (blocked) dmg *= 1 - SHIELD_BLOCK;
    if (e.def.id === RAID_BOSS) this.raidDmg += this.phase === 'fight' ? dmg : 0;
    else e.hp -= dmg;
    sfx.hit();
    e.hitT = 0.07;
    if (!e.def.boss) e.kick = Math.min(10, 4 + (dmg / e.maxHp) * 20);
    this.drawEnemyBar(e);
    if (blocked && Math.random() < 0.3) this.floatText(e.x, e.y - 44, '막음', 0x8fb4d8, 18);
    this.hitNumber(e.x + Phaser.Math.Between(-16, 16), e.y - 20, dmg, big ? C.gold : blocked ? 0x9fc4e8 : dmg > e.maxHp * 0.6 ? 0xffd27a : C.white, big ? 1.7 : dmg > e.maxHp * 0.6 ? 0.95 : 0.72);
    if (e.hp <= 0) e.dead = true;
    else if (dmg > e.maxHp * 0.3 && e.def.id !== RAID_BOSS) this.flinch(e);
  }

  private cleanup() {
    const deadE = this.enemies.filter((e) => e.dead);
    if (deadE.length) {
      for (const e of deadE) {
        if (!e.leaked) {
          sfx.kill();
          const sv = load();
          sv.kills[e.def.id] = (sv.kills[e.def.id] ?? 0) + 1;
          addStat(sv, 'kills');
          if (e.def.boss) addStat(sv, 'bosses');
          this.addCharge(e.def.boss ? 5 : e.affix ? 3 : 1);
          this.combo++;
          this.comboT = 1.1;
        }
        this.dust(e.x, e.y, e.def.boss ? 14 : 2);
        if (e.leaked) {
          this.tweens.add({ targets: e.view, alpha: 0, scale: 0.6, duration: 160, onComplete: () => e.view.destroy() });
        } else {
          this.killFx(e);
        }
      }
      this.enemies = this.enemies.filter((e) => !e.dead);
      // 분열 슬라임: 처치하면 새끼 2마리
      for (const e of deadE)
        if (e.def.id === 'splitter' && !e.leaked)
          for (const dx of [-26, 26]) this.spawnEnemy('slimelet', Phaser.Math.Clamp(e.x + dx, 40, W - 40), e.y);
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
    sfx.boom();
    const dmg = u.atk * 12;
    for (const e of this.enemies) if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, x, y) < 190) this.damageEnemy(e, dmg);
  }

  private waveCleared() {
    this.phase = 'intro';
    this.setAim(-1);
    for (const l of this.logs) (l.img.destroy(), l.shadow.destroy());
    this.logs = [];
    for (const f of this.fires) f.view.destroy();
    this.fires = [];
    this.endGuard();
    this.combo = 0;
    this.tweens.timeScale = 1;
    const heal = 0.4 + 0.3 * this.b('heal');
    for (const u of this.units) {
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * heal);
      this.drawUnitBar(u);
    }
    this.waveIdx++;
    if (this.endless) {
      // 기록·구간 보상은 웨이브마다 저장 (앱이 꺼져도 남게)
      const r = recordEndless(load(), this.waveIdx);
      this.endlessGems += r.gems;
      this.endlessNew ||= r.best;
      if (r.gems) toast(this, `기록 보상 보석 +${r.gems}`, 520, RARITY_COLOR.rare);
    }
    persist();
    if (this.waveIdx >= this.stage.waves.length) return this.finish(true);
    this.shiftBg();
    sfx.waveClear();
    this.cheer();
    this.banner('WAVE CLEAR', `생존 용사 ${Math.round(heal * 100)}% 회복`, () => this.offerBlessing());
  }

  // ── 균열 축복 (웨이브 사이 3택1) ─────────────────────────
  private offerBlessing() {
    const choices = rollBlessings(this.bless, 3, Math.random, (id) => (id !== 'base' || this.baseHp < this.stage.baseHp) && !(this.raid && (id === 'gold' || id === 'heal')));
    if (!choices.length) return this.startPlacement();
    this.phase = 'bless';
    this.blessChoices = choices;
    const layer = (this.blessLayer = this.add.container(0, 0).setDepth(2500));
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0c1220, 0.72).setInteractive());
    const title = txt(this, W / 2, 400, '균열 축복', 48, C.gold, true);
    layer.add(title);
    layer.add(txt(this, W / 2, 452, '이번 판에만 적용 · 하나를 고르세요', 22, C.dim));
    choices.forEach((bl, i) => {
      const x = W / 2 + (i - (choices.length - 1) / 2) * 226;
      const y = 650;
      const card = this.add.container(x, y + 40).setAlpha(0);
      const glow = this.add.image(0, -60, 'orb').setTint(bl.color).setScale(6).setAlpha(0.35);
      card.add(glow);
      card.add(panel(this, 0, 0, 210, 300, 0x2a3654, bl.color, 16));
      card.add(txt(this, 0, -96, bl.name, 26, bl.color, true));
      card.add(txt(this, 0, -10, bl.desc, 19, C.white).setWordWrapWidth(190));
      const have = this.b(bl.id);
      card.add(txt(this, 0, 108, have ? `보유 ${have} → ${have + 1}` : 'NEW', 18, have ? C.dim : C.good, true));
      const z = this.add.zone(0, 0, 210, 300).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => this.pickBless(i));
      card.add(z);
      layer.add(card);
      this.tweens.add({ targets: card, alpha: 1, y, duration: 260, delay: 80 * i, ease: 'Back.out' });
    });
  }

  /** 축복 선택 (봇 테스트에서도 호출) */
  pickBless(i: number) {
    const bl = this.blessChoices[i];
    if (this.phase !== 'bless' || !bl) return;
    this.bless[bl.id] = this.b(bl.id) + 1;
    this.blessChoices = [];
    this.blessLayer?.destroy();
    this.blessLayer = undefined;
    sfx.bless();
    switch (bl.id) {
      case 'hp':
        for (const u of this.units) {
          this.applyStats(u, true);
        }
        break;
      case 'base':
        this.baseHp = Math.min(this.stage.baseHp, this.baseHp + 6);
        this.refreshHud();
        break;
      case 'wild':
        this.pendingWild++;
        break;
      case 'skill':
        for (const sk of this.skills) sk.charge = sk.def.need;
        this.refreshSkill();
        break;
    }
    toast(this, `${BLESS_BY_ID[bl.id].name}!`, 520, bl.color);
    this.startPlacement();
  }

  // ── 결과 ───────────────────────────────────────────────
  /** 기지가 무너졌을 때: 광고 보고 이어하기 (전투당 1회) */
  private offerRevive() {
    this.phase = 'revive';
    this.setAim(-1);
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
    }, 0x3f9560, 28).root);
    layer.add(button(this, W / 2, 750, 260, 64, '포기', () => {
      layer.destroy();
      this.phase = 'fight';
      this.finish(false);
    }, C.panelLight, 24).root);
  }

  // ── 결과 ───────────────────────────────────────────────
  /** 기지가 무너졌을 때: 광고 보고 이어하기 (전투당 1회) */
  private finish(win: boolean) {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.setAim(-1);
    this.tweens.timeScale = 1;
    this.placeUi.setVisible(false);
    const save = load();
    if (this.raid) return this.finishRaid();
    if (this.endless) return this.finishEndless();
    if (win) {
      addStat(save, 'clears');
      addMission(save, 'clear');
    }
    win ? sfx.win() : sfx.lose();
    const prevStars = save.stars[this.stage.id] ?? 0;
    let stars = 0;
    let gold: number;
    let gems = 0;
    if (win) {
      const r = this.baseHp / this.stage.baseHp;
      stars = r >= 1 ? 3 : r >= 0.5 ? 2 : 1;
      // 반복 클리어도 골드 60% → '노가다'로 강화 재료를 모을 수 있게
      gold = Math.round(this.stage.reward * (0.4 + 0.2 * stars) * (prevStars ? 0.8 : 1) * (1 + 0.3 * this.b('gold')));
      // 보석: 첫 클리어 + 첫 ★3 보너스만 (반복 파밍 불가 → 소환은 진행/구매로)
      gems = prevStars ? 0 : this.stage.gems;
      if (stars === 3 && prevStars < 3) gems += 20;
      save.stars[this.stage.id] = Math.max(prevStars, stars);
    } else {
      gold = Math.round(this.stage.reward * 0.25 * (this.waveIdx / this.stage.waves.length));
    }
    save.gold += gold;
    save.gems += gems;
    const cards = win ? addWinCards(save) : [];
    persist();
    void publish(save);

    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setDepth(3000).setInteractive();
    shade.setAlpha(0);
    this.tweens.add({ targets: shade, alpha: 1, duration: 250 });
    const d = 3001;
    panel(this, W / 2, 640, 600, 580, C.panel, win ? C.gold : C.bad).setDepth(d);
    txt(this, W / 2, 420, win ? 'STAGE CLEAR' : 'DEFEAT', 56, win ? C.gold : C.bad, true).setDepth(d);
    if (win) this.winners(d);
    if (win) txt(this, W / 2, 505, starsText(stars), 64, C.gold, true).setDepth(d);
    else txt(this, W / 2, 505, `웨이브 ${this.waveIdx}/${this.stage.waves.length} 돌파`, 28).setDepth(d);
    const goldTxt = txt(this, gems ? W / 2 - 130 : W / 2, 576, `+${gold} 골드`, 32, C.gold, true).setDepth(d);
    if (gems) txt(this, W / 2 + 150, 576, `+${gems} 보석`, 32, RARITY_COLOR.rare, true).setDepth(d);
    if (cards.length) this.cardRow(cards, 628, d);
    const unlockedNow = win && !prevStars ? Object.values(UNITS).filter((x) => x.rarity === 'common' && x.unlockStage === this.stage.id) : [];
    const newSkill = win && !prevStars ? Object.values(SKILLS).find((k) => k.unlock === this.stage.id) : undefined;
    const newSlot = win && !prevStars ? SLOT_UNLOCK.indexOf(this.stage.id) : -1;
    const news = [newSkill && `새 스킬: ${newSkill.name}`, newSlot > 0 && `스킬 ${newSlot + 1}번째 칸 열림`].filter(Boolean).join(' · ');
    if (news) txt(this, W / 2, 698, news, 22, newSkill?.color ?? C.gold, true).setDepth(d);
    if (unlockedNow.length) txt(this, W / 2, 664, `새 용사 해금: ${unlockedNow.map((x) => x.name).join(', ')}`, 22, C.good).setDepth(d);

    if (!win) {
      // 막혔을 때: 강화/상점으로 자연스럽게 안내
      txt(this, W / 2, 668, `권장 전투력 ${recommendedPower(this.stage).toLocaleString()} · 내 전투력 ${bagPower(save).toLocaleString()}`, 22, C.accent).setDepth(d);
      button(this, W / 2 - 140, 860, 240, 72, '용사 강화', () => this.scene.start('Upgrade'), 0xc97a2a, 24).root.setDepth(d);
      button(this, W / 2 + 140, 860, 240, 72, '상점', () => this.scene.start('Shop'), 0x4a72c0, 24).root.setDepth(d);
    }
    else if (upgradable(save)) {
      // 골드가 모이면 바로 쓸 곳을 알려 준다
      const up = button(this, W / 2, 985, 440, 80, '▲ 용사를 강화할 수 있어요', () => this.scene.start('Upgrade'), 0xc97a2a, 26);
      up.root.setDepth(d);
      this.tweens.add({ targets: up.root, scale: 1.04, yoyo: true, repeat: -1, duration: 520, ease: 'Sine.inOut' });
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
        fit(goldTxt.setText(`+${gold * 2} 골드 (2배!)`), gems ? 270 : 540);
        ad.setText('받기 완료');
        ad.setEnabled(false);
      }, 0x3f9560, 22);
      ad.root.setDepth(d);
    }
    button(this, W / 2 - 140, 770, 240, 80, '로비', () => this.scene.start('Menu'), C.panelLight, 28).root.setDepth(d);
    const next = STAGES.find((s) => s.id === this.stage.id + 1);
    if (win && next) button(this, W / 2 + 140, 770, 240, 80, '다음 스테이지', () => this.scene.start('Battle', { stageId: next.id }), 0x3f9560, 24).root.setDepth(d);
    else button(this, W / 2 + 140, 770, 240, 80, '다시 하기', () => this.scene.start('Battle', { stageId: this.stage.id }), 0x3f9560, 26).root.setDepth(d);
  }

  /** 승리 보상 카드 한 줄: 얼굴 + 이름 +장수 */
  private cardRow(ids: string[], y: number, d: number) {
    const row = this.add.container(0, y).setDepth(d);
    const label = txt(this, 0, 0, '용사 카드', 20, C.dim).setOrigin(0, 0.5);
    row.add(label);
    let x = label.width + 14;
    for (const id of new Set(ids)) {
      const img = this.add.image(x + 24, 0, texKey(id)).setDisplaySize(48, 48);
      const t = txt(this, x + 54, 0, `${UNITS[id].name} +${ids.filter((k) => k === id).length}`, 21, C.white, true).setOrigin(0, 0.5);
      row.add([img, t]);
      x += 54 + t.width + 18;
    }
    row.setX(W / 2 - (x - 18) / 2);
  }

  // ── 길드 레이드 ─────────────────────────────────────────
  private buildRaidUi() {
    this.add.rectangle(W / 2, 152, W, 104, 0x141b2c, 0.78).setDepth(880);
    this.raidUi = {
      dmg: txt(this, W / 2, 140, '0', 44, C.gold, true).setDepth(902),
      time: txt(this, W - 24, 118, '', 20, C.white, true).setOrigin(1, 0.5).setDepth(902),
      bar: this.add.graphics().setDepth(902),
    };
    txt(this, 24, 118, '누적 피해', 20, C.dim, true).setOrigin(0, 0.5).setDepth(902);
  }

  /** 보스전: 시간이 갈수록 보스가 강해지고, 처치할 적이 없으므로 낙뢰는 시간으로 충전된다 */
  private raidTick(dt: number) {
    // 첫 피해를 준 순간부터 잰다 (보스가 걸어오는 동안은 빼 준다)
    if (this.raidDmg > 0 || this.lingerT > 12) this.raidT += dt;
    for (const e of this.enemies) if (e.def.id === RAID_BOSS) e.atk *= 1 + 0.03 * dt;
    this.addCharge(dt);
    const ui = this.raidUi!;
    const left = Math.max(0, RAID_TIME - this.raidT);
    ui.dmg.setText(Math.floor(this.raidDmg).toLocaleString());
    ui.time.setText(`${Math.ceil(left)}초`);
    ui.bar.clear();
    drawBar(ui.bar, 24, 180, W - 48, 10, left / RAID_TIME, left > 20 ? C.accent : C.bad);
  }

  private finishRaid() {
    const save = load();
    const dmg = Math.floor(this.raidDmg);
    const real = this.raid === 'real';
    const best = real && dmg > save.raid.best;
    const gold = real ? STAGES[Math.max(1, clearedStage(save)) - 1].reward : 0;
    if (real) {
      addRaidRun(save, dmg);
      save.gold += gold;
      persist();
    }
    dmg > 0 ? sfx.win() : sfx.lose();
    const c = this.add.container(0, 0).setDepth(3000);
    // 끝까지 버텼으면 보스가 지쳐 무릎 꿇는 모습을 보여 준 뒤 결과를 띄운다
    const boss = this.enemies.find((e) => e.def.id === RAID_BOSS && !e.dead);
    if (boss && this.baseHp > 0 && this.textures.exists(texKey(`${RAID_BOSS}_down`))) {
      boss.img.setData('pose', -1).setData('busy', true).setTexture(texKey(`${RAID_BOSS}_down`)).clearTint();
      this.dust(boss.x, boss.y + 60, 14);
      this.cameras.main.shake(260, 0.01);
      c.setVisible(false);
      this.time.delayedCall(1100, () => c.setVisible(true));
    }
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setInteractive());
    c.add(panel(this, W / 2, 640, 600, 580, C.panel, C.gold));
    c.add(txt(this, W / 2, 410, real ? '길드 레이드' : '레이드 연습', 36, C.accent, true));
    c.add(txt(this, W / 2, 462, '보스에게 준 피해', 22, C.dim));
    c.add(txt(this, W / 2, 520, dmg.toLocaleString(), 56, C.white, true));
    c.add(txt(this, W / 2, 580, dmg ? (best ? '내 최고 기록!' : save.raid.best ? `내 최고 기록 ${save.raid.best.toLocaleString()}` : '좋은 연습이었어요!') : '보스를 만나지 못했어요', 22, C.gold, true));
    if (real) c.add(txt(this, W / 2, 628, `+${gold.toLocaleString()} 골드`, 28, C.gold, true));
    const note = txt(this, W / 2, 682, real ? '길드에 합산하는 중...' : '연습은 길드 점수에 더해지지 않아요', 21, C.dim);
    c.add(note);
    if (real)
      void flushRaid(save).then((err) => {
        if (note.active) fit(note.setText(err ?? '길드 점수에 합산했어요!').setColor(hex(err ? C.bad : C.good)), 560);
      });
    c.add(button(this, W / 2 - 140, 790, 240, 80, '길드', () => this.scene.start('Guild'), C.panelLight, 28).root);
    const left = raidLeft(save);
    const again = button(this, W / 2 + 140, 790, 240, 80, real ? `다시 도전 (${left})` : '다시 연습', () => this.scene.start('Battle', { mode: real ? 'raid' : 'practice' }), 0x3f9560, 24);
    again.setEnabled(!real || left > 0);
    c.add(again.root);
  }

  /** 무한 균열 결과: 막아낸 웨이브 수가 점수 */
  private finishEndless() {
    const save = load();
    const n = this.waveIdx;
    const gold = Math.round(endlessGold(n) * (1 + 0.3 * this.b('gold')));
    save.gold += gold;
    persist();
    void publish(save);
    this.endlessNew && n > 0 ? sfx.win() : sfx.lose();
    const c = this.add.container(0, 0).setDepth(3000);
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setInteractive());
    c.add(panel(this, W / 2, 640, 600, 580, C.panel, C.gold));
    c.add(txt(this, W / 2, 420, '무한 균열', 40, C.accent, true));
    c.add(txt(this, W / 2, 500, `${n}웨이브 돌파`, 50, C.white, true));
    c.add(txt(this, W / 2, 565, this.endlessNew && n > 0 ? '최고 기록 갱신!' : `최고 기록 ${save.endlessBest}웨이브`, 26, C.gold, true));
    c.add(txt(this, W / 2, 635, `+${gold.toLocaleString()} 골드`, 30, C.gold, true));
    if (this.endlessGems) c.add(txt(this, W / 2, 685, `기록 보상 +${this.endlessGems} 보석`, 26, RARITY_COLOR.rare, true));
    c.add(button(this, W / 2 - 140, 790, 240, 80, '로비', () => this.scene.start('Menu'), C.panelLight, 28).root);
    c.add(button(this, W / 2 + 140, 790, 240, 80, '다시 도전', () => this.scene.start('Battle', { mode: 'endless' }), 0x3f9560, 26).root);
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
    // 예약된 일(배너 넘김, 합체 연출 끝, 투사체 등)도 같이 멈춘다
    this.time.paused = this.paused;
    if (!this.paused) return this.pauseLayer?.destroy();
    const c = (this.pauseLayer = this.add.container(0, 0).setDepth(4000));
    c.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6).setInteractive());
    c.add(panel(this, W / 2, 600, 460, 360));
    c.add(txt(this, W / 2, 480, '일시정지', 40, C.white, true));
    c.add(button(this, W / 2, 590, 300, 80, '계속하기', () => this.togglePause(), 0x3f9560, 28).root);
    c.add(button(this, W / 2, 690, 300, 80, this.endless || this.raid ? '여기서 끝내기' : '포기하고 나가기', () => {
      if (!this.endless && !this.raid) return void (persist(), this.scene.start('Menu'));
      this.togglePause();
      this.finish(false);
    }, 0xb04848, 24).root);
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
    const rot = Math.atan2(ty - y, tx - x) + Math.PI / 2;
    const p = this.add.image(x, y, key === 'orb' ? 'glow' : key).setDepth(501).setRotation(rot);
    if (key === 'orb') p.setDisplaySize(34, 34);
    else p.setTint(tint).setScale(1.15);
    // 빛 꼬리
    const tail = this.add.image(x, y, 'streak').setOrigin(0.5, 0.05).setTint(key === 'orb' ? tint : 0xfff3c8).setDepth(500).setRotation(rot).setScale(key === 'orb' ? 1.5 : 0.7, 1).setAlpha(key === 'orb' ? 0.95 : 0.6);
    const dur = (Phaser.Math.Distance.Between(x, y, tx, ty) / speed) * 1000;
    this.tweens.add({ targets: [p, tail], x: tx, y: ty, duration: Math.max(60, dur), onComplete: () => (p.destroy(), tail.destroy(), hit()) });
  }

  private slash(x: number, y: number, color: number) {
    const a = Phaser.Math.Between(-40, 40) + (Math.random() < 0.5 ? 180 : 0);
    const g = this.add.image(x, y, 'crescent').setTint(color).setDepth(500).setAngle(a).setScale(0.5);
    this.tweens.add({ targets: g, scale: 1, angle: a + 50, duration: 110, ease: 'Quad.out' });
    this.tweens.add({ targets: g, alpha: 0, delay: 90, duration: 110, onComplete: () => g.destroy() });
  }

  /** 빛이 번지고 고리가 퍼지는 폭발 */
  private flash(x: number, y: number, color: number, r: number) {
    const c = this.add.image(x, y, 'glow').setTint(color).setDisplaySize(r * 2.3, r * 2.3).setDepth(600).setAlpha(0.75);
    this.tweens.add({ targets: c, alpha: 0, scale: c.scale * 1.25, duration: 280, onComplete: () => c.destroy() });
    const ring = this.add.image(x, y, 'ring').setTint(color).setDisplaySize(r, r).setDepth(601);
    this.tweens.add({ targets: ring, alpha: 0, scale: (r * 2.2) / 128, duration: 300, ease: 'Cubic.out', onComplete: () => ring.destroy() });
  }

  /** 조각이 튄다. spread 가 있으면 그 폭 안에서 고르게 */
  private shards(x: number, y: number, color: number, n: number, spread = 0) {
    this.shardFx.setParticleTint(color);
    if (!spread) return void this.shardFx.explode(n, x, y);
    for (let i = 0; i < n; i += 2) this.shardFx.explode(2, x + Phaser.Math.Between(-spread, spread), y + Phaser.Math.Between(-spread / 2, spread / 2));
  }

  /** 처치: 하얗게 번쩍 → 부풀었다 터지며 조각이 튀고, 영혼이 스킬 칸으로 날아가 충전한다 */
  private killFx(e: EnemyRt) {
    const boss = !!e.def.boss;
    const color = GORE[e.def.id] ?? 0xff8a7a;
    const down = texKey(`${e.def.id}_down`);
    e.img.setData('pose', -1).setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    if (this.textures.exists(down)) e.img.setTexture(down);
    e.bar.clear();
    this.tweens.killTweensOf(e.body);
    this.tweens.add({ targets: e.view, scale: 1.3, duration: 70, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: e.view, scaleX: 1.6, scaleY: 0.1, alpha: 0, duration: 110, onComplete: () => e.view.destroy() }) });
    this.shards(e.x, e.y, color, boss ? 60 : e.affix ? 18 : 9);
    const pop = this.add.image(e.x, e.y, 'ring').setTint(color).setDisplaySize(e.def.size * 0.5, e.def.size * 0.5).setDepth(555);
    this.tweens.add({ targets: pop, scale: pop.scale * 3.2, alpha: 0, duration: 260, ease: 'Cubic.out', onComplete: () => pop.destroy() });
    if (boss) {
      this.cameras.main.shake(500, 0.016);
      this.cameras.main.flash(220, 255, 240, 200);
      sfx.boom();
      for (let i = 0; i < 6; i++)
        this.time.delayedCall(i * 90, () => {
          const [x, y] = [e.x + Phaser.Math.Between(-80, 80), e.y + Phaser.Math.Between(-70, 70)];
          this.flash(x, y, i % 2 ? 0xffd27a : color, 80);
          this.shards(x, y, color, 14);
        });
    }
    if (this.soulCount < 16) {
      this.soulCount++;
      const i = Phaser.Math.Between(0, this.skills.length - 1);
      const soul = this.add.image(e.x, e.y, 'glow').setTint(this.skills[i].def.color).setDisplaySize(30, 30).setDepth(870);
      const mx = e.x + Phaser.Math.Between(-120, 120);
      const [x0, y0] = [e.x, e.y];
      this.tweens.addCounter({
        from: 0, to: 1, duration: 480, delay: 80, ease: 'Quad.in',
        onUpdate: (tw) => {
          const k = tw.getValue() ?? 0;
          const a = (1 - k) * (1 - k);
          const b = 2 * k * (1 - k);
          soul.setPosition(a * x0 + b * mx + k * k * slotX(i), a * y0 + b * (y0 - 60) + k * k * SLOT_Y);
        },
        onComplete: () => (soul.destroy(), this.soulCount--),
      });
    }
    if (this.combo >= 5) {
      this.comboTxt.setText(`${this.combo} 연속 처치!`);
      this.tweens.killTweensOf(this.comboTxt);
      this.comboTxt.setAlpha(1).setScale(Math.min(1.35, 1.1 + this.combo * 0.01));
      this.tweens.add({ targets: this.comboTxt, scale: 1, duration: 140 });
      this.tweens.add({ targets: this.comboTxt, alpha: 0, delay: 800, duration: 250 });
    }
  }

  private hitNumber(x: number, y: number, n: number, color: number, scale: number) {
    const v = Math.max(1, Math.round(n));
    const t = this.add.bitmapText(x, y, DMG_FONT, v >= 10_000 ? `${Math.floor(v / 1000)}K` : `${v}`).setOrigin(0.5).setTint(color).setDepth(700).setScale(scale * 1.35);
    this.tweens.add({ targets: t, scale, duration: 90 });
    this.tweens.add({ targets: t, y: y - 40, duration: 460, ease: 'Quad.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 260, duration: 200, onComplete: () => t.destroy() });
  }

  private dust(x: number, y: number, n = 6) {
    for (let i = 0; i < Math.ceil(n / 2); i++) {
      const p = this.add.image(x + Phaser.Math.Between(-14, 14), y, 'puff').setScale(0.5).setAlpha(0.75).setTint(0xe6e2ee).setDepth(180);
      this.tweens.add({ targets: p, x: x + Phaser.Math.Between(-46, 46), y: y - Phaser.Math.Between(4, 30), scale: 1.1, alpha: 0, duration: 320 + Math.random() * 200, onComplete: () => p.destroy() });
    }
  }

  private floatText(x: number, y: number, s: string, color: number, size = 20) {
    const t = txt(this, x, y, s, size, color, true).setDepth(700);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 520, onComplete: () => t.destroy() });
  }
}
