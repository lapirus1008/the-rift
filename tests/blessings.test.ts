import { describe, it, expect } from 'vitest';
import { rollBlessings, BLESSINGS } from '../src/data/blessings';
import { mulberry32 } from '../src/core/Bag';

describe('균열 축복', () => {
  it('중복 없이 3장', () => {
    for (let seed = 1; seed < 50; seed++) {
      const r = rollBlessings({}, 3, mulberry32(seed));
      expect(r.length).toBe(3);
      expect(new Set(r.map((b) => b.id)).size).toBe(3);
    }
  });

  it('최대 중첩에 도달한 축복과 쓸모없는 축복은 안 나온다', () => {
    const owned = Object.fromEntries(BLESSINGS.filter((b) => b.id !== 'atk' && b.id !== 'spd').map((b) => [b.id, b.max]));
    const r = rollBlessings(owned, 3, mulberry32(1), (id) => id !== 'spd');
    expect(r.map((b) => b.id)).toEqual(['atk']);
  });

  it('전부 다 찼으면 빈 배열', () => {
    const owned = Object.fromEntries(BLESSINGS.map((b) => [b.id, b.max]));
    expect(rollBlessings(owned, 3, mulberry32(1))).toEqual([]);
  });
});
