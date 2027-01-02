/**
 * 난이도 측정 봇 (화면을 그리지 않고 가상 시간으로 빠르게 돌림)
 *   npm run balance -- 31:8 31:11 31:14 --runs 8      # 스테이지:가방레벨
 *   npm run balance -- 60:30a5 60:30+                 # a5 = 기본 용사 각성 5, + = 전설·영웅 최대 각성 가방
 *   npm run balance -- endless:8 endless:15           # 무한 균열 도달 웨이브
 *   npm run balance -- raid:5 raid:30 raid:30+         # 길드 레이드 피해
 *   npm run balance -- 31:15@cannon+frost+log         # @ 뒤에 들고 갈 스킬 (없으면 기본 세 개)
 * 봇: 합체 가능하면 합체, 아니면 낮은 열. 축복은 전투력 위주, 스킬은 적이 뭉쳤거나 보스가 있을 때.
 */
import { spawn, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const ri = args.indexOf('--runs');
const RUNS = ri >= 0 ? Number(args.splice(ri, 2)[1]) : 6;
const noBuild = args.includes('--no-build');
const cases = args.filter((a) => a.includes(':'));
if (!noBuild) execSync('npx vite build --mode playtest --outDir dist-playtest --logLevel error', { stdio: 'inherit' });
const PORT = Number(process.env.PORT) || 4320;
const server = spawn('npx', ['vite', 'preview', '--outDir', 'dist-playtest', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
const URL = `http://localhost:${PORT}/`;
for (let i = 0; i < 60; i++) {
  if (await fetch(URL).then((r) => r.ok, () => false)) break;
  await new Promise((r) => setTimeout(r, 250));
}
const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await chromium.launch(exe ? { executablePath: exe } : {});

async function runCase(stage, raw) {
  const [lvRaw, sk] = raw.split('@');
  const lv = parseInt(lvRaw);
  const top = String(lvRaw).endsWith('+');
  const aw = Number(String(lvRaw).split('a')[1]) || 0;
  const raid = stage === 'raid';
  const page = await browser.newPage({ viewport: { width: 180, height: 320 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  const endless = stage === 'endless';
  await page.evaluate(([st, l, best, aw, skills]) => {
    const ids = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber', 'bard', 'frost'];
    localStorage.setItem('riftstack.save.v1', JSON.stringify({
      version: 1, econ: 2, news: 99, ...(skills ? { skills } : {}), gold: 0, gems: 0, levels: Object.fromEntries([...ids, 'dragon', 'riftchild', 'sniper', 'twin', 'oracle', 'guard'].map((k) => [k, l])), pity: 0,
      owned: best ? { dragon: 6, riftchild: 6, sniper: 6, twin: 6, oracle: 6, guard: 6 } : Object.fromEntries(ids.map((k) => [k, aw + 1])),
      bag: best ? ['dragon', 'riftchild', 'sniper', 'sniper', 'twin', 'twin', 'guard', 'oracle'] : ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'],
      stars: Object.fromEntries([...Array(st)].map((_, i) => [i + 1, 3])),
    }));
  }, [endless || raid ? 30 : stage - 1, lv, top, aw, sk?.split('+')]);
  await page.reload();
  await page.waitForFunction(() => window.game?.scene?.isActive && window.game.isBooted && window.game.scene.isActive('Menu'), null, { timeout: 60000 });
  const out = [];
  for (let r = 0; r < RUNS; r++) {
    out.push(await page.evaluate(async ([st, isEndless, isRaid]) => {
      const g = window.game;
      g.loop.stop();
      const real = window.__realNow ?? (window.__realNow = Date.now.bind(Date));
      window.__vt ??= real();
      Date.now = () => window.__vt;
      const step = () => {
        window.__vt += 16.67;
        g.headlessStep(window.__vt, 16.67);
      };
      g.registry.set('speed', 1);
      g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
      g.scene.start('Battle', isRaid ? { mode: 'practice' } : isEndless ? { mode: 'endless' } : { stageId: st });
      const PREF = ['wild', 'atk', 'spd', 'ranged', 'merge', 'hp', 'draw', 'skill', 'tank', 'heal', 'base', 'gold'];
      let think = 0;
      for (let i = 0; i < 60 * 60 * 90; i++) {
        step();
        if (i % 20000 === 0) await new Promise((ok) => setTimeout(ok));
        const s = g.scene.getScene('Battle');
        // 그림을 불러오는 동안은 시간에 넣지 않는다
        if (!s.sys.isActive()) { i--; await new Promise((ok) => setTimeout(ok, 2)); continue; }
        if (++think < 20) continue;
        think = 0;
        if (s.phase === 'over') return { dmg: Math.round(s.raidDmg), t: Math.round(s.raidT), win: s.baseHp > 0, hp: Math.max(0, s.baseHp), wave: s.waveIdx, sec: Math.round(i / 60) };
        if (s.phase === 'revive') { s.phase = 'fight'; s.finish(false); continue; }
        if (s.phase === 'bless') {
          const c = s.blessChoices.map((b) => PREF.indexOf(b.id));
          s.pickBless(c.indexOf(Math.min(...c)));
        } else if (s.phase === 'place' && s.current && !s.mergeBusy) {
          const cols = s.board.validColumns(s.current);
          if (!cols.length) { s.dropAt(s.bestFeedCol()); continue; }
          const m = cols.find((c) => s.board.preview(c, s.current).kind === 'merge');
          cols.sort((a, b) => s.board.columns[a].length - s.board.columns[b].length);
          s.dropAt(m ?? cols[0]);
        } else if (s.phase === 'fight') {
          // 스킬: 사람처럼 쓸모 있을 때만 (뭉쳤을 때 광역, 큰 적에게 창, 아군이 다쳤을 때 치유)
          const live = s.enemies.filter((e) => !e.dead && e.y > 200);
          s.skills.forEach((k, idx) => {
            if (k.charge < k.def.need || !live.length) return;
            const near = (e, r) => live.filter((o) => Math.hypot(o.x - e.x, o.y - e.y) < r).length;
            const lane = (e) => live.filter((o) => Math.abs(o.x - e.x) < 110).length;
            const boss = live.find((e) => e.def.boss);
            const top = (f) => live.reduce((a, b) => (f(b) > f(a) ? b : a));
            const row = (e) => live.filter((o) => Math.abs(o.y - e.y) < 60 || (o.y < e.y && e.y - o.y < 200)).length;
            if (k.def.id === 'bolt' || k.def.id === 'meteor') { const e = top((x) => near(x, 140) + (x.def.boss ? 5 : 0)); if (near(e, 140) >= 4 || boss) s.castSkill(idx, e.x, e.y); }
            else if (k.def.aim === 'row') { const e = top(row); if (row(e) >= 4 || boss) s.castSkill(idx, e.x, (boss && row(e) < 4 ? boss : e).y); }
            else if (k.def.id === 'guard') { if (live.filter((e) => e.y > 700).length >= 4 || (boss && boss.y > 560)) s.castSkill(idx); }
            else if (k.def.aim === 'lane') { const e = top(lane); if (lane(e) >= 4 || (boss && boss.y > 600)) s.castSkill(idx, e.x, e.y); }
            else if (k.def.id === 'heal') { if (s.units.filter((u) => u.hp < u.maxHp * 0.6).length >= 3) s.castSkill(idx); }
            else if (k.def.id === 'lance' || live.length >= 5 || boss) s.castSkill(idx);
          });
        }
      }
      return { win: false, hp: -1, wave: -1, sec: -1, stuck: true };
    }, [endless || raid ? 0 : stage, endless, raid]));
  }
  await page.close();
  return { out, errors };
}

const queue = cases.map((c) => c.split(':'));
const lines = [];
await Promise.all([...Array(4)].map(async () => {
  for (let q; (q = queue.shift()); ) {
    const st = Number(q[0]) || q[0];
    const { out, errors } = await runCase(st, q[1]);
    const wins = out.filter((o) => o.win).length;
    const detail = st === 'raid' ? `피해 ${out.map((o) => `${o.dmg.toLocaleString()}(${o.t}초)`).join(' / ')}` : st === 'endless' ? `도달 웨이브 ${out.map((o) => o.wave).join(' / ')}` : `승 ${wins}/${out.length} · 성벽 ${out.map((o) => (o.win ? o.hp : `패(w${o.wave + 1})`)).join(' / ')}`;
    const line = `${String(st).padStart(7)} Lv${q[1].padStart(2)}: ${detail} · 평균 ${Math.round(out.reduce((a, o) => a + o.sec, 0) / out.length)}초${out.some((o) => o.stuck) ? ' ⚠ 끝나지 않음' : ''}${errors.length ? ` ⚠ 오류 ${errors[0]}` : ''}`;
    console.log(line);
    lines.push(line);
  }
}));
await browser.close();
try { process.kill(-server.pid); } catch { /* 이미 꺼짐 */ }
