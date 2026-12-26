import { SkillId, DEFAULT_SKILLS, cleanSkills } from '../data/skills';
import { Preferences } from '@capacitor/preferences';
import { UNITS, UNIT_IDS, SPECIAL_IDS, RARITY_COPIES, MAX_AWAKEN, AWAKEN_CARDS, AWAKEN_GOLD, MAX_LEVEL, upgradeCost, oldUpgradeCost, spentGold } from '../data/units';
import { ALL_PRODUCTS } from '../data/shop';
import type { Grant } from '../data/shop';
import type { Rarity } from '../data/units';
import { pull, PullResult, OVERFLOW_GEMS, LOG_SIZE, SUMMON_COST_1, SUMMON_COST_10, PITY } from './gacha';
import type { Rng } from './Bag';
import { ENEMY_IDS } from '../data/enemies';
import { ACHIEVEMENTS, CODEX_GEMS, StatId } from '../data/achievements';
import { ENDLESS_REWARDS, ENDLESS_MAX } from '../data/stages';
import { RAID_TRIES, raidClock, RAID_RUN_CAP } from '../data/raid';
import { NEWS_ID } from '../data/news';
import { cleanFriend, cleanName, Friend, FRIEND_MAX } from './profileCode';

export const BAG_SIZE = 8;
export const START_GEMS = 500;

export interface SaveData {
  version: 1;
  gold: number;
  /** 소환 재화 */
  gems: number;
  levels: Record<string, number>;
  /** 1 + 각성 단계. 특별 용사는 있으면 보유, 기본 용사는 각성했을 때만 있다 */
  owned: Record<string, number>;
  /** 각성에 쓰려고 모은 같은 용사 카드 */
  cards: Record<string, number>;
  /** 마지막 전설 이후 소환 횟수 (천장) */
  pity: number;
  bag: string[];
  /** 스테이지 id → 최고 별 개수(0~3) */
  stars: Record<number, number>;
  /** 지급 완료한 결제 id (중복 지급 방지) */
  purchases: string[];
  /** 구매한 1회 한정 상품 */
  oneTime: string[];
  /** 월정액 만료 시각(ms) / 마지막 수령 날짜 */
  monthlyUntil: number;
  monthlyLast: string;
  /** 최근 소환 기록 (최신이 뒤). 문의 대응·유저 확인용 */
  summonLog: SummonLogEntry[];
  /** 보상형 광고 하루 시청 횟수 (날짜가 바뀌면 초기화) */
  adDay: string;
  adCount: Record<string, number>;
  /** 지금까지 본 가장 늦은 시각(ms). 기기 시계를 되돌려 일일 보상을 반복 수령하는 것 방지 */
  lastSeen: number;
  /** 일일 임무 */
  daily: { day: string; prog: Record<string, number>; claimed: string[] };
  /** 설정: 효과음/배경음 크기 0~4, 진동 */
  settings: { sfx: number; bgm: number; vib: boolean };
  /** 무료/골드 소환 (하루 기준) */
  summonDay: string;
  freeUsed: number;
  goldSummons: number;
  /** 가방 프리셋 3개. 지금 쓰는 칸(bagIdx)의 실제 내용은 bag */
  bags: string[][];
  bagIdx: number;
  /** 누적 기록 (업적) */
  stats: Record<StatId, number>;
  /** 몬스터별 처치 수 (도감) */
  kills: Record<string, number>;
  /** 받은 업적 단계 'id:단계', 받은 도감 보상 'm:몬스터', 무한 균열 구간 보상 'e:웨이브' */
  got: string[];
  /** 무한 균열 최고 기록 (막아낸 웨이브 수) */
  endlessBest: number;
  /** 내 프로필: 별명, 대표(=지원 보내는) 용사 ('' 면 가장 강한 용사) */
  name: string;
  hero: string;
  friends: Friend[];
  /** 지원군: 오늘 쓴 상대 (하루 기준) */
  supportDay: string;
  supportUsed: string[];
  /** 강화 비용표 판. 2 = 0.7.0 에서 낮춘 비용 (예전 세이브는 차액을 골드로 돌려준다) */
  econ: 2;
  /** 길드 레이드 */
  raid: RaidSave;
  /** 전투에 들고 가는 스킬 3개 */
  skills: SkillId[];
  /** 마지막으로 읽은 바뀐 점 알림 (data/news.ts) */
  news: number;
}
export interface RaidSave {
  /** 마지막으로 도전한 날 (한국 시간 기준 날 번호) / 그날 쓴 횟수 */
  day: number;
  used: number;
  /** 내 한 판 최고 피해 */
  best: number;
  /** 아직 서버에 못 올린 기록. base = 올리기를 시도할 때 서버에 있던 판수 (같은 기록이 두 번 더해지는 것 방지) */
  pend?: { week: number; dmg: number; runs: number; base?: number };
  /** 순위 보상을 받은 마지막 주 */
  claimed: number;
}

