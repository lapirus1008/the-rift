export type UnitRole = '탱커' | '근접' | '원거리' | '마법' | '지원';
/** common = 기본 용사(스테이지 해금), 나머지 = 소환으로만 획득하는 특별 용사 */
export type Rarity = 'common' | 'rare' | 'epic' | 'legend';

export interface UnitDef {
  id: string;
  name: string;
  role: UnitRole;
  rarity: Rarity;
  hp: number;
  atk: number;
  /** 공격 간격(초) */
  cd: number;
  /** 사거리(칸 단위, 자기 위치 기준 반경) */
  range: number;
  /** 동시에 붙잡아 둘 수 있는 근접 적 수 — 넘치는 적은 옆으로 빠져나간다 */
  block: number;
  /** 특성 한 줄 설명 */
  trait: string;
  /** common 전용: 이 스테이지를 클리어하면 해금 (0 = 처음부터 보유) */
  unlockStage: number;
  color: number;
}

const u = (d: Omit<UnitDef, 'block' | 'unlockStage'> & Partial<Pick<UnitDef, 'block' | 'unlockStage'>>): UnitDef => ({
  block: 4, unlockStage: 0, ...d,
});

export const UNITS: Record<string, UnitDef> = {
  // ── 기본 용사 ───────────────────────────────────────
  knight: u({
    id: 'knight', name: '기사', role: '탱커', rarity: 'common', hp: 260, atk: 12, cd: 0.9, range: 0.6, block: 8,
    trait: '적 8명까지 붙잡음. 열 맨 앞이면 받는 피해 35% 감소', color: 0xa8b5c8,
  }),
  archer: u({
    id: 'archer', name: '궁수', role: '원거리', rarity: 'common', hp: 70, atk: 13, cd: 0.8, range: 3.5, block: 2,
    trait: '열의 맨 뒤(첫 번째로 놓인 칸)에 있으면 공격속도 +50%', color: 0x4a9a4a,
  }),
  spear: u({
    id: 'spear', name: '창병', role: '근접', rarity: 'common', hp: 130, atk: 17, cd: 1.0, range: 1.6,
    trait: '주변 적 2명을 동시에 찌름. 탱커 바로 뒤가 명당', color: 0xc8423b,
  }),
  priest: u({
    id: 'priest', name: '사제', role: '지원', rarity: 'common', hp: 80, atk: 0, cd: 1.0, range: 0, block: 2,
    trait: '바로 앞 칸 아군을 치유. 앞이 비어 있으면 자신만 절반 효율로 치유', color: 0xf4f4f4,
  }),
  mage: u({
    id: 'mage', name: '마법사', role: '마법', rarity: 'common', hp: 60, atk: 22, cd: 1.6, range: 3, block: 2,
    trait: '적이 뭉친 곳에 범위 폭발', color: 0x7b4bb3,
  }),
  bomber: u({
    id: 'bomber', name: '폭탄병', role: '근접', rarity: 'common', hp: 90, atk: 10, cd: 1.0, range: 0.6,
    trait: '쓰러지면 대폭발(공격력×12). 맨 앞에 두면 위험하지만 강력', color: 0x6c7a91,
  }),
  bard: u({
    id: 'bard', name: '음유시인', role: '지원', rarity: 'common', hp: 85, atk: 6, cd: 1.0, range: 2.5, block: 2,
    trait: '같은 높이(가로) 좌우 아군 공격력 +35%, 공속 +20%', unlockStage: 1, color: 0xe8803a,
  }),
  frost: u({
    id: 'frost', name: '빙결사', role: '마법', rarity: 'common', hp: 65, atk: 8, cd: 1.1, range: 3.2, block: 2,
    trait: '맞은 적 이동/공격속도 45% 감소 (2초)', unlockStage: 2, color: 0x7fe3f0,
  }),

  // ── 특별 용사 (소환) ─ 배치 규칙 자체를 비트는 특성으로 "갖고 싶게" ─────────
  guard: u({
    id: 'guard', name: '철벽 가드', role: '탱커', rarity: 'rare', hp: 380, atk: 10, cd: 1.0, range: 0.6, block: 12,
    trait: '적 12명까지 붙잡음. 같은 높이 좌우 아군이 받는 피해 25% 감소', color: 0xf0cf4a,
  }),
  sniper: u({
    id: 'sniper', name: '저격수', role: '원거리', rarity: 'rare', hp: 70, atk: 34, cd: 1.8, range: 99, block: 2,
    trait: '맵 전체에서 체력이 가장 높은 적을 저격. 맨 뒤 칸이면 피해 2배', color: 0x6c7a91,
  }),
  twin: u({
    id: 'twin', name: '쌍둥이 검사', role: '근접', rarity: 'epic', hp: 150, atk: 16, cd: 0.55, range: 0.8,
    trait: '떨어뜨리면 옆 열에도 쌍둥이가 함께 떨어짐 (배치 1번에 2명!)', color: 0x7fe3f0,
  }),
  oracle: u({
    id: 'oracle', name: '점성술사', role: '마법', rarity: 'epic', hp: 90, atk: 18, cd: 1.2, range: 3.2, block: 2,
    trait: '보드에 있으면 NEXT 5개까지 보이고 배치 시간 +4초', color: 0x3f6fc6,
  }),
  riftchild: u({
    id: 'riftchild', name: '균열의 아이', role: '마법', rarity: 'legend', hp: 120, atk: 30, cd: 1.0, range: 3.5, block: 2,
    trait: '0성 용사 누구와도 합쳐져 1성으로! 1성 위에는 함께 서고, 균열의 아이끼리도 합체', color: 0xb48ae0,
  }),
  dragon: u({
    id: 'dragon', name: '용기사', role: '탱커', rarity: 'legend', hp: 420, atk: 26, cd: 1.0, range: 0.8, block: 10,
    trait: '열 맨 앞에 서면 화염 브레스로 앞쪽 넓은 범위를 불태움', color: 0xc8423b,
  }),
};

