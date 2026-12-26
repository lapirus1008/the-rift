import Phaser from 'phaser';
import { load, performSummon, SummonOutcome, SummonPay, summonDaily, GOLD_SUMMON_COST, GOLD_SUMMON_DAILY, FREE_SUMMON_DAILY } from '../core/save';
import { perUnitRates, effectiveLegend, PITY, RATES, OVERFLOW_GEMS, LOG_SIZE, SUMMON_COST_1, SUMMON_COST_10, PullResult } from '../core/gacha';
import { UNITS, RARITY_COLOR, RARITY_NAME, SPECIAL_IDS, MAX_AWAKEN, AWAKEN_CARDS } from '../data/units';
import { W, H, C, txt, button, panel, toast, hex, topBar, TopBar, Button, fit } from '../ui/theme';
import { openSettings } from '../ui/settings';
import { texKey } from './BootScene';
import { sfx } from '../core/sfx';

/** 특별 용사 소환 */
export class SummonScene extends Phaser.Scene {
  private bar!: TopBar;
  private pityTxt!: Phaser.GameObjects.Text;
  private busy = false;
  private freeBtn!: Button;
  private goldBtn!: Button;
  private freeDot!: Phaser.GameObjects.Image;

  constructor() {
    super('Summon');
  }

  create() {
    this.busy = false;
    this.add.image(W / 2, H / 2, 'bg');
    const s0 = load();
    this.bar = topBar(this, s0.gold, s0.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, W / 2, 112, '균열 소환', 36, C.white, true);

    txt(this, W / 2, 160, `전설 ${(RATES.legend * 100).toFixed(0)}%  ·  영웅 ${(RATES.epic * 100).toFixed(0)}%  ·  희귀 ${(RATES.rare * 100).toFixed(0)}%`, 20, C.gold, true);

    // 픽업 배너: 전설 용사를 크게 보여줘서 "갖고 싶게"
    panel(this, W / 2, 390, 660, 400, 0x2a3654, RARITY_COLOR.legend);
    const legends = SPECIAL_IDS.filter((id) => UNITS[id].rarity === 'legend');
    legends.forEach((id, i) => {
      const x = W / 2 + (i - (legends.length - 1) / 2) * 320;
      const aura = this.add.image(x, 300, 'orb').setTint(RARITY_COLOR.legend).setScale(9).setAlpha(0.5);
      this.tweens.add({ targets: aura, alpha: 0.25, scale: 7.5, yoyo: true, repeat: -1, duration: 900 });
      const img = this.add.image(x, 300, texKey(id)).setDisplaySize(160, 160);
      this.tweens.add({ targets: img, y: 288, yoyo: true, repeat: -1, duration: 1200, ease: 'Sine.inOut' });
      txt(this, x, 408, UNITS[id].name, 26, RARITY_COLOR.legend, true);
      txt(this, x, 430, UNITS[id].trait, 16, C.white).setWordWrapWidth(290).setOrigin(0.5, 0).setAlign('center');
    });
    this.pityTxt = txt(this, W / 2, 616, '', 22, C.accent, true);

    button(this, W / 2 - 165, 710, 290, 100, `1회 소환\n보석 ${SUMMON_COST_1}`, () => this.doPull(1, 'gems'), 0x4a72c0, 24);
    button(this, W / 2 + 165, 710, 290, 100, `10회 소환\n보석 ${SUMMON_COST_10}`, () => this.doPull(10, 'gems'), 0xc97a2a, 24);
    txt(this, W / 2 + 165, 774, '영웅 이상 1명 확정', 16, C.gold);

    // 매일 무료 1회 + 골드 소환 (확률 동일) → 보석이 없어도 매일 기대할 거리
    this.freeBtn = button(this, W / 2 - 165, 850, 290, 90, '', () => this.doPull(1, 'free'), 0x2f6a3a, 22);
    this.freeDot = this.add.image(W / 2 - 165 + 132, 850 - 38, 'orb').setTint(C.bad).setScale(0.9).setDepth(5);
    this.tweens.add({ targets: this.freeDot, scale: 1.2, yoyo: true, repeat: -1, duration: 500 });
    this.goldBtn = button(this, W / 2 + 165, 850, 290, 90, '', () => this.doPull(1, 'gold'), 0x6a5a1a, 22);

    fit(txt(this, W / 2, 928, `중복은 카드 1장 → 모아서 각성 (단계마다 능력치 +15%, 최대 ${MAX_AWAKEN}단계)`, 17, C.dim), W - 40);
    fit(txt(this, W / 2, 954, `카드를 다 모은 뒤 중복은 보석 환급 (희귀 ${OVERFLOW_GEMS.rare} · 영웅 ${OVERFLOW_GEMS.epic} · 전설 ${OVERFLOW_GEMS.legend})`, 15, C.dim), W - 40);
    button(this, W / 2 - 220, 1040, 200, 72, '확률 정보', () => this.showRates(), C.panelLight, 20);
    button(this, W / 2, 1040, 200, 72, '소환 기록', () => this.showLog(), C.panelLight, 20);
    button(this, W / 2 + 220, 1040, 200, 72, '보유 용사', () => this.scene.start('BagEdit'), C.panelLight, 20);
    button(this, W / 2, 1170, 300, 80, '로비로', () => this.scene.start('Menu'), C.panelLight, 26);

    this.refresh();
  }

