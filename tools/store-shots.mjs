#!/usr/bin/env node
/**
 * 스토어 스크린샷 후보: 실제 게임을 자동으로 플레이하며 1080x1920 으로 찍는다.
 *   npx vite build --mode playtest --outDir dist-playtest && node tools/store-shots.mjs <저장 폴더> [menus|battle|boss]
 * 후보 가운데 고른 것을 store/screenshots/ 에 넣는다.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.argv[2] ?? 'store-shots';
mkdirSync(OUT, { recursive: true });
const PORT = 4323;
const URL = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bag = ['guard', 'dragon', 'twin', 'archer', 'mage', 'frost', 'priest', 'riftchild'];
const all = ['knight', 'archer', 'spear', 'priest', 'mage', 'bomber', 'bard', 'frost', 'guard', 'sniper', 'twin', 'oracle', 'dragon', 'riftchild'];
const SAVE = {
  version: 1, econ: 2, news: 99, name: '균열지기', gold: 48200, gems: 1650, bag, bags: [bag, [], []], pity: 12,
  levels: Object.fromEntries(all.map((k, i) => [k, bag.includes(k) ? 34 - (i % 4) : 12])),
  owned: { guard: 3, dragon: 2, twin: 3, sniper: 2, oracle: 1, riftchild: 2, archer: 3, mage: 2 },
  cards: { knight: 5, guard: 4, twin: 2 },
  stars: Object.fromEntries([...Array(36)].map((_, i) => [i + 1, i % 7 === 5 ? 2 : 3])), endlessBest: 21,
};
const srv = spawn('npx', ['vite', 'preview', '--outDir', 'dist-playtest', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
const browser = await chromium.launch();
try {
  for (let i = 0; i < 40; i++) {
    if (await fetch(URL).then((r) => r.ok, () => false)) break;
    await sleep(250);
  }
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
    await page.goto(URL);
    await page.evaluate((d) => (localStorage.clear(), localStorage.setItem('riftstack.save.v1', JSON.stringify(d))), SAVE);
    await page.goto(URL);
    await page.waitForFunction(() => window.game?.isBooted && window.game.scene.isActive('Menu'), null, { timeout: 60000 });
    await sleep(1200);
    return page;
  };
  const go = (page, key, data) => page.evaluate(([k, d]) => {
    const g = window.game;
    g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key));
    g.scene.start(k, d);
  }, [key, data]);
  const shot = (page, n) => page.screenshot({ path: `${OUT}/${n}.png` });
  const menus = async () => {
    const page = await open();
    await shot(page, 'menu');
    for (const [k, n] of [['BagEdit', 'bag'], ['Summon', 'summon'], ['Guild', 'guild']]) {
      await go(page, k, {});
      await sleep(1500);
      await shot(page, n);
    }
  };
  /** 전투: 빈자리가 고르게 차도록 놓고, wave 웨이브부터 적이 많을 때 몇 장 찍는다 */
  const battle = async (name, data, wave, boss, limit = 85000) => {
    const page = await open();
    await go(page, 'Battle', data);
    await sleep(800);
    const t0 = Date.now();
    let n = 0;
    while (Date.now() - t0 < limit && n < 6) {
      const s = await page.evaluate(([w, wantBoss]) => {
        const b = window.game.scene.getScene('Battle');
        const near = b.waveIdx >= w;
        b.speed = b.phase === 'fight' ? (near ? 1 : 4) : 4;
        b.baseHp = Math.max(b.baseHp, Math.ceil(b.stage.baseHp * 0.8));
        if (b.phase === 'bless' && b.blessChoices.length) {
          b.pickBless(0);
        }
        let col = -1;
        if (b.phase === 'place' && b.current && !b.mergeBusy && !b.autoDropPending) {
          const cols = b.board.validColumns(b.current);
          const m = cols.find((c) => b.board.preview(c, b.current).kind === 'merge');
          col = m ?? cols.sort((x, y) => b.board.columns[x].length - b.board.columns[y].length)[0] ?? 0;
        }
        const live = b.enemies.filter((e) => !e.dead && e.y > 170);
        const front = Math.max(0, ...live.map((e) => e.y));
        return { phase: b.phase, w: b.waveIdx, col, live: live.length, boss: live.some((e) => e.def.boss && e.y > 260), ready: near && (wantBoss ? live.some((e) => e.def.boss && e.y > 380) : live.length >= 5 && front > 540) };
      }, [wave, boss]);
      if (s.phase === 'over') break;
      if (s.phase === 'fight' && s.ready) {
        // 스킬을 쓰는 순간
        await page.evaluate((k) => {
          const b = window.game.scene.getScene('Battle');
          const e = b.enemies.filter((x) => !x.dead).sort((p, q) => q.y - p.y)[0];
          const i = k % 3;
          b.skills[i].charge = b.skills[i].def.need;
          if (e) b.castSkill(i, e.x, e.y);
        }, n);
        await sleep(120);
        await shot(page, `${name}_${++n}`);
        await sleep(700);
      } else if (s.col >= 0) {
        await page.mouse.click((75 + 114 * (s.col + 0.5)) / 2, 400);
        await sleep(300);
      } else await sleep(150);
    }
    console.log(name, n);
  };
  const only = process.argv[3]; // menus | battle | boss
  const jobs = { menus, battle: () => battle('battle', { stageId: 25 }, 2, false), boss: () => battle('boss', { mode: 'practice' }, 2, true) };
  await Promise.all(Object.entries(jobs).filter(([k]) => !only || k === only).map(([, f]) => f()));
} finally {
  await browser.close();
  process.kill(-srv.pid);
}
