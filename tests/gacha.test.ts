import { describe, it, expect } from 'vitest';
import { pull, PITY, RATES, perUnitRates } from '../src/core/gacha';
import { mulberry32 } from '../src/core/Bag';
import { UNITS } from '../src/data/units';

describe('소환', () => {
  it('공개 확률의 합은 100%', () => {
    expect(Object.values(RATES).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(perUnitRates().reduce((a, b) => a + b.rate, 0)).toBeCloseTo(1);
  });

  it('특별 용사만 나온다', () => {
    const { results } = pull(10, 0, mulberry32(5));
    for (const r of results) expect(UNITS[r.id].rarity).not.toBe('common');
  });

  it('천장: PITY 회 안에 반드시 전설', () => {
    const neverLegend = () => 0.99; // 항상 희귀가 나오는 RNG
    let pity = 0;
    let got = false;
    for (let i = 0; i < PITY; i++) {
      const r = pull(1, pity, neverLegend);
      pity = r.pity;
      if (r.results[0].rarity === 'legend') got = true;
    }
    expect(got).toBe(true);
    expect(pity).toBe(0);
  });

  it('10연은 영웅 이상 1개 확정', () => {
    const { results } = pull(10, 0, () => 0.99);
    expect(results.some((r) => r.rarity !== 'rare')).toBe(true);
  });

  it('실제 분포가 공개 확률과 맞는다', () => {
    const rng = mulberry32(42);
    const n = 200000;
    const c = { rare: 0, epic: 0, legend: 0 } as Record<string, number>;
    for (let i = 0; i < n; i++) c[pull(1, 0, rng).results[0].rarity]++;
    expect(c.legend / n).toBeCloseTo(RATES.legend, 2);
    expect(c.epic / n).toBeCloseTo(RATES.epic, 2);
  });
});