export interface SummonLogEntry {
  /** 시각(ms) */
  t: number;
  id: string;
  r: Rarity;
  /** 천장으로 확정된 결과 */
  p?: 1;
  /** 카드를 다 모은 뒤의 중복이라 보석으로 환급된 양 */
  g?: number;
}

const KEY = 'riftstack.save.v1';
/**
 * 세이브 서명용 솔트. 진짜 보안(서버 검증)은 아니고, 기기 저장소를 직접 고친 세이브나 깨진 세이브를 가려내서
 * 정상 백업본(네이티브 저장소)을 우선 쓰기 위한 무결성 체크.
 */
const SALT = 'rift-stack/7c1e-salt';
const MAX_CURRENCY = 1_000_000_000;
const STAGE_MAX = 60;

/** 53비트 해시 (cyrb53) */
export function hash53(str: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** 저장 문자열 = 데이터 JSON + 서명(_s) */
export function encodeSave(d: SaveData): string {
  const body = JSON.stringify({ ...d, _s: undefined });
  return JSON.stringify({ ...d, _s: hash53(SALT + body) });
}

type Decoded = { data: Record<string, unknown>; status: 'ok' | 'legacy' | 'bad' };

export function decodeSave(raw: string | null | undefined): Decoded | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const sig = obj._s;
    delete obj._s;
    if (typeof sig !== 'string') return { data: obj, status: 'legacy' }; // 서명 도입 전 세이브
    return { data: obj, status: hash53(SALT + JSON.stringify(obj)) === sig ? 'ok' : 'bad' };
  } catch {
    return null;
  }
}

let nativeRaw: string | null = null;

/**
 * 앱(WebView)의 localStorage 는 OS가 정리할 수 있어서, 네이티브 저장소(Preferences)에 이중 저장한다.
 * 게임 시작 전에 한 번 호출 → 네이티브 쪽 사본을 읽어 둔다 (load()가 둘 중 정상인 쪽을 고른다).
 */
export async function restoreFromNative() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    nativeRaw = value;
  } catch {
    /* 웹 환경 등 */
  }
}

export const BAG_PRESETS = 3;
const STAT_IDS: StatId[] = ['kills', 'merges', 'star4', 'skills', 'clears', 'bosses', 'summons', 'supports'];

export function defaults(): SaveData {
  return {
    version: 1,
    gold: 0,
    gems: START_GEMS,
    levels: Object.fromEntries(UNIT_IDS.map((id) => [id, 1])),
    owned: {},
    cards: {},
    pity: 0,
    bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'],
    stars: {},
    purchases: [],
    oneTime: [],
    monthlyUntil: 0,
    monthlyLast: '',
    summonLog: [],
    adDay: '',
    adCount: {},
    lastSeen: 0,
    daily: { day: '', prog: {}, claimed: [] },
    settings: { sfx: 3, bgm: 2, vib: true },
    summonDay: '',
    freeUsed: 0,
    goldSummons: 0,
    bags: [[], [], []],
    bagIdx: 0,
    stats: Object.fromEntries(STAT_IDS.map((k) => [k, 0])) as Record<StatId, number>,
    kills: {},
    got: [],
    endlessBest: 0,
    name: '',
    hero: '',
    friends: [],
    supportDay: '',
    supportUsed: [],
    econ: 2,
    raid: { day: 0, used: 0, best: 0, claimed: 0 },
    skills: [...DEFAULT_SKILLS],
    news: NEWS_ID,
  };
}

const num = (v: unknown, min: number, max: number, fallback = min) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
};
const str = (v: unknown, max = 64) => (typeof v === 'string' ? v.slice(0, max) : '');
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/**
 * 읽어온 세이브를 게임이 믿을 수 있는 형태로 정리한다.
 * 깨진 값·알 수 없는 용사·음수·NaN·범위 밖 수치 때문에 게임이 멈추거나 재화가 이상해지지 않도록.
 */
