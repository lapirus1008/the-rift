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

import { defaults, performSummon, SaveData, summonDaily, cardsLeft, GOLD_SUMMON_COST, GOLD_SUMMON_DAILY } from '../src/core/save';
import { effectiveLegend, OVERFLOW_GEMS, LOG_SIZE } from '../src/core/gacha';
import { MAX_AWAKEN, AWAKEN_CARDS, SPECIAL_IDS } from '../src/data/units';

const blank = (gems: number): SaveData => ({ ...defaults(), gems, bag: [] });

describe('소환 처리 (보석·보유·기록)', () => {
  it('보석이 부족하면 아무것도 바뀌지 않는다', () => {
    const s = blank(99);
    expect('error' in performSummon(s, 1)).toBe(true);
    expect(s).toEqual(blank(99));
  });

  it('보석 차감, 보유 반영, 기록 남김', () => {
    const s = blank(1000);
    const r = performSummon(s, 10, mulberry32(1));
    if ('error' in r) throw new Error();
    expect(s.gems).toBe(0);
    // 처음 얻은 용사 + 중복으로 받은 카드 = 10
    expect(Object.values(s.owned).every((n) => n === 1)).toBe(true);
    expect([...Object.values(s.owned), ...Object.values(s.cards)].reduce((a, b) => a + b, 0)).toBe(10);
    expect(s.summonLog.map((e) => e.id)).toEqual(r.results.map((x) => x.id));
  });

  it('중복은 그 용사 카드 1장. 저절로 각성하지 않는다', () => {
    const s = blank(300);
    const kinds = [1, 2, 3].map(() => {
      const r = performSummon(s, 1, () => 0.99); // 항상 같은 희귀 용사
      if ('error' in r) throw new Error();
      return r.outcomes[0];
    });
    const id = s.summonLog[0].id;
    expect(kinds).toEqual([{ kind: 'new' }, { kind: 'card', have: 1, need: 2 }, { kind: 'card', have: 2, need: 2 }]);
    expect([s.owned[id], s.cards[id]]).toEqual([1, 2]);
  });

  it('카드를 다 모았으면 각성 전이라도 중복은 보석으로 환급', () => {
    const s = blank(100);
    for (const id of ['guard', 'sniper']) (s.owned[id] = 1), (s.cards[id] = 130);
    const r = performSummon(s, 1, () => 0.99);
    if ('error' in r) throw new Error();
    expect(r.outcomes[0]).toEqual({ kind: 'refund', gems: OVERFLOW_GEMS.rare });
    expect(s.cards[r.results[0].id]).toBe(130);
  });

  it('희귀·영웅·전설이 비슷한 소환 수에 끝난다 (어느 등급도 먼저 꽝이 되지 않게)', () => {
    const rng = mulberry32(11);
    const at: Record<string, number[]> = { rare: [], epic: [], legend: [] };
    for (let run = 0; run < 60; run++) {
      const s = blank(0);
      const left = new Set(SPECIAL_IDS);
      for (let i = 1; left.size && i < 3000; i++) {
        s.gems = 100;
        performSummon(s, 1, rng);
        for (const id of left) if (s.owned[id] && !cardsLeft(s, id)) (left.delete(id), at[UNITS[id].rarity].push(i));
      }
    }
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
    for (const r of ['rare', 'epic', 'legend']) expect(mean(at[r]), r).toBeGreaterThan(280);
    for (const r of ['rare', 'epic', 'legend']) expect(mean(at[r]), r).toBeLessThan(400);
    expect(AWAKEN_CARDS.rare).toHaveLength(MAX_AWAKEN);
  });

  it('최대 각성 이후 중복은 보석으로 환급', () => {
    const s = blank(100);
    s.owned.guard = MAX_AWAKEN + 1;
    s.owned.sniper = MAX_AWAKEN + 1;
    const r = performSummon(s, 1, () => 0.99); // 희귀
    if ('error' in r) throw new Error();
    expect(r.outcomes[0]).toEqual({ kind: 'refund', gems: OVERFLOW_GEMS.rare });
    expect(s.gems).toBe(OVERFLOW_GEMS.rare);
    expect(s.owned[r.results[0].id]).toBe(MAX_AWAKEN + 1);
    expect(s.summonLog[0].g).toBe(OVERFLOW_GEMS.rare);
  });

  it('천장으로 나온 전설은 기록에 표시', () => {
    const s = blank(100);
    s.pity = 59;
    const r = performSummon(s, 1, () => 0.99);
    if ('error' in r) throw new Error();
    expect(r.results[0].rarity).toBe('legend');
    expect(s.summonLog[0].p).toBe(1);
    expect(s.pity).toBe(0);
  });

  it('기록은 최근 LOG_SIZE 개만 보관', () => {
    const s = blank(100000);
    for (let i = 0; i < 15; i++) performSummon(s, 10, mulberry32(i));
    expect(s.summonLog).toHaveLength(LOG_SIZE);
  });

  it('10연 도중 천장에 걸리면 그 자리에서 전설, 이후 카운트 다시 시작', () => {
    const { results, pity } = pull(10, 55, () => 0.99);
    expect(results[4].rarity).toBe('legend');
    expect(results.filter((r) => r.rarity === 'legend')).toHaveLength(1);
    expect(pity).toBe(5);
  });

  it('10번째 보정은 영웅으로만 올리고 전설은 그대로 둔다', () => {
    let i = 0;
    const rng = () => (i++ < 18 ? 0.99 : 0.001); // 9명 희귀, 10번째 등급 추첨은 전설
    const { results } = pull(10, 0, rng);
    expect(results[9].rarity).toBe('legend');
  });

  it('천장 포함 실질 전설 확률은 공개 확률보다 높고 1/PITY 보다 높다', () => {
    const e = effectiveLegend();
    expect(e.rate).toBeGreaterThan(RATES.legend);
    expect(e.avgPulls).toBeLessThan(PITY);
    // 시뮬레이션과 일치
    const rng = mulberry32(7);
    let pity = 0, legends = 0;
    const N = 200000;
    for (let k = 0; k < N; k++) {
      const r = pull(1, pity, rng);
      pity = r.pity;
      if (r.results[0].rarity === 'legend') legends++;
    }
    expect(legends / N).toBeCloseTo(e.rate, 2);
  });
});

