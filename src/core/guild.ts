/**
 * 길드와 길드 레이드 순위 (Firestore). 규칙: firebase/firestore.rules
 *   /guilds/{길드코드}            이름, 길드장, 인원
 *   /members/{계정}               가입한 길드 + 별명·전투력 (계정마다 1개 → 길드도 1개)
 *   /raids/{주}/scores/{계정}     이번 주 내 피해 합계 (길드는 그 주의 첫 기록 때 정해진다)
 *   /raids/{주}/guilds/{길드코드}  길드 합계 = 순위. 내 점수가 오른 만큼만 같이 오를 수 있게 규칙이 확인한다
 */
import { SaveData, persist, nowMs } from './save';
import { CODE_CHARS, cleanName } from './profileCode';
import { bagPower } from './power';
import { NetError, db, docRoot, json, myCode, myHero, myUid, onWipe, why } from './friends';
import { UNITS } from '../data/units';
import { GUILD_MAX, RAID_RUN_CAP, raidClock, raidReward } from '../data/raid';

export interface Guild {
  id: string;
  name: string;
  leader: string;
  n: number;
}
export interface Member {
  uid: string;
  name: string;
  power: number;
  hero: string;
  /** 이번 주 피해 */
  dmg: number;
  /** 가입 시각 */
  at: number;
}
export interface RankRow {
  id: string;
  name: string;
  total: number;
}
export interface GuildHome {
  guild: Guild | null;
  members: Member[];
  /** 이번 주 내 기록. gid = 이번 주에 점수를 보태는 길드 */
  mine: { gid: string; dmg: number; runs: number } | null;
  total: number;
}

type Val = { stringValue?: string; integerValue?: string; timestampValue?: string };
type Doc = { name: string; fields?: Record<string, Val> };
const S = (x: string) => ({ stringValue: x });
const I = (n: number) => ({ integerValue: String(Math.floor(n)) });
const idOf = (d: Doc) => d.name.split('/').pop()!;
const text = (d: Doc, k: string) => d.fields?.[k]?.stringValue ?? '';
const int = (d: Doc, k: string) => Math.max(0, Math.floor(Number(d.fields?.[k]?.integerValue) || 0));
const path = (p: string) => `${docRoot()}/${p}`;
const now = (fieldPath: string) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' });
const add = (p: string, fieldPath: string, n: number) => ({ transform: { document: path(p), fieldTransforms: [{ fieldPath, increment: I(n) }] } });
export const isGuildCode = (c: string) => /^[2-9A-HJKMNP-Z]{6}$/.test(c);

const get = (p: string): Promise<Doc | null> =>
  (db(`/${p}`) as unknown as Promise<Doc>).catch((e) => {
    if (e instanceof NetError && e.status === 404) return null;
    throw e;
  });
const commit = (writes: unknown[]) => db(':commit', json({ writes }));
type Query = { where?: [string, 'EQUAL' | 'LESS_THAN', unknown]; desc?: string; limit: number };
async function query(parent: string, col: string, q: Query): Promise<Doc[]> {
  const r = (await db(`${parent}:runQuery`, json({
    structuredQuery: {
      from: [{ collectionId: col }], limit: q.limit,
      ...(q.where ? { where: { fieldFilter: { field: { fieldPath: q.where[0] }, op: q.where[1], value: q.where[2] } } } : {}),
      ...(q.desc ? { orderBy: [{ field: { fieldPath: q.desc }, direction: 'DESCENDING' }] } : {}),
    },
  }))) as unknown as { document?: Doc }[];
  return r.flatMap((x) => (x.document ? [x.document] : []));
}
const toGuild = (d: Doc): Guild => ({ id: idOf(d), name: guildLabel(idOf(d), text(d, 'name')), leader: text(d, 'leader'), n: int(d, 'n') });

/** 규칙이 아직 게시되지 않았거나 조건에 맞지 않으면 403 */
const oops = (e: unknown, denied: string) => (e instanceof NetError && (e.status === 403 || e.status === 404) ? denied : e instanceof NetError && e.status === 409 ? '다시 한 번 눌러 주세요' : why(e));
const CLOSED = '길드 서버를 준비하고 있어요. 조금 뒤에 다시 와 주세요';