export function sanitize(raw: Record<string, unknown>): SaveData {
  const d = defaults();
  d.gold = num(raw.gold, 0, MAX_CURRENCY);
  d.gems = num(raw.gems, 0, MAX_CURRENCY, START_GEMS);
  const lv = rec(raw.levels);
  for (const id of UNIT_IDS) d.levels[id] = num(lv[id], 1, MAX_LEVEL, 1);
  const owned = rec(raw.owned);
  const cards = rec(raw.cards);
  for (const id of UNIT_IDS) {
    const n = num(owned[id], 0, MAX_AWAKEN + 1, 0);
    if (n > (UNITS[id].rarity === 'common' ? 1 : 0)) d.owned[id] = n;
    const c = num(cards[id], 0, cardsLeft(d, id), 0);
    if (c > 0) d.cards[id] = c;
  }
  d.pity = num(raw.pity, 0, PITY - 1, 0);
  const bag = arr(raw.bag).filter((x): x is string => typeof x === 'string' && Object.hasOwn(UNITS, x)).slice(0, BAG_SIZE);
  if (bag.length) d.bag = bag;
  const stars = rec(raw.stars);
  for (const k of Object.keys(stars)) {
    const id = num(k, 0, STAGE_MAX + 1, 0);
    const v = num(stars[k], 0, 3, 0);
    if (id >= 1 && id <= STAGE_MAX && v > 0) d.stars[id] = v;
  }
  d.purchases = arr(raw.purchases).filter((x): x is string => typeof x === 'string').slice(-500).map((x) => x.slice(0, 200));
  const productIds = new Set(ALL_PRODUCTS.map((p) => p.id));
  d.oneTime = [...new Set(arr(raw.oneTime).filter((x): x is string => typeof x === 'string' && productIds.has(x)))];
  d.monthlyUntil = num(raw.monthlyUntil, 0, 8_640_000_000_000_000, 0);
  d.monthlyLast = str(raw.monthlyLast, 16);
  d.summonLog = arr(raw.summonLog)
    .map(rec)
    .filter((e) => typeof e.id === 'string' && SPECIAL_IDS.includes(e.id as string))
    .map((e): SummonLogEntry => {
      const out: SummonLogEntry = { t: num(e.t, 0, 8_640_000_000_000_000, 0), id: e.id as string, r: UNITS[e.id as string].rarity };
      if (e.p) out.p = 1;
      if (e.g) out.g = num(e.g, 0, 1000, 0);
      return out;
    })
    .slice(-LOG_SIZE);
  d.adDay = str(raw.adDay, 16);
  const ac = rec(raw.adCount);
  for (const k of Object.keys(ac).slice(0, 10)) d.adCount[k.slice(0, 16)] = num(ac[k], 0, 1000, 0);
  d.lastSeen = num(raw.lastSeen, 0, 8_640_000_000_000_000, 0);
  const dl = rec(raw.daily);
  const prog = rec(dl.prog);
  d.daily = {
    day: str(dl.day, 16),
    prog: Object.fromEntries(MISSIONS.map((m) => [m.id, num(prog[m.id], 0, m.goal, 0)]).filter(([, v]) => v)),
    claimed: arr(dl.claimed).filter((x): x is string => typeof x === 'string' && (x === ALL_DONE.id || MISSIONS.some((m) => m.id === x))),
  };
  const st = rec(raw.settings);
  // 예전 버전의 '소리 끄기'(muted) 설정을 이어받는다
  const legacyMute = raw.muted === true;
  d.settings = {
    sfx: num(st.sfx, 0, 4, legacyMute ? 0 : 3),
    bgm: num(st.bgm, 0, 4, legacyMute ? 0 : 2),
    vib: st.vib === undefined ? true : st.vib === true,
  };
  d.summonDay = str(raw.summonDay, 16);
  d.freeUsed = num(raw.freeUsed, 0, 10, 0);
  d.goldSummons = num(raw.goldSummons, 0, 1000, 0);
  const bags = arr(raw.bags);
  d.bags = d.bags.map((_, i) => arr(bags[i]).filter((x): x is string => typeof x === 'string' && Object.hasOwn(UNITS, x)).slice(0, BAG_SIZE));
  d.bagIdx = num(raw.bagIdx, 0, BAG_PRESETS - 1, 0);
  const stats = rec(raw.stats);
  for (const k of STAT_IDS) d.stats[k] = num(stats[k], 0, MAX_CURRENCY, 0);
  const kills = rec(raw.kills);
  for (const id of ENEMY_IDS) {
    const n = num(kills[id], 0, MAX_CURRENCY, 0);
    if (n) d.kills[id] = n;
  }
  const valid = new Set([...ACHIEVEMENTS.flatMap((a) => a.goals.map((_, i) => `${a.id}:${i}`)), ...ENEMY_IDS.map((id) => `m:${id}`), ...ENDLESS_REWARDS.map((r) => `e:${r.wave}`)]);
  d.got = [...new Set(arr(raw.got).filter((x): x is string => typeof x === 'string' && valid.has(x)))];
  d.endlessBest = num(raw.endlessBest, 0, ENDLESS_MAX, 0);
  d.name = cleanName(raw.name);
  d.hero = typeof raw.hero === 'string' && Object.hasOwn(UNITS, raw.hero) ? raw.hero : '';
  const seen = new Set<string>();
  d.friends = arr(raw.friends).map(cleanFriend).filter((f): f is Friend => !!f && !seen.has(f.code) && !!seen.add(f.code)).slice(0, FRIEND_MAX);
  d.supportDay = str(raw.supportDay, 16);
  d.supportUsed = arr(raw.supportUsed).filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 16)).slice(0, 10);
  if (raw.econ !== 2) for (const id of UNIT_IDS) d.gold = Math.min(MAX_CURRENCY, d.gold + spentGold(d.levels[id], oldUpgradeCost) - spentGold(d.levels[id]));
  d.skills = cleanSkills(raw.skills, clearedStage(d));
  d.news = num(raw.news, 0, NEWS_ID, 0);
  const rd = rec(raw.raid);
  d.raid = { day: num(rd.day, 0, 1e6, 0), used: num(rd.used, 0, RAID_TRIES, 0), best: num(rd.best, 0, RAID_RUN_CAP, 0), claimed: num(rd.claimed, 0, 1e6, 0) };
  const pd = rec(rd.pend);
  const runs = num(pd.runs, 0, RAID_TRIES * 7, 0);
  if (runs) {
    d.raid.pend = { week: num(pd.week, 0, 1e6, 0), dmg: num(pd.dmg, 0, runs * RAID_RUN_CAP, 0), runs };
    if (pd.base !== undefined) d.raid.pend.base = num(pd.base, 0, 100, 0);
  }
  return d;
}

