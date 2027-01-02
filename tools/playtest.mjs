/**
 * 자동 플레이 검수 (빌드 전에 반드시 통과해야 함)
 *
 *   npm run playtest            # 웹 빌드 → 미리보기 서버 → 실제 터치로 플레이하며 검사
 *   npm run playtest -- --quick # 전투 수를 줄인 빠른 검사
 *
 * 사람처럼 "글자가 적힌 버튼을 눌러서" 화면을 오가고, 전투도 실제 터치(마우스)로 용사를 놓는다.
 * 플레이하는 내내 아래를 계속 검사하고, 하나라도 어기면 실패(종료 코드 1):
 *  - 페이지 오류 / 콘솔 오류 (게임 멈춤의 가장 흔한 원인)
 *  - 전투 중 게임 시간이 흐르지 않음 (멈춤)
 *  - 한 단계에 너무 오래 머묾 (합체 연출, 웨이브 사이, 배치, 전투)
 *  - 하트 수/모양이 실제 성벽 내구도와 다름, 지워진 오브젝트를 가리킴
 *  - 용사·적 수치에 NaN, 화면 밖 좌표, 남은 배치 수 음수
 *  - 의도하지 않은 배치 (축복 고르기·배너 탭이 용사 배치로 이어짐)
 *  - 글자가 화면 밖으로 잘림, 기본 화면에서 글자끼리 겹침
 * 결과 화면 사진은 playtest-out/ 에 저장 (CI에서는 아티팩트로 올림).
 */
