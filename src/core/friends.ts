/**
 * 친구: 서로의 스테이지·전투력을 보고, 친구의 용사를 지원군으로 부른다.
 *  - 온라인(Firebase 설정됨): 8자 친구 코드. 상대 명함을 서버에서 바로 조회, 친구 신청/수락
 *  - 오프라인: 명함 코드(RF1-…)를 메신저로 주고받기. 받은 시점의 정보
 * 서버에는 명함(별명·진행 요약)만 올라가고, 이용자가 "온라인 친구 시작"을 눌러야 올라간다.
 */
import { Preferences } from '@capacitor/preferences';
import { ONLINE, onlineReady } from '../config/online';
import { SaveData, load, persist, clearedStage, awakenOf, isUnlocked, bagLevel } from './save';
import { Card, Friend, FRIEND_MAX, CODE_CHARS, cleanFriend, cleanCard, decodeCard, encodeCard, isOnlineCode } from './profileCode';
import { bagPower, unitPower } from './power';
import { UNITS, UNIT_IDS, MAX_LEVEL } from '../data/units';
import { mulberry32 } from './Bag';

export { onlineReady } from '../config/online';
const KEY = 'riftstack.online.v1';

interface OnlineState {
  /** 오프라인 명함 고유 번호 */
  id: string;
  uid?: string;
  refresh?: string;
  code?: string;
  /** 마지막으로 올린 내용 / 시각 */
  sent?: string;
  sentAt?: number;
}
let st: OnlineState | null = null;
let idToken = '';
let idTokenUntil = 0;

export async function initFriends() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY) ?? (await Preferences.get({ key: KEY })).value;
    st = raw ? (JSON.parse(raw) as OnlineState) : null;
  } catch {
    st = null;
  }
  if (!st || typeof st.id !== 'string' || !/^X[a-z0-9]{6,14}$/.test(st.id)) {
    const b = crypto.getRandomValues(new Uint8Array(10));
    st = { id: 'X' + [...b].map((v) => (v % 36).toString(36)).join('') };
    saveState();
  }
}
function saveState() {
  const raw = JSON.stringify(st);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* 저장 불가 */
  }
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}

export const myUid = () => (onlineReady() && st?.code ? st.uid : undefined);
export const myCode = () => (onlineReady() ? st?.code : undefined);

/** 대표 용사: 고른 용사, 없으면 가방에서 가장 강한 용사 */
export function myHero(s: SaveData): string {
  if (s.hero && isUnlocked(s, s.hero)) return s.hero;
  return [...(s.bag.length ? s.bag : ['knight'])].sort((a, b) => unitPower(s, b) - unitPower(s, a))[0];
}

export function myCard(s: SaveData): Card {
  const hero = myHero(s);
  return {
    name: s.name || '이름 없는 용사', stage: clearedStage(s), power: Math.min(99_999, bagPower(s)), endless: s.endlessBest,
    hero, lv: s.levels[hero] ?? 1, aw: awakenOf(s, hero), bag: [...s.bag], at: Date.now(),
  };
}

export const myShareCode = (s: SaveData) => encodeCard(myCard(s), st?.id ?? 'X000000');

// ── 서버 통신 ─────────────────────────────────────────────
export class NetError extends Error {
  constructor(public status: number, msg: string) {
    super(msg);
  }
}
async function call(url: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    const body = r.status === 204 ? {} : await r.json().catch(() => ({}));
    if (!r.ok) throw new NetError(r.status, `http ${r.status}`);
    return body;
  } finally {
    clearTimeout(timer);
  }
}
export const json = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

async function token(create = false): Promise<string> {
  if (idToken && Date.now() < idTokenUntil) return idToken;
  if (st?.refresh) {
    const r = await call(`${ONLINE.tokenHost}/v1/token?key=${ONLINE.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(st.refresh)}`,
    });
    idToken = String(r.id_token);
    st.refresh = String(r.refresh_token);
    idTokenUntil = Date.now() + 50 * 60_000;
    saveState();
    return idToken;
  }
  if (!create || !st) throw new NetError(401, 'not signed in');
  // 이메일·전화번호 없는 익명 계정
  const r = await call(`${ONLINE.authHost}/v1/accounts:signUp?key=${ONLINE.apiKey}`, json({ returnSecureToken: true }));
  idToken = String(r.idToken);
  idTokenUntil = Date.now() + 50 * 60_000;
  st.uid = String(r.localId);
  st.refresh = String(r.refreshToken);
  saveState();
  return idToken;
}

export const docRoot = () => `projects/${ONLINE.projectId}/databases/(default)/documents`;
export async function db(path: string, init: RequestInit = {}) {
  const t = await token();
  return call(`${ONLINE.dbHost}/v1/${docRoot()}${path}`, { ...init, headers: { ...(init.headers ?? {}), Authorization: `Bearer ${t}` } });
}