describe('무료·골드 소환', () => {
  it('무료 소환은 하루 1회, 보석을 쓰지 않는다', () => {
    const s = blank(0);
    expect('error' in performSummon(s, 1, () => 0.99, 'free')).toBe(false);
    expect(s.gems).toBe(0);
    expect('error' in performSummon(s, 1, () => 0.99, 'free')).toBe(true);
    expect(summonDaily(s).free).toBe(0);
  });

  it('골드 소환은 골드를 쓰고 하루 횟수 제한이 있다', () => {
    const s = blank(0);
    s.gold = GOLD_SUMMON_COST * 10;
    for (let i = 0; i < GOLD_SUMMON_DAILY; i++) expect('error' in performSummon(s, 1, () => 0.99, 'gold')).toBe(false);
    expect('error' in performSummon(s, 1, () => 0.99, 'gold')).toBe(true);
    expect(s.gold).toBe(GOLD_SUMMON_COST * (10 - GOLD_SUMMON_DAILY));
  });

  it('골드가 부족하면 아무것도 바뀌지 않는다', () => {
    const s = blank(0);
    s.gold = GOLD_SUMMON_COST - 1;
    expect('error' in performSummon(s, 1, () => 0.99, 'gold')).toBe(true);
    expect(s.gold).toBe(GOLD_SUMMON_COST - 1);
    expect(s.goldSummons).toBe(0);
  });

  it('날짜가 바뀌면 횟수가 초기화된다', () => {
    const s = blank(0);
    const t = new Date(2026, 5, 1, 12).getTime();
    s.summonDay = 'old'; s.freeUsed = 1; s.goldSummons = 3;
    expect(summonDaily(s, t)).toEqual({ free: 1, gold: GOLD_SUMMON_DAILY });
  });
});
