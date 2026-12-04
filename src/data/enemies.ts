export interface EnemyDef {
  id: string;
  name: string;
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
}

export const ENEMIES: Record<string, EnemyDef> = {
  slime: { id: 'slime', name: '균열 슬라임', hp: 45, atk: 6, cd: 1.0, speed: 42, range: 0, leak: 1, size: 64 },
  goblin: { id: 'goblin', name: '고블린', hp: 30, atk: 5, cd: 0.7, speed: 85, range: 0, leak: 1, size: 60 },
  orc: { id: 'orc', name: '오크 전사', hp: 170, atk: 16, cd: 1.3, speed: 28, range: 0, leak: 2, size: 84 },
  skeleton: { id: 'skeleton', name: '해골 궁수', hp: 50, atk: 9, cd: 1.4, speed: 40, range: 240, leak: 1, size: 64 },
  bat: { id: 'bat', name: '공허 박쥐', hp: 32, atk: 0, cd: 1, speed: 70, range: 0, flying: true, leak: 1, size: 76 },
  golem: { id: 'golem', name: '균열 골렘', hp: 1600, atk: 45, cd: 3.2, speed: 16, range: 0, leak: 10, size: 150, boss: true },
};