  private refresh() {
    const s = load();
    this.bar.refresh(s.gold, s.gems);
    this.pityTxt.setText(`전설 확정까지 ${PITY - s.pity}회`);
    const left = summonDaily(s);
    this.freeBtn.setText(left.free > 0 ? `무료 소환\n오늘 ${left.free}/${FREE_SUMMON_DAILY}회` : '무료 소환\n내일 다시');
    this.freeBtn.setEnabled(left.free > 0);
    this.freeDot.setVisible(left.free > 0);
    this.goldBtn.setText(`골드 소환 ${left.gold}/${GOLD_SUMMON_DAILY}\n골드 ${GOLD_SUMMON_COST.toLocaleString()}`);
    this.goldBtn.setEnabled(left.gold > 0);
  }

  private doPull(n: 1 | 10, pay: SummonPay) {
    if (this.busy) return;
    const res = performSummon(load(), n, Math.random, pay);
    if ('error' in res) {
      const hint = pay === 'gems' ? ' (스테이지 첫 클리어·일일 임무·상점)' : pay === 'gold' && res.error.includes('부족') ? ' (스테이지 클리어로 획득)' : '';
      return toast(this, res.error + hint, 640, C.bad);
    }
    this.refresh();
    this.reveal(res.results, res.outcomes);
  }

