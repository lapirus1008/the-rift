import Phaser from 'phaser';
import { load, persist, clearedStage, monthlyDaysLeft } from '../core/save';
import { PACKAGES, GEM_PACKS, ShopProduct, goldExchange } from '../data/shop';
import { buy, priceOf, onPurchased, billingMode } from '../core/billing';
import { RARITY_COLOR } from '../data/units';
import { W, H, C, txt, button, panel, toast, topBar, TopBar } from '../ui/theme';
import { openSettings } from '../ui/settings';
import { sfx } from '../core/sfx';

const won = (n: number) => '₩' + n.toLocaleString('ko-KR');

/** 캐시샵: 패키지 / 보석 / 보석→골드 교환 */
export class ShopScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private off?: () => void;
  private busy = false;
  private bar!: TopBar;

  constructor() {
    super('Shop');
  }

  create() {
    this.add.image(W / 2, H / 2, 'bg');
    const s0 = load();
    this.bar = topBar(this, s0.gold, s0.gems, () => openSettings(this, () => this.scene.restart()));
    txt(this, W / 2, 106, '상점', 30, C.white, true);
    this.off = onPurchased(() => {
      sfx.coin();
      toast(this, '구매 완료!', 600, C.good);
      this.redraw();
    });
    this.events.once('shutdown', () => this.off?.());
    this.redraw();
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private async purchase(p: ShopProduct) {
    if (this.busy) return;
    this.busy = true;
    const err = await buy(p.id);
    this.busy = false;
    if (err) toast(this, err, 600, C.bad);
  }

  private redraw() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const s = load();
    const cleared = clearedStage(s);
    this.bar.refresh(s.gold, s.gems);
    if (billingMode() === 'mock') this.keep(txt(this, W - 40, 106, '개발 모드', 14, C.bad).setOrigin(1, 0.5));

    // ── 패키지
    this.keep(txt(this, 70, 160, '패키지', 24, C.white, true).setOrigin(0, 0.5));
    const pk = PACKAGES.filter((p) => !p.showAfterStage || cleared >= p.showAfterStage);
    pk.forEach((p, i) => {
      const y = 225 + i * 104;
      const bought = p.once && s.oneTime.includes(p.id);
      this.keep(panel(this, W / 2, y, 660, 92, 0x2a1f48, p.badge ? RARITY_COLOR.legend : C.line, 12));
      this.keep(txt(this, 60, y - 18, p.name, 24, C.white, true).setOrigin(0, 0.5));
      let desc = p.desc;
      if (p.id === 'monthly_pass' && monthlyDaysLeft(s) > 0) desc = `이용 중 · ${monthlyDaysLeft(s)}일 남음 (매일 로비에서 자동 수령)`;
      this.keep(txt(this, 60, y + 18, desc, 17, C.dim).setOrigin(0, 0.5));
      if (p.badge && !bought) this.keep(txt(this, 300, y - 18, p.badge, 16, RARITY_COLOR.legend, true).setOrigin(0, 0.5));
      const b = button(this, 600, y, 150, 64, bought ? '구매 완료' : priceOf(p.id) ?? won(p.krw), () => this.purchase(p), 0x3d6b4a, 22);
      b.setEnabled(!bought);
      this.keep(b.root);
    });

    // ── 보석
    const gy = 225 + pk.length * 104 + 10;
    this.keep(txt(this, 70, gy, '보석', 24, C.white, true).setOrigin(0, 0.5));
    GEM_PACKS.forEach((p, i) => {
      const x = 130 + (i % 3) * 230;
      const y = gy + 100 + Math.floor(i / 3) * 170;
      this.keep(panel(this, x, y, 210, 156, 0x1b1430, C.line, 12));
      const glow = this.keep(this.add.image(x, y - 34, 'orb').setTint(RARITY_COLOR.rare).setScale(2 + i * 0.5).setAlpha(0.7));
      this.tweens.add({ targets: glow, alpha: 0.35, yoyo: true, repeat: -1, duration: 900 + i * 100 });
      this.keep(txt(this, x, y - 8, p.name, 22, C.white, true));
      if (p.desc) this.keep(txt(this, x, y + 20, p.desc, 15, C.good));
      this.keep(button(this, x, y + 54, 170, 44, priceOf(p.id) ?? won(p.krw), () => this.purchase(p), 0x3a4a8a, 20).root);
    });

    // ── 보석 → 골드
    const ey = gy + 100 + 340;
    this.keep(txt(this, 70, ey - 20, '골드 교환 (강화 재료)', 24, C.white, true).setOrigin(0, 0.5));
    [100, 500].forEach((cost, i) => {
      const x = 190 + i * 340;
      const y = ey + 60;
      const amount = goldExchange(cost, cleared);
      this.keep(panel(this, x, y, 320, 100, 0x2a2410, C.gold, 12));
      this.keep(txt(this, x, y - 22, `골드 ${amount.toLocaleString()}`, 22, C.gold, true));
      const b = button(this, x, y + 22, 200, 44, `보석 ${cost}`, () => {
        if (s.gems < cost) return toast(this, '보석이 부족해요', 600, C.bad);
        s.gems -= cost;
        s.gold += amount;
        persist();
        sfx.coin();
        toast(this, `+${amount.toLocaleString()} 골드`, 600, C.gold);
        this.redraw();
      }, 0x7a5a1a, 20);
      this.keep(b.root);
    });

    // 확률형 아이템 / 청약철회 안내
    this.keep(txt(this, W / 2, 1096, '보석은 확률형 아이템(용사 소환)에 사용', 14, C.dim));
    this.keep(txt(this, W / 2, 1120, '확률은 [용사 소환 > 확률 정보]에서 확인', 14, C.dim));
    this.keep(txt(this, W / 2, 1144, '미사용 상품은 7일 안에 Google Play에서 환불 요청', 14, C.dim));
    this.keep(button(this, W / 2, 1210, 280, 72, '로비로', () => this.scene.start('Menu'), C.panelLight, 26).root);
  }
}