// ── 신고한 길드 이름 가리기 (이 기기에서) ────────────────────
const HIDE = 'riftstack.hidden.v1';
const hidden = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(HIDE) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
function guildLabel(id: string, name: string) {
  return hidden().includes(id) ? '(가린 이름)' : cleanName(name) || '이름 없는 길드';
}
/** 부적절한 길드 이름 신고: 서버에 남기고 내 화면에서는 바로 가린다 */
export async function reportGuild(id: string): Promise<string | null> {
  localStorage.setItem(HIDE, JSON.stringify([...new Set([...hidden(), id])].slice(-200)));
  try {
    await commit([{ update: { name: path(`reports/${id}_${myUid()}`), fields: { gid: S(id) } }, updateTransforms: [now('at')] }]);
    return null;
  } catch (e) {
    return oops(e, '이미 신고한 길드예요');
  }
}

// ── 조회 ────────────────────────────────────────────────
const meFields = (s: SaveData) => ({ name: S(s.name || '이름 없는 용사'), power: I(Math.min(99_999, bagPower(s))), hero: S(myHero(s)) });
const weekOf = (s: SaveData) => raidClock(nowMs(s)).week;

/** 길드 화면에 필요한 것 전부. 실패하면 오류 문구 */
export async function loadGuild(s: SaveData): Promise<GuildHome | { error: string }> {
  const uid = myUid();
  if (!uid) return { error: '먼저 온라인을 시작해 주세요' };
  try {
    await flushRaid(s);
    const w = weekOf(s);
    const [me, sc] = await Promise.all([get(`members/${uid}`), get(`raids/${w}/scores/${uid}`)]);
    const mine = sc && { gid: text(sc, 'gid'), dmg: int(sc, 'dmg'), runs: int(sc, 'runs') };
    if (!me) return { guild: null, members: [], mine, total: 0 };
    const gid = text(me, 'gid');
    const [g, ms, ss, tot] = await Promise.all([
      get(`guilds/${gid}`),
      query('', 'members', { where: ['gid', 'EQUAL', S(gid)], limit: 30 }),
      query(`/raids/${w}`, 'scores', { where: ['gid', 'EQUAL', S(gid)], limit: 50 }),
      get(`raids/${w}/guilds/${gid}`),
    ]);
    if (!g) return { guild: null, members: [], mine, total: 0 };
    const dmg = new Map(ss.map((d) => [idOf(d), int(d, 'dmg')]));
    const members = ms.map((d): Member => ({
      uid: idOf(d), name: cleanName(text(d, 'name')) || '이름 없는 용사', power: int(d, 'power'), hero: Object.hasOwn(UNITS, text(d, 'hero')) ? text(d, 'hero') : 'knight',
      dmg: dmg.get(idOf(d)) ?? 0, at: Date.parse(d.fields?.joined?.timestampValue ?? '') || 0,
    }));
    members.sort((a, b) => b.dmg - a.dmg || b.power - a.power);
    // 내 별명·전투력이 바뀌었으면 새로 적는다 (조용히)
    const f = meFields(s);
    if (text(me, 'name') !== f.name.stringValue || String(int(me, 'power')) !== f.power.integerValue || text(me, 'hero') !== f.hero.stringValue)
      void commit([{ update: { name: path(`members/${uid}`), fields: f }, updateMask: { fieldPaths: Object.keys(f) } }]).catch(() => {});
    return { guild: toGuild(g), members, mine, total: tot ? int(tot, 'total') : 0 };
  } catch (e) {
    return { error: oops(e, CLOSED) };
  }
}

/** 자리가 남은 길드 */
export async function openGuilds(): Promise<Guild[] | { error: string }> {
  try {
    return (await query('', 'guilds', { where: ['n', 'LESS_THAN', I(GUILD_MAX)], desc: 'n', limit: 20 })).map(toGuild);
  } catch (e) {
    return { error: oops(e, CLOSED) };
  }
}

