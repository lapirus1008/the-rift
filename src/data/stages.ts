/**
 * 스테이지 = 곡선으로 생성 (6챕터 × 10스테이지 = 60)
 *
 * 레벨 디자인 의도
 *  - 1~30 (챕터 1~3): 무료 진행으로 술술. 적 강도가 완만하게 오르고, 첫 클리어 보상만으로도 강화가 따라간다.
 *  - 31~  (챕터 4~): +30% 계단 후 적 강도가 스테이지마다 4.5%씩 복리로 상승 → 무료 성장 속도를 앞지른다.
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

export const STAGES_PER_CHAPTER = 10;
/** 여기까지는 무료로 쉽게 */
export const EASY_UNTIL = 30;

export const CHAPTERS = [
  { name: '균열 입구', pool: ['slime', 'goblin', 'orc'] },
  { name: '해골 회랑', pool: ['slime', 'goblin', 'skeleton', 'orc'] },
  { name: '박쥐 동굴', pool: ['goblin', 'bat', 'skeleton', 'orc'] },
  { name: '오크 전초기지', pool: ['goblin', 'orc', 'skeleton', 'bat'] },
  { name: '공허의 숲', pool: ['slime', 'bat', 'skeleton', 'orc'] },
  { name: '균열의 심장', pool: ['goblin', 'orc', 'skeleton', 'bat'] },
];

/** 적 1마리가 차지하는 '예산' */
const COST: Record<string, number> = { slime: 1, goblin: 0.8, skeleton: 1.5, bat: 1.2, orc: 3 };

export function stagePower(id: number): number {
  if (id <= EASY_UNTIL) return 1.7 + 0.075 * (id - 1); // 1.7 → 3.9
  // 챕터 4 진입 시 +30% 계단 → "여기서부터 막힌다"는 체감, 이후 4.5%씩 복리
  return (1.7 + 0.075 * (EASY_UNTIL - 1)) * 1.5 * Math.pow(1.045, id - EASY_UNTIL); // 31: 6.1, 40: 9.0, 50: 14.0, 60: 21.8
}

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
    let budget = 6 + w * 2.2 + Math.min(10, id * 0.12);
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
    if (boss && last) counts.set('golem', 1);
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
    baseHp: 20,
    reward: 150 + 40 * id,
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
export const WALL_RATIO = 2.1;
export function recommendedLevel(stage: StageDef): number {
  // 31+ 보스 스테이지는 마지막 웨이브 보스 때문에 +3 (30까지는 봇 테스트상 불필요)
  return Math.max(1, Math.ceil((stage.power / WALL_RATIO - 1) / 0.15 + 1) + (stage.boss && stage.id > EASY_UNTIL ? 3 : 0));
}
