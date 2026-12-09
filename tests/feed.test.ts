import { describe, it, expect } from 'vitest';
import { feedUnit, FEED_MAX, FEED_ATK } from '../src/core/feed';
import { Board } from '../src/core/Board';

describe('가득 찬 열 흡수(훈련)', () => {
  it('공격력이 오르고 체력이 가득 찬다', () => {
    const u = { atk: 10, hp: 5, maxHp: 100, fed: 0 };
    expect(feedUnit(u)).toBe(true);
    expect(u.atk).toBeCloseTo(10 * (1 + FEED_ATK));
    expect(u.hp).toBe(u.maxHp);
    expect(u.fed).toBe(1);
  });

  it(`최대 ${FEED_MAX}회까지만 강해지고 이후엔 회복만`, () => {
    const u = { atk: 10, hp: 1, maxHp: 100, fed: 0 };
    for (let i = 0; i < FEED_MAX; i++) feedUnit(u);
    const atk = u.atk;
    u.hp = 1;
    expect(feedUnit(u)).toBe(false);
    expect(u.atk).toBe(atk);
    expect(u.hp).toBe(u.maxHp);
  });

  it('판이 꽉 차면 놓을 열은 없지만 모든 열에 흡수할 맨 앞 용사가 있다', () => {
    const b = new Board<{ defId: string; star: number }>(5, 4);
    let n = 0;
    for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) b.drop(c, `u${n}`, () => ({ defId: `u${n++}`, star: 1 }));
    expect(b.validColumns('x')).toEqual([]);
    for (let c = 0; c < 5; c++) expect(b.top(c)).toBeTruthy();
  });
});
