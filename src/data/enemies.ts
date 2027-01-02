/** 스킬 속성. 몬스터마다 약한 속성이 하나 있다 */
export type Element = 'volt' | 'fire' | 'ice' | 'light' | 'force';
export const ELEMENTS: Record<Element, { name: string; color: number }> = {
  volt: { name: '번개', color: 0x8fd4ff },
  fire: { name: '불', color: 0xff9a5a },
  ice: { name: '얼음', color: 0xa8ecff },
  light: { name: '빛', color: 0xffe68a },
  force: { name: '힘', color: 0xe0b070 },
};
/** 약점 속성 스킬의 피해 배율 */
export const WEAK_MUL = 1.5;

export interface EnemyDef {
  id: string;
  name: string;
  /** 약한 속성 (길드 레이드 보스는 없음) */
  weak?: Element;
  hp: number;
  atk: number;
  cd: number;
  /** px/초 */
  speed: number;
  /** 0 이면 근접. >0 이면 해당 px 거리에서 멈춰서 사격 */
  range: number;
  /** 유닛을 무시하고 날아감 */
  flying?: boolean;
  /** 기지 도달 시 깎는 기지 체력 */
  leak: number;
  /** 표시 크기(px) */
  size: number;
  boss?: boolean;
  /** 도감·스테이지 정보에 보여 주는 특징 */
  trait: string;
}

/** 길드 레이드 보스 */
export const RAID_BOSS = 'riftlord';

export const ENEMIES: Record<string, EnemyDef> = {
  slime: { id: 'slime', name: '균열 슬라임', weak: 'volt', hp: 45, atk: 6, cd: 1.0, speed: 42, range: 0, leak: 1, size: 58, trait: '특징 없는 기본 몬스터' },
  goblin: { id: 'goblin', name: '고블린', weak: 'fire', hp: 30, atk: 5, cd: 0.7, speed: 85, range: 0, leak: 1, size: 54, trait: '빠르게 빈틈으로 파고든다' },
  orc: { id: 'orc', name: '오크 전사', weak: 'ice', hp: 170, atk: 16, cd: 1.3, speed: 28, range: 0, leak: 2, size: 76, trait: '느리지만 단단하다. 성벽 피해 2' },
  skeleton: { id: 'skeleton', name: '해골 궁수', weak: 'light', hp: 50, atk: 9, cd: 1.4, speed: 40, range: 240, leak: 1, size: 58, trait: '멀리서 활을 쏜다' },
  bat: { id: 'bat', name: '공허 박쥐', weak: 'volt', hp: 32, atk: 0, cd: 1, speed: 70, range: 0, flying: true, leak: 1, size: 68, trait: '용사를 무시하고 성벽으로 날아간다' },
  golem: { id: 'golem', name: '균열 골렘', weak: 'force', hp: 1600, atk: 45, cd: 3.2, speed: 16, range: 0, leak: 10, size: 150, boss: true, trait: '내려찍기로 주변 용사를 한꺼번에 공격' },
  // ── v0.6 ─────────────────────────────────────────
  shielder: { id: 'shielder', name: '방패병', weak: 'force', hp: 130, atk: 10, cd: 1.2, speed: 34, range: 0, leak: 1, size: 70, trait: '화살 피해를 60% 막는다. 마법·근접으로 잡자' },
  shaman: { id: 'shaman', name: '치유 주술사', weak: 'volt', hp: 70, atk: 6, cd: 1.6, speed: 36, range: 200, leak: 1, size: 59, trait: '주변 몬스터를 계속 치유한다. 먼저 잡자' },
  splitter: { id: 'splitter', name: '분열 슬라임', weak: 'fire', hp: 90, atk: 9, cd: 1.1, speed: 38, range: 0, leak: 1, size: 72, trait: '쓰러지면 새끼 슬라임 2마리로 나뉜다' },
  slimelet: { id: 'slimelet', name: '새끼 슬라임', weak: 'fire', hp: 18, atk: 4, cd: 0.8, speed: 70, range: 0, leak: 1, size: 38, trait: '분열 슬라임에서 나온다. 작고 빠르다' },
  boneking: { id: 'boneking', name: '해골왕', weak: 'light', hp: 1250, atk: 38, cd: 2.8, speed: 17, range: 0, leak: 10, size: 150, boss: true, trait: '싸우는 동안 해골 궁수를 계속 불러낸다' },
  voideye: { id: 'voideye', name: '심연의 눈', weak: 'fire', hp: 1300, atk: 30, cd: 3.0, speed: 18, range: 300, leak: 10, size: 150, boss: true, trait: '한 열 전체를 꿰뚫는 광선을 쏜다' },
  riftlord: { id: 'riftlord', name: '균열의 군주', hp: 1, atk: 30, cd: 2.6, speed: 40, range: 0, leak: 8, size: 190, boss: true, trait: '쓰러지지 않는다. 시간이 갈수록 강해진다' },
};

/** 무리: 보스가 아닌 몬스터는 수를 이만큼 늘리고, 한 마리의 체력·공격은 그만큼 낮춘다 (총량은 같고 잡는 재미는 크게) */
export const HORDE = 2;
export const horde = (id: string, n: number) => (ENEMIES[id].boss ? n : Math.round(n * HORDE));

/** 도감 순서 (길드 레이드 보스는 쓰러지지 않으므로 뺀다) */
export const ENEMY_IDS = Object.keys(ENEMIES).filter((id) => id !== RAID_BOSS);
/** 방패병이 막는 원거리(화살) 피해 비율 */
export const SHIELD_BLOCK = 0.6;
