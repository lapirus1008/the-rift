import Phaser from 'phaser';
import { load, performSummon, SummonOutcome } from '../core/save';
import { perUnitRates, effectiveLegend, PITY, RATES, OVERFLOW_GEMS, LOG_SIZE, SUMMON_COST_1, SUMMON_COST_10, PullResult } from '../core/gacha';
import { UNITS, RARITY_COLOR, RARITY_NAME, SPECIAL_IDS, MAX_AWAKEN } from '../data/units';
import { W, H, C, txt, button, panel, toast, hex } from '../ui/theme';
import { texKey } from './BootScene';
import { sfx } from '../core/sfx';

/** 특별 용사 소환 */
export class SummonScene extends Phaser.Scene {
  private gemsTxt!: Phaser.GameObjects.Text;
  private pityTxt!: Phaser.GameObjects.Text;
  private busy = false;

  constructor() {
    super('Summon');
  }

  create() {
    this.busy = false;
    this.add.image(W / 2, H / 2, 'bg');
    txt(this, W / 2, 60, '균열 소환', 44, C.white, true);
    this.gemsTxt = txt(this, W / 2, 116, '', 26, RARITY_COLOR.rare, true);

    // 픽업 배너: 전설 용사를 크게 보여줘서 "갖고 싶게"
    panel(this, W / 2, 430, 660, 540, 0x1d1236, RARITY_COLOR.legend);
    const legends = SPECIAL_IDS.filter((id) => UNITS[id].rarity === 'legend');
    legends.forEach((id, i) => {
      const x = W / 2 + (i - (legends.length - 1) / 2) * 260;
      const aura = this.add.image(x, 360, 'orb').setTint(RARITY_COLOR.legend).setScale(11).setAlpha(0.5);
      this.tweens.add({ targets: aura, alpha: 0.25, scale: 9.5, yoyo: true, repeat: -1, duration: 900 });
      const img = this.add.image(x, 360, texKey(id)).setDisplaySize(190, 190);
      this.tweens.add({ targets: img, y: 345, yoyo: true, repeat: -1, duration: 1200, ease: 'Sine.inOut' });
      txt(this, x, 478, UNITS[id].name, 28, RARITY_COLOR.legend, true);
      txt(this, x, 504, UNITS[id].trait, 18, C.white).setWordWrapWidth(250).setOrigin(0.5, 0);
    });
    txt(this, W / 2, 196, `전설 ${(RATES.legend * 100).toFixed(0)}%  ·  영웅 ${(RATES.epic * 100).toFixed(0)}%  ·  희귀 ${(RATES.rare * 100).toFixed(0)}%`, 22, C.gold, true);
    this.pityTxt = txt(this, W / 2, 646, '', 22, C.accent);

    button(this, W / 2 - 160, 760, 280, 110, `1회 소환\n보석 ${SUMMON_COST_1}`, () => this.doPull(1), 0x3a4a8a, 26);
    button(this, W / 2 + 160, 760, 280, 110, `10회 소환\n보석 ${SUMMON_COST_10}`, () => this.doPull(10), 0x7a4a1a, 26);
    txt(this, W / 2 + 160, 836, '영웅 이상 1명 확정', 18, C.gold);

    txt(this, W / 2, 884, `중복 획득 시 각성 (능력치 +15%, 최대 ${MAX_AWAKEN}단계)`, 20, C.dim);
    txt(this, W / 2, 914, `최대 각성 후 중복은 보석으로 환급 (희귀 ${OVERFLOW_GEMS.rare} · 영웅 ${OVERFLOW_GEMS.epic} · 전설 ${OVERFLOW_GEMS.legend})`, 17, C.dim);
    button(this, W / 2 - 220, 1010, 200, 76, '확률 정보', () => this.showRates(), C.panelLight, 22);
    button(this, W / 2, 1010, 200, 76, '소환 기록', () => this.showLog(), C.panelLight, 22);
    button(this, W / 2 + 220, 1010, 200, 76, '보유 용사', () => this.scene.start('BagEdit'), C.panelLight, 22);
    button(this, W / 2, 1170, 300, 80, '로비로', () => this.scene.start('Menu'), C.panelLight, 28);

    this.refresh();
  }

  private refresh() {
    const s = load();
    this.gemsTxt.setText(`보석 ${s.gems}`);
    this.pityTxt.setText(`전설 확정까지 ${PITY - s.pity}회`);
  }

  private doPull(n: 1 | 10) {
    if (this.busy) return;
    const res = performSummon(load(), n);
    if ('error' in res) return toast(this, `${res.error} (스테이지 첫 클리어·상점에서 획득)`, 700, C.bad);
    this.refresh();
    this.reveal(res.results, res.outcomes);
  }

