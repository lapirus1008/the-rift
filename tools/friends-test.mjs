/**
 * 온라인 친구 검사: 에뮬레이터에 두 사람이 접속해 화면을 직접 눌러 친구를 맺는다
 *   npx firebase-tools emulators:exec --project demo-rift --config firebase/firebase.json "node tools/friends-test.mjs"
 * 진짜 서버로: node tools/friends-test.mjs --live  (만든 계정과 명함은 끝나면 지운다)
 */
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from 'playwright';

const LIVE = process.argv.includes('--live');
const OUT = 'dist-friends';
execSync(`npx vite build --mode playtest --outDir ${OUT} --emptyOutDir --logLevel error`, {
  stdio: 'inherit',
  env: LIVE ? process.env : { ...process.env, VITE_FB_KEY: 'x', VITE_FB_PROJECT: 'demo-rift', VITE_FB_AUTH_HOST: 'http://127.0.0.1:9099/identitytoolkit.googleapis.com', VITE_FB_TOKEN_HOST: 'http://127.0.0.1:9099/securetoken.googleapis.com', VITE_FB_DB_HOST: 'http://127.0.0.1:8088' },
});
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const srv = createServer((q, r) => {
  const f = OUT + (q.url === '/' ? '/index.html' : decodeURIComponent(q.url.split('?')[0]));
  if (f.includes('..') || !existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'Content-Type': MIME[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f));
}).listen(4325);
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const proxy = LIVE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {};
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), ...proxy });
let bad = 0;
const check = (n, v, extra = '') => (console.log(`${v ? '✔' : '✖'} ${n} ${v ? '' : extra}`), v || bad++);
const until = async (fn, ms = 9000) => {
  for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 200))) if (await fn()) return true;
  return false;
};
async function player(name, stage, lv) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 640 } })).newPage();
  const p = { page, answer: '' };
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? p.answer : undefined));
  page.on('pageerror', (e) => check(`페이지 오류 (${name})`, false, e.message));
  await page.goto('http://localhost:4325/');
  const ids = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber', 'bard', 'frost'];
  await page.evaluate((s) => localStorage.setItem('riftstack.save.v1', JSON.stringify(s)), {
    version: 1, econ: 2, news: 99, name, gems: 0, levels: Object.fromEntries(ids.map((k) => [k, lv])), bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'], stars: Object.fromEntries([...Array(stage)].map((_, i) => [i + 1, 3])),
  });
  p.open = async () => {
    await page.reload();
    await page.waitForFunction(() => window.game?.scene?.isActive && window.game.isBooted && window.game.scene.isActive('Menu'));
    await page.evaluate(() => (window.game.scene.stop('Menu'), window.game.scene.start('Friends')));
    await page.waitForTimeout(900);
  };
  p.has = (label, exact = false) => page.evaluate(([l, ex]) => {
    const walk = (o) => (o.list ? o.list.map(walk).find(Boolean) : o.type === 'Text' && o.active && (ex ? o.text === l : o.text.includes(l)) ? { x: o.getBounds().centerX, y: o.getBounds().centerY } : null);
    return window.game.scene.getScenes(true).flatMap((s) => s.children.list).map(walk).filter(Boolean).pop() ?? null;
  }, [label, exact]);
  p.tap = async (label, exact = false) => {
    await until(() => p.has(label, exact));
    const b = await p.has(label, exact);
    if (!b) return check(`버튼 ${label} (${name})`, false);
    await page.mouse.move(b.x / 2, b.y / 2);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(300);
  };
  p.save = () => page.evaluate(() => JSON.parse(localStorage.getItem('riftstack.save.v1')));
  p.code = () => page.evaluate(() => JSON.parse(localStorage.getItem('riftstack.online.v1')).code);
  await p.open();
  return p;
}
const [a, b] = await Promise.all([player('하늘', 12, 6), player('바다', 30, 12)]);
await Promise.all([a.tap('온라인 친구 시작'), b.tap('온라인 친구 시작')]);
check('두 사람 모두 친구 코드 발급', (await until(a.code)) && (await until(b.code)));
b.answer = await a.code();
await b.tap('친구 추가');
check('코드로 친구 추가 → 상대 스테이지가 보임', await until(async () => (await b.save()).friends?.[0]?.stage === 12), JSON.stringify((await b.save()).friends));
await a.open();
check('상대에게 친구 신청이 도착', await until(() => a.has('친구 신청')));
await a.tap('수락');
check('수락하면 서로 친구', await until(async () => (await a.save()).friends?.[0]?.name === '바다'));
// B 가 성장 → A 화면에서 새로 고침하면 반영
await b.page.evaluate(() => {
  const s = JSON.parse(localStorage.getItem('riftstack.save.v1'));
  delete s._s;
  Object.keys(localStorage).filter((k) => k.startsWith('CapacitorStorage.') && k.includes('save')).forEach((k) => localStorage.removeItem(k)); // 서명된 사본이 남아 있으면 되돌려진다
  s.stars[31] = 2;
  for (const k in s.levels) s.levels[k] = 20;
  localStorage.setItem('riftstack.save.v1', JSON.stringify(s));
  const o = JSON.parse(localStorage.getItem('riftstack.online.v1'));
  o.sentAt = 0;
  localStorage.setItem('riftstack.online.v1', JSON.stringify(o));
});
await b.open();
await b.page.waitForTimeout(1200);
await a.open();
await a.tap('새로 고침');
check('친구가 성장하면 스테이지·전투력이 갱신됨', await until(async () => { const f = (await a.save()).friends[0]; return f.stage === 31 && f.power === 3080; }), JSON.stringify((await a.save()).friends[0]));
mkdirSync('playtest-out', { recursive: true });
await a.page.screenshot({ path: 'playtest-out/friends_online.png' });