/** 로컬/네이티브 두 사본 중 믿을 수 있는 쪽을 고른다: 서명 정상 > 서명 이전 세이브 > 서명 불일치 */
export function pickSave(localRaw: string | null, nativeRawIn: string | null): { data: SaveData; status: Decoded['status'] | 'new' } {
  const cands = [decodeSave(localRaw), decodeSave(nativeRawIn)].filter((x): x is Decoded => !!x);
  for (const want of ['ok', 'legacy', 'bad'] as const) {
    const hit = cands.find((c) => c.status === want);
    if (hit) return { data: sanitize(hit.data), status: want };
  }
  return { data: defaults(), status: 'new' };
}

let cache: SaveData | null = null;

export function load(): SaveData {
  if (cache) return cache;
  let localRaw: string | null = null;
  try {
    localRaw = localStorage.getItem(KEY);
  } catch {
    /* 저장소 접근 불가 */
  }
  const picked = pickSave(localRaw, nativeRaw);
  cache = picked.data;
  if (picked.status === 'bad') console.warn('save signature mismatch');
  return cache;
}

export function persist() {
  if (!cache) return;
  nowMs(cache);
  const raw = encodeSave(cache);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* 용량 초과 등 */
  }
  nativeRaw = raw;
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}

/** 백업 코드 (기기 이전용): 서명된 세이브를 문자열로 */
export function exportCode(s: SaveData): string {
  const raw = encodeSave(s);
  return 'RS1-' + btoa(String.fromCharCode(...new TextEncoder().encode(raw)));
}

