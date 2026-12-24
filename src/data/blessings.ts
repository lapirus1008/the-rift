/**
 * 균열 축복: 웨이브를 막을 때마다 3장 중 1장을 고르는 이번 판 한정 강화 (로그라이트 선택).
 * 같은 판에서도 고르는 축복에 따라 배치 전략이 달라지게 → 반복 플레이(노가다)도 매번 다르게.
 */
import type { Rng } from '../core/Bag';

export type BlessId = 'atk' | 'spd' | 'hp' | 'ranged' | 'tank' | 'heal' | 'draw' | 'base' | 'wild' | 'gold' | 'skill' | 'merge';

export interface Blessing {
  id: BlessId;
  name: string;
  desc: string;
  /** 카드 색 */
  color: number;
  /** 뽑힐 가중치 */
  weight: number;
  /** 한 판에 최대 중첩 */
  max: number;
}

export const BLESSINGS: Blessing[] = [
  { id: 'atk', name: '분노의 균열', desc: '모든 용사 공격력 +12%', color: 0xe85a5a, weight: 10, max: 5 },
  { id: 'spd', name: '가속의 균열', desc: '모든 용사 공격속도 +12%', color: 0xf0cf4a, weight: 10, max: 5 },
  { id: 'hp', name: '강철 피부', desc: '모든 용사 최대 체력 +20%\n(지금 바로 회복)', color: 0x5fd47a, weight: 8, max: 4 },
  { id: 'ranged', name: '매의 눈', desc: '원거리·마법 용사\n공격력 +25%', color: 0x7fe3f0, weight: 8, max: 3 },
  { id: 'tank', name: '철의 의지', desc: '탱커·근접 용사가\n받는 피해 -15%', color: 0xa8b5c8, weight: 8, max: 3 },
  { id: 'heal', name: '생명의 샘', desc: '웨이브 종료 회복\n40% → +30%p', color: 0x9fe8b0, weight: 6, max: 2 },
  { id: 'draw', name: '지원군', desc: '다음 웨이브부터\n배치 용사 +1명', color: 0xb48ae0, weight: 5, max: 2 },
  { id: 'base', name: '방벽 수리', desc: '성벽 내구도 +12', color: 0x5aa0ff, weight: 7, max: 9 },
  { id: 'wild', name: '균열 조각', desc: '다음 웨이브 첫 용사가\n[균열의 아이]\n(0성 누구와도 합체)', color: 0xffc83a, weight: 5, max: 3 },
  { id: 'merge', name: '공명', desc: '합체할 때마다 그 용사\n공격력 +8% (이번 판)', color: 0xff7ad9, weight: 6, max: 3 },
  { id: 'gold', name: '탐욕', desc: '클리어 골드 +30%', color: 0xf0a83a, weight: 5, max: 2 },
  { id: 'skill', name: '뇌운', desc: '스킬 모두 즉시 충전\n+ 스킬 피해 +40%', color: 0x6f9bff, weight: 6, max: 3 },
];

export const BLESS_BY_ID = Object.fromEntries(BLESSINGS.map((b) => [b.id, b])) as Record<BlessId, Blessing>;

/**
 * 중복 없이 n장 뽑기. 최대 중첩에 도달했거나 지금 쓸모없는 축복(조건 함수가 false)은 제외.
 */
export function rollBlessings(
  owned: Partial<Record<BlessId, number>>, n: number, rng: Rng, usable: (id: BlessId) => boolean = () => true,
): Blessing[] {
  const pool = BLESSINGS.filter((b) => (owned[b.id] ?? 0) < b.max && usable(b.id));
  const out: Blessing[] = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((a, b) => a + b.weight, 0);
    let x = rng() * total;
    const i = pool.findIndex((b) => (x -= b.weight) < 0);
    out.push(pool.splice(i < 0 ? pool.length - 1 : i, 1)[0]);
  }
  return out;
}
