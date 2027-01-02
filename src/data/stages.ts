/**
 * 스테이지 = 곡선으로 생성 (6챕터 × 10스테이지 = 60)
 *
 * 레벨 디자인 의도
 *  - 1~30 (챕터 1~3): 무료 진행으로 술술. 적 강도가 완만하게 오르고, 첫 클리어 보상만으로도 강화가 따라간다.
 *  - 31~  (챕터 4~): 한 계단 뛴 뒤 적 강도가 스테이지마다 4.5%씩 복리로 상승 → 무료 성장 속도를 앞지른다.
 *    → 이전 스테이지 반복(골드 노가다), 소환(각성), 상점(골드/보석)으로 스펙을 올려야 뚫린다.
 *  - 챕터 마지막(×0)은 보스, 중간(×5)은 정예 웨이브.
 * 수치 검증: docs/LEVEL_DESIGN.md
 */
import { mulberry32 } from '../core/Bag';

export interface WaveDef {
  /** [적 id, 마리 수] */
  spawns: [string, number][];
  /** 등장 간격(초) */
  interval: number;
  /** 이번 웨이브 시작 전 가방에서 뽑아 배치하는 용사 수 */
  draw: number;
}

export interface StageDef {
  id: number;
  chapter: number;
  name: string;
  /** 적 체력/공격 배율 */
  power: number;
  /** 배치 제한 시간(초) */
  placeTime: number;
  baseHp: number;
  /** 첫 클리어 골드 (반복은 절반 이하) */
  reward: number;
  /** 첫 클리어 보석 */
  gems: number;
  boss: boolean;
  waves: WaveDef[];
}

/** 성벽 내구도 (몬스터 1마리 = 1 = 하트 반 칸) */
export const WALL_HP = 20;
export const STAGES_PER_CHAPTER = 10;
/** 여기까지는 무료로 쉽게 */
export const EASY_UNTIL = 30;

export const CHAPTERS = [
  { name: '균열 입구', pool: ['slime', 'goblin', 'orc'], boss: 'golem' },
  { name: '해골 회랑', pool: ['slime', 'goblin', 'skeleton', 'orc'], boss: 'boneking' },
  { name: '박쥐 동굴', pool: ['goblin', 'bat', 'skeleton', 'orc'], boss: 'voideye' },
  // 챕터 4부터 새 몬스터가 하나씩 합류 → 벽 구간에서도 새로운 문제를 풀게
  { name: '오크 전초기지', pool: ['goblin', 'orc', 'shielder', 'bat'], boss: 'golem' },
  { name: '공허의 숲', pool: ['splitter', 'shaman', 'skeleton', 'orc'], boss: 'boneking' },
  { name: '균열의 심장', pool: ['shielder', 'splitter', 'shaman', 'bat', 'skeleton'], boss: 'voideye' },
];

/** 적 1마리가 차지하는 '예산' */
const COST: Record<string, number> = { slime: 1, goblin: 0.8, skeleton: 1.5, bat: 1.2, orc: 3, shielder: 2.4, shaman: 2, splitter: 2.2 };

/** 챕터 4 진입 계단 → "여기서부터 막힌다"는 체감. 0.8.3 에서 각성을 고치며 1.15 → 1.32 (31단계부터 적 +15%) */
const WALL_STEP = 1.55;
/** 마지막 60단계는 웨이브 8개에 방패병이 이어져 같은 전투력에서 유독 어려웠다 → 마릿수만 줄여 다른 단계와 맞춤 (docs v0.8.3) */
const FINAL_EASE = 0.85;

export function stagePower(id: number): number {
  if (id <= EASY_UNTIL) return 1.7 + 0.075 * (id - 1); // 1.7 → 3.9
  return (1.7 + 0.075 * (EASY_UNTIL - 1)) * WALL_STEP * Math.pow(1.04, id - EASY_UNTIL); // 31: 6.2, 40: 8.9, 50: 13.2, 60: 19.5
}

/** 첫 클리어 골드. 31부터는 강화 비용이 빨리 오르므로 보상도 5%씩 복리로 (반복 판수가 끝없이 늘지 않게) */
export const stageReward = (id: number) =>
  id <= EASY_UNTIL ? 150 + 40 * id : Math.round(((150 + 40 * EASY_UNTIL) * Math.pow(1.05, id - EASY_UNTIL)) / 10) * 10;

