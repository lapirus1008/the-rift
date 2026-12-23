import { describe, it, expect } from 'vitest';
import { defaults, sanitize, bagAdd, bagRemoveAt, switchBag, claimables, claimReward, recordEndless, useSupport, supportState, SUPPORT_DAILY, bagValid } from '../src/core/save';
import { cleanName, cleanCard, encodeCard, decodeCard, FRIEND_MAX } from '../src/core/profileCode';
import { bagPower, suggestBag } from '../src/core/power';
import { toSupport, SUPPORT_LV_GAP } from '../src/core/friends';
import { STAGES, recommendedPower, endlessStage, endlessPower, ENDLESS_REWARDS } from '../src/data/stages';
import { ENEMIES, ENEMY_IDS } from '../src/data/enemies';
import { ACHIEVEMENTS } from '../src/data/achievements';

const card = { name: '번개', stage: 12, power: 1500, endless: 3, hero: 'mage', lv: 8, aw: 0, bag: ['mage', 'knight'], at: 1000 };

describe('v0.6 세이브', () => {
  it('새 항목도 깨진 값을 정리한다', () => {
    const s = sanitize({
      bags: [['knight', 'x'], 5], bagIdx: 9, stats: { kills: -4, merges: 'a' }, kills: { slime: 3, hacker: 9, orc: -1 }, got: ['stage:0', 'stage:0', 'fake', 'm:slime', 'e:3'],
      endlessBest: 1e9, name: '<b>용사</b>관리자', hero: '__proto__', supportUsed: 'x',
      friends: [{ ...card, code: 'ABCD2345' }, { ...card, code: 'ABCD2345' }, { code: 'bad' }, null, ...Array.from({ length: 50 }, (_, i) => ({ ...card, code: `Xaaaaaa${i}` }))],
    });
    expect(s.bags).toEqual([['knight'], [], []]);
    expect(s.bagIdx).toBe(2);
    expect(s.stats.kills).toBe(0);
    expect(s.kills).toEqual({ slime: 3 });
    expect(s.got).toEqual(['stage:0', 'm:slime', 'e:3']);
    expect(s.endlessBest).toBe(200);
    expect(s.name).toBe('');
    expect(s.hero).toBe('');
    expect(s.friends.length).toBe(FRIEND_MAX);
  });

  it('0.5 세이브를 불러와도 그대로 이어진다', () => {
    const s = sanitize({ version: 1, gold: 10, gems: 5, stars: { 1: 3 }, bag: ['knight'] });
    expect([s.gold, s.gems, s.stars[1], s.bag.length]).toEqual([10, 5, 3, 1]);
  });
});

describe('가방', () => {
  it('넣기·교체·빼기와 개수 제한', () => {
    const s = defaults();
    s.bag = ['knight', 'knight', 'knight'];
    expect(bagAdd(s, 'knight')).toBe('copies');
    expect(bagAdd(s, 'dragon')).toBe('locked');
    expect(bagAdd(s, 'archer', 0)).toBeNull();
    expect(s.bag).toEqual(['archer', 'knight', 'knight']);
    bagRemoveAt(s, 1);
    expect(s.bag).toEqual(['archer', 'knight']);
  });
  it('프리셋을 오가도 내용이 유지된다', () => {
    const s = defaults();
    const a = [...s.bag];
    switchBag(s, 1);
    expect(s.bag).toEqual([]);
    s.bag = suggestBag(s);
    expect(bagValid(s)).toBe(true);
    switchBag(s, 0);
    expect(s.bag).toEqual(a);
  });
  it('추천 편성은 언제나 규칙에 맞는 8명', () => {
    const s = defaults();
    s.owned = { dragon: 3, riftchild: 1, sniper: 6, guard: 2, twin: 1, oracle: 1 };
    s.stars = { 1: 3, 2: 3 };
    s.bag = suggestBag(s);
    expect(s.bag.length).toBe(8);
    expect(bagValid(s)).toBe(true);
  });
});

describe('보상', () => {
  it('업적·도감은 조건을 채워야, 한 번만', () => {
    const s = defaults();
    s.gems = 0;
    s.kills = { slime: 1 };
    expect(claimReward(s, 'stage:0')).toBe(0);
    expect(claimReward(s, 'm:slime')).toBe(5);
    expect(claimReward(s, 'm:slime')).toBe(0);
    for (const c of claimables(s)) claimReward(s, c.key);
    expect(claimables(s)).toEqual([]);
  });
  it('무한 균열 구간 보상은 처음 넘을 때만', () => {
    const s = defaults();
    s.gems = 0;
    expect(recordEndless(s, 7)).toEqual({ best: true, gems: 30 });
    expect(recordEndless(s, 7)).toEqual({ best: false, gems: 0 });
    expect(s.endlessBest).toBe(7);
  });
  it('공개한 보석 합계와 일치', () => {
    const ach = ACHIEVEMENTS.reduce((a, x) => a + x.gems.reduce((p, q) => p + q, 0), 0);
    expect([ach, ENEMY_IDS.length * 5, ENDLESS_REWARDS.reduce((a, r) => a + r.gems, 0)]).toEqual([900, 60, 150]);
  });
});

describe('친구', () => {
  it('명함 코드 왕복, 안내 문구가 섞여도 찾는다', () => {
    const f = decodeCard(`[균열 스택] 번개의 명함\n${encodeCard(card, 'Xabc12345')}\n전송됨`);
    expect(f).toEqual({ ...card, code: 'Xabc12345' });
    expect(decodeCard('RF1-엉터리')).toBeNull();
    expect(decodeCard('RF1-' + btoa('{"a":1}'.repeat(5)))).toBeNull();
  });
  it('남이 보낸 값은 범위 안으로', () => {
    const c = cleanCard({ ...card, power: 1e12, lv: 999, stage: -5, aw: 9, bag: ['x', 'mage'] })!;
    expect([c.power, c.lv, c.stage, c.aw, c.bag]).toEqual([99999, 30, 0, 0, ['mage']]);
    expect(cleanCard({ ...card, hero: 'constructor' })).toBeNull();
  });
  it('별명 거르기', () => {
    expect(cleanName('  불꽃  용사!! ')).toBe('불꽃 용사');
    expect(cleanName('가나다라마바사아자차카타').length).toBe(10);
    expect(cleanName('시 발')).toBe('');
  });
  it('지원군은 하루 3번, 상대마다 1번, 레벨은 내 평균 + 5까지', () => {
    const s = defaults();
    expect(useSupport(s, 'merc')).toBe(true);
    expect(useSupport(s, 'merc')).toBe(false);
    expect(useSupport(s, 'a') && useSupport(s, 'b')).toBe(true);
    expect(useSupport(s, 'c')).toBe(false);
    expect(supportState(s).left).toBe(SUPPORT_DAILY - 3);
    expect(toSupport(s, { ...card, code: 'x', lv: 30 }).lv).toBe(1 + SUPPORT_LV_GAP);
  });
});

describe('스테이지', () => {
  it('모든 적이 정의돼 있고 권장 전투력이 챕터 안에서 뒤로 갈수록 줄지 않는다', () => {
    for (const st of [...STAGES, endlessStage()]) for (const w of st.waves) for (const [id, n] of w.spawns) expect(ENEMIES[id] && n > 0).toBeTruthy();
    const plain = STAGES.filter((s) => !s.boss).map(recommendedPower);
    plain.forEach((p, i) => i && expect(p).toBeGreaterThanOrEqual(plain[i - 1]));
    expect(bagPower(defaults())).toBe(800);
    expect(endlessPower(30)).toBeGreaterThan(endlessPower(10));
  });
});
