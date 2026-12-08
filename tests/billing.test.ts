import { describe, it, expect, beforeEach } from 'vitest';
import { deliver } from '../src/core/billing';
import { load, _resetCache } from '../src/core/save';

describe('결제 지급', () => {
  beforeEach(() => _resetCache());

  it('같은 거래는 한 번만, 모르는 상품·빈 거래 id 는 지급 안 함', () => {
    const s = load();
    const g0 = s.gems;
    expect(deliver('gems_120', 't1:gems_120')).toBe(true);
    expect(deliver('gems_120', 't1:gems_120')).toBe(false);
    expect(deliver('free_money', 't2')).toBe(false);
    expect(deliver('gems_120', '')).toBe(false);
    expect(load().gems).toBe(g0 + 120);
  });

  it('1회 한정 상품이 두 번 결제돼도 돈 낸 만큼은 지급', () => {
    const s = load();
    const g0 = s.gems;
    deliver('starter_pack', 'a');
    deliver('starter_pack', 'b');
    expect(load().gems).toBe(g0 + 2000);
    expect(load().oneTime.filter((x) => x === 'starter_pack').length).toBe(1);
  });
});
