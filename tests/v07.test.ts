import { beforeEach, describe, expect, it } from 'vitest';
import { _resetCache, addRaidRun, addWinCards, awaken, awakenOf, awakenState, cardsLeft, defaults, raidLeft, resetHero, sanitize, upgradable, upgradeBag, upgradePlan, upgradeTo, useRaid } from '../src/core/save';
import { AWAKEN_CARDS, AWAKEN_GOLD, MAX_AWAKEN, MAX_LEVEL, UNITS, awakenMul, levelMul, oldUpgradeCost, spentGold, upgradeCost } from '../src/data/units';
import { goldExchange } from '../src/data/shop';
import { bagPower, unitPower } from '../src/core/power';
import { mulberry32 } from '../src/core/Bag';
import { STAGES, recommendedPower, stageReward } from '../src/data/stages';
import { RAID_RUN_CAP, RAID_TRIES, raidClock, raidReward, raidStage } from '../src/data/raid';
import { ENEMIES, ENEMY_IDS, RAID_BOSS } from '../src/data/enemies';

beforeEach(() => _resetCache());

describe('강화', () => {
  it('골드만큼만, 최대 레벨까지만', () => {
    const s = defaults();
    s.gold = upgradeCost(1) + upgradeCost(2) + 5;
    expect(upgradePlan(s, 'knight')).toEqual({ to: 3, cost: spentGold(3) });
    expect(upgradeTo(s, 'knight', 4)).toBe(false);
    expect(upgradeTo(s, 'dragon', 2)).toBe(false); // 없는 용사
    expect(upgradeTo(s, 'knight', 3)).toBe(true);
    expect([s.gold, s.levels.knight]).toEqual([5, 3]);
    s.gold = 1e9;
    expect(upgradeTo(s, 'knight', MAX_LEVEL + 1)).toBe(false);
  });
  it('한 번에 강화: 가방 용사를 고르게', () => {
    const s = defaults();
    s.gold = 20_000;
    expect(upgradeBag(s)).toBeGreaterThan(10);
    const lv = [...new Set(s.bag)].map((id) => s.levels[id]);
    expect(Math.max(...lv) - Math.min(...lv)).toBeLessThanOrEqual(1);
    expect(s.levels.bard).toBe(1); // 가방에 없는 용사는 그대로
    expect(upgradable(s)).toBeLessThan(6);
  });
  it('되돌리면 든 골드를 전부', () => {
    const s = defaults();
    s.gold = 50_000;
    upgradeTo(s, 'mage', 15);
    resetHero(s, 'mage');
    expect([s.gold, s.levels.mage]).toEqual([50_000, 1]);
    expect(resetHero(s, 'mage')).toBe(0);
  });
  it('예전 세이브는 비용이 내린 만큼 한 번만 돌려받는다', () => {
    const s = sanitize({ gold: 100, levels: { knight: 20 } });
    expect(s.gold).toBe(100 + spentGold(20, oldUpgradeCost) - spentGold(20));
    expect(sanitize(JSON.parse(JSON.stringify(s))).gold).toBe(s.gold);
  });
  it('경제: 골드와 승리 카드만으로 (소환·레이드·교환 없이) 30까지는 반복 없이 권장 전투력, 54까지는 한 단계에 반복 35판 이하', () => {
    const s = defaults();
    const rng = mulberry32(5);
    // 골드 효율이 좋은 것부터 레벨을 올리거나 각성한다
    const grow = () => {
      for (;;) {
        const opts = [...new Set(s.bag)].flatMap((id) => {
          const l = s.levels[id];
          const a = awakenState(s, id);
          return [
            ...(l < MAX_LEVEL ? [{ v: (levelMul(l + 1) / levelMul(l) - 1) / upgradeCost(l), f: () => upgradeTo(s, id, l + 1) }] : []),
            ...(a.enough ? [{ v: (awakenMul(a.aw + 1) / awakenMul(a.aw) - 1) / a.gold, f: () => awaken(s, id) }] : []),
          ];
        });
        if (!opts.length || !opts.reduce((x, y) => (y.v > x.v ? y : x)).f()) return;
      }
    };
    for (const st of STAGES.filter((x) => x.id <= 54)) {
      let runs = 0;
      while (bagPower(s) < recommendedPower(st) && runs < 100) {
        s.gold += Math.round(stageReward(st.id - 1) * 0.8);
        addWinCards(s, rng);
        grow();
        runs++;
      }
      expect(runs, `${st.id}단계`).toBeLessThanOrEqual(st.id <= 30 ? 0 : 35);
      s.gold += st.reward;
      s.stars[st.id] = 3;
      addWinCards(s, rng);
      grow();
    }
  });
});

