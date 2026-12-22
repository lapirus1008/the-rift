/**
 * 친구 서버 규칙(firebase/firestore.rules) 검사 — Firebase 에뮬레이터에 실제 요청을 보내 확인
 *   npx firebase-tools emulators:exec --project demo-rift --config firebase/firebase.json "node tools/rules-test.mjs"
 * 진짜 서버에 게시된 규칙 확인: node tools/rules-test.mjs --live  (임시 계정 3개를 만들고 끝나면 지운다)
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
// 뒷정리
for (const [u, code] of [[a, A], [b, B], [c, C]]) {
  await req(u, `/players/${code}`, { method: 'DELETE' });
  const r = await fetch(`${AUTH}/v1/accounts:delete?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: u.t }) });
  if (!r.ok) (bad++, console.log(`✖ 검사용 계정 지우기 (${r.status})`));
}
process.exit(bad ? 1 : 0);
