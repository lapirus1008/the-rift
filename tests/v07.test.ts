import { beforeEach, describe, expect, it } from 'vitest';
import { _resetCache, addRaidRun, defaults, raidLeft, resetHero, sanitize, upgradable, upgradeBag, upgradePlan, upgradeTo, useRaid } from '../src/core/save';
import { MAX_LEVEL, oldUpgradeCost, spentGold, upgradeCost } from '../src/data/units';
import { STAGES, recommendedLevel, stageReward } from '../src/data/stages';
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
  it('경제: 30까지는 첫 클리어만으로 권장 레벨, 그 뒤는 한 스테이지에 반복 30판 이하', () => {
    let gold = 0;
    for (const st of STAGES.filter((x) => x.id <= 47)) {
      const need = spentGold(Math.min(MAX_LEVEL, recommendedLevel({ ...st, boss: false }))) * 7;
      let runs = 0;
      while (gold < need) (gold += stageReward(st.id - 1) * 0.8), runs++;
      expect(runs, `${st.id}단계`).toBeLessThanOrEqual(st.id <= 30 ? 0 : 30);
      gold += st.reward;
    }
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
