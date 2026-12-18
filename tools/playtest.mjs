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
import { mkdirSync, rmSync, existsSync } from 'node:fs';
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
const fail = (msg) => {
  if (!failures.includes(msg)) failures.push(msg);
  console.log(`  ✗ ${msg}`);
};
const ok = (msg) => console.log(`  ✓ ${msg}`);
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
      const placed = s.board.columns.reduce((n, c) => n + c.length, 0);
      return {
        active: true, fps: window.game.loop.actualFps, phase: s.phase, paused: s.paused, t: s.time.now, hp: s.baseHp, maxHp: s.stage.baseHp, wave: s.waveIdx,
        waves: s.stage.waves.length, stage: s.stage.id, draws: s.drawsLeft, timer: s.placeTimer, current: s.current, busy: s.mergeBusy,
        autoPending: s.autoDropPending, autoPlanned: s.autoPlanned, autoDrops: s.autoDrops, playerDrops: s.playerDrops,
        enemies: s.enemies.length, enraged: s.enemies.filter((e) => e.enraged && !e.dead).length, queue: s.spawnQueue.length, placed, units: s.units.length, violations: v,
        // 게임 논리가 움직였는지 (적 위치 합 + 남은 출현 수 + 배치 시간)
        motion: Math.round(s.enemies.reduce((n, e) => n + e.x + e.y, 0) * 10) / 10 + s.spawnQueue.length * 1e6 + (s.placeTimer || 0),
      };
    },
    /** 이번에 놓을 열: 합체 가능 열 > 가장 낮은 열 (onlyCols 가 있으면 그 안에서) */
    pickCol(onlyCols) {
      const s = window.__pt.battle();
      if (!s || s.phase !== 'place' || !s.current || s.mergeBusy || s.autoDropPending) return null;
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
async function run() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const exe = process.env.PLAYTEST_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 1 });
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
  const save = (data) =>
    ev((d) => {
      localStorage.clear();
      if (d) localStorage.setItem('riftstack.save.v1', JSON.stringify(d));
    }, data);
  const boot = async () => {
    await page.goto(URL);
    await page.waitForFunction(() => window.game && window.game.scene.isActive('Menu'), null, { timeout: 60000 });
    await ev(PAGE_HELPERS);
    await sleep(700);
  };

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
  if (await tap('가방 편성')) {
    await expectScene('BagEdit', '가방 편성');
    await layout('가방 편성', true);
    await shot('04_bag');
    await tap('완료');
  }
  await expectScene('Menu', '가방 → 로비');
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
    await tap('확률 정보');
    await layout('확률 정보 창');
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

  // 2) 전투: 실제 터치로 배치, 결과 화면 버튼으로 다음 판까지 (연속 전투에서만 생기는 문제 잡기)
  console.log('\n▶ 전투 (실제 터치 배치 · 연속 진행)');
  const units = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber', 'bard', 'frost'];
  const strong = {
    version: 1, gold: 0, gems: 0, levels: Object.fromEntries(units.map((k) => [k, 8])), owned: {}, pity: 0,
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
        busySince ||= Date.now();
        if (Date.now() - busySince > 3000) fail(`${label}: 합체 연출이 3초 넘게 끝나지 않음`);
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
          const autoBefore = st.autoDrops;
          await tapAt(144 * (pick.col + 0.5), 760);
          if (pick.kind === 'merge') {
            await sleep(150);
            const s1 = await ev(() => window.__pt.state());
            if (!s1.busy && s1.draws === draws) fail(`${label}: 합체 연출이 시작되지 않음`);
            await sleep(1600);
          } else await sleep(160);
          const s2 = await ev(() => window.__pt.state());
          // 배치 시간이 다 돼서 자동 배치된 경우는 제외
          // 선봉 자동 배치분은 빼고 센다
          if (s2.phase === 'place' && s2.timer > 0.3 && s2.draws < draws - 1 - (s2.autoDrops - autoBefore)) fail(`${label}: 한 번 눌렀는데 용사가 ${draws - s2.draws}명 놓임 (timer ${s2.timer?.toFixed?.(2)}, busy ${s2.busy})`);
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
        // 선봉: 예정된 웨이브마다 정확히 한 번 자동으로 떨어졌는지
        if (st.autoDrops !== st.autoPlanned) fail(`${label}: 웨이브 시작 선봉 자동 배치 ${st.autoPlanned}번 예정 중 ${st.autoDrops}번 실행`);
        else if (st.autoPlanned > 0) ok(`${label}: 웨이브 시작 선봉 자동 배치 ${st.autoDrops}번 정상`);
        return st.hp > 0 ? 'win' : 'lose';
      }
      last = st;
      await sleep(120);
    }
    fail(`${label}: ${Math.round(maxMs / 1000)}초 안에 끝나지 않음 (단계 ${last?.phase}, 웨이브 ${last?.wave + 1}, 최저 fps ${Math.round(minFps)})`);
    return 'timeout';
  };

  await save(strong);
  await boot();
  await tap('1', true);
  await expectScene('Battle', '스테이지 1 버튼');
  const stages = QUICK ? 2 : 3;
  for (let i = 1; i <= stages; i++) {
    const r = await playBattle(`S${i}`);
    if (r !== 'win') {
      fail(`S${i}: 충분히 강한 가방(Lv8)인데 결과가 ${r}`);
      break;
    }
    ok(`S${i}: 승리`);
    if (i < stages) {
      await tap('다음 스테이지');
      await sleep(600);
      const st = await ev(() => window.__pt.state());
      if (st.stage !== i + 1) fail(`다음 스테이지 버튼이 ${i + 1}스테이지를 열지 않음 (지금 ${st.stage})`);
    }
  }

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
      if (lone < 0 && st.phase === 'place' && !st.autoPending && !st.busy) {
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
        await ev((c) => window.__pt.battle().spawnEnemy('goblin', 144 * (c + 0.5)), lone);
      }
      if (spawned && st.phase !== 'fight') return 'done'; // 첫 웨이브가 끝났으면 충분
    },
  });
  if (rl === 'done' && spawned) {
    if (enrageSeen > 0) ok('외톨이 사제: 대치가 광폭화로 끝남');
    else ok('외톨이 사제: 웨이브가 정상적으로 끝남');
  } else if (rl !== 'win') fail(`외톨이 사제: 결과 ${rl}`);

  // 3) 일부러 성벽을 뚫리게 → 패배 → '다시 하기' → 다시 성벽 피격 (전투를 다시 시작할 때만 생기는 문제)
  console.log('\n▶ 성벽 피격 · 패배 · 다시 하기 · 판이 가득 찼을 때');
  const weak = { ...strong, levels: Object.fromEntries(units.map((k) => [k, 1])), stars: Object.fromEntries([...Array(24)].map((_, i) => [i + 1, 3])) };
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
      if (!fedChecked && st.phase === 'place' && st.current && !st.busy && !st.autoPending) {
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
          await tapAt(144 * 0.5, 760);
          await sleep(500);
          const after = await ev(() => ({ fed: window.__pt.battle().board.top(0)?.fed, s: window.__pt.state() }));
          if (after.fed !== Math.min(full + 1, 4) && full < 4) fail(`가득 찬 열 흡수: 훈련 ${full} → ${after.fed}`);
          else if (after.s.phase === 'place' && after.s.draws !== draws - 1) fail('가득 찬 열 흡수 후 남은 배치가 줄지 않음');
          else ok('가득 찬 열 흡수(훈련)');
        }
      }
    },
  });
  if (r1 !== 'lose') fail(`패배판1: 약한 가방 + 한 열만 썼는데 결과가 ${r1}`);
  else ok('패배판1: 성벽이 뚫려 패배');
  if (!pauseChecked) notes.push('일시정지 검사를 못 함');
  if (!fedChecked) notes.push('가득 찬 열 흡수 검사를 못 함 (판이 차기 전에 끝남)');
  await tap('다시 하기');
  await sleep(600);
  const r2 = await playBattle('패배판2', { onlyCols: [0], speed: 4, checkBless: false });
  if (r2 !== 'lose') fail(`패배판2(다시 하기): 결과가 ${r2}`);
  else ok('패배판2: 다시 하기 후에도 정상 진행');
  await tap('로비');
  await expectScene('Menu', '결과 → 로비');

  await browser.close();
}

let server;
try {
  if (!process.argv.includes('--no-build')) build();
  server = await serve();
  await run();
} catch (e) {
  fail(`검수 스크립트 오류: ${e.stack || e}`);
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