  private reveal(results: PullResult[], outcomes: SummonOutcome[]) {
    this.busy = true;
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x05030a, 0.92).setInteractive());
    const best = results.some((r) => r.rarity === 'legend') ? 'legend' : results.some((r) => r.rarity === 'epic') ? 'epic' : 'rare';
    // 균열이 열리는 연출 (최고 등급 색으로 예고)
    const crack = this.add.image(W / 2, H / 2 - 60, 'orb').setTint(RARITY_COLOR[best]).setScale(0.5);
    layer.add(crack);
    this.tweens.add({ targets: crack, scale: 30, alpha: 0, duration: 700, ease: 'Cubic.in' });
    sfx.summon(best);
    if (best === 'legend') this.time.delayedCall(600, () => this.cameras.main.flash(300, 255, 220, 120));

    const cols = results.length === 1 ? 1 : 5;
    const cw = 130;
    const ch = 190;
    results.forEach((r, i) => {
      const x = W / 2 + ((i % cols) - (cols - 1) / 2) * (cw + 8);
      const y = (results.length === 1 ? 520 : 420) + Math.floor(i / cols) * (ch + 20);
      const card = this.add.container(x, y).setScale(0, 1);
      const scale = results.length === 1 ? 1.8 : 1;
      card.setData('scale', scale);
      const g = this.add.graphics();
      g.fillStyle(0x1b1430, 1).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 12);
      g.lineStyle(4, RARITY_COLOR[r.rarity], 1).strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 12);
      const glow = this.add.image(0, -20, 'orb').setTint(RARITY_COLOR[r.rarity]).setScale(5).setAlpha(r.rarity === 'rare' ? 0.25 : 0.55);
      const img = this.add.image(0, -20, texKey(r.id)).setDisplaySize(96, 96);
      const nm = txt(this, 0, 50, UNITS[r.id].name, 18, C.white, true);
      const rr = txt(this, 0, 76, RARITY_NAME[r.rarity], 16, RARITY_COLOR[r.rarity], true);
      card.add([g, glow, img, nm, rr]);
      const o = outcomes[i];
      if (o.kind === 'new') card.add(txt(this, cw / 2 - 26, -ch / 2 + 14, 'NEW', 16, C.good, true));
      else if (o.kind === 'awaken') card.add(txt(this, cw / 2 - 34, -ch / 2 + 14, `각성 ${o.level}`, 14, C.gold, true));
      else card.add(txt(this, cw / 2 - 34, -ch / 2 + 14, `보석+${o.gems}`, 14, RARITY_COLOR.rare, true));
      if (r.pityHit) card.add(txt(this, -cw / 2 + 26, -ch / 2 + 14, '천장', 14, RARITY_COLOR.legend, true));
      layer.add(card);
      this.tweens.add({
        targets: card, scaleX: scale, scaleY: scale, delay: 650 + i * 140, duration: 180, ease: 'Back.out',
        onStart: () => r.rarity === 'legend' && this.cameras.main.shake(200, 0.008),
      });
    });

    const done = 650 + results.length * 140 + 300;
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
    layer.add(panel(this, W / 2, 630, 660, 960));
    layer.add(txt(this, W / 2, 200, '확률 정보', 34, C.white, true));
    const rows = perUnitRates();
    rows.forEach((r, i) => {
      const y = 290 + i * 62;
      layer.add(this.add.image(150, y, texKey(r.id)).setDisplaySize(52, 52));
      layer.add(txt(this, 240, y, RARITY_NAME[r.rarity], 22, RARITY_COLOR[r.rarity], true));
      layer.add(txt(this, 380, y, UNITS[r.id].name, 22).setOrigin(0.5));
      layer.add(txt(this, 560, y, `${(r.rate * 100).toFixed(2)}%`, 22, C.gold, true));
    });
    const y0 = 290 + rows.length * 62;
    const eff = effectiveLegend();
    const notes = [
      `· 등급 확률: 전설 ${(RATES.legend * 100).toFixed(1)}% / 영웅 ${(RATES.epic * 100).toFixed(1)}% / 희귀 ${(RATES.rare * 100).toFixed(1)}%`,
      '· 같은 등급 안의 용사는 모두 같은 확률이며, 소환마다 독립 추첨',
      `· 천장: ${PITY}회 동안 전설이 없으면 ${PITY}번째는 전설 확정`,
      `   (천장 포함 평균 ${eff.avgPulls.toFixed(1)}회에 전설 1명 = 실질 ${(eff.rate * 100).toFixed(2)}%)`,
      '· 10회 소환: 앞 9명이 모두 희귀면 10번째는 전설 3% / 영웅 97%',
      `· 최대 각성 후 중복: 보석 환급 (희귀 ${OVERFLOW_GEMS.rare} / 영웅 ${OVERFLOW_GEMS.epic} / 전설 ${OVERFLOW_GEMS.legend})`,
      `· 소환 결과는 기기에 저장되며 최근 ${LOG_SIZE}회 기록을 볼 수 있음`,
    ];
    notes.forEach((n, i) => layer.add(txt(this, 80, y0 + i * 32, n, 17, C.dim).setOrigin(0, 0.5)));
    layer.add(button(this, W / 2, 1050, 260, 70, '닫기', () => layer.destroy(), C.panelLight, 26).root);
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