import { spawn, execSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const QUICK = process.argv.includes('--quick');
const PORT = 4319;
const URL = `http://127.0.0.1:${PORT}/`;
const OUT = 'playtest-out';
const GW = 720;
const GH = 1280;
const VIEW = { width: 360, height: 640 };
const K = VIEW.width / GW;

const failures = [];
const notes = [];
const failAll = (msg) => {
  if (!failures.includes(msg)) failures.push(msg);
  console.log(`  ✗ ${msg}`);
};
const okAll = (msg) => console.log(`  ✓ ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 서버 ─────────────────────────────────────────────
function build() {
  console.log('▶ 검수용 웹 빌드 (mode=playtest, 게임 객체 노출)');
  execSync('npx vite build --mode playtest --outDir dist-playtest --emptyOutDir', { stdio: 'inherit' });
}
async function serve() {
  const p = spawn('npx', ['vite', 'preview', '--outDir', 'dist-playtest', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    stdio: 'ignore',
    detached: process.platform !== 'win32',
  });
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(URL);
      if (r.ok) return p;
    } catch {}
    await sleep(500);
  }
  throw new Error('미리보기 서버가 뜨지 않음');
}

/** 열 번호 → 게임 화면 x (BattleScene 의 BOARD_X, CELL_W 와 같게) */
const colX = (c) => 75 + 114 * (c + 0.5);

// ── 페이지 안에서 쓰는 도구 ─────────────────────────────
const PAGE_HELPERS = () => {
  const W = 720;
  const H = 1280;
  const g = () => window.game;
  const scenes = () => g().scene.getScenes(true);
  function* walk(list, visibleOnly = true) {
    for (const o of list) {
      if (!o || !o.active) continue;
      if (visibleOnly && (o.visible === false || o.alpha === 0)) continue;
      if (o.list) yield* walk(o.list, visibleOnly);
      else yield o;
    }
  }
  const texts = (scene) => [...walk(scene.children.list)].filter((o) => o.type === 'Text' && o.text && o.text.trim());
  window.__pt = {
    /** 글자로 버튼 찾기 → 화면 좌표 (가장 위에 그려진 것) */
    find(label, exact = true) {
      let best = null;
      for (const s of scenes())
        for (const t of texts(s)) {
          const hit = exact ? t.text.replace(/\s+/g, ' ').trim() === label : t.text.includes(label);
          if (!hit) continue;
          const b = t.getBounds();
          const depth = (t.parentContainer?.depth ?? 0) * 1000 + t.depth;
          if (!best || depth >= best.depth) best = { x: b.centerX, y: b.centerY, depth };
        }
      return best;
    },
    /** 글자가 화면 밖으로 나가거나 기본 화면에서 서로 겹치는지 */
    layout(checkOverlap) {
      const out = [];
      for (const s of scenes()) {
        const ts = texts(s);
        const boxes = ts.map((t) => ({ t, b: t.getBounds() }));
        for (const { t, b } of boxes)
          if (b.x < -2 || b.right > W + 2 || b.y < -2 || b.bottom > H + 2)
            out.push(`[${s.scene.key}] 화면 밖 글자 "${t.text.slice(0, 24)}" (${Math.round(b.x)}~${Math.round(b.right)}, ${Math.round(b.y)}~${Math.round(b.bottom)})`);
        if (!checkOverlap) continue;
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].b;
            const c = boxes[j].b;
            const ix = Math.min(a.right, c.right) - Math.max(a.x, c.x);
            const iy = Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y);
            if (ix <= 0 || iy <= 0) continue;
            const small = Math.min(a.width * a.height, c.width * c.height);
            if ((ix * iy) / small > 0.25)
              out.push(`[${s.scene.key}] 글자 겹침 "${boxes[i].t.text.slice(0, 16)}" ↔ "${boxes[j].t.text.slice(0, 16)}"`);
          }
      }
      return out;
    },
    battle() {
      const b = g().scene.getScene('Battle');
      return b && b.sys.isActive() ? b : null;
    },
    /** 전투 상태 + 규칙 위반 목록 */
    state() {
      const s = window.__pt.battle();
      if (!s) return { active: false, scenes: scenes().map((x) => x.scene.key) };
      const v = [];
      const hearts = s.hearts || [];
      if (hearts.length !== 10) v.push(`하트 개수 ${hearts.length} (10이어야 함)`);
      if (hearts.some((h) => !h.active || !h.texture)) v.push('하트가 지워진 오브젝트를 가리킴');
      else {
        const halves = Math.max(0, Math.ceil((s.baseHp / s.stage.baseHp) * 20));
        const want = hearts.map((_, i) => (halves - i * 2 >= 2 ? 'heart' : halves - i * 2 === 1 ? 'heart_half' : 'heart_empty'));
        const got = hearts.map((h) => h.texture.key);
        if (want.join() !== got.join()) v.push(`하트 표시(${got.filter((k) => k === 'heart').length}칸)가 성벽 ${s.baseHp}/${s.stage.baseHp}와 다름`);
      }
      for (const u of s.units) {
        if (![u.hp, u.maxHp, u.atk].every(Number.isFinite)) v.push(`용사 ${u.defId} 수치 NaN`);
        if (!u.dead && !s.board.rowOf(u)) v.push(`용사 ${u.defId}가 판 밖에 있음`);
      }
      for (const e of s.enemies) {
        if (![e.x, e.y, e.hp].every(Number.isFinite)) v.push(`적 ${e.def.id} 좌표/체력 NaN`);
        if (e.x < -20 || e.x > W + 20 || e.y < 0 || e.y > H) v.push(`적 ${e.def.id} 화면 밖 (${Math.round(e.x)},${Math.round(e.y)})`);
      }
      if (s.drawsLeft < 0) v.push(`남은 배치 ${s.drawsLeft}`);
      // 웨이브 사이에도 아래 칸은 늘 차 있어야 한다 (배경이 드러나던 문제)
      if (['intro', 'place', 'fight', 'bless'].includes(s.phase) && !s.placeUi.visible && !s.fightUi.visible) v.push(`아래 칸이 비어 있음 (${s.phase})`);
      const placed = s.board.columns.reduce((n, c) => n + c.length, 0);
      return {
        active: true, fps: window.game.loop.actualFps, phase: s.phase, paused: s.paused, t: s.time.now, hp: s.baseHp, maxHp: s.stage.baseHp, wave: s.waveIdx,
        waves: s.stage.waves.length, stage: s.stage.id, draws: s.drawsLeft, timer: s.placeTimer, current: s.current, busy: s.mergeBusy,
        playerDrops: s.playerDrops, waveDraw: (s.stage.waves[s.waveIdx]?.draw ?? 0) + (s.bless.draw ?? 0),
        enemies: s.enemies.length, enraged: s.enemies.filter((e) => e.enraged && !e.dead).length, queue: s.spawnQueue.length, placed, units: s.units.length, violations: v,
        // 게임 논리가 움직였는지 (적 위치 합 + 남은 출현 수 + 배치 시간)
        motion: Math.round(s.enemies.reduce((n, e) => n + e.x + e.y, 0) * 10) / 10 + s.spawnQueue.length * 1e6 + (s.placeTimer || 0),
      };
    },
    /** 이번에 놓을 열: 합체 가능 열 > 가장 낮은 열 (onlyCols 가 있으면 그 안에서) */
    pickCol(onlyCols) {
      const s = window.__pt.battle();
      if (!s || s.phase !== 'place' || !s.current || s.mergeBusy) return null;
      let cols = s.board.validColumns(s.current);
      if (onlyCols) cols = cols.filter((c) => onlyCols.includes(c));
      if (!cols.length) return { col: onlyCols ? onlyCols[0] : 0, kind: 'feed' };
      const m = cols.find((c) => s.board.preview(c, s.current).kind === 'merge');
      if (m !== undefined) return { col: m, kind: 'merge' };
      cols.sort((a, b) => s.board.columns[a].length - s.board.columns[b].length);
      return { col: cols[0], kind: 'place' };
    },
  };
};

// ── 검사 시나리오 ─────────────────────────────────────
/** part: 'ui'(화면) | 'win'(이기는 전투) | 'special'(대치·새 몬스터·무한 균열) | 'rules'(빙고·조커·이동·스킬) | 'lose'(패배) — 서로 독립이라 동시에 돌린다 */
async function run(browser, part) {
  const fail = (m) => failAll(`[${part}] ${m}`);
  const ok = (m) => okAll(`[${part}] ${m}`);
  const page = await (await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1 })).newPage();
  // 글 입력창(prompt)·확인창(confirm)에 넣을 답
  let answer = '';
  page.on('dialog', (d) => d.accept(answer).catch(() => {}));
  page.on('pageerror', (e) => fail(`페이지 오류: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/favicon|net::ERR|Failed to load resource/.test(m.text()) && fail(`콘솔 오류: ${m.text().slice(0, 160)}`));
  // 없는 파일 요청은 주소까지 보고 (그림·글꼴 누락)
  page.on('response', (r) => r.status() >= 400 && !/favicon/.test(r.url()) && fail(`파일 불러오기 실패 ${r.status()}: ${r.url().replace(URL, '/')}`));

  const ev = (fn, arg) => page.evaluate(fn, arg);
  const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` });
  const tapAt = async (x, y) => {
    await page.mouse.move(x * K, y * K);
    await page.mouse.down();
    await page.mouse.up();
  };
  /** 글자가 적힌 버튼을 사람처럼 누른다 */
  const tap = async (label, exact = true) => {
    const p = await ev(([l, e]) => window.__pt.find(l, e), [label, exact]);
    if (!p) return fail(`버튼 "${label}"을 찾지 못함`), false;
    await tapAt(p.x, p.y);
    await sleep(350);
    return true;
  };
  const layout = async (where, overlap = false) => {
    const issues = await ev((o) => window.__pt.layout(o), overlap);
    issues.forEach((i) => fail(`${where}: ${i}`));
    if (!issues.length) ok(`${where}: 글자 배치 정상`);
  };
  const active = () => ev(() => window.game.scene.getScenes(true).map((s) => s.scene.key));
  const expectScene = async (key, where) => {
    for (let i = 0; i < 20; i++) {
      if ((await active()).includes(key)) return true;
      await sleep(150);
    }
    fail(`${where}: ${key} 화면으로 가지 않음 (지금 ${await active()})`);
    return false;
  };
  /** 세이브 넣기. 바뀐 점 알림(news)은 이미 읽은 것으로 둔다 (알림 검사 때만 news: 0) */
  const save = (data) =>
    ev((d) => {
      localStorage.clear();
      if (d) localStorage.setItem('riftstack.save.v1', JSON.stringify({ news: 99, ...d }));
    }, data);
  const boot = async () => {
    await page.goto(URL);
    await page.waitForFunction(() => window.game?.scene?.isActive && window.game.isBooted && window.game.scene.isActive('Menu'), null, { timeout: 60000 });
    await ev(PAGE_HELPERS);
    await sleep(700);
  };

  await page.goto(URL);
  if (part === 'ui') {
  // 1) 첫 실행 → 모든 화면 돌아보기 (버튼을 직접 눌러서)
  console.log('\n▶ 화면 이동 · 글자 배치');
  await page.goto(URL);
  await save(null);
  await boot();
  await layout('로비', true);
  await shot('01_menu');
  const gear = await ev(() => ({ x: 664, y: 46 }));
  await tapAt(gear.x, gear.y);
  await sleep(400);
  await layout('설정 창');
  await shot('02_settings');
  await tap('닫기');
  await tap('일일 임무');
  await layout('일일 임무 창');
  await shot('03_missions');
  await tap('닫기');
  const sv = () => ev(() => JSON.parse(localStorage.getItem('riftstack.save.v1') || '{}'));
  // 스킬 고르기: 처음에는 한 칸, 잠긴 스킬은 들어가지 않는다 (카드 위치는 skillPicker.ts 와 같게)
  const skillCard = (k) => [162 + (k % 3) * 198, 416 + Math.floor(k / 3) * 156];
  const SK = ['chain', 'log', 'bolt', 'lance', 'meteor', 'frost', 'cannon', 'heal', 'spike', 'firewall', 'beam', 'guard'];
  await tap('스킬');
  await layout('스킬 고르기 창 (처음)');
  await shot('03_skills');
  await tapAt(...skillCard(1));
  await sleep(250);
  if (((await sv()).skills ?? ['chain']).join() !== 'chain') fail(`1단계 전인데 잠긴 스킬이 장착됨 ${(await sv()).skills}`);
  else ok('스킬: 처음에는 한 칸, 잠긴 스킬은 안 들어감');
  await tap('완료');
  await sleep(300);
  answer = '검수용사';
  await tap('현황');
  await layout('내 현황 창');
  await tap('별명');
  if ((await sv()).name !== '검수용사') fail(`별명이 저장되지 않음 (${(await sv()).name})`);
  else ok('내 현황 · 별명 바꾸기');
  await shot('03_profile');
  await tap('닫기');
  await sleep(400);
  if (await tap('팀 짜기')) {
    await expectScene('BagEdit', '팀 짜기');
    await layout('팀 짜기', true);
    await shot('04_bag');
    const bag = async () => (await sv()).bag;
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const b0 = await bag();
    // 칸 누르기 = 빼기 (첫 칸)
    await tapAt(96, 262);
    await sleep(200);
    const b1 = await bag();
    if (!eq(b1, b0.slice(1))) fail(`팀 칸을 눌러도 빠지지 않음 ${b0} → ${b1}`);
    // 7칸이면 나갈 수 없음
    await tap('완료');
    if (!(await active()).includes('BagEdit')) fail('팀이 다 차지 않았는데 나가짐');
    // 목록 누르기 = 넣기 (첫 용사 = 기사)
    await tapAt(60, 610);
    await sleep(200);
    const b2 = await bag();
    if (!eq(b2, [...b1, 'knight'])) fail(`목록을 눌러도 들어가지 않음 → ${b2}`);
    // 끌어서 교체: 목록의 창병(셋째)을 팀 1번 칸으로
    await page.mouse.move(420 * K, 610 * K);
    await page.mouse.down();
    await page.mouse.move(300 * K, 450 * K, { steps: 5 });
    await page.mouse.move(96 * K, 262 * K, { steps: 5 });
    await page.mouse.up();
    await sleep(250);
    const b3 = await bag();
    if (b3.length !== 8 || b3[0] !== 'spear') fail(`끌어서 교체가 안 됨 → ${b3}`);
    // 길게 누르기 = 정보 창, 손을 떼도 그대로 열려 있고 아무 버튼도 눌리지 않아야 함
    await page.mouse.move(60 * K, 610 * K);
    await page.mouse.down();
    await sleep(1100);
    await page.mouse.up();
    await sleep(250);
    if (!(await ev(() => window.__pt.find('팀에 넣기')))) fail('길게 눌러도 정보 창이 열리지 않음(또는 바로 닫힘)');
    else {
      await layout('용사 정보 창');
      await shot('04_bag_detail');
      await tap('X');
    }
    if (!eq(await bag(), b3)) fail('길게 눌렀을 뿐인데 팀이 바뀜');
    // 프리셋·추천 편성
    await tap('팀2');
    if ((await bag()).length !== 0) fail('빈 프리셋으로 바뀌지 않음');
    await tap('추천 팀');
    if ((await bag()).length !== 8) fail(`추천 편성이 8칸을 채우지 않음 (${(await bag()).length})`);
    await tap('팀1');
    if (!eq(await bag(), b3)) fail('프리셋을 바꿨다 돌아오니 팀이 달라짐');
    else ok('팀: 넣기·빼기·끌어서 교체·길게 눌러 정보·프리셋·추천 팀');
    await tap('완료');
  }
  await expectScene('Menu', '팀 → 로비');
  if (await tap('용사 소환')) {
    await expectScene('Summon', '용사 소환');
    await layout('소환', true);
    await shot('05_summon');
    const before = await ev(() => JSON.parse(localStorage.getItem('riftstack.save.v1') || '{}').gems);
    await tap('무료 소환', false);
    await sleep(1800);
    await shot('06_summon_reveal');
    await tap('확인');
    const after = await ev(() => JSON.parse(localStorage.getItem('riftstack.save.v1') || '{}'));
    if (after.freeUsed !== 1) fail(`무료 소환 후 사용 횟수 ${after.freeUsed} (1이어야 함)`);
    else if (after.gems !== before && before !== undefined) fail('무료 소환이 보석을 썼음');
    else ok('무료 소환 1회 동작');
    // 전설 소환: 전체 화면 그림 → 눌러서 넘기기 → 카드 → 확인. 희귀는 그림 없이 바로 카드
    await ev(() => window.game.scene.getScene('Summon').reveal(
      ['dragon', 'riftchild', 'dragon', 'guard'].map((id) => ({ id, rarity: id === 'guard' ? 'rare' : 'legend', pityHit: false })),
      [{ kind: 'new' }, { kind: 'card', have: 1, need: 1 }, { kind: 'refund', gems: 100 }, { kind: 'card', have: 34, need: 35 }],
    ));
    for (const name of ['용기사', '균열의 아이']) {
      await sleep(1600);
      if (!(await ev(() => window.__pt.find('화면을 누르면 계속')))) fail(`전설 소환 그림이 나오지 않음 (${name})`);
      await layout(`전설 소환 그림 ${name}`);
      await shot(`06_splash_${name}`);
      await tapAt(360, 500);
    }
    await sleep(1800);
    if (await ev(() => window.__pt.find('화면을 누르면 계속'))) fail('전설 소환 그림이 같은 용사로 두 번 나옴');
    await shot('06_splash_cards');
    for (const t of ['NEW', '카드 1/1', '보석 +100', '카드 34/35']) if (!(await ev((l) => window.__pt.find(l), t))) fail(`소환 결과에 "${t}" 표시가 없음`);
    if (await tap('확인')) ok('전설 소환: 그림 2장 → 카드 → 확인');
    if (await ev(() => window.game.scene.getScene('Summon').busy)) fail('전설 소환 뒤 소환 버튼이 풀리지 않음');
    await tap('확률 정보');
    await layout('확률 정보 창');
    await shot('06_rates');
    // 설명이 늘어나도 [닫기] 버튼과 겹치지 않아야 함
    const over = await ev(() => {
      const list = window.game.scene.getScene('Summon').children.list.flatMap((o) => o.list ?? []);
      const notes = list.filter((o) => o.type === 'Text' && /^( {3}\(|·)/.test(o.text)).map((o) => o.getBounds().bottom);
      return { n: notes.length, gap: window.__pt.find('닫기').y - 35 - Math.max(...notes) };
    });
    if (over.n < 8 || over.gap < 4) fail(`확률 정보: 설명 ${over.n}줄이 닫기 버튼과 겹침 (간격 ${Math.round(over.gap)})`);
    await tap('닫기');
    await tap('소환 기록');
    await layout('소환 기록 창');
    await tap('닫기');
    await tap('로비로');
  }
  await expectScene('Menu', '소환 → 로비');
  if (await tap('상점')) {
    await expectScene('Shop', '상점');
    await layout('상점', true);
    await shot('07_shop');
    await tap('로비로');
  }
  await expectScene('Menu', '상점 → 로비');


  // 기록실
  if (await tap('기록실')) {
    await expectScene('Records', '기록실');
    await layout('업적', true);
    await shot('08_ach');
    await tapAt(360, 184); // 몬스터 탭
    await sleep(350);
    await layout('몬스터 도감', true);
    await tap('용사');
    await layout('용사 도감', true);
    await shot('08_codex');
    await tap('로비로');
  }
  await expectScene('Menu', '기록실 → 로비');
  // 친구: 명함 코드로 추가 → 목록 → 상세 → 스테이지 정보의 지원군
  if (await tap('친구')) {
    await expectScene('Friends', '친구');
    await layout('친구 (빈 목록)', true);
    if (!(await ev(() => window.__pt.find('온라인 친구 시작')))) fail('친구 화면에 [온라인 친구 시작] 버튼이 없음 (서버 설정이 빠졌나?)');
    else ok('온라인 친구 시작 버튼');
    const body = JSON.stringify(['Xtest12345', '친구하나', 34, 2140, 17, 'riftchild', 14, 1, 'guard.guard.sniper.mage.mage.priest.spear.archer', Date.now()]);
    answer = '[균열 스택] 친구하나의 명함\nRF1-' + Buffer.from(body, 'utf8').toString('base64');
    await tap('친구 추가');
    const f = (await sv()).friends;
    if (f?.length !== 1 || f[0].name !== '친구하나' || f[0].power !== 2140) fail(`명함 코드로 친구가 추가되지 않음 ${JSON.stringify(f)}`);
    else ok('명함 코드로 친구 추가');
    await sleep(1300);
    await layout('친구 목록', true);
    await shot('09_friends');
    await tap('보기');
    await layout('친구 상세 창');
    await shot('09_friend');
    await tap('닫기');
    answer = '이상한 글';
    await tap('친구 추가');
    if ((await sv()).friends.length !== 1) fail('잘못된 코드로 친구가 늘어남');
    await tap('로비로');
  }
  await expectScene('Menu', '친구 → 로비');
  // 길드: 온라인 전에는 안내와 연습만
  if (await tap('길드')) {
    await expectScene('Guild', '길드');
    await layout('길드 (온라인 전)', true);
    await shot('09_guild');
    if (!(await ev(() => window.__pt.find('온라인 시작'))) || !(await ev(() => window.__pt.find('레이드 연습')))) fail('길드 화면에 [온라인 시작]·[레이드 연습] 버튼이 없음');
    await tap('레이드 연습');
    if (!(await active()).includes('Guild')) fail('5단계를 깨기 전인데 레이드가 시작됨');
    await tap('로비로');
  }
  await expectScene('Menu', '길드 → 로비');
  await tap('이어서 도전', false);
  await layout('스테이지 정보 창');
  if (!(await ev(() => window.__pt.find('용사 카드 2장', false)))) fail('스테이지 정보 창 보상에 용사 카드가 없음');
  await shot('10_stage');
  if (!(await ev(() => window.__pt.find('친구하나')))) fail('스테이지 정보 창의 지원군 목록에 친구가 없음');
  await tap('X');
  for (let c = 1; c < 6; c++) {
    await tap('>');
    await layout(`챕터 ${c + 1} 지도`, true);
  }
  await shot('11_ch6');
  // 용사 강화: 골드가 생기면 로비에 알림 → 강화 화면에서 바로 강화 · 한 번에 · 되돌리기
  await save({ version: 1, econ: 2, gold: 5000, name: '검수', stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, owned: { dragon: 1, twin: 1 }, bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'] });
  await boot();
  await layout('로비 (5단계 뒤)', true);
  await shot('11_menu5');
  if (!(await ev(() => window.__pt.find('▲')))) fail('강화할 수 있는데 로비에 알림이 없음');
  await tap('팀 짜기');
  await layout('팀 짜기 (강화 가능)', true);
  await shot('11_bag_up');
  await tap('용사 강화');
  await expectScene('Upgrade', '용사 강화');
  await layout('용사 강화', true);
  await shot('12_upgrade');
  await tap('▲ 강화', false);
  let u = await sv();
  if (!(Object.values(u.levels).filter((l) => l === 2).length === 1 && u.gold === 4970)) fail(`강화 버튼 한 번에 1레벨이 오르지 않음 (골드 ${u.gold})`);
  await tap('팀 용사 한 번에 고르게 강화');
  u = await sv();
  const lv6 = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber'].map((k) => u.levels[k]);
  if (Math.min(...lv6) < 4 || Math.max(...lv6) - Math.min(...lv6) > 1) fail(`한 번에 강화가 고르지 않음 (${lv6})`);
  await sleep(1400);
  await tap('기사');
  await layout('강화 상세 창');
  await shot('12_upgrade_more');
  await tap('Lv.1로 되돌리기', false);
  const u2 = await sv();
  if (u2.levels.knight !== 1 || u2.gold <= u.gold) fail('강화 되돌리기가 골드를 돌려주지 않음');
  else ok('용사 강화: 알림 · 1레벨 · 한 번에 고르게 · 되돌리기');
  await tap('로비로');
  await expectScene('Menu', '강화 → 로비');
  // 각성: 예전 세이브로 켜면 바뀐 점을 한 번만 알림 → 카드 + 골드로 직접 각성. 카드가 모자라면 안 됨
  await save({ version: 1, econ: 2, news: 0, gold: 1100, stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, levels: { knight: 30, archer: 30, spear: 30, priest: 30, mage: 30, bomber: 30 }, owned: { guard: 4 }, cards: { mage: 3, guard: 34 }, bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'] });
  await boot();
  if (!(await ev(() => window.__pt.find('전투가 새로워졌어요')))) fail('예전 세이브인데 바뀐 점 알림이 없음');
  await layout('바뀐 점 알림');
  await shot('12_news');
  await tap('확인');
  await boot();
  if (await ev(() => window.__pt.find('전투가 새로워졌어요'))) fail('바뀐 점 알림이 두 번 나옴');
  if (!(await ev(() => window.__pt.find('▲')))) fail('각성할 수 있는데 로비에 알림이 없음');
  await tap('용사 강화');
  await layout('용사 강화 (각성 가능)', true);
  await tap('각성 0 카드 3/2');
  await layout('각성 창');
  await shot('12_awaken');
  await tap('각성하기', false);
  const u3 = await sv();
  if (u3.owned.mage !== 2 || u3.cards.mage !== 1 || u3.gold !== 100) fail(`각성이 되지 않음 (마법사 ${u3.owned.mage}, 카드 ${u3.cards.mage}, 골드 ${u3.gold})`);
  await sleep(1400);
  if (!(await ev(() => window.__pt.find('각성 1 카드 1/8')))) fail('각성 뒤 강화 화면의 단계·카드 표시가 바뀌지 않음');
  await tap('각성 3 카드 34/35');
  await tap('각성하려면 카드 1장 더 필요');
  if ((await sv()).owned.guard !== 4) fail('카드가 모자란데 각성됨');
  else ok('각성: 카드 2장 + 1,000골드 · 카드가 모자라면 막힘');
  await tap('닫기');
  await tap('로비로');
  await expectScene('Menu', '각성 → 로비');
  // 스킬 해금: 30단계까지 깬 사람은 세 칸 · 12종을 고를 수 있고, 이미 넣은 스킬은 자리를 맞바꾼다
  await save({ version: 1, econ: 2, stars: Object.fromEntries([...Array(30)].map((_, i) => [i + 1, 3])), skills: ['chain', 'log', 'bolt'], bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'] });
  await boot();
  await tap('스킬');
  await layout('스킬 고르기 창 (모두 열림)');
  await tapAt(...skillCard(SK.indexOf('bolt'))); // 1번 칸 ↔ 3번 칸
  await sleep(250);
  const sk1 = (await sv()).skills.join();
  await tapAt(...skillCard(SK.indexOf('guard'))); // 2번 칸
  await sleep(250);
  const sk2 = (await sv()).skills.join();
  if (sk1 !== 'bolt,log,chain' || sk2 !== 'bolt,guard,chain') fail(`스킬 고르기가 이상함: ${sk1} → ${sk2}`);
  else ok('스킬 고르기: 자리 바꾸기 · 새 스킬 넣기');
  await shot('03_skills_all');
  await tap('완료');
  await sleep(300);
  await tap('이어서 도전', false);
  await layout('스테이지 정보 창 (약점)');
  if (!(await ev(() => window.__pt.find('약점', false)))) fail('스테이지 정보 창에 약점이 없음');
  await shot('10_stage_weak');
  await tap('스킬');
  await layout('스킬 고르기 창 (스테이지)');
  await tap('추천 스킬로 바꾸기');
  const sk3 = (await sv()).skills;
  if (sk3.join() === sk2 || sk3.length !== 3) fail(`추천 스킬로 바뀌지 않음 ${sk3}`);
  else ok(`추천 스킬: ${sk3}`);
  await shot('03_skills_rec');
  await tap('완료');
  await tap('X');
  // 일일 임무: 모두 받아도 창이 그대로 열려 있어야 함 (받자마자 닫히던 문제)
  const today = await ev(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await save({ version: 1, econ: 2, gems: 0, daily: { day: today, prog: { clear: 99, merge: 99, kill: 99, skill: 99, summon: 99 }, claimed: [] } });
  await boot();
  await tap('일일 임무', true);
  const m0 = await ev(() => window.__pt.find('모두 받기', false));
  if (!m0) fail('일일 임무에 [모두 받기]가 없음');
  await tap('모두 받기', false);
  const gm = await sv();
  if (!(gm.gems > 0)) fail('일일 임무 모두 받기가 되지 않음');
  else if (!(await ev(() => window.__pt.find('닫기')))) fail('보상을 받자마자 임무 창이 닫힘');
  else ok(`일일 임무: 모두 받기 (보석 ${gm.gems}), 창은 그대로`);
  await sleep(1300);
  await layout('일일 임무 창 (모두 받은 뒤)');
  await shot('03_missions_all');
  await tap('닫기');
  await sleep(500);
  // 업적·도감 보상: 한 번만 받아져야 함
  await save({ version: 1, gems: 0, stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, kills: { slime: 5 }, bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'] });
  await boot();
  await tap('기록실');
  await tap('모두 받기', false);
  const g1 = await sv();
  if (!(g1.gems > 0) || !g1.got.includes('stage:0')) fail(`업적 보상을 받지 못함 (보석 ${g1.gems})`);
  await tap('받을 보상이 없어요');
  if ((await sv()).gems !== g1.gems) fail('업적 보상이 두 번 받아짐');
  else ok(`업적 보상 한 번만 (보석 ${g1.gems})`);
  // 도감: 몬스터를 누르면 설명만 나오고, 보상은 [모두 받기]로 받는다
  await tapAt(360, 184); // 몬스터 탭
    await sleep(350);
  await shot('08_codex_monster');
  await tapAt(126, 376);
  await sleep(300);
  if ((await sv()).gems !== g1.gems) fail('도감에서 몬스터를 눌렀더니 보상이 받아짐');
  if (!(await ev(() => window.__pt.find('약점:', false)))) fail('도감 설명에 약점이 없음');
  await layout('몬스터 설명 창');
  await tap('X');
  await tap('모두 받기', false);
  const g2 = await sv();
  if (!(g2.gems > g1.gems)) fail('도감 [모두 받기]가 되지 않음');
  else ok(`도감: 누르면 설명만, 모두 받기로 보석 +${g2.gems - g1.gems}`);
  await tap('로비로');
  await tap('무한 균열');
  await layout('무한 균열 정보 창');
  await tap('X');
  }

  // 2) 전투: 실제 터치로 배치, 결과 화면 버튼으로 다음 판까지 (연속 전투에서만 생기는 문제 잡기)
  console.log('\n▶ 전투 (실제 터치 배치 · 연속 진행)');
  const units = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber', 'bard', 'frost'];
  const strong = {
    version: 1, econ: 2, gold: 0, gems: 0, levels: Object.fromEntries(units.map((k) => [k, 8])), owned: {}, pity: 0,
    bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'], stars: {},
  };

  /** 전투 한 판을 사람처럼 진행하며 계속 검사. 끝나면 결과('win'|'lose') */
  const playBattle = async (label, { onlyCols, speed = 4, maxMs = 240000, checkBless = true, onTick } = {}) => {
    await ev((sp) => {
      window.game.registry.set('speed', sp);
      const b = window.__pt.battle();
      if (b) b.speed = sp; // 이미 시작된 전투에도 적용 (첫 판이 x1 로 돌던 문제)
    }, speed);
    const t0 = Date.now();
    let last = null;
    let lastT = 0;
    let lastTAt = Date.now();
    // 게임은 한 프레임을 최대 50ms 로 끊는다 → 화면이 느리게 돌면(CI·부하) 게임 시간도 느려진다.
    // 그래서 "진행 안 됨" 판단은 실제 시간 × min(1, fps/20) 으로 환산한 '게임 기준 시간'으로 한다.
    let eff = 0;
    let effAt = Date.now();
    let phaseSince = 0;
    let minFps = Infinity;
    let prevPhase = '';
    let busySince = 0;
    let tipSeen = false;
    let shotPlace = false;
    let shotFight = false;
    let blessChecked = !checkBless;
    let wallChecked = false;
    const startHp = (await ev(() => window.__pt.state())).maxHp;
    while (eff < maxMs && Date.now() - t0 < maxMs * 4) {
      const st = await ev(() => window.__pt.state());
      const nowMs = Date.now();
      if (st.fps) minFps = Math.min(minFps, st.fps);
      eff += (nowMs - effAt) * Math.min(1, (st.fps || 60) / 20);
      effAt = nowMs;
      if (!st.active) {
        // 결과 화면은 Battle 위 오버레이라 여기 오지 않음 → 다른 화면으로 튕겨 나간 것
        fail(`${label}: 전투 중 화면이 ${st.scenes}로 바뀜`);
        return 'error';
      }
      st.violations.forEach((v) => fail(`${label}: ${v}`));
      if (st.phase === 'fight' && !tipSeen && (await ev(() => window.__pt.battle()?.phase === 'fight' && !!window.__pt.find('위에 떨어뜨리면', false)))) {
        tipSeen = true;
        fail(`${label}: 배치 안내가 전투 중에도 남아 있음`);
      }
      if (st.phase !== prevPhase) {
        prevPhase = st.phase;
        phaseSince = eff;
      }
      // 멈춤 감시: 전투 중인데 게임 시간이 1.5초 넘게 그대로
      if (st.phase === 'fight' && !st.paused) {
        if (st.t !== lastT) {
          lastT = st.t;
          lastTAt = Date.now();
        } else if (Date.now() - lastTAt > 1500) {
          fail(`${label}: 전투 중 게임이 멈춤 (웨이브 ${st.wave + 1}, 성벽 ${st.hp})`);
          return 'error';
        }
      } else lastTAt = Date.now();
      const stuck = { intro: 8000, place: 60000, bless: 20000, fight: 150000, revive: 20000 }[st.phase];
      if (stuck && eff - phaseSince > stuck) {
        fail(`${label}: '${st.phase}' 단계에서 ${Math.round(stuck / 1000)}초 넘게 진행되지 않음 (최저 fps ${Math.round(minFps)})`);
        const dump = await ev(() => {
          const s = window.__pt.battle();
          return {
            wave: s.waveIdx, hp: s.baseHp, queue: s.spawnQueue.length, speed: s.speed,
            enemies: s.enemies.filter((e) => !e.dead).map((e) => ({
              id: e.def.id, x: Math.round(e.x), y: Math.round(e.y), hp: Math.round(e.hp), windup: e.windup,
              target: e.target ? e.target.id ?? '?' : null, flying: !!e.def.flying, range: e.def.range,
            })),
          };
        });
        console.log('    상태:', JSON.stringify(dump));
        await shot(`${label}_stuck`);
        return 'error';
      }
      if (st.busy) {
        busySince ||= eff || 1;
        if (eff - busySince > 3000) fail(`${label}: 합체 연출이 3초 넘게 끝나지 않음`);
      } else busySince = 0;
      // 성벽이 처음 깎이면 1.5초 뒤에도 게임이 흐르는지 직접 확인 (v0.5.1 멈춤 버그)
      if (!wallChecked && st.hp < startHp && st.phase === 'fight') {
        wallChecked = true;
        await sleep(1500);
        const s2 = await ev(() => window.__pt.state());
        if (s2.active && s2.phase === 'fight' && s2.t === st.t) fail(`${label}: 성벽 피격 뒤 게임이 멈춤`);
        else ok(`${label}: 성벽 피격 뒤에도 진행`);
        await shot(`${label}_wall`);
      }
      if (onTick) {
        const before = st.placed;
        if ((await onTick(st)) === 'done') return 'done';
        // onTick 이 무언가를 했다면 상태를 다시 읽고 다음 바퀴에서 이어간다 (낡은 상태로 판단하지 않게)
        if ((await ev(() => window.__pt.state())).placed !== before) continue;
      }

      if (st.phase === 'place' && st.current && !st.busy) {
        if (!shotPlace) {
          shotPlace = true;
          await layout(`${label} 배치 화면`);
          await shot(`${label}_place`);
        }
        const pick = await ev((c) => window.__pt.pickCol(c), onlyCols ?? null);
        if (pick) {
          const draws = st.draws;
          await tapAt(colX(pick.col), 800);
          if (pick.kind === 'merge') {
            await sleep(150);
            const s1 = await ev(() => window.__pt.state());
            if (!s1.busy && s1.draws === draws) fail(`${label}: 합체 연출이 시작되지 않음`);
            await sleep(1600);
          } else await sleep(160);
          const s2 = await ev(() => window.__pt.state());
          // 배치 시간이 다 돼서 자동 배치된 경우는 제외
          if (s2.phase === 'place' && s2.timer > 0.3 && s2.draws < draws - 1) fail(`${label}: 한 번 눌렀는데 용사가 ${draws - s2.draws}명 놓임 (timer ${s2.timer?.toFixed?.(2)}, busy ${s2.busy})`);
        }
      }
      if (st.phase === 'fight' && !shotFight && st.enemies >= 3) {
        shotFight = true;
        await shot(`${label}_fight`);
      }
      if (st.phase === 'bless') {
        await sleep(700);
        if (!blessChecked) {
          blessChecked = true;
          await layout(`${label} 축복 고르기`);
          await shot(`${label}_bless`);
        }
        const before = await ev(() => window.__pt.state());
        await tapAt(GW / 2 - 226, 650); // 첫 번째 카드를 실제로 누름
        await sleep(500);
        const after = await ev(() => window.__pt.state());
        if (after.playerDrops !== before.playerDrops)
          fail(`${label}: 축복 카드를 누른 손가락이 용사 배치로 이어짐`);
        else if (after.phase === 'bless') fail(`${label}: 축복 카드를 눌러도 넘어가지 않음`);
      }
      if (st.phase === 'revive') {
        await tap('포기하기', false);
      }
      if (st.phase === 'over') {
        await sleep(1200);
        await layout(`${label} 결과 화면`);
        await shot(`${label}_result`);
        return st.hp > 0 ? 'win' : 'lose';
      }
      last = st;
      await sleep(120);
    }
    fail(`${label}: ${Math.round(maxMs / 1000)}초 안에 끝나지 않음 (단계 ${last?.phase}, 웨이브 ${last?.wave + 1}, 최저 fps ${Math.round(minFps)})`);
    return 'timeout';
  };

  if (part === 'win') {
  await save(strong);
  await boot();
  // 지도 → 정보 창 → 지원군 고르기 → 출격
  await tap('1', true);
  await layout('스테이지 1 정보 창');
  await tap('떠돌이 용병');
  await tap('출격');
  await expectScene('Battle', '스테이지 1 출격');
  let supported = false;
  const callSupport = async (st) => {
    if (supported || st.phase !== 'place' || st.busy || !st.current || st.placed < 2) return;
    supported = true;
    const before = await ev(() => window.__pt.state());
    await tapAt(646, 480);
    let held;
    for (let i = 0; i < 15; i++) {
      await sleep(150); // 화면이 느리게 돌 때를 위해 조금 기다린다
      held = await ev(() => { const b = window.__pt.battle(); return { h: b.holdingSupport, d: b.drawsLeft, vis: b.supportBtn?.visible, sup: b.support?.id }; });
      if (held.h) break;
    }
    if (!held.h) return fail(`지원군 버튼을 눌러도 손에 들지 않음 ${JSON.stringify(held)}`);
    if (held.d !== before.draws) fail('지원군 버튼을 눌렀는데 용사가 배치됨');
    await layout('지원군 합류 안내');
    await shot('S1_support');
    await tapAt(colX(3), 800);
    await sleep(2200);
    const after = await ev(() => { const b = window.__pt.battle(); return { used: b.supportUsed, d: b.drawsLeft, cur: b.current }; });
    const used = await ev(() => JSON.parse(localStorage.getItem('riftstack.save.v1')).supportUsed);
    if (!after.used || after.d !== before.draws || after.cur !== before.current) fail(`지원군 배치 이상: ${JSON.stringify({ before: [before.draws, before.current], after })}`);
    else if (!used?.includes('merc')) fail('지원군을 불렀는데 하루 횟수가 기록되지 않음');
    else ok('지원군: 배치 횟수를 쓰지 않고 합류, 하루 횟수 기록');
  };
  const stages = QUICK ? 2 : 3;
  for (let i = 1; i <= stages; i++) {
    const r = await playBattle(`S${i}`, i === 1 ? { onTick: callSupport } : {});
    if (r !== 'win') {
      fail(`S${i}: 충분히 강한 팀(Lv8)인데 결과가 ${r}`);
      break;
    }
    ok(`S${i}: 승리`);
    // 이길 때마다 기본 용사 카드 2장, 결과 화면에도 표시
    const cardSum = await ev(() => Object.values(JSON.parse(localStorage.getItem('riftstack.save.v1')).cards ?? {}).reduce((a, b) => a + b, 0));
    if (cardSum !== i * 2) fail(`S${i}: 승리 카드가 ${cardSum}장 (기대 ${i * 2}장)`);
    if (!(await ev(() => window.__pt.find('용사 카드')))) fail(`S${i}: 결과 화면에 용사 카드가 안 보임`);
    if (!(await ev(() => window.__pt.find('새 스킬', false)))) fail(`S${i}: 결과 화면에 새로 열린 스킬이 안 보임`);
    if (i === 1 && !(await ev(() => window.__pt.find('2번째 칸 열림', false)))) fail('S1: 스킬 2번째 칸이 열렸다는 안내가 없음');
    if (i < stages) {
      await tap('다음 스테이지');
      await sleep(600);
      const st = await ev(() => window.__pt.state());
      if (st.stage !== i + 1) fail(`다음 스테이지 버튼이 ${i + 1}스테이지를 열지 않음 (지금 ${st.stage})`);
    }
  }

  if (!supported) fail('지원군 검사를 못 함');
  }

  if (part === 'special') {
  await save(strong);
  await boot();
  // 2-1) 무한 대치 방지: 사제 혼자 선 열 위로 고블린 → 사제는 공격을 못 하고 스스로 치료, 고블린은 사제만 때림.
  //      (v0.5.4 CI 에서 실제로 웨이브가 끝나지 않음) → 광폭화로 반드시 끝나야 한다
  console.log('\n▶ 무한 대치 방지 (사제 혼자 있는 열)');
  await ev(() => {
    const g = window.game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('Battle', { stageId: 2 });
  });
  await sleep(600);
  let lone = -1;
  let spawned = false;
  let enrageSeen = 0;
  const rl = await playBattle('외톨이 사제', {
    onlyCols: [4], checkBless: false,
    onTick: async (st) => {
      enrageSeen = Math.max(enrageSeen, st.enraged || 0);
      if (lone < 0 && st.phase === 'place' && !st.busy) {
        lone = await ev(() => {
          const s = window.__pt.battle();
          const c = [0, 1].find((k) => s.board.columns[k].length === 0);
          if (c === undefined) return -2;
          s.dropUnit(c, 'priest');
          return c;
        });
        if (lone === -2) {
          fail('외톨이 사제: 빈 열이 없어 준비를 못 함');
          return 'done';
        }
      }
      if (lone >= 0 && !spawned && st.phase === 'fight') {
        spawned = true;
        await ev((c) => window.__pt.battle().spawnEnemy('goblin', 75 + 114 * (c + 0.5)), lone);
      }
      if (spawned && st.phase !== 'fight') return 'done'; // 첫 웨이브가 끝났으면 충분
    },
  });
  if (rl === 'done' && spawned) {
    if (enrageSeen > 0) ok('외톨이 사제: 대치가 광폭화로 끝남');
    else ok('외톨이 사제: 웨이브가 정상적으로 끝남');
  } else if (rl !== 'win') fail(`외톨이 사제: 결과 ${rl}`);

  // 2-2) 새 몬스터·보스: 한 판에 모두 불러내 행동과 분열·소환을 확인
  console.log('\n▶ 새 몬스터 · 무한 균열');
  await save({ ...strong, levels: Object.fromEntries(units.map((k) => [k, 25])), stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 } });
  await boot();
  await ev(() => {
    const g = window.game;
    g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key));
    g.scene.start('Battle', { stageId: 3 });
  });
  await sleep(600);
  const NEW = ['shielder', 'shaman', 'splitter', 'boneking', 'voideye'];
  const seen = new Set();
  let called = 0;
  let poked = 0;
  // 공격 자세: 매 프레임 그림 이름과 몸 배율을 적어 둔다
  await ev(() => {
    const b = window.__pt.battle();
    const p = (window.__pose = { keys: {}, bad: [] });
    b.events.on('postupdate', () => {
      for (const u of b.units) {
        if (!window.game.textures.exists(`spr_${u.def.id}_atk`) || !u.img.active) continue;
        const k = u.img.texture.key;
        p.keys[k] = (p.keys[k] ?? 0) + 1;
        const want = (84 + (u.star - 1) * 7) / 64;
        if (b.phase === 'fight' && Math.abs(u.img.scaleX - want) > 0.02) p.bad.push(`${k} ${u.img.scaleX.toFixed(2)}≠${want.toFixed(2)}`);
      }
    });
  });
  const rn = await playBattle('새몬스터', {
    checkBless: false,
    onTick: async (st) => {
      if (st.phase === 'fight' && called <= st.wave && st.wave < 2) {
        called = st.wave + 1;
        await ev((ids) => ids.forEach((id, i) => window.__pt.battle().spawnEnemy(id, 90 + i * 130)), st.wave ? NEW.slice(3) : NEW.slice(0, 3));
        // 느린 컴퓨터에서 보스가 쓰러지기 전에 성벽에 닿으면 처치 기록이 안 남는다 → 체력을 낮춰 둔다
        await ev(() => window.__pt.battle().enemies.forEach((e) => { if (e.def.boss) e.hp = Math.min(e.hp, e.maxHp * 0.5); }));
        await sleep(500);
        await shot(`새몬스터_w${st.wave + 1}`);
      }
      (await ev(() => window.__pt.battle().enemies.map((e) => e.def.id))).forEach((x) => seen.add(x));
      // 강한 원거리 용사가 먼저 다 잡아 버리므로, 근접 용사 바로 앞에 적을 세워 때리게 한다. 사제는 다친 아군이 있어야 움직인다
      if (st.phase === 'fight' && poked < 2 && called > poked) {
        poked = called;
        await ev(() => {
          const b = window.__pt.battle();
          for (const u of b.units) {
            u.hp = Math.min(u.hp, u.maxHp * 0.6);
            const p = b.pos.get(u);
            if (p && ['knight', 'spear'].includes(u.def.id)) b.spawnEnemy('orc', p.x, p.y - 60);
          }
        });
      }
    },
  });
  const pose = await ev(() => window.__pose);
  const flow = ['spr_knight', 'spr_knight_atk0', 'spr_knight_atk'];
  if (flow.some((k) => !pose.keys[k])) fail(`기사 공격 자세가 나오지 않음 ${JSON.stringify(pose.keys)}`);
  else if (pose.bad.length) fail(`공격 자세에서 몸 크기가 바뀜: ${pose.bad[0]} (${pose.bad.length}번)`);
  else ok('기사 공격 자세: 기본 → 준비 → 휘두르기, 몸 크기 그대로');
  const HERO = ['archer', 'spear', 'priest', 'mage'];
  const still = HERO.filter((id) => pose.keys[`spr_${id}`] && !pose.keys[`spr_${id}_atk`]);
  const moved = HERO.filter((id) => pose.keys[`spr_${id}_atk`]);
  if (still.length) fail(`공격 자세가 한 번도 안 나온 용사: ${still.join(', ')}`);
  else ok(`공격 자세가 나온 용사: ${moved.join(', ')}`);
  const kills = await ev(() => JSON.parse(localStorage.getItem('riftstack.save.v1')).kills);
  if (rn !== 'win') fail(`새 몬스터: Lv25 팀인데 결과 ${rn}`);
  for (const id of [...NEW, 'slimelet', 'skeleton']) if (!kills[id]) fail(`새 몬스터: ${id} 처치 기록이 없음 (화면에 나옴: ${seen.has(id)})`);
  if (NEW.every((id) => kills[id]) && kills.slimelet && kills.skeleton) ok('새 몬스터 5종 등장·분열·소환·처치 기록');

  // 2-2b) 나머지 용사·몬스터 공격 자세: 서로 마주 세워 놓고 한 번씩 나오는지 (체력을 크게 해 쓰러지지 않게)
  await ev(() => {
    const g = window.game;
    g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key));
    g.scene.start('Battle', { stageId: 3 });
  });
  for (let i = 0; i < 40 && (await ev(() => window.__pt.battle()?.phase)) !== 'place'; i++) await sleep(250);
  const POSE_H = ['knight', 'archer', 'spear', 'mage', 'priest', 'guard', 'twin', 'dragon', 'bomber', 'riftchild', 'bard', 'frost', 'sniper', 'oracle'];
  const POSE_E = ['slime', 'goblin', 'skeleton', 'orc', 'golem', 'bat', 'shielder', 'shaman', 'splitter', 'slimelet', 'boneking', 'voideye'];
  await ev(([hs, es]) => {
    const b = window.__pt.battle();
    b.speed = 1;
    // 균열의 아이는 조커라 다른 용사와 바로 합쳐지므로 한 열에 혼자 세운다
    b.dropUnit(4, 'riftchild');
    hs.filter((id) => id !== 'riftchild').forEach((id, i) => b.dropUnit(i % 4, id));
    b.startFight();
    b.computePositions();
    for (const u of b.units) u.hp = u.maxHp = 1e6;
    es.forEach((id, i) => {
      // 근접 용사 앞에 바로 세운다. 박쥐는 성벽을 칠 때 자세가 나온다
      const p = b.pos.get(b.units[i % 5]);
      b.spawnEnemy(id, p.x, id === 'bat' ? 700 : p.y - 60);
      const e = b.enemies[b.enemies.length - 1];
      e.hp = e.maxHp = 1e6;
    });
    window.__seen = {};
    b.events.on('postupdate', () => {
      // 느린 컴퓨터에서 오래 걸려도 광폭화한 적이 용사를 쓰러뜨리거나 성벽이 무너지지 않게
      if (b.phase === 'fight') (b.lingerT = 0), (b.baseHp = b.stage.baseHp);
      for (const o of [...b.units, ...b.enemies]) if (o.img.active) {
        const k = o.img.texture.key.slice(4);
        window.__seen[k] = 1;
        if (k.endsWith('_atk')) window.__seen[o.def.id] = 1;
      }
    });
  }, [POSE_H, POSE_E]);
  let missing = [];
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    const got = await ev(() => window.__seen);
    missing = [...POSE_H, ...POSE_E].filter((id) => !got[id]);
    if (i === 14) await shot('공격자세');
    if (!missing.length && i > 14) break;
  }
  if (missing.length) fail(`공격 자세가 한 번도 안 나옴: ${missing.join(', ')}`);
  else ok(`용사 ${POSE_H.length}명·몬스터 ${POSE_E.length}종 공격 자세가 모두 나옴`);
  // 추가 동작: 그림이 있는 것은 모두 화면에 나와야 한다 (준비·끝 동작·피격·걷기 → 웨이브를 막으면 승리 자세)
  const want = await ev(([hs, es]) => {
    const has = (k) => window.game.textures.exists(`spr_${k}`);
    return [...hs.flatMap((id) => ['atk0', 'atk3', 'hurt', 'win'].map((p) => `${id}_${p}`)), ...es.flatMap((id) => ['atk0', 'atk1', 'atk3', 'hurt', 'walk1', 'walk2'].map((p) => `${id}_${p}`))].filter(has);
  }, [POSE_H, POSE_E]);
  let left = want;
  let winAt = -1;
  const t0 = Date.now();
  for (let i = 0; i < 280 && left.length; i++) {
    if (winAt < 0 && left.every((k) => k.endsWith('_win'))) winAt = Date.now() - t0;
    left = await ev((w) => {
      const b = window.__pt.battle();
      const rest = w.filter((k) => !window.__seen[k]);
      // 빠르게 공격하는 용사는 틈이 없으므로 잠깐 공격을 쉬게 한 뒤 때린다 (철벽 가드·기사의 피해 감소를 넘게)
      for (const u of b.units) if (rest.includes(`${u.def.id}_hurt`)) (u.cd = Math.max(u.cd, 1)), (u.hp = u.maxHp), b.damageUnit(u, u.maxHp * 0.15);
      // 상대가 멀어 공격하지 못하는 용사 앞에는 적을 세워 준다
      const idle = b.units.find((u) => rest.some((k) => k.startsWith(`${u.def.id}_atk`)) && !u.img.getData('busy'));
      const foe = idle && b.enemies.find((e) => !e.dead && !e.def.flying && !e.def.boss);
      if (foe) {
        const p = b.pos.get(idle);
        foe.target = undefined;
        foe.x = p.x + 30;
        foe.y = p.y - 50;
        idle.cd = 0;
      }
      // 박쥐는 성벽을 치면 사라지므로 다시 부른다
      if (rest.some((k) => k.startsWith('bat_')) && !b.enemies.some((e) => !e.dead && e.def.id === 'bat')) {
        b.spawnEnemy('bat', 360, 200);
        const e = b.enemies[b.enemies.length - 1];
        e.hp = e.maxHp = 1e6;
      }
      for (const e of b.enemies) if (rest.includes(`${e.def.id}_hurt`)) b.flinch(e);
      // 걷기: 뒤로 물려 다시 걸어오게 한다
      for (const e of b.enemies) if (!e.dead && (rest.includes(`${e.def.id}_walk1`) || rest.includes(`${e.def.id}_walk2`)) && !e.walkTest) (e.walkTest = 1), (e.target = undefined), (e.y = 200);
      if (rest.length && rest.every((k) => k.endsWith('_win'))) for (const e of [...b.enemies]) if (!e.dead) b.damageEnemy(e, 1e9);
      if (rest.length && rest.every((k) => k.endsWith('_win'))) b.speed = 2;
      return rest;
    }, want);
    await sleep(250);
  }
  if (left.length) fail(`추가 동작이 화면에 안 나옴: ${left.join(', ')} (단계 ${await ev(() => { const b = window.__pt.battle(); return `${b.phase} · 웨이브 ${b.waveIdx + 1} · 남은 적 ${b.enemies.length}+${b.spawnQueue.length} · 용사 ${b.units.map((u) => u.def.id)}`; })})`);
  else ok(`추가 동작 ${want.length}종이 모두 나옴 (피격·걷기까지 ${Math.round(winAt / 1000)}초, 승리까지 ${Math.round((Date.now() - t0) / 1000)}초)`);
  await shot('추가동작');
  const stand = await ev(() => {
    const b = window.__pt.battle();
    b.finish(true);
    return b.children.list.filter((o) => o.texture?.key.endsWith('_win')).length;
  });
  if (stand < 1) fail('승리 창에 환호하는 용사가 없음');
  else ok(`승리 창에 환호하는 용사 ${stand}명`);
  await sleep(500);
  await shot('승리_용사');

  // 2-3) 무한 균열: 끝까지 가서 기록이 남는지
  await save({ ...strong, levels: Object.fromEntries(units.map((k) => [k, 1])), stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 } });
  await boot();
  await tap('무한 균열');
  await tap('출격');
  await expectScene('Battle', '무한 균열 출격');
  // 4웨이브부터 시작하는 상황으로 바꿔 시간을 줄인다
  await ev(() => { window.__pt.battle().waveIdx = 6; });
  const re = await playBattle('무한', { onlyCols: [0], checkBless: false });
  const es = await ev(() => ({ w: window.__pt.battle().waveIdx, s: JSON.parse(localStorage.getItem('riftstack.save.v1')) }));
  if (re !== 'lose') fail(`무한 균열: 결과 ${re}`);
  else if (es.w > 6 && es.s.endlessBest !== es.w) fail(`무한 균열: ${es.w}웨이브를 막았는데 기록 ${es.s.endlessBest}`);
  else if (!(es.s.gold > 0)) fail('무한 균열: 골드를 받지 못함');
  else ok(`무한 균열: ${es.w}웨이브, 기록 ${es.s.endlessBest}, 골드 ${es.s.gold}`);
  await tap('다시 도전');
  await sleep(1500);
  const again = await ev(() => ({ s: window.__pt.state(), e: window.__pt.battle()?.endless }));
  if (!again.e || again.s.wave !== 0) fail('다시 도전이 무한 균열 1웨이브로 시작하지 않음');
  // 8웨이브마다 풍경이 바뀌고, 앞 그림은 메모리에서 사라진다
  const bgNow = () => ev(() => window.game.textures.getTextureKeys().filter((k) => /^(field_)?bg_endless_\d$/.test(k)).sort().join(' '));
  const bg1 = await bgNow();
  for (const n of [2, 3, 4]) {
    await ev((w) => { const b = window.__pt.battle(); b.waveIdx = w; b.shiftBg(); }, (n - 1) * 8);
    let got = '';
    for (let i = 0; i < 30 && got !== `bg_endless_${n} field_bg_endless_${n}`; i++) (await sleep(200), (got = await bgNow()));
    if (got !== `bg_endless_${n} field_bg_endless_${n}`) fail(`무한 균열 ${n}번째 풍경으로 바뀌지 않음: ${got}`);
    await shot(`배경_endless_${n}`);
  }
  if (bg1 !== 'bg_endless_1 field_bg_endless_1') fail(`무한 균열 첫 풍경이 아님: ${bg1}`);
  else ok('무한 균열: 풍경 4장이 차례로 바뀜');
  await ev(() => { window.__pt.battle().waveIdx = 0; });
  // 여기서 끝내기 → 결과 화면
  await tapAt(660, 48);
  await sleep(400);
  await tap('여기서 끝내기');
  await sleep(600);
  if ((await ev(() => window.__pt.state())).phase !== 'over') fail('여기서 끝내기를 눌러도 결과가 나오지 않음');

  // 2-4) 길드 레이드 연습: 3웨이브에 보스 → 피해가 쌓이고 제한 시간 안에 끝남
  console.log('\n▶ 길드 레이드');
  await save({ ...strong, econ: 2, stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 } });
  await boot();
  await tap('길드 레이드');
  await expectScene('Guild', '길드 레이드 버튼');
  await tap('레이드 연습');
  await expectScene('Battle', '레이드 연습 출격');
  let boss = 0;
  let maxDmg = 0;
  const poses = new Set();
  const rr = await playBattle('레이드', {
    checkBless: false,
    onTick: async (st) => {
      const r = await ev(() => { const b = window.__pt.battle(); return { n: b.enemies.filter((e) => e.def.id === 'riftlord').length, d: b.raidDmg, wall: b.baseHp }; });
      if (r.n && !boss)
        await ev(() => {
          const b = window.__pt.battle();
          b.events.on('postupdate', () => b.enemies.forEach((e) => e.def.id === 'riftlord' && e.img.active && ((window.__raid ??= {})[e.img.texture.key.replace('spr_riftlord', '') || 'base'] = 1)));
        });
      Object.keys(await ev(() => window.__raid ?? {})).forEach((k) => poses.add(k));
      if (r.n && !poses.has('_hurt') && boss % 6 === 3) {
        await ev(() => window.__pt.battle().skills.forEach((k) => (k.charge = k.def.need)));
        await tapAt(98, 1172);
      }
      // 자세를 다 봤으면 시간을 끝까지 돌려, 시간 종료 때 무릎 꿇는 장면까지 확인
      if (['_walk1', '_walk2', '_atk0', '_atk1', '_atk', '_atk20', '_atk2', '_hurt'].every((k) => poses.has(k)) && r.wall > 0) await ev(() => ((b) => (b.raidT = Math.max(b.raidT, 88)))(window.__pt.battle()));
      if (r.n && st.wave !== 2) fail(`레이드 보스가 ${st.wave + 1}웨이브에 나옴`);
      if (r.n && !boss++) await shot('레이드_보스_등장');
      if (boss === 25) (boss++, await shot('레이드_보스전'));
      maxDmg = Math.max(maxDmg, r.d);
    },
  });
  await sleep(300);
  await shot('레이드_무릎');
  await sleep(1500);
  await shot('레이드_결과');
  await layout('레이드 결과');
  const rs = await ev(() => ({ d: window.__pt.battle().raidDmg, t: window.__pt.battle().raidT, s: JSON.parse(localStorage.getItem('riftstack.save.v1')) }));
  if (rr !== 'lose' && rr !== 'win') fail(`레이드: 결과 ${rr}`);
  else if (!boss || !(maxDmg > 0)) fail(`레이드: 보스를 만나지 못했거나 피해가 0 (${maxDmg})`);
  else if (rs.t > 92) fail(`레이드: 제한 시간을 넘김 (${rs.t}초)`);
  else if (rs.s.raid?.pend || rs.s.raid?.used) fail('레이드 연습이 도전 횟수나 기록을 씀');
  else ok(`길드 레이드 연습: 피해 ${Math.round(rs.d)}, ${Math.round(rs.t)}초`);
  Object.keys(await ev(() => window.__raid ?? {})).forEach((k) => poses.add(k));
  const noPose = ['_walk1', '_walk2', '_atk0', '_atk1', '_atk', '_atk20', '_atk2', '_hurt', ...(rs.t >= 88 ? ['_down'] : [])].filter((k) => !poses.has(k));
  if (noPose.length) fail(`레이드 보스 자세가 안 나옴: ${noPose}`);
  else ok(`레이드 보스 자세: ${[...poses].join(' ')}`);
  await tap('길드');
  await expectScene('Guild', '레이드 결과 → 길드');
  }

  if (part === 'rules') {
  // 2-5) 새 규칙: 빙고 · 조커 · 처음에 혼자 떨어지지 않기 · 몬스터 이동 · 스킬 12종 · 약점
  console.log('\n▶ 빙고 · 조커 · 몬스터 이동 · 스킬 12종');
  const all30 = Object.fromEntries([...Array(30)].map((_, i) => [i + 1, 3]));
  const startBattle = async (skills, stageId = 3) => {
    await save({ ...strong, stars: all30, skills });
    await boot();
    await ev((id) => {
      const g = window.game;
      g.registry.set('speed', 1);
      g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
      g.scene.start('Battle', { stageId: id });
    }, stageId);
    await canDrop();
  };
  const canDrop = async () => {
    for (let i = 0; i < 100; i++) {
      if (await ev(() => { const b = window.__pt.battle(); return !!b && b.phase === 'place' && !b.mergeBusy && !!b.current; })) return;
      await sleep(100);
    }
    fail('배치할 수 있는 상태가 되지 않음');
  };
  /** id 를 손에 들고 col 열을 실제로 누른다 */
  const put = async (col, id) => {
    await canDrop();
    await ev((k) => { const b = window.__pt.battle(); b.placeTimer = 99; b.drawsLeft = 30; b.current = k; b.refreshPlaceUi(); }, id);
    await tapAt(colX(col), 800);
    await sleep(150);
    await canDrop();
  };
  const colText = (c) => ev((k) => window.__pt.battle().board.columns[k].map((u) => u.defId + u.starTxt.text.replace(/[^★]/g, '').length).join(' '), c);
  const bingo = () => ev(() => { const b = window.__pt.battle(); return { n: b.bingo, txt: b.bingoTxt.text }; });

  await startBattle(['chain', 'log', 'bolt']);
  await ev(() => { window.__pt.battle().placeTimer = 99; });
  await sleep(1500);
  await layout('배치 화면', true);
  const idle = await ev(() => window.__pt.state());
  if (idle.placed || idle.draws !== idle.waveDraw) fail(`아무것도 안 눌렀는데 용사가 놓임 (${idle.placed}명, 남은 배치 ${idle.draws}/${idle.waveDraw})`);
  else ok('웨이브 시작: 누르기 전에는 아무도 떨어지지 않음');

  const ROW = ['knight', 'archer', 'spear', 'priest', 'mage'];
  for (let c = 0; c < 4; c++) await put(c, ROW[c]);
  const b0 = await bingo();
  await put(4, ROW[4]);
  const b1 = await bingo();
  await shot('빙고_1줄');
  if (b0.n !== 0 || b1.n !== 1 || !b1.txt.includes('빙고 1줄')) fail(`한 줄을 채워도 빙고가 아님 ${JSON.stringify([b0, b1])}`);
  else ok('빙고: 다섯 칸을 채우면 1줄');
  // 조커가 낀 줄은 네 명이면 완성. 조커끼리는 합쳐지지 않는다
  const ROW2 = ['bomber', 'bard', 'frost'];
  for (let c = 0; c < 3; c++) await put(c, ROW2[c]);
  await put(3, 'bomber'); // 사제 위 폭탄병
  const b2 = await bingo();
  await ev(() => { const b = window.__pt.battle(); const c = b.board.columns[3]; const u = c.pop(); b.units = b.units.filter((x) => x !== u); u.view.destroy(); b.refreshPlaceUi(); });
  // 1성(합쳐지지 않는 별 둘) 위에 조커를 세운다
  await ev(() => { const b = window.__pt.battle(); const t = b.board.top(3); t.star = 3; b.applyStats(t, true); });
  await put(3, 'riftchild');
  const b3 = await bingo();
  if (b2.n !== 1 || b3.n < 2) fail(`조커 줄이 네 명으로 완성되지 않음 ${b2.n} → ${b3.n}`);
  else ok(`조커: 네 명이면 빙고 (${b3.n}줄)`);
  await shot('빙고_조커');
  await put(3, 'riftchild');
  const jc = await colText(3);
  if (!jc.endsWith('riftchild0 riftchild0')) fail(`균열의 아이끼리 합쳐짐: [${jc}]`);
  await put(0, 'riftchild'); // 폭탄병(0성) 위 → 합체
  const j0 = await colText(0);
  await put(0, 'riftchild'); // 1성 위 → 2성
  const j1 = await colText(0);
  if (j0 !== 'knight0 bomber1' || j1 !== 'knight0 bomber2') fail(`조커 합체가 이상함: [${j0}] → [${j1}]`);
  else ok('조커: 0성 → 1성 → 2성 합체, 자기끼리는 안 합쳐짐');
  await layout('빙고 화면');
  // 다섯 줄이면 스킬이 모두 찬다
  await ev(() => { const b = window.__pt.battle(); for (const k of b.skills) k.charge = 0; });
  const ids = ['guard', 'twin', 'sniper', 'oracle', 'dragon', 'mage', 'archer'];
  for (let k = 0; k < 16 && (await bingo()).n < 5; k++) {
    const c = await ev(() => { const b = window.__pt.battle(); let best = 0; b.board.columns.forEach((x, i) => x.length < b.board.columns[best].length && (best = i)); return best; });
    const used = await colText(c);
    await ev(([c, id]) => { const b = window.__pt.battle(); b.dropUnit(c, id); b.refreshPlaceUi(); }, [c, ids.filter((x) => x !== 'twin' && !used.endsWith(x + '0'))[k % 5]]);
    await sleep(120);
  }
  const b5 = await ev(() => { const b = window.__pt.battle(); return { n: b.bingo, full: b.skills.every((k) => k.charge >= k.def.need) }; });
  await shot('빙고_5줄');
  if (b5.n < 5 || !b5.full) fail(`빙고 5줄인데 스킬이 차지 않음 ${JSON.stringify(b5)}`);
  else ok(`빙고 ${b5.n}줄: 스킬 모두 충전`);

  // 몬스터 이동: 빈 줄은 곧게 내려와 성벽으로, 바로 옆 줄 용사에게는 다가간다. 좌우로 흔들리지 않는다
  await startBattle(['chain', 'log', 'bolt']);
  await put(0, 'knight');
  await ev(() => {
    const b = window.__pt.battle();
    b.endPlacement();
  });
  for (let i = 0; i < 60 && (await ev(() => window.__pt.battle().phase)) !== 'fight'; i++) await sleep(100);
  await ev(() => {
    const b = window.__pt.battle();
    b.spawnQueue = [];
    b.enemies.forEach((e) => (e.hp = 0, e.dead = true, e.view.destroy()));
    b.enemies = [];
    b.speed = 3;
    const u = b.units[0];
    u.hp = u.maxHp = 1e6;
    u.atk = 0;
    window.__path = {};
    [[3, 'far'], [1, 'near']].forEach(([c, k]) => {
      b.spawnEnemy('goblin', 75 + 114 * (c + 0.5), 200);
      const e = b.enemies[b.enemies.length - 1];
      e.hp = e.maxHp = 1e6;
      const p = (window.__path[k] = { x0: e.x, min: e.x, max: e.x, turns: 0, dir: 0, last: e.x, target: false, wall: false });
      b.events.on('postupdate', () => {
        if (p.wall) return;
        const d = e.x - p.last;
        if (Math.abs(d) > 0.05) { if (p.dir && Math.sign(d) !== p.dir) p.turns++; p.dir = Math.sign(d); }
        p.last = e.x; p.min = Math.min(p.min, e.x); p.max = Math.max(p.max, e.x);
        p.target ||= !!e.target; p.wall ||= e.windup > 0;
      });
    });
  });
  let path;
  for (let i = 0; i < 120; i++) {
    await sleep(200);
    path = await ev(() => window.__path);
    if (path.far.wall && path.near.target) break;
  }
  if (!path.far.wall || path.far.target || path.far.max - path.far.min > 3) fail(`빈 줄의 몬스터가 곧게 성벽으로 가지 않음 ${JSON.stringify(path.far)}`);
  else ok('빈 줄의 몬스터: 좌우로 흔들리지 않고 곧게 성벽으로');
  if (!path.near.target || path.near.turns > 1) fail(`옆 줄 몬스터가 용사에게 가지 않거나 흔들림 ${JSON.stringify(path.near)}`);
  else ok('옆 줄 몬스터: 용사에게 바로 다가감');

  // 스킬 12종을 실제 버튼과 조준으로 한 번씩
  const slot = (i) => [98 + i * 172, 1172];
  const SETS = [['chain', 'log', 'bolt'], ['lance', 'meteor', 'frost'], ['cannon', 'heal', 'spike'], ['firewall', 'beam', 'guard']];
  for (const set of SETS) {
    await startBattle(set);
    await ev(() => {
      const b = window.__pt.battle();
      ['knight', 'archer', 'priest'].forEach((id, c) => b.dropUnit(c + 1, id));
      b.endPlacement();
    });
    for (let i = 0; i < 60 && (await ev(() => window.__pt.battle().phase)) !== 'fight'; i++) await sleep(100);
    for (const [i, id] of set.entries()) {
      // 적 여섯을 모아 세우고 (힘이 세지 않은 용사는 쉬게) 스킬을 채운다
      const ready = (k) => ev(([i, k]) => {
        const b = window.__pt.battle();
        b.spawnQueue = [];
        b.speed = 1;
        for (const e of b.enemies) (e.dead = true), e.view.destroy();
        b.enemies = [];
        for (let n = 0; n < 6; n++) {
          b.spawnEnemy('orc', 285 + n * 30, 400);
          const e = b.enemies[b.enemies.length - 1];
          e.hp = e.maxHp = 1e5;
        }
        for (const u of b.units) (u.cd = 99), (u.hp = u.maxHp * 0.3);
        b.skills.forEach((s, n) => (s.charge = n === i ? s.def.need * k : 0));
        b.refreshSkill();
        return { y: 400, name: b.skills[i].def.name, aim: b.skills[i].def.aim };
      }, [i, k]);
      await ready(0.3);
      await tapAt(...slot(i));
      await sleep(120);
      if (await ev((i) => { const b = window.__pt.battle(); return b.skills[i].charge < b.skills[i].def.need * 0.25 || b.aiming >= 0; }, i)) fail(`${id}: 덜 찬 스킬이 나감`);
      const info = await ready(1);
      await sleep(150);
      await tapAt(...slot(i));
      await sleep(120);
      if (info.aim !== 'none') {
        if ((await ev(() => window.__pt.battle().aiming)) !== i) fail(`${id}: 버튼을 눌러도 조준되지 않음`);
        const aimAt = await ev(() => { const e = window.__pt.battle().enemies; return [e.reduce((a, x) => a + x.x, 0) / e.length, e.reduce((a, x) => a + x.y, 0) / e.length + 20]; });
        await page.mouse.move(aimAt[0] * K, aimAt[1] * K);
        await sleep(120);
        if (id === 'bolt' || id === 'log' || id === 'firewall') await shot(`스킬_${id}_조준`);
        await layout(`${id} 조준`);
        if (id === 'bolt') {
          // 낙뢰는 버튼에서 끌어다 놓기로 (먼저 취소하고 다시)
          await tapAt(...slot(i));
          await sleep(120);
          if ((await ev(() => window.__pt.battle().aiming)) !== -1) fail('조준 중에 버튼을 다시 눌러도 취소되지 않음');
          const [sx, sy] = slot(i);
          await page.mouse.move(sx * K, sy * K);
          await page.mouse.down();
          await sleep(80);
          await page.mouse.move(aimAt[0] * K, aimAt[1] * K, { steps: 6 });
          await sleep(80);
          await page.mouse.up();
        } else await tapAt(...aimAt);
      }
      // 효과가 보일 때까지 (느린 컴퓨터에서도) 기다린다
      let r;
      for (let n = 0; n < 25; n++) {
        await sleep(120);
        if (n === 2) await shot(`스킬_${id}_1`);
        r = await ev((i) => {
          const b = window.__pt.battle();
          const e = b.enemies;
          return { c: b.skills[i].charge, aim: b.aiming, hurt: e.filter((x) => x.hp < x.maxHp).length, y: e.reduce((a, x) => a + x.y, 0) / e.length, slow: e.filter((x) => x.slow > 0).length, burn: e.filter((x) => x.burn > 0).length, heal: b.units.every((u) => u.hp > u.maxHp * 0.6), guard: b.guardT > 0 };
        }, i);
        if (n < 4) continue;
        if ({ chain: r.hurt >= 3, log: r.hurt >= 3 && r.y < 360, bolt: r.hurt >= 3 && r.slow > 0, lance: r.hurt >= 1, meteor: r.hurt >= 3 && r.burn > 0, frost: r.slow === 6, cannon: r.hurt >= 3, heal: r.heal, spike: r.hurt >= 3 && r.slow > 0, firewall: r.hurt >= 3, beam: r.hurt >= 3, guard: r.guard }[id]) { r.good = true; break; }
      }
      await shot(`스킬_${id}_2`);
      if (!r.good) fail(`스킬 ${info.name}: 효과가 없음 ${JSON.stringify(r)}`);
      else if (r.aim !== -1) fail(`스킬 ${info.name}: 쓴 뒤에도 조준이 남음`);
      else ok(`스킬 ${info.name}`);
      if (id === 'guard') {
        const g = await ev(() => {
          const b = window.__pt.battle();
          const u = b.units.find((x) => x.defId === 'archer');
          const hit = () => { u.hp = u.maxHp; b.damageUnit(u, 20); return u.maxHp - u.hp; };
          const on = hit();
          const t = b.guardT; b.guardT = 0;
          const off = hit();
          b.guardT = t;
          return [on, off];
        });
        if (Math.abs(g[0] * 2 - g[1]) > 0.5) fail(`수호의 방패: 피해가 절반이 아님 ${g}`);
      }
    }
  }
  // 약점 1.5배 (오크 = 얼음)
  const wk = await ev(() => {
    const b = window.__pt.battle();
    const e = b.enemies.find((x) => !x.dead && x.def.id === 'orc');
    const hit = (el) => { e.hp = e.maxHp; b.hitSkill(e, 100, el); return e.maxHp - e.hp; };
    return hit('ice') / hit('fire');
  });
  if (Math.abs(wk - 1.5) > 0.01) fail(`약점 피해가 1.5배가 아님 (${wk})`);
  else ok('약점: 피해 1.5배');
  }

  if (part === 'lose') {
  // 3) 일부러 성벽을 뚫리게 → 패배 → '다시 하기' → 다시 성벽 피격 (전투를 다시 시작할 때만 생기는 문제)
  console.log('\n▶ 성벽 피격 · 패배 · 다시 하기 · 판이 가득 찼을 때');
  const weak = { ...strong, levels: Object.fromEntries(units.map((k) => [k, 1])), stars: Object.fromEntries([...Array(31)].map((_, i) => [i + 1, 3])) };
  await save({ ...weak, stars: Object.fromEntries([...Array(60)].map((_, i) => [i + 1, 3])) });
  await boot();
  // 구간별 배경: 그림이 있는 구간은 그 그림으로 싸우고, 안 쓰는 배경은 메모리에서 지운다
  const bgParts = readdirSync('src/assets/bg').filter((f) => /^ch[1-6]_\d\.webp$/.test(f)).map((f) => f.slice(0, 5));
  for (const id of bgParts) {
    const stageId = (Number(id[2]) - 1) * 10 + [2, 5, 8, 10][Number(id[4]) - 1];
    await ev((n) => {
      const g = window.game;
      g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
      g.scene.start('Battle', { stageId: n });
    }, stageId);
    await sleep(700);
    const got = await ev(() => window.game.textures.getTextureKeys().filter((k) => /^(field_)?bg_ch\d_\d$/.test(k)).sort().join(' '));
    if (got !== `bg_${id} field_bg_${id}`) fail(`${stageId} 스테이지 배경이 ${id} 가 아님: ${got}`);
    await shot(`배경_${id}`);
  }
  ok(`구간별 배경 ${bgParts.length}장 확인`);
  await save(weak);
  await boot();
  await ev(() => {
    const g = window.game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start('Battle', { stageId: 32 });
  });
  await sleep(600);
  let fedChecked = false;
  let pauseChecked = false;
  const r1 = await playBattle('패배판1', {
    onlyCols: [0], speed: 4, checkBless: false,
    onTick: async (st) => {
      // 일시정지 → 시간 멈춤 → 계속하기
      if (!pauseChecked && st.phase === 'fight' && st.enemies > 0) {
        pauseChecked = true;
        await tapAt(660, 48);
        await sleep(400);
        const a = await ev(() => window.__pt.state());
        await sleep(600);
        const b = await ev(() => window.__pt.state());
        if (!a.paused || a.motion !== b.motion) fail('일시정지해도 적이 움직이거나 시간이 흐름');
        await layout('일시정지 창');
        await tap('계속하기');
        const c = await ev(() => window.__pt.state());
        if (c.paused) fail('계속하기를 눌러도 일시정지가 풀리지 않음');
        else ok('일시정지 / 계속하기');
      }
      // 판이 가득 찬 열에 놓기 → 맨 앞 용사 흡수
      if (!fedChecked && st.phase === 'place' && st.current && !st.busy) {
        // 패배가 빨라 판이 차기 전에 끝날 수 있으니, 0번 열을 미리 가득 채운 뒤 실제 터치로 흡수를 확인한다
        await ev((ids) => {
          const s = window.__pt.battle();
          const other = ids.filter((k) => k !== s.current);
          for (let i = 0; i < 12 && s.board.validColumns(s.current).includes(0); i++) s.dropUnit(0, other[i % 2]);
        }, units);
        await sleep(300);
        const full = await ev(() => {
          const s = window.__pt.battle();
          return s.board.validColumns(s.current).includes(0) ? null : s.board.top(0)?.fed ?? null;
        });
        if (full !== null) {
          fedChecked = true;
          const draws = st.draws;
          await tapAt(colX(0), 800);
          await sleep(500);
          const after = await ev(() => ({ fed: window.__pt.battle().board.top(0)?.fed, s: window.__pt.state() }));
          if (after.fed !== Math.min(full + 1, 4) && full < 4) fail(`가득 찬 열 흡수: 훈련 ${full} → ${after.fed}`);
          else if (after.s.phase === 'place' && after.s.draws !== draws - 1) fail('가득 찬 열 흡수 후 남은 배치가 줄지 않음');
          else ok('가득 찬 열 흡수(훈련)');
        }
      }
    },
  });
  if ((await ev(() => window.__pt.state())).stage !== 32) fail('패배판이 32스테이지가 아님');
  if (r1 !== 'lose') fail(`패배판1: 약한 팀 + 한 열만 썼는데 결과가 ${r1}`);
  else ok('패배판1: 성벽이 뚫려 패배');
  const lostCards = await ev(() => ({ n: Object.keys(JSON.parse(localStorage.getItem('riftstack.save.v1')).cards ?? {}).length, shown: !!window.__pt.find('용사 카드') }));
  if (lostCards.n || lostCards.shown) fail(`졌는데 용사 카드를 받음 ${JSON.stringify(lostCards)}`);
  if (!pauseChecked) notes.push('일시정지 검사를 못 함');
  if (!fedChecked) notes.push('가득 찬 열 흡수 검사를 못 함 (판이 차기 전에 끝남)');
  await tap('다시 하기');
  await sleep(600);
  const r2 = await playBattle('패배판2', { onlyCols: [0], speed: 4, checkBless: false });
  if (r2 !== 'lose') fail(`패배판2(다시 하기): 결과가 ${r2}`);
  else ok('패배판2: 다시 하기 후에도 정상 진행');
  await tap('로비');
  await expectScene('Menu', '결과 → 로비');
  }

  await page.context().close();
}

let server;
try {
  if (!process.argv.includes('--no-build')) build();
  server = await serve();
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const exe = process.env.PLAYTEST_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const only = process.argv.find((a) => a.startsWith('--part='))?.slice(7).split(',');
  // CI 는 그래픽 카드 없이 화면을 그려 네 개를 한꺼번에 돌리면 초당 4장까지 떨어진다 → 두 개씩
  const queue = ['special', 'rules', 'win', 'lose', 'ui'].filter((x) => !only || only.includes(x));
  await Promise.all([...Array(process.env.CI ? 2 : 4)].map(async () => {
    for (let x; (x = queue.shift()); ) await run(browser, x).catch((e) => failAll(`[${x}] 검수 스크립트 오류: ${e.stack || e}`));
  }));
  await browser.close();
} catch (e) {
  failAll(`검수 스크립트 오류: ${e.stack || e}`);
} finally {
  if (server) {
    try {
      process.kill(-server.pid);
    } catch {
      server.kill();
    }
  }
}
console.log('');
notes.forEach((n) => console.log(`  ! ${n}`));
if (failures.length) {
  console.log(`\n✗ 검수 실패 ${failures.length}건 — 화면 사진: ${OUT}/`);
  process.exit(1);
}
console.log(`\n✓ 검수 통과 — 화면 사진: ${OUT}/`);