/** 백업 코드 해석. 서명이 맞는 코드만 받아들인다 */
export function parseCode(code: string): SaveData | null {
  const m = code.trim().replace(/\s+/g, '').match(/^RS1-([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  try {
    const bytes = Uint8Array.from(atob(m[1]), (ch) => ch.charCodeAt(0));
    const d = decodeSave(new TextDecoder().decode(bytes));
    return d && d.status === 'ok' ? sanitize(d.data) : null;
  } catch {
    return null;
  }
}

/** 다른 세이브로 교체 (백업 코드·클라우드 불러오기) */
export function replaceSave(d: SaveData) {
  cache = d;
  persist();
}

/** 테스트용: 메모리 캐시 초기화 */
export function _resetCache() {
  cache = null;
  nativeRaw = null;
}

const DAY = 24 * 60 * 60 * 1000;
/** 시계를 이만큼 넘게 되돌리면 "시계를 바로잡은 것"으로 보고 기준을 다시 잡는다 */
const ROLLBACK_RESET = 3 * DAY;

/**
 * 되돌릴 수 없는 현재 시각. 기기 시계를 과거로 돌려도 이미 본 시각보다 앞으로 가지 않는다
 * → 일일 보상(월정액·임무·광고 횟수)을 시계 조작으로 반복 수령할 수 없다.
 */
export function nowMs(s: SaveData, real = Date.now()): number {
  if (real > s.lastSeen || s.lastSeen - real > ROLLBACK_RESET) s.lastSeen = real;
  return s.lastSeen;
}

/** 일일 초기화 기준 날짜 (기기 현지 시간 자정 기준, 예: 2026-12-08) */
export function dayKey(s: SaveData, real = Date.now()): string {
  const d = new Date(nowMs(s, real));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ── 일일 임무 ─────────────────────────────────────────────
export interface Mission {
  id: string;
  name: string;
  goal: number;
  gems: number;
}
export const MISSIONS: Mission[] = [
  { id: 'clear', name: '스테이지 클리어', goal: 3, gems: 20 },
  { id: 'merge', name: '용사 합체', goal: 10, gems: 20 },
  { id: 'skill', name: '전투 스킬 사용', goal: 15, gems: 20 },
];
export const ALL_DONE = { id: 'all', name: '임무 모두 완료', gems: 40 };

export function dailyOf(s: SaveData) {
  const day = dayKey(s);
  if (s.daily.day !== day) s.daily = { day, prog: {}, claimed: [] };
  return s.daily;
}

/** 임무 진행 (저장은 호출한 쪽에서) */
export function addMission(s: SaveData, id: string, n = 1) {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) return;
  const d = dailyOf(s);
  d.prog[id] = Math.min(m.goal, (d.prog[id] ?? 0) + n);
}

export function missionDone(s: SaveData, id: string): boolean {
  const d = dailyOf(s);
  if (id === ALL_DONE.id) return MISSIONS.every((m) => (d.prog[m.id] ?? 0) >= m.goal);
  const m = MISSIONS.find((x) => x.id === id);
  return !!m && (d.prog[id] ?? 0) >= m.goal;
}

/** 보상 수령 가능한 임무 수 (로비 알림용) */
export function claimableMissions(s: SaveData): number {
  const d = dailyOf(s);
  return [...MISSIONS.map((m) => m.id), ALL_DONE.id].filter((id) => missionDone(s, id) && !d.claimed.includes(id)).length;
}

/** 임무 보상 수령. 받은 보석 수 (못 받으면 0) */
export function claimMission(s: SaveData, id: string): number {
  const d = dailyOf(s);
  if (d.claimed.includes(id) || !missionDone(s, id)) return 0;
  const gems = id === ALL_DONE.id ? ALL_DONE.gems : MISSIONS.find((m) => m.id === id)!.gems;
  d.claimed.push(id);
  s.gems += gems;
  persist();
  return gems;
}

export function clearedStage(s: SaveData): number {
  let n = 0;
  while ((s.stars[n + 1] ?? 0) > 0) n++;
  return n;
}

export function isUnlocked(s: SaveData, unitId: string): boolean {
  const d = UNITS[unitId];
  if (d.rarity !== 'common') return (s.owned[unitId] ?? 0) > 0;
  return clearedStage(s) >= d.unlockStage;
}

/** 각성 단계 (0 ~ MAX_AWAKEN) */
export function awakenOf(s: SaveData, unitId: string): number {
  return Math.min(MAX_AWAKEN, Math.max(0, (s.owned[unitId] ?? 0) - 1));
}
/** 최대 각성까지 앞으로 더 모을 카드 수. 0 이면 더 받아도 쓸 곳이 없다 */
export function cardsLeft(s: SaveData, unitId: string): number {
  const total = AWAKEN_CARDS[UNITS[unitId].rarity].slice(awakenOf(s, unitId)).reduce((a, b) => a + b, 0);
  return Math.max(0, total - (s.cards[unitId] ?? 0));
}

export function maxCopies(unitId: string): number {
  return RARITY_COPIES[UNITS[unitId].rarity];
}

export function bagValid(s: SaveData): boolean {
  return (
    s.bag.length === BAG_SIZE &&
    s.bag.every((id) => isUnlocked(s, id) && s.bag.filter((b) => b === id).length <= maxCopies(id))
  );
}

export function applyGrant(s: SaveData, g: Grant) {
  s.gems += g.gems ?? 0;
  s.gold += g.gold ?? 0;
  if (g.monthlyDays) {
    s.monthlyUntil = Math.max(nowMs(s), s.monthlyUntil) + g.monthlyDays * DAY;
    s.monthlyLast = dayKey(s); // 구매 당일분은 즉시 지급 보석에 포함
  }
}

/** 월정액 일일 보석. 받았으면 지급량 반환 */
export function claimMonthly(s: SaveData): number {
  const day = dayKey(s);
  if (nowMs(s) > s.monthlyUntil || s.monthlyLast === day) return 0;
  s.monthlyLast = day;
  s.gems += 100;
  persist();
  return 100;
}

export function monthlyDaysLeft(s: SaveData): number {
  return Math.max(0, Math.ceil((s.monthlyUntil - nowMs(s)) / DAY));
}

/** 가방 용사들의 평균 "실질 레벨" (각성 포함) — 권장 레벨과 비교용 */
export function bagLevel(s: SaveData): number {
  const muls = s.bag.map((id) => (1 + 0.15 * ((s.levels[id] ?? 1) - 1)) * (1 + 0.15 * awakenOf(s, id)));
  const avg = muls.reduce((a, b) => a + b, 0) / Math.max(1, muls.length);
  return Math.floor((avg - 1) / 0.15 + 1);
}

/** 새 용사 / 중복 = 카드 1장 (have/need = 다음 각성에 쓸 카드) / 카드를 다 모았으면 보석 */
export type SummonOutcome = { kind: 'new' } | { kind: 'card'; have: number; need: number } | { kind: 'refund'; gems: number };

/**
 * 소환 1건을 원자적으로 처리: 보석 차감 → 추첨 → 보유/카드/환급 반영 → 기록 → 저장.
 * 연출 전에 저장까지 끝내므로 연출 중 앱이 꺼져도 결과는 보존된다.
 */
/** 일일 무료 소환 / 골드 소환 (확률은 보석 소환과 동일) */
export const FREE_SUMMON_DAILY = 1;
export const GOLD_SUMMON_DAILY = 3;
export const GOLD_SUMMON_COST = 3000;
export type SummonPay = 'gems' | 'free' | 'gold';

/** 오늘 남은 무료/골드 소환 횟수 (날짜가 바뀌면 초기화) */
export function summonDaily(s: SaveData, real = Date.now()): { free: number; gold: number } {
  const d = dayKey(s, real);
  if (s.summonDay !== d) {
    s.summonDay = d;
    s.freeUsed = 0;
    s.goldSummons = 0;
  }
  return { free: Math.max(0, FREE_SUMMON_DAILY - s.freeUsed), gold: Math.max(0, GOLD_SUMMON_DAILY - s.goldSummons) };
}

export function performSummon(
  s: SaveData,
  n: 1 | 10,
  rng: Rng = Math.random,
  pay: SummonPay = 'gems',
): { results: PullResult[]; outcomes: SummonOutcome[] } | { error: string } {
  if (pay === 'gems') {
    const cost = n === 1 ? SUMMON_COST_1 : SUMMON_COST_10;
    if (s.gems < cost) return { error: '보석이 부족해요' };
    s.gems -= cost;
  } else {
    if (n !== 1) return { error: '1회 소환만 가능해요' };
    const left = summonDaily(s);
    if (pay === 'free') {
      if (left.free <= 0) return { error: '오늘 무료 소환을 이미 사용했어요' };
      s.freeUsed++;
    } else {
      if (left.gold <= 0) return { error: '오늘 골드 소환 횟수를 다 썼어요' };
      if (s.gold < GOLD_SUMMON_COST) return { error: '골드가 부족해요' };
      s.gold -= GOLD_SUMMON_COST;
      s.goldSummons++;
    }
  }
  const { results, pity } = pull(n, s.pity, rng);
  s.pity = pity;
  const now = nowMs(s);
  const outcomes = results.map((r): SummonOutcome => {
    const entry: SummonLogEntry = { t: now, id: r.id, r: r.rarity };
    if (r.pityHit) entry.p = 1;
    let out: SummonOutcome;
    if (!s.owned[r.id]) {
      s.owned[r.id] = 1;
      out = { kind: 'new' };
    } else if (cardsLeft(s, r.id)) {
      s.cards[r.id] = (s.cards[r.id] ?? 0) + 1;
      const { have, need } = awakenState(s, r.id);
      out = { kind: 'card', have, need };
    } else {
      const gems = OVERFLOW_GEMS[r.rarity as keyof typeof OVERFLOW_GEMS];
      s.gems += gems;
      entry.g = gems;
      out = { kind: 'refund', gems };
    }
    s.summonLog.push(entry);
    return out;
  });
  addStat(s, 'summons', results.length);
  if (s.summonLog.length > LOG_SIZE) s.summonLog.splice(0, s.summonLog.length - LOG_SIZE);
  persist();
  return { results, outcomes };
}

// ── 가방 프리셋 ───────────────────────────────────────────
export function switchBag(s: SaveData, idx: number) {
  if (idx === s.bagIdx || idx < 0 || idx >= BAG_PRESETS) return;
  s.bags[s.bagIdx] = [...s.bag];
  s.bagIdx = idx;
  s.bag = [...s.bags[idx]];
  persist();
}

export type BagFail = 'locked' | 'copies' | 'full';
/** 가방에 용사 1명 넣기. at 을 주면 그 칸과 교체 */
export function bagAdd(s: SaveData, id: string, at?: number): BagFail | null {
  if (!isUnlocked(s, id)) return 'locked';
  const rest = at === undefined ? s.bag : s.bag.filter((_, i) => i !== at);
  if (rest.filter((x) => x === id).length >= maxCopies(id)) return 'copies';
  if (at !== undefined && at < s.bag.length) s.bag[at] = id;
  else if (s.bag.length >= BAG_SIZE) return 'full';
  else s.bag.push(id);
  persist();
  return null;
}
export function bagRemoveAt(s: SaveData, i: number) {
  if (i < 0 || i >= s.bag.length) return;
  s.bag.splice(i, 1);
  persist();
}

// ── 업적 · 도감 · 무한 균열 보상 ───────────────────────────
export function addStat(s: SaveData, id: StatId, n = 1) {
  s.stats[id] = Math.min(MAX_CURRENCY, s.stats[id] + n);
}

export function achProgress(s: SaveData, id: string): number {
  if (id === 'stage') return clearedStage(s);
  if (id === 'stars') return Object.values(s.stars).reduce((a, b) => a + b, 0);
  if (id === 'endless') return s.endlessBest;
  if (id === 'heroes') return UNIT_IDS.filter((u) => isUnlocked(s, u)).length;
  return s.stats[id as StatId] ?? 0;
}

/** 다음에 받을(또는 도전할) 단계. 다 받았으면 -1 */
export function achTier(s: SaveData, id: string): number {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
  return a.goals.findIndex((_, i) => !s.got.includes(`${id}:${i}`));
}

export interface Claim {
  key: string;
  gems: number;
}
/** 지금 받을 수 있는 업적·도감 보상 전부 */
export function claimables(s: SaveData): Claim[] {
  const out: Claim[] = [];
  for (const a of ACHIEVEMENTS) {
    const p = achProgress(s, a.id);
    a.goals.forEach((g, i) => p >= g && !s.got.includes(`${a.id}:${i}`) && out.push({ key: `${a.id}:${i}`, gems: a.gems[i] }));
  }
  for (const id of ENEMY_IDS) if (s.kills[id] && !s.got.includes(`m:${id}`)) out.push({ key: `m:${id}`, gems: CODEX_GEMS });
  return out;
}

/** 보상 수령 (조건을 다시 확인). 받은 보석 수 */
export function claimReward(s: SaveData, key: string): number {
  const c = claimables(s).find((x) => x.key === key);
  if (!c) return 0;
  s.got.push(key);
  s.gems += c.gems;
  persist();
  return c.gems;
}

/** 무한 균열 기록 반영 → 새로 넘긴 구간 보상 지급 (저장은 호출한 쪽) */
export function recordEndless(s: SaveData, waves: number): { best: boolean; gems: number } {
  const best = waves > s.endlessBest;
  if (best) s.endlessBest = Math.min(ENDLESS_MAX, waves);
  let gems = 0;
  for (const r of ENDLESS_REWARDS)
    if (s.endlessBest >= r.wave && !s.got.includes(`e:${r.wave}`)) {
      s.got.push(`e:${r.wave}`);
      gems += r.gems;
    }
  s.gems += gems;
  return { best, gems };
}

// ── 강화 ────────────────────────────────────────────────
/** 가진 골드로 이 용사를 몇 레벨까지 올릴 수 있는지와 드는 골드 */
export function upgradePlan(s: SaveData, id: string, max = MAX_LEVEL): { to: number; cost: number } {
  let to = s.levels[id] ?? 1;
  let cost = 0;
  while (to < max && cost + upgradeCost(to) <= s.gold) cost += upgradeCost(to++);
  return { to, cost };
}
/** to 레벨까지 강화. 골드가 모자라거나 없는 용사면 false */
export function upgradeTo(s: SaveData, id: string, to: number): boolean {
  const lv = s.levels[id] ?? 1;
  const cost = spentGold(to) - spentGold(lv);
  if (!isUnlocked(s, id) || to <= lv || to > MAX_LEVEL || s.gold < cost) return false;
  s.gold -= cost;
  s.levels[id] = to;
  persist();
  return true;
}
/** 가방 용사를 낮은 레벨부터 고르게 강화. 올린 레벨 수 */
export function upgradeBag(s: SaveData): number {
  let n = 0;
  for (;;) {
    const id = [...new Set(s.bag)].sort((a, b) => s.levels[a] - s.levels[b])[0];
    if (!id || s.levels[id] >= MAX_LEVEL || s.gold < upgradeCost(s.levels[id])) break;
    s.gold -= upgradeCost(s.levels[id]);
    s.levels[id]++;
    n++;
  }
  if (n) persist();
  return n;
}
/** 강화 되돌리기: Lv1 로 돌리고 든 골드를 모두 돌려받는다 (새로 얻은 용사로 갈아타기 쉽게). 받은 골드 */
export function resetHero(s: SaveData, id: string): number {
  const back = spentGold(s.levels[id] ?? 1);
  if (!back) return 0;
  s.gold = Math.min(MAX_CURRENCY, s.gold + back);
  s.levels[id] = 1;
  persist();
  return back;
}
/** 지금 레벨을 올리거나 각성할 수 있는 가방 용사 수 (알림 표시용) */
export const upgradable = (s: SaveData) => [...new Set(s.bag)].filter((id) => canLevel(s, id) || awakenState(s, id).ready).length;
export const canLevel = (s: SaveData, id: string) => s.levels[id] < MAX_LEVEL && s.gold >= upgradeCost(s.levels[id]);

// ── 각성 ────────────────────────────────────────────────
/** 다음 각성에 드는 카드(need)·골드와 가진 카드(have). need 가 0 이면 최대 각성. ready = 지금 할 수 있음 */
export function awakenState(s: SaveData, id: string) {
  const aw = awakenOf(s, id);
  const have = s.cards[id] ?? 0;
  const need = AWAKEN_CARDS[UNITS[id].rarity][aw] ?? 0;
  const gold = AWAKEN_GOLD[aw] ?? 0;
  const enough = need > 0 && have >= need;
  return { aw, have, need, gold, enough, ready: enough && s.gold >= gold && isUnlocked(s, id) };
}
/** 카드와 골드로 한 단계 각성. 모자라면 false */
export function awaken(s: SaveData, id: string): boolean {
  const { aw, have, need, gold, ready } = awakenState(s, id);
  if (!ready) return false;
  s.gold -= gold;
  s.cards[id] = have - need;
  s.owned[id] = aw + 2;
  persist();
  return true;
}
/** 스테이지를 이길 때마다 받는 기본 용사 카드 수 */
export const WIN_CARDS = 2;
/** 승리 보상 카드: 해금한 기본 용사 중 무작위. 카드를 다 모은 용사는 나오지 않는다 (저장은 호출한 쪽). 받은 용사 id 들 */
export function addWinCards(s: SaveData, rng: Rng = Math.random): string[] {
  const got: string[] = [];
  for (let i = 0; i < WIN_CARDS; i++) {
    const pool = UNIT_IDS.filter((id) => UNITS[id].rarity === 'common' && isUnlocked(s, id) && cardsLeft(s, id));
    if (!pool.length) break;
    const id = pool[Math.floor(rng() * pool.length)];
    s.cards[id] = (s.cards[id] ?? 0) + 1;
    got.push(id);
  }
  return got;
}

// ── 길드 레이드 ──────────────────────────────────────────
export function raidLeft(s: SaveData): number {
  const { day } = raidClock(nowMs(s));
  return s.raid.day === day ? Math.max(0, RAID_TRIES - s.raid.used) : RAID_TRIES;
}
/** 도전 1번 사용 (출격할 때) */
export function useRaid(s: SaveData): boolean {
  if (!raidLeft(s)) return false;
  const { day } = raidClock(nowMs(s));
  if (s.raid.day !== day) s.raid = { ...s.raid, day, used: 0 };
  s.raid.used++;
  persist();
  return true;
}
/** 끝난 판을 "올릴 기록"에 쌓는다 (저장은 호출한 쪽). 지난주에 못 올린 기록은 버린다 */
export function addRaidRun(s: SaveData, dmg: number) {
  const { week } = raidClock(nowMs(s));
  const d = Math.min(RAID_RUN_CAP, Math.max(0, Math.floor(dmg)));
  s.raid.best = Math.max(s.raid.best, d);
  const p = s.raid.pend;
  s.raid.pend = p && p.week === week ? { week, dmg: p.dmg + d, runs: p.runs + 1, base: p.base } : { week, dmg: d, runs: 1 };
}

// ── 지원군 ───────────────────────────────────────────────
/** 하루에 부를 수 있는 지원군 수 (상대마다 1번) */
export const SUPPORT_DAILY = 3;
export function supportState(s: SaveData): { left: number; used: string[] } {
  const d = dayKey(s);
  if (s.supportDay !== d) {
    s.supportDay = d;
    s.supportUsed = [];
  }
  return { left: Math.max(0, SUPPORT_DAILY - s.supportUsed.length), used: s.supportUsed };
}
export function useSupport(s: SaveData, code: string): boolean {
  const st = supportState(s);
  if (!st.left || st.used.includes(code)) return false;
  s.supportUsed.push(code);
  addStat(s, 'supports');
  persist();
  return true;
}
