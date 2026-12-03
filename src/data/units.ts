export type UnitRole = '탱커' | '근접' | '원거리' | '마법' | '지원';

export interface UnitDef {
  id: string;
  name: string;
  role: UnitRole;
  hp: number;
  atk: number;
  /** 공격 간격(초) */
  cd: number;
  /** 사거리(칸 단위). 자기 앞 모서리부터 적까지 거리 */
  range: number;
  /** 특성 한 줄 설명 — 배치 순서와 관련된 핵심 정보 */
  trait: string;
  /** 이 스테이지를 클리어하면 해금 (0 = 처음부터 보유) */
  unlockStage: number;
  color: number;
}

export const UNITS: Record<string, UnitDef> = {
  knight: {
    id: 'knight', name: '기사', role: '탱커', hp: 260, atk: 12, cd: 0.9, range: 0.6,
    trait: '열의 맨 앞에 있으면 받는 피해 35% 감소', unlockStage: 0, color: 0xa8b5c8,
  },
  archer: {
    id: 'archer', name: '궁수', role: '원거리', hp: 70, atk: 13, cd: 0.8, range: 6,
    trait: '열의 맨 뒤(첫 번째로 놓인 칸)에 있으면 공격속도 +50%', unlockStage: 0, color: 0x4a9a4a,
  },
  spear: {
    id: 'spear', name: '창병', role: '근접', hp: 130, atk: 17, cd: 1.0, range: 1.7,
    trait: '두 칸 앞까지 찌르며 적 2명 관통. 맨 앞 바로 뒤가 명당', unlockStage: 0, color: 0xc8423b,
  },
  priest: {
    id: 'priest', name: '사제', role: '지원', hp: 80, atk: 0, cd: 1.0, range: 0,
    trait: '바로 앞 칸 아군을 치유. 앞이 비어 있으면 자신만 절반 효율로 치유', unlockStage: 0, color: 0xf4f4f4,
  },
  mage: {
    id: 'mage', name: '마법사', role: '마법', hp: 60, atk: 22, cd: 1.6, range: 5,
    trait: '좌우 열까지 포함한 3열 중 가장 가까운 적에게 범위 폭발', unlockStage: 0, color: 0x7b4bb3,
  },
  bomber: {
    id: 'bomber', name: '폭탄병', role: '근접', hp: 90, atk: 10, cd: 1.0, range: 0.6,
    trait: '쓰러지면 대폭발(공격력×12). 맨 앞에 두면 위험하지만 강력', unlockStage: 0, color: 0x6c7a91,
  },
  bard: {
    id: 'bard', name: '음유시인', role: '지원', hp: 85, atk: 6, cd: 1.0, range: 3,
    trait: '같은 높이(가로) 좌우 아군 공격력 +35%, 공속 +20%', unlockStage: 1, color: 0xe8803a,
  },
  frost: {
    id: 'frost', name: '빙결사', role: '마법', hp: 65, atk: 8, cd: 1.1, range: 5,
    trait: '맞은 적 이동/공격속도 45% 감소 (2초)', unlockStage: 2, color: 0x7fe3f0,
  },
};

export const UNIT_IDS = Object.keys(UNITS);

/** 별(합체) 배율: ★1=1, ★2=1.9, ★3=3.6 */
export const starMul = (star: number) => [1, 1, 1.9, 3.6][star] ?? 1;
/** 강화 레벨 배율: Lv당 +10% */
export const levelMul = (lv: number) => 1 + 0.1 * (lv - 1);
export const upgradeCost = (lv: number) => 40 * lv;
export const MAX_LEVEL = 10;