  private reveal(results: PullResult[], outcomes: SummonOutcome[]) {
    this.busy = true;
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0c1220, 0.92).setInteractive());
    const best = results.some((r) => r.rarity === 'legend') ? 'legend' : results.some((r) => r.rarity === 'epic') ? 'epic' : 'rare';
    // 균열이 열리는 연출 (최고 등급 색으로 예고)
    const crack = this.add.image(W / 2, H / 2 - 60, 'orb').setTint(RARITY_COLOR[best]).setScale(0.5);
    layer.add(crack);
    this.tweens.add({ targets: crack, scale: 30, alpha: 0, duration: 700, ease: 'Cubic.in' });
    sfx.summon(best);
    if (best === 'legend') this.time.delayedCall(600, () => this.cameras.main.flash(300, 255, 220, 120));
    // 전설 용사는 카드보다 먼저 전체 화면 그림으로 (같은 용사가 두 번 나와도 한 번만)
    const splash = [...new Set(results.filter((r) => r.rarity === 'legend').map((r) => r.id))].filter((id) => this.textures.exists(`bg_splash_${id}`));
    this.time.delayedCall(650, () => this.showSplash(layer, splash, () => this.showCards(layer, results, outcomes)));
  }

  /** 전설 소환 그림을 차례로 보여 준다. 누르면 바로 넘어가고, 그냥 두면 3초 뒤 넘어간다 */
  private showSplash(layer: Phaser.GameObjects.Container, ids: string[], next: () => void) {
    const [id, ...rest] = ids;
    if (!id) return next();
    const art = this.add.container(0, 0).setAlpha(0);
    layer.add(art);
    const img = this.add.image(W / 2, H / 2, `bg_splash_${id}`).setDisplaySize(W, H).setInteractive();
    const full = img.scale;
    img.setScale(full * 1.15);
    art.add(img);
    for (let i = 0; i < 12; i++) art.add(this.add.rectangle(W / 2, H - 13 - i * 26, W, 26, 0x0c1220, 0.85 * (1 - i / 12)));
    const name = txt(this, W / 2, 1120, UNITS[id].name, 64, C.white, true).setScale(1.6).setAlpha(0);
    art.add([txt(this, W / 2, 1050, '★ 전설 ★', 30, RARITY_COLOR.legend, true), name, txt(this, W / 2, 1206, '화면을 누르면 계속', 20, C.dim)]);
    this.tweens.add({ targets: art, alpha: 1, duration: 200 });
    this.tweens.add({ targets: img, scale: full, duration: 900, ease: 'Cubic.out' });
    this.tweens.add({ targets: name, scale: 1, alpha: 1, delay: 250, duration: 260, ease: 'Back.out', onStart: () => this.cameras.main.shake(200, 0.008) });
    let gone = false;
    const go = () => {
      if (gone) return;
      gone = true;
      this.tweens.add({
        targets: art, alpha: 0, duration: 180,
        onComplete: () => {
          this.tweens.killTweensOf([img, name]);
          art.destroy();
          this.showSplash(layer, rest, next);
        },
      });
    };
    // 소환 버튼을 연달아 누르던 손가락에 바로 넘어가지 않게 잠깐 기다린다
    this.time.delayedCall(450, () => img.active && img.on('pointerdown', go));
    this.time.delayedCall(3000, go);
  }

  private showCards(layer: Phaser.GameObjects.Container, results: PullResult[], outcomes: SummonOutcome[]) {

    const cols = results.length === 1 ? 1 : 5;
    const cw = 130;
    const ch = 190;
    results.forEach((r, i) => {
      const x = W / 2 + ((i % cols) - (cols - 1) / 2) * (cw + 8);
      const y = (results.length === 1 ? 520 : 420) + Math.floor(i / cols) * (ch + 20);
      const card = this.add.container(x, y).setScale(0, 1);
      const scale = results.length === 1 ? 1.8 : 1;
      card.setData('scale', scale);
      const g = panel(this, 0, 0, cw, ch, 0x26314c, RARITY_COLOR[r.rarity], 12);
      const glow = this.add.image(0, -20, 'orb').setTint(RARITY_COLOR[r.rarity]).setScale(5).setAlpha(r.rarity === 'rare' ? 0.25 : 0.55);
      const img = this.add.image(0, -20, texKey(r.id)).setDisplaySize(96, 96);
      const nm = txt(this, 0, 50, UNITS[r.id].name, 18, C.white, true);
      const rr = txt(this, 0, 76, RARITY_NAME[r.rarity], 16, RARITY_COLOR[r.rarity], true);
      card.add([g, glow, img, nm, rr]);
      const o = outcomes[i];
      // 새 용사 / 중복 = 각성 카드 (다 모였으면 초록) / 다 모은 뒤 = 보석
      const [tag, color] = o.kind === 'new' ? ['NEW', C.good] : o.kind === 'card' ? [`카드 ${o.have}/${o.need}`, o.have >= o.need ? C.good : C.gold] : [`보석 +${o.gems}`, RARITY_COLOR.rare];
      card.add(fit(txt(this, cw / 2 - 8, -ch / 2 + 16, tag, 14, color, true).setOrigin(1, 0.5), r.pityHit ? 66 : cw - 16));
      if (r.pityHit) card.add(txt(this, -cw / 2 + 28, -ch / 2 + 16, '천장', 14, RARITY_COLOR.legend, true));
      layer.add(card);
      this.tweens.add({
        targets: card, scaleX: scale, scaleY: scale, delay: i * 140, duration: 180, ease: 'Back.out',
        onStart: () => r.rarity === 'legend' && this.cameras.main.shake(200, 0.008),
      });
    });

    const done = results.length * 140 + 300;
    this.time.delayedCall(done, () => {
      const legend = results.find((r) => r.rarity === 'legend');
      if (legend) layer.add(txt(this, W / 2, 230, `전설 「${UNITS[legend.id].name}」 획득!`, 34, RARITY_COLOR.legend, true));
      const b = button(this, W / 2, 1120, 300, 80, '확인', () => {
        layer.destroy();
        this.busy = false;
      }, C.panelLight, 28);
      layer.add(b.root);
    });
  }

  private showRates() {
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setInteractive());
    layer.add(panel(this, W / 2, 640, 660, 1100));
    layer.add(txt(this, W / 2, 142, '확률 정보', 34, C.white, true));
    const rows = perUnitRates();
    rows.forEach((r, i) => {
      const y = 218 + i * 58;
      layer.add(this.add.image(150, y, texKey(r.id)).setDisplaySize(52, 52));
      layer.add(txt(this, 240, y, RARITY_NAME[r.rarity], 22, RARITY_COLOR[r.rarity], true));
      layer.add(txt(this, 380, y, UNITS[r.id].name, 22).setOrigin(0.5));
      layer.add(txt(this, 560, y, `${(r.rate * 100).toFixed(2)}%`, 22, C.gold, true));
    });
    const y0 = 218 + rows.length * 58;
    const eff = effectiveLegend();
    const need = (r: 'rare' | 'epic' | 'legend') => AWAKEN_CARDS[r].reduce((a, b) => a + b, 0);
    const notes = [
      `· 등급 확률: 전설 ${(RATES.legend * 100).toFixed(1)}% / 영웅 ${(RATES.epic * 100).toFixed(1)}% / 희귀 ${(RATES.rare * 100).toFixed(1)}%`,
      '· 같은 등급 안의 용사는 모두 같은 확률이며, 소환마다 독립 추첨',
      `· 천장: ${PITY}회 동안 전설이 없으면 ${PITY}번째는 전설 확정`,
      `   (천장 포함 평균 ${eff.avgPulls.toFixed(1)}회에 전설 1명 = 실질 ${(eff.rate * 100).toFixed(2)}%)`,
      '· 10회 소환: 앞 9명이 모두 희귀면 10번째는 전설 3% / 영웅 97%',
      `· 중복: 그 용사 카드 1장. 최대 각성(${MAX_AWAKEN}단계)까지 희귀 ${need('rare')}장 / 영웅 ${need('epic')}장 / 전설 ${need('legend')}장`,
      `· 카드를 다 모은 뒤 중복: 보석 환급 (희귀 ${OVERFLOW_GEMS.rare} / 영웅 ${OVERFLOW_GEMS.epic} / 전설 ${OVERFLOW_GEMS.legend})`,
      `· 무료 소환(하루 ${FREE_SUMMON_DAILY}회)·골드 소환(하루 ${GOLD_SUMMON_DAILY}회)도 확률·천장 동일`,
      `· 소환 결과는 기기에 저장되며 최근 ${LOG_SIZE}회 기록을 볼 수 있음`,
    ];
    let ny = y0 - 12;
    for (const n of notes) {
      const t = txt(this, 80, ny, n, 14, C.dim).setOrigin(0, 0).setAlign('left').setWordWrapWidth(560);
      layer.add(t);
      ny += t.height + 2;
    }
    layer.add(button(this, W / 2, 1138, 260, 70, '닫기', () => layer.destroy(), C.panelLight, 26).root);
  }

  /** 최근 소환 기록 (최신순) */
  private showLog() {
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setInteractive());
    layer.add(panel(this, W / 2, 630, 660, 960));
    const log = [...load().summonLog].reverse();
    layer.add(txt(this, W / 2, 200, '소환 기록', 34, C.white, true));
    layer.add(txt(this, W / 2, 240, `최근 ${LOG_SIZE}회까지 보관 · 총 ${log.length}건`, 17, C.dim));
    if (!log.length) layer.add(txt(this, W / 2, 600, '아직 소환 기록이 없어요', 22, C.dim));
    const per = 20;
    let page = 0;
    const rows = this.add.container(0, 0);
    layer.add(rows);
    const pageTxt = txt(this, W / 2, 975, '', 18, C.dim);
    layer.add(pageTxt);
    const pages = Math.max(1, Math.ceil(log.length / per));
    const draw = () => {
      rows.removeAll(true);
      log.slice(page * per, page * per + per).forEach((e, i) => {
        const y = 285 + i * 33;
        const d = new Date(e.t);
        const when = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        rows.add(txt(this, 80, y, when, 17, C.dim).setOrigin(0, 0.5));
        rows.add(txt(this, 230, y, RARITY_NAME[e.r], 18, RARITY_COLOR[e.r], true).setOrigin(0, 0.5));
        rows.add(txt(this, 310, y, UNITS[e.id]?.name ?? e.id, 18, C.white).setOrigin(0, 0.5));
        const tag = [e.p ? '천장' : '', e.g ? `보석 +${e.g}` : ''].filter(Boolean).join(' · ');
        if (tag) rows.add(txt(this, 640, y, tag, 15, C.gold).setOrigin(1, 0.5));
      });
      pageTxt.setText(`${page + 1} / ${pages}`);
    };
    draw();
    layer.add(button(this, W / 2 - 190, 975, 110, 56, '이전', () => { if (page > 0) { page--; draw(); } }, C.panelLight, 20).root);
    layer.add(button(this, W / 2 + 190, 975, 110, 56, '다음', () => { if (page < pages - 1) { page++; draw(); } }, C.panelLight, 20).root);
    layer.add(button(this, W / 2, 1050, 260, 70, '닫기', () => layer.destroy(), C.panelLight, 26).root);
  }
}
