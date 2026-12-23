/**
 * 친구 서버 규칙(firebase/firestore.rules) 검사 — Firebase 에뮬레이터에 실제 요청을 보내 확인
 *   npx firebase-tools emulators:exec --project demo-rift --config firebase/firebase.json "node tools/rules-test.mjs"
 * 진짜 서버에 게시된 규칙 확인: node tools/rules-test.mjs --live  (임시 계정 3개와 길드를 만들고 끝나면 지운다)
 */
import { readFileSync } from 'node:fs';
const LIVE = process.argv.includes('--live');
const conf = readFileSync('src/config/online.ts', 'utf8');
const KEY = LIVE ? conf.match(/VITE_FB_KEY \?\? '([^']+)'/)[1] : 'x';
const PROJECT = LIVE ? conf.match(/VITE_FB_PROJECT \?\? '([^']+)'/)[1] : 'demo-rift';
const AUTH = LIVE ? 'https://identitytoolkit.googleapis.com' : 'http://127.0.0.1:9099/identitytoolkit.googleapis.com';
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const DB = `${LIVE ? 'https://firestore.googleapis.com' : 'http://127.0.0.1:8088'}/v1/${ROOT}`;
/** 검사용 코드. 진짜 서버에서는 실제 이용자와 겹치지 않게 매번 새로 뽑는다 */
const rnd = () => [...crypto.getRandomValues(new Uint8Array(8))].map((v) => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[v % 31]).join('');
const [A, B, C] = LIVE ? [rnd(), rnd(), rnd()] : ['AAAA2222', 'BBBB3333', 'CCCC4444'];
let bad = 0;
const user = async () => {
  const r = await (await fetch(`${AUTH}/v1/accounts:signUp?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })).json();
  if (!r.idToken) (console.error('익명 로그인 실패:', r.error?.message), process.exit(1));
  return { uid: r.localId, t: r.idToken };
};
const req = (u, path, init = {}) => fetch(DB + path, { ...init, headers: { 'Content-Type': 'application/json', ...(u ? { Authorization: `Bearer ${u.t}` } : {}) } });
const card = (u, code, over = {}, opt = {}) => {
  const f = { uid: { stringValue: u.uid }, name: { stringValue: '용사' }, hero: { stringValue: 'knight' }, bag: { stringValue: 'knight.archer' } };
  for (const [k, v] of Object.entries({ stage: 3, power: 900, endless: 0, lv: 2, aw: 0 })) f[k] = { integerValue: String(v) };
  Object.assign(f, over);
  return req(u, ':commit', { method: 'POST', body: JSON.stringify({ writes: [{ update: { name: `${ROOT}/players/${code}`, fields: f }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], ...opt }] }) });
};
const ask = (u, to, from) => req(u, ':commit', { method: 'POST', body: JSON.stringify({ writes: [{ update: { name: `${ROOT}/players/${to}/requests/${from}`, fields: {} }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }] }) });
const expect = async (name, p, want) => {
  const r = await p;
  const good = want === 'ok' ? r.ok : r.status === 403;
  if (!good) bad++;
  console.log(`${good ? '✔' : '✖'} ${name} (${r.status})`);
};
const [a, b, c] = [await user(), await user(), await user()];
await expect('내 명함 만들기', card(a, A), 'ok');
await expect('둘째 사람 명함 만들기', card(b, B), 'ok');
await expect('셋째 사람 명함 만들기', card(c, C), 'ok');
await expect('내 명함 고치기', card(a, A, { stage: { integerValue: '9' } }), 'ok');
await expect('남의 명함 고치기 막힘', card(b, A), 'no');
await expect('범위 밖 전투력 막힘', card(a, A, { power: { integerValue: '9999999' } }), 'no');
await expect('모르는 항목 추가 막힘', card(a, A, { email: { stringValue: 'x' } }), 'no');
await expect('긴 별명 막힘', card(a, A, { name: { stringValue: '가'.repeat(11) } }), 'no');
await expect('이상한 코드 막힘', card(a, 'bad'), 'no');
await expect('코드로 명함 조회', req(b, `/players/${A}`), 'ok');
await expect('로그인 없이 조회 막힘', req(null, `/players/${A}`), 'no');
await expect('전체 목록 조회 막힘', req(b, '/players'), 'no');
await expect('친구 신청', ask(b, A, B), 'ok');
await expect('남인 척 신청 막힘', ask(c, A, B), 'no');
await expect('받은 신청 보기', req(a, `/players/${A}/requests`), 'ok');
await expect('남의 신청함 보기 막힘', req(c, `/players/${A}/requests`), 'no');
await expect('남의 신청 지우기 막힘', req(c, `/players/${A}/requests/${B}`, { method: 'DELETE' }), 'no');
await expect('받은 신청 지우기', req(a, `/players/${A}/requests/${B}`, { method: 'DELETE' }), 'ok');
await expect('남의 명함 지우기 막힘', req(b, `/players/${A}`, { method: 'DELETE' }), 'no');
await expect('내 명함 지우기', req(a, `/players/${A}`, { method: 'DELETE' }), 'ok');

// ── 길드 · 레이드 ─────────────────────────────────────
const P = (p) => `${ROOT}/${p}`;
const S = (x) => ({ stringValue: x });
const I = (n) => ({ integerValue: String(n) });
const AT = (f = 'at') => ({ fieldPath: f, setToServerValue: 'REQUEST_TIME' });
const INC = (f, n) => ({ fieldPath: f, increment: I(n) });
const commit = (u, ...writes) => req(u, ':commit', { method: 'POST', body: JSON.stringify({ writes }) });
const count = (g, n) => ({ transform: { document: P(`guilds/${g}`), fieldTransforms: [INC('n', n)] } });
const guild = (u, g, n = 1, name = '검사길드') => ({ update: { name: P(`guilds/${g}`), fields: { name: S(name), leader: S(u.uid), n: I(n) } }, updateTransforms: [AT()], currentDocument: { exists: false } });
const member = (u, g) => ({ update: { name: P(`members/${u.uid}`), fields: { gid: S(g), name: S('용사'), power: I(900), hero: S('knight') } }, updateTransforms: [AT('joined')], currentDocument: { exists: false } });
const bye = (u) => ({ delete: P(`members/${u.uid}`) });
const kst = Math.floor((Date.now() + 9 * 3600e3) / 86400e3) - 4;
const [W, DOW] = [Math.floor(kst / 7), ((kst % 7) + 7) % 7];
const score = (u, g, dmg, runs, w = W) => ({ update: { name: P(`raids/${w}/scores/${u.uid}`), fields: { gid: S(g), dmg: I(dmg), runs: I(runs) } }, updateTransforms: [AT()] });
const total = (g, add, w = W, name = '검사길드') => ({ update: { name: P(`raids/${w}/guilds/${g}`), fields: { name: S(name) } }, updateMask: { fieldPaths: ['name'] }, updateTransforms: [INC('total', add), AT()] });
const list = (u, col, limit, parent = '') => req(u, `${parent}:runQuery`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], ...(limit ? { limit } : {}) } }) });
const [G, G2] = LIVE ? [rnd().slice(0, 6), rnd().slice(0, 6)] : ['GGGG22', 'HHHH33'];
await expect('길드원 등록 없이 길드 만들기 막힘', commit(a, guild(a, G)), 'no');
await expect('인원을 부풀려 만들기 막힘', commit(a, guild(a, G, 5), member(a, G)), 'no');
await expect('긴 길드 이름 막힘', commit(a, guild(a, G, 1, '가'.repeat(11)), member(a, G)), 'no');
await expect('길드 만들기', commit(a, guild(a, G), member(a, G)), 'ok');
await expect('길드에 든 채로 또 만들기 막힘', commit(a, guild(a, G2)), 'no');
await expect('인원을 안 늘리고 가입 막힘', commit(b, member(b, G)), 'no');
await expect('가입 없이 인원만 늘리기 막힘', commit(b, count(G, 1)), 'no');
await expect('길드 가입', commit(b, count(G, 1), member(b, G)), 'ok');
await expect('길드 목록 보기', list(b, 'guilds', 20), 'ok');
await expect('제한 없는 목록 막힘', list(b, 'guilds'), 'no');
await expect('남의 길드 이름 바꾸기 막힘', commit(b, { update: { name: P(`guilds/${G}`), fields: { name: S('나쁜이름') } }, updateMask: { fieldPaths: ['name'] } }), 'no');
await expect('길드장 빼앗기 막힘', commit(b, { update: { name: P(`guilds/${G}`), fields: { leader: S(b.uid) } }, updateMask: { fieldPaths: ['leader'] } }), 'no');
await expect('길드원이 남을 내보내기 막힘', commit(b, count(G, -1), bye(a)), 'no');
await expect('길드원 아닌 사람의 점수 막힘', commit(c, score(c, G, 100, 1), total(G, 100)), 'no');
await expect('점수보다 큰 합계 막힘', commit(a, score(a, G, 100, 1), total(G, 999)), 'no');
await expect('점수 없이 합계만 올리기 막힘', commit(a, total(G, 100)), 'no');
await expect('한 판 상한 넘는 점수 막힘', commit(a, score(a, G, 1000001, 1), total(G, 1000001)), 'no');
await expect('하루 횟수 넘는 점수 막힘', commit(a, score(a, G, 100, 3 * (DOW + 1) + 1), total(G, 100)), 'no');
await expect('지난주 점수 막힘', commit(a, score(a, G, 100, 1, W - 1), total(G, 100, W - 1)), 'no');
// 점수와 신고는 지울 수 없으므로 진짜 서버에는 남기지 않는다
if (!LIVE) {
await expect('내 점수 올리기', commit(a, score(a, G, 5000, 1), total(G, 5000)), 'ok');
await expect('길드원 점수가 합계에 더해짐', commit(b, score(b, G, 7000, 1), total(G, 7000)), 'ok');
const sum = await (await req(a, `/raids/${W}/guilds/${G}`)).json();
if (sum.fields?.total?.integerValue !== '12000') (bad++, console.log(`✖ 길드 합계 12000 이어야 함 (${sum.fields?.total?.integerValue})`));
else console.log('✔ 길드 합계 12000');
await expect('30초 안에 또 올리기 막힘', commit(a, score(a, G, 6000, 2), total(G, 1000)), 'no');
await expect('남의 점수 고치기 막힘', commit(b, score(a, G, 1, 2)), 'no');
await expect('순위 보기', list(c, 'guilds', 20, `/raids/${W}`), 'ok');
await expect('이름 신고', commit(c, { update: { name: P(`reports/${G}_${c.uid}`), fields: { gid: S(G) } }, updateTransforms: [AT()] }), 'ok');
}
await expect('신고 내용 보기 막힘', req(c, `/reports/${G}_${c.uid}`), 'no');
await expect('둘이 있는데 길드 없애기 막힘', commit(a, { delete: P(`guilds/${G}`) }, bye(a)), 'no');
await expect('셋째 가입', commit(c, count(G, 1), member(c, G)), 'ok');
await expect('길드장이 내보내기', commit(a, count(G, -1), bye(c)), 'ok');
await expect('길드장 탈퇴: 남은 사람에게 넘김', commit(a, { update: { name: P(`guilds/${G}`), fields: { leader: S(b.uid) } }, updateMask: { fieldPaths: ['leader'] }, updateTransforms: [INC('n', -1)] }, bye(a)), 'ok');
await expect('혼자 남은 길드장: 길드 없애기', commit(b, { delete: P(`guilds/${G}`) }, bye(b)), 'ok');
// 뒷정리
// 검사용 레이드 기록은 관리자 권한으로 지운다 (이어서 도는 friends-test 의 순위에 섞이지 않게)
if (!LIVE) for (const p of [`guilds/${G}`, `scores/${a.uid}`, `scores/${b.uid}`]) await fetch(`${DB}/raids/${W}/${p}`, { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
for (const [u, code] of [[a, A], [b, B], [c, C]]) {
  await req(u, `/players/${code}`, { method: 'DELETE' });
  const r = await fetch(`${AUTH}/v1/accounts:delete?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: u.t }) });
  if (!r.ok) (bad++, console.log(`✖ 검사용 계정 지우기 (${r.status})`));
}
process.exit(bad ? 1 : 0);
