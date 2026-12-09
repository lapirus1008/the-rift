/**
 * 가득 찬 열에 용사를 떨어뜨리면 버리지 않고 맨 앞 용사가 흡수한다 ("훈련").
 * 판이 꽉 차도 뽑은 용사가 헛되지 않게 → 막힘 없이 계속 성장.
 */
export const FEED_MAX = 4;
export const FEED_ATK = 0.08;
export const FEED_HP = 0.06;

export interface Feedable {
  atk: number;
  hp: number;
  maxHp: number;
  fed: number;
}

/** 흡수 결과: 강화되면 true, 이미 최대면 회복만 하고 false */
export function feedUnit(u: Feedable): boolean {
  const grow = u.fed < FEED_MAX;
  if (grow) {
    u.fed++;
    u.atk *= 1 + FEED_ATK;
    u.maxHp *= 1 + FEED_HP;
  }
  u.hp = u.maxHp;
  return grow;
}