type FsValue = { stringValue?: string; integerValue?: string; timestampValue?: string };
type FsDoc = { name: string; fields?: Record<string, FsValue> };
function docToFriend(d: FsDoc): Friend | null {
  const f = d.fields ?? {};
  const v = (k: string) => f[k]?.stringValue ?? f[k]?.integerValue;
  return cleanFriend({
    code: d.name.split('/').pop(), name: v('name'), stage: v('stage'), power: v('power'), endless: v('endless'), hero: v('hero'),
    lv: v('lv'), aw: v('aw'), bag: String(v('bag') ?? '').split('.'), at: Date.parse(f.at?.timestampValue ?? '') || 0,
  });
}

/** 명함 쓰기. at 은 서버 시각 */
function cardWrite(c: Card, code: string, create: boolean) {
  const i = (n: number) => ({ integerValue: String(n) });
  const s = (x: string) => ({ stringValue: x });
  return {
    writes: [{
      update: {
        name: `${docRoot()}/players/${code}`,
        fields: { uid: s(st!.uid!), name: s(c.name), stage: i(c.stage), power: i(c.power), endless: i(c.endless), hero: s(c.hero), lv: i(c.lv), aw: i(c.aw), bag: s(c.bag.join('.')) },
      },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }],
      ...(create ? { currentDocument: { exists: false } } : {}),
    }],
  };
}

export const why = (e: unknown) =>
  e instanceof NetError && e.status === 429 ? '지금 이용자가 많아요. 잠시 뒤 다시 해 주세요' : '서버에 연결하지 못했어요. 인터넷을 확인해 주세요';

/** 온라인 친구 시작: 익명 계정 + 친구 코드 발급. 실패하면 오류 문구 */
export async function startOnline(s: SaveData): Promise<string | null> {
  if (!onlineReady() || !st) return '온라인 친구는 준비 중이에요';
  try {
    await token(true);
    if (!st.code) {
      const c = cleanCard(myCard(s))!;
      for (let k = 0; ; k++) {
        const code = [...crypto.getRandomValues(new Uint8Array(8))].map((v) => CODE_CHARS[v % CODE_CHARS.length]).join('');
        try {
          await db(':commit', json(cardWrite(c, code, true)));
          st.code = code;
          break;
        } catch (e) {
          if (!(e instanceof NetError) || e.status !== 409 || k >= 4) throw e; // 409 = 이미 있는 코드 → 다시 뽑기
        }
      }
      saveState();
    }
    return null;
  } catch (e) {
    return why(e);
  }
}

/** 내 명함이 바뀌었으면 올린다 (1분에 한 번까지). 조용히 실패 */
export async function publish(s: SaveData, force = false) {
  if (!myCode() || !st) return;
  const c = cleanCard(myCard(s))!;
  const sig = JSON.stringify({ ...c, at: 0 });
  if (sig === st.sent || (!force && Date.now() - (st.sentAt ?? 0) < 60_000)) return;
  try {
    await db(':commit', json(cardWrite(c, st.code!, false)));
    st.sent = sig;
    st.sentAt = Date.now();
    saveState();
  } catch {
    /* 다음 기회에 */
  }
}

async function fetchCards(codes: string[]): Promise<Map<string, Friend>> {
  const out = new Map<string, Friend>();
  if (!codes.length) return out;
  const r = (await db(':batchGet', json({ documents: codes.map((c) => `${docRoot()}/players/${c}`) }))) as unknown as { found?: FsDoc }[];
  for (const x of r) {
    const f = x.found && docToFriend(x.found);
    if (f) out.set(f.code, f);
  }
  return out;
}

/** 온라인 친구들의 최신 정보 받기. 오류 문구 또는 null */
export async function refreshFriends(s: SaveData): Promise<string | null> {
  if (!myCode()) return null;
  try {
    const got = await fetchCards(s.friends.map((f) => f.code).filter(isOnlineCode));
    s.friends = s.friends.map((f) => got.get(f.code) ?? f);
    persist();
    return null;
  } catch (e) {
    return why(e);
  }
}

/** 받은 친구 신청 */
export async function friendRequests(s: SaveData): Promise<Friend[]> {
  if (!myCode()) return [];
  try {
    const r = (await db(`/players/${st!.code}/requests?pageSize=20`)) as { documents?: FsDoc[] };
    const codes = (r.documents ?? []).map((d) => d.name.split('/').pop()!).filter(isOnlineCode);
    const fresh = codes.filter((c) => !s.friends.some((f) => f.code === c));
    // 이미 친구인 신청은 정리
    codes.filter((c) => !fresh.includes(c)).forEach((c) => void dropRequest(c));
    return [...(await fetchCards(fresh)).values()];
  } catch {
    return [];
  }
}
export const dropRequest = (code: string) => db(`/players/${st!.code}/requests/${code}`, { method: 'DELETE' }).then(() => true, () => false);