describe('각성', () => {
  it('카드와 골드를 둘 다 써야 하고, 한 단계씩, 최대까지만', () => {
    const s = defaults();
    s.cards.knight = 10;
    expect(awakenState(s, 'knight')).toMatchObject({ aw: 0, have: 10, need: 2, gold: 1000, enough: true, ready: false });
    expect(awaken(s, 'knight')).toBe(false); // 골드 없음
    s.gold = 4500;
    expect(upgradable(s)).toBe(6);
    expect(awaken(s, 'knight') && awaken(s, 'knight')).toBe(true); // 1,000 + 3,000골드, 카드 2 + 8장
    expect([awakenOf(s, 'knight'), s.cards.knight, s.gold]).toEqual([2, 0, 500]);
    expect(unitPower(s, 'knight')).toBe(130);
    s.gold = 1e9;
    expect(awaken(s, 'knight')).toBe(false); // 카드 없음
    for (const n of AWAKEN_CARDS.common.slice(2)) (s.cards.knight = n), expect(awaken(s, 'knight')).toBe(true);
    s.cards.knight = 999;
    expect([awakenOf(s, 'knight'), awaken(s, 'knight'), cardsLeft(s, 'knight')]).toEqual([MAX_AWAKEN, false, 0]);
    s.cards.dragon = 5;
    expect(awaken(s, 'dragon')).toBe(false); // 없는 용사
  });
  it('강화를 되돌려도 각성은 남고, 각성에 쓴 골드는 돌아오지 않는다', () => {
    const s = defaults();
    s.gold = 1000 + spentGold(5);
    s.cards.mage = 2;
    expect(awaken(s, 'mage') && upgradeTo(s, 'mage', 5)).toBe(true);
    resetHero(s, 'mage');
    expect([s.gold, awakenOf(s, 'mage')]).toEqual([spentGold(5), 1]);
    expect(sanitize(JSON.parse(JSON.stringify(s))).owned).toEqual({ mage: 2 });
  });
  it('이기면 해금한 기본 용사 카드 2장. 다 모은 용사는 빼고, 모두 다 모았으면 안 준다', () => {
    const s = defaults();
    const rng = mulberry32(3);
    const n: Record<string, number> = {};
    for (let i = 0; i < 100; i++) for (const id of addWinCards(s, rng)) n[id] = (n[id] ?? 0) + 1;
    expect(Object.values(n).reduce((a, b) => a + b, 0)).toBe(200);
    expect(Object.keys(n).sort()).toEqual(['archer', 'bomber', 'knight', 'mage', 'priest', 'spear']); // 음유시인·빙결사는 해금 전
    s.stars = { 1: 3, 2: 3 };
    for (let i = 0; i < 900; i++) addWinCards(s, rng);
    const common = Object.values(UNITS).filter((u) => u.rarity === 'common').map((u) => u.id);
    expect(common.map((id) => s.cards[id])).toEqual(common.map(() => 130));
    expect(addWinCards(s, rng)).toEqual([]);
  });
  it('보석 교환: 30단계 기준 보석 100 = 3,000골드, 반복 클리어 1~4판 값', () => {
    expect([goldExchange(100, 30), goldExchange(500, 30)]).toEqual([3000, 16500]);
    for (let c = 10; c <= 60; c++) {
      const runs = goldExchange(100, c) / (stageReward(c) * 0.8);
      expect(runs, `${c}단계`).toBeGreaterThan(0.9);
      expect(runs, `${c}단계`).toBeLessThan(5);
    }
    expect(AWAKEN_GOLD.reduce((a, b) => a + b, 0)).toBe(47_000);
  });
  it('기본 용사만 최대로 키우면 60단계 권장 전투력의 80% 이상 (소환 없이도 끝까지)', () => {
    const s = defaults();
    for (const id of s.bag) (s.levels[id] = MAX_LEVEL), (s.owned[id] = MAX_AWAKEN + 1);
    expect(bagPower(s) / recommendedPower(STAGES[59])).toBeGreaterThan(0.8);
  });
});

describe('길드 레이드', () => {
  it('한국 시간 월요일 0시에 주가 바뀐다', () => {
    const sun = Date.parse('2026-12-20T23:59:59+09:00');
    const mon = Date.parse('2026-12-21T00:00:00+09:00');
    expect([raidClock(sun).dow, raidClock(mon).dow]).toEqual([6, 0]);
    expect(raidClock(mon).week).toBe(raidClock(sun).week + 1);
  });
  it('하루 횟수와 올릴 기록 쌓기', () => {
    const s = defaults();
    for (let i = 0; i < RAID_TRIES; i++) expect(useRaid(s)).toBe(true);
    expect([useRaid(s), raidLeft(s)]).toEqual([false, 0]);
    addRaidRun(s, 1000.7);
    addRaidRun(s, 1e12);
    expect(s.raid.pend).toMatchObject({ dmg: 1000 + RAID_RUN_CAP, runs: 2 });
    expect(s.raid.best).toBe(RAID_RUN_CAP);
    expect(sanitize(JSON.parse(JSON.stringify(s))).raid.pend).toMatchObject({ runs: 2 });
    s.raid.pend = { week: 1, dmg: 5, runs: 1 }; // 지난 기록은 버린다
    addRaidRun(s, 7);
    expect(s.raid.pend).toMatchObject({ dmg: 7, runs: 1 });
  });
  it('3웨이브에만 보스, 도감에는 없음, 강도는 전투력에 비례', () => {
    const st = raidStage(1600);
    expect(st.waves.map((w) => w.spawns.some(([id]) => id === RAID_BOSS))).toEqual([false, false, true]);
    for (const w of st.waves) for (const [id] of w.spawns) expect(ENEMIES[id]).toBeTruthy();
    expect(ENEMY_IDS).not.toContain(RAID_BOSS);
    expect(st.power).toBeCloseTo(raidStage(800).power * 2);
  });
  it('순위 보상', () => {
    expect([1, 2, 3, 4, 10, 11, 20, 21, 0].map(raidReward)).toEqual([300, 200, 200, 150, 150, 100, 100, 60, 60]);
  });
});