/** 길드 순위 (20위까지). ago = 몇 주 전 */
export async function guildRanking(s: SaveData, ago = 0): Promise<RankRow[] | { error: string }> {
  try {
    return (await query(`/raids/${weekOf(s) - ago}`, 'guilds', { desc: 'total', limit: 20 })).map((d) => ({ id: idOf(d), name: guildLabel(idOf(d), text(d, 'name')), total: int(d, 'total') }));
  } catch (e) {
    return { error: oops(e, CLOSED) };
  }
}

// ── 만들기 · 가입 · 탈퇴 ────────────────────────────────────
const memberWrite = (s: SaveData, gid: string) => ({
  update: { name: path(`members/${myUid()}`), fields: { gid: S(gid), ...meFields(s) } }, updateTransforms: [now('joined')], currentDocument: { exists: false },
});

export async function createGuild(s: SaveData, raw: string): Promise<string | null> {
  const name = cleanName(raw);
  if ([...name].length < 2) return '길드 이름은 2~10자, 한글·영문·숫자로 지어 주세요';
  const gid = [...crypto.getRandomValues(new Uint8Array(6))].map((v) => CODE_CHARS[v % CODE_CHARS.length]).join('');
  try {
    await commit([
      { update: { name: path(`guilds/${gid}`), fields: { name: S(name), leader: S(myUid()!), n: I(1) } }, updateTransforms: [now('at')], currentDocument: { exists: false } },
      memberWrite(s, gid),
    ]);
    return null;
  } catch (e) {
    return oops(e, CLOSED);
  }
}

export async function joinGuild(s: SaveData, code: string): Promise<string | null> {
  const gid = code.trim().toUpperCase().replace(/[\s-]/g, '');
  if (!isGuildCode(gid)) return '길드 코드는 6자리예요';
  try {
    const g = await get(`guilds/${gid}`);
    if (!g) return '그 코드를 쓰는 길드가 없어요';
    if (int(g, 'n') >= GUILD_MAX) return '길드가 가득 찼어요';
    await commit([add(`guilds/${gid}`, 'n', 1), memberWrite(s, gid)]);
    return null;
  } catch (e) {
    return oops(e, '가입하지 못했어요. 길드가 방금 가득 찼을 수 있어요');
  }
}

/** 탈퇴. 길드장이면 가장 오래된 길드원에게 넘기고, 혼자면 길드도 없앤다 */
export async function leaveGuild(): Promise<string | null> {
  const uid = myUid();
  if (!uid) return null;
  try {
    const me = await get(`members/${uid}`);
    if (!me) return null;
    const gid = text(me, 'gid');
    const g = await get(`guilds/${gid}`);
    const bye = { delete: path(`members/${uid}`) };
    if (!g) await commit([bye]);
    else if (text(g, 'leader') !== uid) await commit([add(`guilds/${gid}`, 'n', -1), bye]);
    else {
      const next = (await query('', 'members', { where: ['gid', 'EQUAL', S(gid)], limit: 30 }))
        .filter((d) => idOf(d) !== uid)
        .sort((a, b) => (Date.parse(a.fields?.joined?.timestampValue ?? '') || 0) - (Date.parse(b.fields?.joined?.timestampValue ?? '') || 0))[0];
      if (!next) await commit([{ delete: path(`guilds/${gid}`) }, bye]);
      else
        await commit([
          { update: { name: path(`guilds/${gid}`), fields: { leader: S(idOf(next)) } }, updateMask: { fieldPaths: ['leader'] }, updateTransforms: [{ fieldPath: 'n', increment: I(-1) }] },
          bye,
        ]);
    }
    return null;
  } catch (e) {
    return oops(e, '탈퇴하지 못했어요. 잠시 뒤 다시 해 주세요');
  }
}
export async function kickMember(gid: string, uid: string): Promise<string | null> {
  try {
    await commit([add(`guilds/${gid}`, 'n', -1), { delete: path(`members/${uid}`) }]);
    return null;
  } catch (e) {
    return oops(e, '내보내지 못했어요. 이미 나간 길드원일 수 있어요');
  }
}
/** 온라인 정보 삭제 전 탈퇴. 규칙이 아직 없는 서버(403)면 지울 길드 정보도 없으므로 넘어간다 */
onWipe(async () => {
  try {
    if (!(await get(`members/${myUid()}`))) return null;
  } catch (e) {
    return e instanceof NetError && e.status === 403 ? null : why(e);
  }
  return leaveGuild();
});

