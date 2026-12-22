/**
 * 친구 서버 규칙(firebase/firestore.rules) 검사 — Firebase 에뮬레이터에 실제 요청을 보내 확인
 *   npx firebase-tools emulators:exec --project demo-rift --config firebase/firebase.json "node tools/rules-test.mjs"
 */
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com';
const DB = 'http://127.0.0.1:8088/v1/projects/demo-rift/databases/(default)/documents';
const ROOT = 'projects/demo-rift/databases/(default)/documents';
let bad = 0;
const user = async () => {
  const r = await (await fetch(`${AUTH}/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })).json();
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
await expect('내 명함 만들기', card(a, 'AAAA2222'), 'ok');
await expect('둘째 사람 명함 만들기', card(b, 'BBBB3333'), 'ok');
await expect('셋째 사람 명함 만들기', card(c, 'CCCC4444'), 'ok');
await expect('내 명함 고치기', card(a, 'AAAA2222', { stage: { integerValue: '9' } }), 'ok');
await expect('남의 명함 고치기 막힘', card(b, 'AAAA2222'), 'no');
await expect('범위 밖 전투력 막힘', card(a, 'AAAA2222', { power: { integerValue: '9999999' } }), 'no');
await expect('모르는 항목 추가 막힘', card(a, 'AAAA2222', { email: { stringValue: 'x' } }), 'no');
await expect('긴 별명 막힘', card(a, 'AAAA2222', { name: { stringValue: '가'.repeat(11) } }), 'no');
await expect('이상한 코드 막힘', card(a, 'bad'), 'no');
await expect('코드로 명함 조회', req(b, '/players/AAAA2222'), 'ok');
await expect('로그인 없이 조회 막힘', req(null, '/players/AAAA2222'), 'no');
await expect('전체 목록 조회 막힘', req(b, '/players'), 'no');
await expect('친구 신청', ask(b, 'AAAA2222', 'BBBB3333'), 'ok');
await expect('남인 척 신청 막힘', ask(c, 'AAAA2222', 'BBBB3333'), 'no');
await expect('받은 신청 보기', req(a, '/players/AAAA2222/requests'), 'ok');
await expect('남의 신청함 보기 막힘', req(c, '/players/AAAA2222/requests'), 'no');
await expect('남의 신청 지우기 막힘', req(c, '/players/AAAA2222/requests/BBBB3333', { method: 'DELETE' }), 'no');
await expect('받은 신청 지우기', req(a, '/players/AAAA2222/requests/BBBB3333', { method: 'DELETE' }), 'ok');
await expect('남의 명함 지우기 막힘', req(b, '/players/AAAA2222', { method: 'DELETE' }), 'no');
await expect('내 명함 지우기', req(a, '/players/AAAA2222', { method: 'DELETE' }), 'ok');
process.exit(bad ? 1 : 0);
