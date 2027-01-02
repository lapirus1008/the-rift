import { describe, it, expect, vi } from 'vitest';
import {
  defaults, sanitize, encodeSave, decodeSave, pickSave, nowMs, dayKey,
  addMission, claimMission, claimableMissions, MISSIONS, ALL_DONE, claimMonthly, applyGrant,
} from '../src/core/save';
import { MAX_LEVEL, MAX_AWAKEN } from '../src/data/units';
import { NEWS_ID } from '../src/data/news';

const DAY = 86_400_000;

describe('세이브 정리 (깨진 값·조작 값 방어)', () => {
  it('음수·NaN·문자열·범위 밖 값을 안전한 범위로', () => {
    const s = sanitize({
      econ: 2, gold: -500, gems: 'abc', levels: { knight: 999, archer: -3, mage: 'x' }, owned: { dragon: 99, hacker: 5, knight: 3, archer: 1 },
      cards: { dragon: 3, knight: 1e9, mage: -2, guard: '7', hacker: 9 }, news: 99,
      pity: 1e9, bag: ['knight', 'nope', 42, 'dragon'], stars: { 1: 3, 2: 9, 999: 3, abc: 2 },
      monthlyUntil: Infinity, summonLog: [{ id: 'dragon', t: 1 }, { id: 'evil' }, 'x'],
    });
    expect(s.gold).toBe(0);
    expect(s.gems).toBe(500); // 숫자가 아니면 기본값
    expect(s.levels.knight).toBe(MAX_LEVEL);
    expect(s.levels.archer).toBe(1);
    expect(s.levels.mage).toBe(1);
    expect(s.owned).toEqual({ dragon: MAX_AWAKEN + 1, knight: 3 }); // 모르는 용사 제거. 기본 용사는 각성했을 때만
    expect(s.cards).toEqual({ knight: 120, guard: 7 }); // 최대 각성까지 쓸 수 있는 만큼만 (기사 각성 2 → 20+35+65)
    expect(s.news).toBe(NEWS_ID);
    expect(s.pity).toBeLessThan(60);
    expect(s.bag).toEqual(['knight', 'dragon']);
    expect(s.stars).toEqual({ 1: 3, 2: 3 });
    expect(s.monthlyUntil).toBe(0);
    expect(s.summonLog.map((e) => e.id)).toEqual(['dragon']);
  });

  it('0.8.2 이전 세이브: 이미 한 각성은 그대로, 바뀐 점 알림은 아직 안 읽은 상태', () => {
    const s = sanitize({ version: 1, econ: 2, owned: { guard: 6, dragon: 3, oracle: 1 }, stars: { 1: 3 } });
    expect(s.owned).toEqual({ guard: 6, dragon: 3, oracle: 1 });
    expect(s.cards).toEqual({});
    expect(s.news).toBe(0);
    expect(defaults().news).toBe(NEWS_ID); // 새로 시작한 사람에게는 알리지 않는다
  });

  it('빈 가방이면 기본 가방', () => {
    expect(sanitize({ bag: [] }).bag).toEqual(defaults().bag);
  });

  it('정상 세이브는 그대로 왕복', () => {
    const d = defaults();
    d.gold = 1234;
    d.stars = { 1: 3, 2: 1 };
    d.skills = ['chain', 'log']; // 1단계를 깼으니 두 칸
    d.owned = { dragon: 2, knight: 2 };
    d.cards = { dragon: 1, knight: 5 };
    expect(sanitize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});

describe('세이브 서명', () => {
  const signed = (gold: number) => {
    const d = defaults();
    d.gold = gold;
    return encodeSave(d);
  };

  it('서명이 맞으면 ok, 값을 고치면 bad', () => {
    const raw = signed(100);
    expect(decodeSave(raw)?.status).toBe('ok');
    const forged = raw.replace('"gold":100', '"gold":999999');
    expect(decodeSave(forged)?.status).toBe('bad');
  });

  it('서명 도입 전 세이브는 legacy 로 받아들인다', () => {
    expect(decodeSave(JSON.stringify({ gold: 5 }))?.status).toBe('legacy');
  });

  it('깨진 문자열은 무시', () => {
    expect(decodeSave('{oops')).toBeNull();
    expect(decodeSave('[1,2]')).toBeNull();
  });

  it('로컬이 조작됐으면 정상 서명된 네이티브 사본을 쓴다', () => {
    const forged = signed(100).replace('"gold":100', '"gold":999999');
    const r = pickSave(forged, signed(100));
    expect(r.status).toBe('ok');
    expect(r.data.gold).toBe(100);
  });

  it('둘 다 없으면 새 세이브', () => {
    expect(pickSave(null, null).status).toBe('new');
  });
});

describe('시계 되돌리기 방어', () => {
  it('시계를 하루 되돌려도 날짜가 돌아가지 않는다', () => {
    const s = defaults();
    const t = new Date(2026, 11, 8, 12).getTime();
    const d1 = dayKey(s, t);
    expect(dayKey(s, t - DAY)).toBe(d1);
  });

  it('3일 넘게 되돌리면 시계를 고친 것으로 보고 기준을 다시 잡는다', () => {
    const s = defaults();
    const t = new Date(2026, 11, 8, 12).getTime();
    nowMs(s, t + 10 * DAY); // 미래로 잘못 맞춰진 시계
    expect(nowMs(s, t)).toBe(t);
  });

  it('월정액은 시계를 되돌려도 하루 한 번', () => {
    vi.useFakeTimers();
    const t = new Date(2026, 11, 8, 12).getTime();
    vi.setSystemTime(t);
    const s = defaults();
    applyGrant(s, { gems: 0, monthlyDays: 30 });
    vi.setSystemTime(t + DAY);
    expect(claimMonthly(s)).toBe(100);
    vi.setSystemTime(t); // 되돌림
    expect(claimMonthly(s)).toBe(0);
    vi.setSystemTime(t + DAY + 3600_000);
    expect(claimMonthly(s)).toBe(0);
    vi.setSystemTime(t + 2 * DAY);
    expect(claimMonthly(s)).toBe(100);
    vi.useRealTimers();
  });
});

describe('일일 임무', () => {
  it('목표 달성 전에는 못 받고, 한 번만 받는다', () => {
    const s = defaults();
    expect(claimMission(s, 'clear')).toBe(0);
    addMission(s, 'clear', 10);
    expect(s.daily.prog.clear).toBe(3); // 목표에서 멈춤
    const before = s.gems;
    expect(claimMission(s, 'clear')).toBe(MISSIONS[0].gems);
    expect(claimMission(s, 'clear')).toBe(0);
    expect(s.gems).toBe(before + MISSIONS[0].gems);
  });

  it('모두 완료 보너스', () => {
    const s = defaults();
    for (const m of MISSIONS) addMission(s, m.id, m.goal);
    expect(claimableMissions(s)).toBe(MISSIONS.length + 1);
    expect(claimMission(s, ALL_DONE.id)).toBe(ALL_DONE.gems);
  });

  it('날짜가 바뀌면 초기화', () => {
    vi.useFakeTimers();
    const t = new Date(2026, 11, 8, 23).getTime();
    vi.setSystemTime(t);
    const s = defaults();
    addMission(s, 'merge', 4);
    vi.setSystemTime(t + 2 * 3600_000); // 다음날 새벽 1시
    addMission(s, 'merge', 1);
    expect(s.daily.prog.merge).toBe(1);
    vi.useRealTimers();
  });
});

describe('전투 스킬 장착', () => {
  const st = (n: number) => Object.fromEntries([...Array(n)].map((_, i) => [i + 1, 1]));
  it('처음에는 1칸, 1단계를 깨면 2칸, 4단계를 깨면 3칸', () => {
    expect(sanitize({}).skills).toEqual(['chain']);
    expect(sanitize({ stars: st(1) }).skills).toEqual(['chain', 'log']);
    expect(sanitize({ stars: st(3) }).skills).toHaveLength(2);
    expect(sanitize({ stars: st(4) }).skills).toEqual(['chain', 'log', 'bolt']);
  });
  it('모르는 것·중복·아직 안 열린 것은 빼고 채운다', () => {
    expect(sanitize({ stars: st(4), skills: ['meteor', 'x', 'bolt', 'bolt'] }).skills).toEqual(['bolt', 'chain', 'log']);
    expect(sanitize({ stars: st(3), skills: ['lance', 'x', 'bolt'] }).skills).toEqual(['lance', 'bolt']);
    expect(sanitize({ stars: st(12), skills: ['heal', 'frost', 'lance', 'bolt'] }).skills).toEqual(['heal', 'frost', 'lance']);
    expect(sanitize({ stars: st(9), skills: 'chain' }).skills).toHaveLength(3);
  });
});