export const UNIT_IDS = Object.keys(UNITS);
export const SPECIAL_IDS = UNIT_IDS.filter((id) => UNITS[id].rarity !== 'common');

export const RARITY_NAME: Record<Rarity, string> = { common: '기본', rare: '희귀', epic: '영웅', legend: '전설' };
export const RARITY_COLOR: Record<Rarity, number> = {
  common: 0x8a80a8, rare: 0x5aa0ff, epic: 0xc07cff, legend: 0xffc83a,
};
/** 가방에 같은 용사를 넣을 수 있는 최대 개수 */
export const RARITY_COPIES: Record<Rarity, number> = { common: 3, rare: 2, epic: 2, legend: 1 };

/**
 * 성급(합체) 배율. 같은 용사·같은 성급끼리만 합체 → ★2 = 2명, ★3 = 4명, ★4 = 8명.
 * ★2 1.9배, ★3 4배, ★4 10배 (★4가 나오면 그 판은 거의 클리어)
 */
export const starMul = (star: number) => [1, 1, 1.9, 4, 10][star] ?? 1;
/** 성급 표시: ★1은 별 없음, ★2부터 별 1개씩 (★4 = 별 3개) */
export const starMarks = (star: number) => '★'.repeat(Math.max(0, star - 1));
/** 화면에 쓰는 성급 이름 = 보이는 별 개수 (내부 1 → 0성, 내부 4 → 3성) */
export const starName = (star: number) => `${star - 1}성`;
/** 강화 레벨 배율: Lv당 +15% (Lv10 = 2.35배, Lv20 = 3.85배, Lv30 = 5.35배) */
export const levelMul = (lv: number) => 1 + 0.15 * (lv - 1);
/** 각성 배율: 단계마다 +15% */
export const awakenMul = (aw: number) => 1 + 0.15 * aw;
export const MAX_AWAKEN = 5;
/**
 * 각성 1~5단계에 드는 같은 용사 카드 수. 특별 용사는 중복 소환, 기본 용사는 스테이지 승리로 모은다.
 * 희귀·영웅·전설이 모두 약 340회 소환에 끝나게 맞췄다. 근거: docs/LEVEL_DESIGN.md v0.8.3
 */
export const AWAKEN_CARDS: Record<Rarity, number[]> = {
  common: [2, 8, 20, 35, 65], rare: [2, 8, 20, 35, 65], epic: [1, 2, 5, 10, 15], legend: [1, 1, 1, 1, 1],
};
/** 각성 1~5단계에 드는 골드 (등급 공통) */
export const AWAKEN_GOLD = [1000, 3000, 6000, 12000, 25000];
/** 강화 비용: 레벨이 오를수록 가파르게 (Lv10→11 약 950, Lv20→21 약 2.7천, Lv29→30 약 4.7천). 근거: docs/LEVEL_DESIGN.md */
export const upgradeCost = (lv: number) => Math.round((30 * Math.pow(lv, 1.5)) / 10) * 10;
/** Lv1 에서 lv 까지 든 골드 */
export const spentGold = (lv: number, cost = upgradeCost) => {
  let g = 0;
  for (let l = 1; l < lv; l++) g += cost(l);
  return g;
};
/** 0.6.6 까지의 비용. 낮아진 만큼 돌려줄 때만 쓴다 (save.ts) */
export const oldUpgradeCost = (lv: number) => Math.round((30 * Math.pow(lv, 1.65)) / 10) * 10;
export const MAX_LEVEL = 30;
