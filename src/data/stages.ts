export interface WaveDef {
  /** [적 id, 마리 수] — 순서대로 섞여서 랜덤 열에 등장 */
  spawns: [string, number][];
  /** 등장 간격(초) */
  interval: number;
  /** 이번 웨이브 시작 전 가방에서 뽑아 배치하는 캐릭터 수 */
  draw: number;
}

export interface StageDef {
  id: number;
  name: string;
  /** 적 체력/공격 배율 */
  power: number;
  /** 배치 제한 시간(초) */
  placeTime: number;
  baseHp: number;
  reward: number;
  waves: WaveDef[];
}

const w = (draw: number, interval: number, ...spawns: [string, number][]): WaveDef => ({ spawns, interval, draw });

export const STAGES: StageDef[] = [
  {
    id: 1, name: '균열 입구', power: 1, placeTime: 15, baseHp: 20, reward: 120,
    waves: [
      w(5, 1.4, ['slime', 6]),
      w(3, 1.2, ['slime', 6], ['goblin', 4]),
      w(3, 1.1, ['goblin', 8], ['slime', 4]),
      w(3, 1.2, ['slime', 6], ['orc', 1], ['goblin', 4]),
      w(3, 1.0, ['orc', 2], ['slime', 8], ['goblin', 6]),
    ],
  },
  {
    id: 2, name: '해골 회랑', power: 1.3, placeTime: 14, baseHp: 20, reward: 160,
    waves: [
      w(5, 1.3, ['slime', 6], ['skeleton', 2]),
      w(3, 1.2, ['goblin', 6], ['skeleton', 3]),
      w(3, 1.1, ['orc', 2], ['skeleton', 3], ['slime', 4]),
      w(3, 1.0, ['goblin', 10], ['skeleton', 4]),
      w(3, 1.0, ['orc', 3], ['skeleton', 4], ['goblin', 6]),
      w(3, 0.9, ['orc', 4], ['skeleton', 6], ['slime', 8]),
    ],
  },
  {
    id: 3, name: '박쥐 동굴', power: 1.55, placeTime: 13, baseHp: 20, reward: 200,
    waves: [
      w(5, 1.2, ['slime', 6], ['bat', 3]),
      w(3, 1.1, ['goblin', 8], ['bat', 4]),
      w(3, 1.0, ['skeleton', 4], ['bat', 5], ['orc', 1]),
      w(3, 1.0, ['orc', 3], ['bat', 6], ['goblin', 6]),
      w(3, 0.9, ['skeleton', 6], ['bat', 8], ['slime', 6]),
      w(3, 0.9, ['orc', 4], ['bat', 8], ['skeleton', 4], ['goblin', 6]),
    ],
  },
  {
    id: 4, name: '오크 전초기지', power: 1.8, placeTime: 12, baseHp: 20, reward: 240,
    waves: [
      w(5, 1.1, ['orc', 2], ['goblin', 6]),
      w(3, 1.0, ['orc', 3], ['skeleton', 4]),
      w(3, 1.0, ['orc', 4], ['bat', 5], ['goblin', 6]),
      w(3, 0.9, ['orc', 5], ['skeleton', 5]),
      w(3, 0.9, ['orc', 6], ['bat', 6], ['goblin', 10]),
      w(3, 0.8, ['orc', 7], ['skeleton', 6], ['bat', 6]),
      w(3, 0.8, ['orc', 9], ['goblin', 12]),
    ],
  },
  {
    id: 5, name: '균열의 심장', power: 2.1, placeTime: 12, baseHp: 20, reward: 400,
    waves: [
      w(5, 1.0, ['slime', 8], ['goblin', 6], ['skeleton', 3]),
      w(3, 1.0, ['orc', 4], ['bat', 6]),
      w(3, 0.9, ['skeleton', 6], ['orc', 4], ['goblin', 8]),
      w(3, 0.9, ['orc', 6], ['bat', 8], ['skeleton', 4]),
      w(3, 0.8, ['orc', 8], ['goblin', 10], ['bat', 6]),
      w(3, 0.8, ['skeleton', 8], ['orc', 6], ['bat', 8]),
      w(3, 1.2, ['golem', 1], ['goblin', 10], ['skeleton', 4]),
    ],
  },
];