// ── 레이드 기록 ────────────────────────────────────────────
/** 끝난 판의 기록을 길드에 합산한다. 실패하면 다음에 다시 (한 번 끝난 기록이 두 번 더해지지는 않는다) */
let flushing: Promise<string | null> | undefined;
export function flushRaid(s: SaveData): Promise<string | null> {
  return (flushing ??= doFlush(s).finally(() => (flushing = undefined)));
}
async function doFlush(s: SaveData): Promise<string | null> {
  const p = s.raid.pend;
  if (!p) return null;
  const uid = myUid();
  const w = weekOf(s);
  if (p.week !== w || !uid || !myCode()) {
    // 지난주 기록은 더할 곳이 없다
    if (p.week !== w) delete s.raid.pend;
    persist();
    return p.week === w ? '온라인을 시작하면 길드에 합산돼요' : null;
  }
  // 보내는 동안 다른 판이 끝나 pend 가 늘어도, 보낸 만큼만 뺀다
  const { dmg, runs } = p;
  const done = () => {
    const q = s.raid.pend;
    if (q && q.runs > runs) s.raid.pend = { week: q.week, dmg: q.dmg - dmg, runs: q.runs - runs };
    else delete s.raid.pend;
    persist();
  };
  try {
    const sc = await get(`raids/${w}/scores/${uid}`);
    const had = sc ? int(sc, 'runs') : 0;
    if (p.base !== undefined && had >= p.base + runs) return done(), null; // 지난번에 이미 들어갔고 답만 못 받았다
    let gid = sc ? text(sc, 'gid') : '';
    if (!gid) {
      const me = await get(`members/${uid}`);
      if (!me) return '길드에 가입하면 이번 기록이 합산돼요';
      gid = text(me, 'gid');
    }
    const g = (await get(`raids/${w}/guilds/${gid}`)) ?? (await get(`guilds/${gid}`));
    if (!g) return '길드를 찾지 못했어요';
    p.base = had;
    persist();
    await commit([
      { update: { name: path(`raids/${w}/scores/${uid}`), fields: { gid: S(gid), dmg: I((sc ? int(sc, 'dmg') : 0) + Math.min(dmg, runs * RAID_RUN_CAP)), runs: I(had + runs) } }, updateTransforms: [now('at')] },
      {
        update: { name: path(`raids/${w}/guilds/${gid}`), fields: { name: S(text(g, 'name')) } }, updateMask: { fieldPaths: ['name'] },
        updateTransforms: [{ fieldPath: 'total', increment: I(Math.min(dmg, runs * RAID_RUN_CAP)) }, now('at')],
      },
    ]);
    done();
    return null;
  } catch (e) {
    return oops(e, '아직 합산하지 못했어요. 길드 화면을 열면 다시 보내요');
  }
}

/** 지난주 순위 보상. 받을 게 있으면 순위와 보석 (0 = 20위 밖) */
export async function claimRaidReward(s: SaveData): Promise<{ rank: number; gems: number } | null> {
  const uid = myUid();
  const last = weekOf(s) - 1;
  if (!uid || s.raid.claimed >= last) return null;
  try {
    const sc = await get(`raids/${last}/scores/${uid}`);
    let out: { rank: number; gems: number } | null = null;
    if (sc && int(sc, 'dmg') > 0) {
      const rows = await guildRanking(s, 1);
      if ('error' in rows) return null;
      const rank = rows.findIndex((r) => r.id === text(sc, 'gid')) + 1;
      out = { rank, gems: raidReward(rank) };
    }
    if (s.raid.claimed >= last) return null; // 기다리는 사이 다른 화면에서 받았다
    s.raid.claimed = last;
    s.gems += out?.gems ?? 0;
    persist();
    return out;
  } catch {
    return null;
  }
}
