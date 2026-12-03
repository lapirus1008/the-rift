import Phaser from 'phaser';
import { load, persist } from '../core/save';
import { pull, perUnitRates, PITY, RATES, SUMMON_COST_1, SUMMON_COST_10, PullResult } from '../core/gacha';
import { UNITS, RARITY_COLOR, RARITY_NAME, SPECIAL_IDS, MAX_AWAKEN } from '../data/units';
import { W, H, C, txt, button, panel, toast, hex } from '../ui/theme';
import { texKey } from './BootScene';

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

    txt(this, W / 2, 890, `중복 획득 시 각성 (능력치 +15%, 최대 ${MAX_AWAKEN}단계)`, 20, C.dim);
    button(this, W / 2 - 160, 1010, 280, 76, '확률 정보', () => this.showRates(), C.panelLight, 24);
    button(this, W / 2 + 160, 1010, 280, 76, '보유 용사', () => this.scene.start('BagEdit'), C.panelLight, 24);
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
    const s = load();
    const cost = n === 1 ? SUMMON_COST_1 : SUMMON_COST_10;
    if (s.gems < cost) return toast(this, '보석이 부족해요 (스테이지 첫 클리어로 획득)', 700, C.bad);
    s.gems -= cost;
    const { results, pity } = pull(n, s.pity);
    s.pity = pity;
    const fresh = results.map((r) => {
      const before = s.owned[r.id] ?? 0;
      s.owned[r.id] = before + 1;
      return before === 0;
    });
    persist();
    this.refresh();
    this.reveal(results, fresh);
  }

  private reveal(results: PullResult[], fresh: boolean[]) {
    this.busy = true;
    const layer = this.add.container(0, 0).setDepth(1000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x05030a, 0.92).setInteractive());
    const best = results.some((r) => r.rarity === 'legend') ? 'legend' : results.some((r) => r.rarity === 'epic') ? 'epic' : 'rare';
    // 균열이 열리는 연출 (최고 등급 색으로 예고)
    const crack = this.add.image(W / 2, H / 2 - 60, 'orb').setTint(RARITY_COLOR[best]).setScale(0.5);
    layer.add(crack);
    this.tweens.add({ targets: crack, scale: 30, alpha: 0, duration: 700, ease: 'Cubic.in' });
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
      if (fresh[i]) card.add(txt(this, cw / 2 - 26, -ch / 2 + 14, 'NEW', 16, C.good, true));
      else card.add(txt(this, cw / 2 - 30, -ch / 2 + 14, '각성+1', 14, C.gold, true));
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
    layer.add(panel(this, W / 2, 620, 640, 920));
    layer.add(txt(this, W / 2, 210, '확률 정보', 34, C.white, true));
    const rows = perUnitRates();
    rows.forEach((r, i) => {
      const y = 290 + i * 62;
      layer.add(this.add.image(150, y, texKey(r.id)).setDisplaySize(52, 52));
      layer.add(txt(this, 240, y, RARITY_NAME[r.rarity], 22, RARITY_COLOR[r.rarity], true));
      layer.add(txt(this, 380, y, UNITS[r.id].name, 22).setOrigin(0.5));
      layer.add(txt(this, 560, y, `${(r.rate * 100).toFixed(2)}%`, 22, C.gold, true));
    });
    const y0 = 300 + rows.length * 62;
    const notes = [
      `· 등급 확률: 전설 ${(RATES.legend * 100).toFixed(1)}% / 영웅 ${(RATES.epic * 100).toFixed(1)}% / 희귀 ${(RATES.rare * 100).toFixed(1)}%`,
      `· 같은 등급 안의 용사는 모두 같은 확률`,
      `· ${PITY}회 동안 전설이 없으면 ${PITY}번째는 전설 확정`,
      `· 10회 소환은 영웅 이상 1명 확정 (10번째 결과에 적용)`,
    ];
    notes.forEach((n, i) => layer.add(txt(this, W / 2, y0 + i * 34, n, 18, C.dim).setColor(hex(C.dim))));
    layer.add(button(this, W / 2, 1020, 260, 70, '닫기', () => layer.destroy(), C.panelLight, 26).root);
  }
}