function makeStage(id: number): StageDef {
  const ch = Math.floor((id - 1) / STAGES_PER_CHAPTER);
  const chapter = CHAPTERS[Math.min(ch, CHAPTERS.length - 1)];
  const idx = ((id - 1) % STAGES_PER_CHAPTER) + 1;
  const rng = mulberry32(id * 7919);
  const boss = idx === 10;
  const elite = idx === 5;
  const waveCount = Math.min(8, 5 + Math.floor(ch / 2) + (boss ? 1 : 0));

  // 1챕터 초반은 슬라임/고블린만, 오크는 4스테이지부터
  const pool = chapter.pool.filter((e) => !(id < 4 && e === 'orc'));

  const waves: WaveDef[] = [];
  for (let w = 0; w < waveCount; w++) {
    const last = w === waveCount - 1;
    let budget = (4 + w * 3.1 + Math.min(10, id * 0.12) * (0.6 + w * 0.16)) * (id === CHAPTERS.length * STAGES_PER_CHAPTER ? FINAL_EASE : 1);
    if (elite && last) budget *= 1.6;
    const counts = new Map<string, number>();
    // 웨이브마다 주력 적 2종을 골라 섞는다
    const picks = [pool[Math.floor(rng() * pool.length)], pool[Math.floor(rng() * pool.length)]];
    while (budget > 0.5) {
      const e = picks[Math.floor(rng() * picks.length)];
      counts.set(e, (counts.get(e) ?? 0) + 1);
      budget -= COST[e];
    }
    if (elite && last) counts.set('orc', (counts.get('orc') ?? 0) + 2);
    if (boss && last) counts.set(chapter.boss, 1);
    waves.push({
      spawns: [...counts.entries()],
      interval: Math.max(0.55, 1.35 - w * 0.06 - id * 0.006),
      draw: w === 0 ? 5 : 3,
    });
  }

  return {
    id,
    chapter: ch + 1,
    name: `${chapter.name} ${idx}`,
    power: Math.round(stagePower(id) * 100) / 100,
    placeTime: Math.max(10, 15 - Math.floor(id / 12)),
    baseHp: WALL_HP,
    reward: stageReward(id),
    gems: boss ? 100 : elite ? 60 : 40,
    boss,
    waves,
  };
}

export const STAGES: StageDef[] = Array.from({ length: CHAPTERS.length * STAGES_PER_CHAPTER }, (_, i) => makeStage(i + 1));

/**
 * 권장 레벨: 가방 평균 강화 배율 × WALL_RATIO ≥ 적 배율 이면 무난히 클리어.
 * WALL_RATIO 는 봇 테스트로 보정 (docs/LEVEL_DESIGN.md)
 */
export const WALL_RATIO = 1.95;
export function recommendedLevel(stage: StageDef): number {
  // 31+ 보스 스테이지는 마지막 웨이브 보스 때문에 +3 (30까지는 봇 테스트상 불필요)
  return Math.max(1, Math.ceil((stage.power / WALL_RATIO - 1) / 0.15 + 1) + (stage.boss && stage.id > EASY_UNTIL ? 3 : 0));
}

/** 권장 전투력: 가방 8명 × 100 × 강화 배율 (core/power.ts 의 bagPower 와 같은 기준) */
export const recommendedPower = (stage: StageDef) => Math.round(800 * (1 + 0.15 * (recommendedLevel(stage) - 1)));

// ── 무한 균열 ─────────────────────────────────────────────
/** 이 스테이지를 클리어하면 열린다 */
export const ENDLESS_UNLOCK = 5;
export const ENDLESS_MAX = 200;
const ENDLESS_TIERS: string[][] = [
  ['slime', 'goblin'], ['slime', 'goblin', 'skeleton', 'orc'], ['goblin', 'bat', 'skeleton', 'orc', 'splitter'],
  ['shielder', 'bat', 'orc', 'splitter', 'shaman'], ['shielder', 'splitter', 'shaman', 'bat', 'skeleton', 'orc'],
];
const ENDLESS_BOSSES = ['golem', 'boneking', 'voideye'];

/** n번째(1부터) 웨이브의 적 배율: 매 웨이브 16%씩 복리 */
export const endlessPower = (n: number) => 1.5 * Math.pow(1.16, n - 1);

/** 웨이브 구성은 고정 (모두 같은 순서로 도전) → 기록을 친구와 비교할 수 있게 */
export function endlessWave(n: number): WaveDef {
  const rng = mulberry32(n * 104729 + 17);
  const pool = ENDLESS_TIERS[Math.min(ENDLESS_TIERS.length - 1, Math.floor((n - 1) / 5))];
  let budget = Math.min(26, 6 + n * 0.9);
  const counts = new Map<string, number>();
  const picks = [pool[Math.floor(rng() * pool.length)], pool[Math.floor(rng() * pool.length)]];
  if (n % 10 === 0) {
    counts.set(ENDLESS_BOSSES[(n / 10 - 1) % ENDLESS_BOSSES.length], 1);
    budget *= 0.6;
  }
  while (budget > 0.5) {
    const e = picks[Math.floor(rng() * picks.length)];
    counts.set(e, (counts.get(e) ?? 0) + 1);
    budget -= COST[e];
  }
  return { spawns: [...counts.entries()], interval: Math.max(0.5, 1.25 - n * 0.02), draw: n === 1 ? 5 : 3 };
}

export function endlessStage(): StageDef {
  return {
    id: 0, chapter: 0, name: '무한 균열', power: endlessPower(1), placeTime: 13, baseHp: WALL_HP, reward: 0, gems: 0, boss: false,
    waves: Array.from({ length: ENDLESS_MAX }, (_, i) => endlessWave(i + 1)),
  };
}

/** 막아낸 웨이브 수에 따른 골드 (31스테이지 이전 반복 파밍과 시간당 비슷한 수준) */
export const endlessGold = (waves: number) => Math.round(waves * (30 + 5 * waves));
/** 최고 기록 보상 (한 번씩만): 3웨이브마다 보석 10, 6웨이브마다 20 (30웨이브까지 합계 150) */
export const ENDLESS_REWARDS = Array.from({ length: 10 }, (_, i) => ({ wave: (i + 1) * 3, gems: (i + 1) % 2 ? 10 : 20 }));