// ── 길드 ──
const go = async (p, key) => {
  await p.page.evaluate((k) => { const g = window.game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key)); g.scene.start(k); }, key);
  await p.page.waitForTimeout(900);
};
if (!LIVE) {
  await go(a, 'Guild');
  a.answer = '하늘기사단';
  await a.tap('길드 만들기');
  check('길드 만들기', await until(() => a.has('레이드 출격')));
  await go(b, 'Guild');
  check('다른 사람에게 길드가 보임', await until(() => b.has('하늘기사단')));
  await b.tap('가입');
  await until(() => b.has('레이드 출격'));
  check('목록에서 가입 → 2명', !!(await until(() => b.has('길드원 2/20'))));
  // 레이드 한 판: 끝날 때 피해를 정해 두고 결과가 길드에 더해지는지
  const raid = async (p, dmg) => {
    await p.page.evaluate(() => { const g = window.game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key)); g.scene.start('Battle', { mode: 'raid' }); });
    await p.page.waitForTimeout(600);
    await p.page.evaluate((d) => { const s = window.game.scene.getScene('Battle'); s.raidDmg = d; s.finish(false); }, dmg);
    return until(() => p.has('합산했어요'));
  };
  check('레이드 결과가 길드에 합산됨', await raid(a, 1234));
  check('길드원 기록도 합산됨', await raid(b, 4000));
  check('30초 안에 끝난 둘째 판은 보류', !(await raid(b, 50)) && (await b.save()).raid.pend?.dmg === 50);
  await go(a, 'Guild');
  check('길드 합계 = 두 사람 피해의 합', await until(() => a.has('5,234')));
  await a.page.screenshot({ path: 'playtest-out/guild_raid.png' });
  await a.tap('길드원', true);
  check('길드원별 피해가 보임', await until(async () => (await a.has('4,000')) && (await a.has('1,234'))));
  await a.page.screenshot({ path: 'playtest-out/guild_members.png' });
  await a.tap('순위', true);
  check('길드 순위 1위', await until(() => a.has('우리 길드 1위')));
  await a.page.screenshot({ path: 'playtest-out/guild_rank.png' });
  // 지난주 순위 보상: 관리자 권한으로 지난주 기록을 만들어 둔다
  const kst = Math.floor((Date.now() + 9 * 3600e3) / 86400e3) - 4;
  const uid = await a.page.evaluate(() => JSON.parse(localStorage.getItem('riftstack.online.v1')).uid);
  const root = 'http://127.0.0.1:8088/v1/projects/demo-rift/databases/(default)/documents/raids/' + (Math.floor(kst / 7) - 1);
  const put = (path, fields) => fetch(`${root}/${path}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  await put(`scores/${uid}`, { gid: { stringValue: 'QQQQ22' }, dmg: { integerValue: '9' }, runs: { integerValue: '1' } });
  await put('guilds/QQQQ22', { name: { stringValue: '지난길드' }, total: { integerValue: '9' } });
  await a.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('riftstack.save.v1')); delete s._s; s.raid.claimed = 0; Object.keys(localStorage).filter((k) => k.startsWith('CapacitorStorage.') && k.includes('save')).forEach((k) => localStorage.removeItem(k)); localStorage.setItem('riftstack.save.v1', JSON.stringify(s)); });
  await a.open();
  const g0 = (await a.save()).gems;
  await go(a, 'Guild');
  check('지난주 1위 보상 300 보석', (await until(() => a.has('1위!'))) && (await a.save()).gems === g0 + 300);
  await go(a, 'Guild');
  await a.page.waitForTimeout(1500);
  check('보상은 한 번만', (await a.save()).gems === g0 + 300);
  // 길드장이 나가면 남은 사람이 길드장
  await a.tap('길드원', true);
  await a.tap('길드 나가기');
  check('길드장 탈퇴', await until(() => a.has('길드 만들기')));
  await go(b, 'Guild');
  await until(() => b.has('레이드 출격'));
  await b.tap('길드원', true);
  check('남은 사람이 길드장이 됨', await until(async () => (await b.has('길드장')) && (await b.has('길드원 1/20'))));
  await go(b, 'Friends');
}
await b.tap('온라인 정보 삭제');
check('온라인 정보 삭제', await until(async () => !(await b.code())));
const c = await player('구름', 1, 1);
await c.tap('온라인 친구 시작');
await until(c.code);
c.answer = 'ZZZZ9999';
await c.tap('친구 추가');
check('없는 코드는 추가되지 않음', (await until(() => c.has('쓰는 용사가 없어요'))) && !(await c.save()).friends?.length);
for (const p of [a, c]) {
  await p.open();
  await p.tap('온라인 정보 삭제');
  check('검사용 온라인 정보 정리', await until(async () => !(await p.code())));
}
await browser.close();
srv.close();
process.exit(bad ? 1 : 0);