function store(s: SaveData, f: Friend) {
  const i = s.friends.findIndex((x) => x.code === f.code);
  if (i >= 0) s.friends[i] = f;
  else s.friends.push(f);
  persist();
}

export type AddResult = { ok: true; friend: Friend; updated: boolean } | { ok: false; error: string };
/** 친구 추가: 8자 친구 코드 또는 명함 코드 */
export async function addFriend(s: SaveData, input: string): Promise<AddResult> {
  const no = (error: string): AddResult => ({ ok: false, error });
  const card = decodeCard(input);
  const code = card ? card.code : input.trim().toUpperCase().replace(/[\s-]/g, '');
  if (!card && !isOnlineCode(code)) return no('올바른 친구 코드가 아니에요');
  if (code === st?.id || code === st?.code) return no('내 코드예요. 친구의 코드를 넣어 주세요');
  const updated = s.friends.some((f) => f.code === code);
  if (!updated && s.friends.length >= FRIEND_MAX) return no(`친구는 ${FRIEND_MAX}명까지예요`);
  if (card) {
    store(s, card);
    return { ok: true, friend: card, updated };
  }
  if (!onlineReady()) return no('온라인 친구는 준비 중이에요. 명함 코드(RF1-)를 받아 주세요');
  if (!myCode()) return no('먼저 [온라인 친구 시작]을 눌러 주세요');
  try {
    const f = (await fetchCards([code])).get(code);
    if (!f) return no('그 코드를 쓰는 용사가 없어요');
    store(s, f);
    // 상대에게 신청을 남긴다 (실패해도 내 목록에는 추가됨)
    if (!updated)
      await db(':commit', json({
        writes: [{ update: { name: `${docRoot()}/players/${code}/requests/${st!.code}`, fields: {} }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }],
      })).catch(() => {});
    return { ok: true, friend: f, updated };
  } catch (e) {
    return no(why(e));
  }
}

export async function acceptRequest(s: SaveData, f: Friend): Promise<string | null> {
  if (s.friends.length >= FRIEND_MAX) return `친구는 ${FRIEND_MAX}명까지예요`;
  store(s, f);
  await dropRequest(f.code);
  return null;
}
export function removeFriend(s: SaveData, code: string) {
  s.friends = s.friends.filter((f) => f.code !== code);
  persist();
}

/** 온라인 정보를 지우기 전에 할 일 (길드 탈퇴 — guild.ts 가 등록) */
let beforeWipe: (() => Promise<string | null>) | undefined;
export const onWipe = (fn: typeof beforeWipe) => void (beforeWipe = fn);

/** 온라인 정보 삭제: 길드 탈퇴 → 받은 신청 → 명함 → 익명 계정 순서로 지운다 */
export async function deleteOnline(): Promise<string | null> {
  if (!st?.code) return null;
  const left = await beforeWipe?.();
  if (left) return left;
  try {
    const r = (await db(`/players/${st.code}/requests?pageSize=100`)) as { documents?: FsDoc[] };
    for (const d of r.documents ?? []) await dropRequest(d.name.split('/').pop()!);
    await db(`/players/${st.code}`, { method: 'DELETE' });
    await call(`${ONLINE.authHost}/v1/accounts:delete?key=${ONLINE.apiKey}`, json({ idToken: await token() }));
    st = { id: st.id };
    idToken = '';
    idTokenUntil = 0;
    saveState();
    return null;
  } catch (e) {
    return why(e);
  }
}

// ── 지원군 ───────────────────────────────────────────────
export interface Support {
  /** 친구 코드 또는 'merc' (떠돌이 용병) */
  code: string;
  name: string;
  id: string;
  lv: number;
  aw: number;
}
/** 지원군 레벨 상한: 내 가방 평균 + 5 → 고레벨 친구 한 명으로 벽을 그냥 넘지 못하게 */
export const SUPPORT_LV_GAP = 5;

export function toSupport(s: SaveData, f: Friend): Support {
  return { code: f.code, name: f.name, id: f.hero, lv: Math.min(f.lv, bagLevel(s) + SUPPORT_LV_GAP), aw: Math.min(f.aw, 2) };
}
/** 떠돌이 용병: 친구가 없어도 쓸 수 있는 오늘의 지원군 (날마다 바뀜, 특별 용사 체험) */
export function mercenary(s: SaveData, day: string): Support {
  let h = 7;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const id = UNIT_IDS[Math.floor(mulberry32(h)() * UNIT_IDS.length)];
  return { code: 'merc', name: '떠돌이 용병', id, lv: Math.min(MAX_LEVEL, Math.max(1, bagLevel(s))), aw: 0 };
}
export const supportName = (p: Support) => `${p.name}의 ${UNITS[p.id].name}`;

export function agoText(at: number, now = Date.now()): string {
  const m = Math.floor((now - at) / 60_000);
  if (!at) return '';
  if (m < 2) return '방금 전';
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`;
  return `${Math.min(999, Math.floor(m / 1440))}일 전`;
}
