import Phaser from 'phaser';
import { UNITS, UNIT_IDS, levelMul, awakenMul, upgradeCost, spentGold, MAX_LEVEL, RARITY_COLOR } from '../data/units';
import { load, isUnlocked, awakenOf, upgradeTo, upgradePlan, upgradeBag, resetHero, canLevel, awakenState, awaken, WIN_CARDS } from '../core/save';
import { bagPower, unitPower } from '../core/power';
import { sfx } from '../core/sfx';
import { W, H, C, txt, button, panel, toast, topBar, TopBar, fit, popup, drawBar } from '../ui/theme';
import { openSettings } from '../ui/settings';
import { texKey } from './BootScene';

const PER = 7;
const ROW_H = 118;
const TOP = 252;
/** 각성을 나타내는 보라색 */
const AWAKEN = 0x8a5ad0;

/** 용사 강화: 골드로 레벨, 카드로 각성. 가방 용사가 먼저, 그 안에서는 약한 순 */
export class UpgradeScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bar!: TopBar;
  private page = 0;
  /** 화면에 있는 동안에는 순서를 바꾸지 않는다 (연달아 누를 때 버튼이 도망가지 않게) */
  private ids: string[] = [];

  constructor() {
    super('Upgrade');
  }

  create() {
    this.dyn = [];
    this.page = 0;
    const s = load();
    this.ids = UNIT_IDS.filter((id) => isUnlocked(s, id)).sort(
      (a, b) => Number(s.bag.includes(b)) - Number(s.bag.includes(a)) || (s.bag.includes(a) ? s.levels[a] - s.levels[b] : unitPower(s, b) - unitPower(s, a)),
    );
    this.add.image(W / 2, H / 2, 'bg');
    this.bar = topBar(this, s.gold, s.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, 24, 112, '용사 강화', 34, C.white, true).setOrigin(0, 0.5);
    txt(this, 24, 158, '골드로 레벨, 같은 용사 카드로 각성 (단계마다 +15%)', 18, C.dim).setOrigin(0, 0.5);
    button(this, 170, 1220, 300, 74, '로비로', () => this.scene.start('Menu'), C.panelLight, 26);
    button(this, 526, 1220, 340, 74, '가방 편성', () => this.scene.start('BagEdit'), 0x3f9560, 26);
    this.redraw();
  }

  private redraw() {
    this.tweens.killTweensOf(this.dyn);
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.dyn.push(o), o);
    const s = load();
    this.bar.refresh(s.gold, s.gems);
    keep(txt(this, W - 24, 112, `가방 전투력 ${bagPower(s).toLocaleString()}`, 22, C.gold, true).setOrigin(1, 0.5));

    this.ids.slice(this.page * PER, this.page * PER + PER).forEach((id, i) => {
      const y = TOP + i * ROW_H;
      const d = UNITS[id];
      const lv = s.levels[id];
      const max = lv >= MAX_LEVEL;
      const cost = upgradeCost(lv);
      const can = canLevel(s, id);
      const inBag = s.bag.includes(id);
      keep(panel(this, W / 2, y, 692, 110, inBag ? 0x3c4c74 : C.panel, RARITY_COLOR[d.rarity], 12));
      keep(this.add.image(74, y, texKey(id)).setDisplaySize(84, 84));
      keep(fit(txt(this, 128, y - 30, d.name, 22, C.white, true).setOrigin(0, 0.5), 150));
      if (inBag) keep(txt(this, 408, y - 30, '가방', 16, C.good, true).setOrigin(1, 0.5));
      const mul = (l: number) => levelMul(l) * awakenMul(awakenOf(s, id));
      const base = d.atk || 16;
      keep(txt(this, 128, y + 2, `Lv.${lv}${max ? ' 최대' : ''}`, 20, C.gold, true).setOrigin(0, 0.5));
      keep(fit(txt(this, 408, y + 2, `${d.atk ? '공격' : '치유'} ${Math.round(base * mul(lv))}${max ? '' : ` → ${Math.round(base * mul(lv + 1))}`}`, 17, C.white).setOrigin(1, 0.5), 170));
      const g = keep(this.add.graphics());
      drawBar(g, 128, y + 26, 280, 9, lv / MAX_LEVEL, C.gold);
      const z = keep(this.add.zone(220, y, 400, 104).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => (sfx.click(), this.more(id)));
      const b = button(this, 491, y, 138, 88, max ? '최대\n레벨' : `▲ 강화\n${cost.toLocaleString()} 골드`, () => {
        if (!can) return toast(this, max ? '이미 최대 레벨이에요' : `골드가 ${(cost - load().gold).toLocaleString()} 모자라요`, 640, C.bad);
        if (upgradeTo(load(), id, lv + 1)) this.done(id, y);
      }, can ? 0xd09a2a : 0x474f63, 19);
      fit(b.label, 124);
      if (!can) b.label.setAlpha(0.6);
      keep(b.root);
      const a = awakenState(s, id);
      const ab = button(this, 629, y, 122, 88, `각성 ${a.aw}\n${a.need ? `카드 ${a.have}/${a.need}` : '최대'}`, () => this.more(id), a.enough ? AWAKEN : 0x474f63, 17);
      fit(ab.label, 110);
      if (!a.ready) ab.label.setAlpha(a.enough ? 0.85 : 0.6);
      else this.tweens.add({ targets: ab.root, scale: 1.05, yoyo: true, repeat: -1, duration: 480, ease: 'Sine.inOut' });
      keep(ab.root);
    });

    const pages = Math.ceil(this.ids.length / PER);
    if (pages > 1) keep(button(this, 604, 1118, 184, 74, `다음 (${this.page + 1}/${pages})`, () => ((this.page = (this.page + 1) % pages), this.redraw()), C.panelLight, 21).root);
    const all = button(this, pages > 1 ? 262 : W / 2, 1118, pages > 1 ? 484 : 676, 80, '가방 용사 한 번에 고르게 강화', () => {
      const n = upgradeBag(load());
      if (!n) return toast(this, '골드가 부족해요', 640, C.bad);
      sfx.merge(3);
      this.cameras.main.flash(160, 255, 214, 110);
      this.redraw();
      toast(this, `모두 ${n}레벨 올렸어요!`, 640, C.good);
    }, 0xc97a2a, 26);
    all.setEnabled(s.bag.some((id) => canLevel(s, id)));
    keep(all.root);
  }

  private done(id: string, y: number) {
    sfx.merge(2);
    this.redraw();
    const f = this.add.image(74, y, 'orb').setTint(C.gold).setScale(4).setAlpha(0.9).setBlendMode(Phaser.BlendModes.ADD).setDepth(50);
    this.tweens.add({ targets: f, scale: 11, alpha: 0, duration: 320, onComplete: () => f.destroy() });
    const t = txt(this, 74, y - 30, `Lv.${load().levels[id]}!`, 24, C.gold, true).setDepth(51);
    this.tweens.add({ targets: t, y: y - 74, alpha: 0, duration: 620, onComplete: () => t.destroy() });
  }

  /** 용사 창: 여러 레벨 한 번에 · 각성 · 되돌리기 */
  private more(id: string) {
    const s = load();
    const d = UNITS[id];
    const lv = s.levels[id];
    const a = awakenState(s, id);
    const { layer, top, bottom, close } = popup(this, d.name, 800, undefined, RARITY_COLOR[d.rarity]);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (layer.add(o), o);
    add(this.add.image(W / 2, top + 150, texKey(id)).setDisplaySize(130, 130));
    add(txt(this, W / 2, top + 240, `Lv.${lv} · 각성 ${a.aw} · 전투력 ${unitPower(s, id)}`, 26, C.gold, true));
    add(txt(this, W / 2, top + 300, d.trait, 19, C.accent).setWordWrapWidth(580));
    add(txt(this, W / 2, top + 362, a.need ? `각성 ${a.aw + 1}단계 카드 ${a.have}/${a.need}` : `각성 ${a.aw}단계 · 최대`, 20, a.enough || !a.need ? C.good : C.white, true));
    drawBar(add(this.add.graphics()), 130, top + 386, 460, 14, a.need ? a.have / a.need : 1, AWAKEN);
    add(fit(txt(this, W / 2, top + 424, d.rarity === 'common' ? `기본 용사 카드는 스테이지를 이길 때마다 ${WIN_CARDS}장씩 나와요` : '이미 있는 용사를 소환하면 그 용사의 카드가 돼요', 16, C.dim), 600));
    const plan = upgradePlan(s, id);
    const up = button(this, W / 2, top + 494, 560, 84, plan.to > lv ? `▲ Lv.${plan.to}까지 강화  ${plan.cost.toLocaleString()} 골드` : lv >= MAX_LEVEL ? '최대 레벨' : `다음 강화에 ${upgradeCost(lv).toLocaleString()} 골드 필요`, () => {
      if (!upgradeTo(load(), id, plan.to)) return;
      sfx.merge(3);
      close();
      this.redraw();
      toast(this, `${d.name} Lv.${plan.to}!`, 640, C.good);
    }, 0xd09a2a, 25);
    up.setEnabled(plan.to > lv);
    add(up.root);
    const aw = button(this, W / 2, top + 590, 560, 84, !a.need ? '최대 각성' : !a.enough ? `각성하려면 카드 ${a.need - a.have}장 더 필요` : a.ready ? `각성하기  카드 ${a.need}장 + ${a.gold.toLocaleString()} 골드` : `각성에 ${a.gold.toLocaleString()} 골드 필요`, () => {
      if (!awaken(load(), id)) return;
      sfx.merge(3);
      close();
      this.redraw();
      this.cameras.main.flash(220, 180, 138, 224);
      toast(this, `${d.name} 각성 ${a.aw + 1}단계!`, 640, C.good);
    }, AWAKEN, 25);
    aw.setEnabled(a.ready);
    add(aw.root);
    const back = spentGold(lv);
    const undo = button(this, W / 2 - 145, bottom - 110, 270, 76, `Lv.1로 되돌리기\n+${back.toLocaleString()} 골드`, () => {
      if (!window.confirm(`${d.name}을(를) Lv.1로 되돌리고 ${back.toLocaleString()} 골드를 모두 돌려받을까요?`)) return;
      resetHero(load(), id);
      sfx.coin();
      close();
      this.redraw();
      toast(this, `골드 ${back.toLocaleString()}을 돌려받았어요`, 640, C.good);
    }, 0x4a72c0, 19);
    undo.setEnabled(back > 0);
    add(undo.root);
    add(button(this, W / 2 + 145, bottom - 110, 270, 76, '닫기', close, C.panelLight, 24).root);
    add(fit(txt(this, W / 2, bottom - 38, '되돌리기는 레벨에 든 골드를 전부 돌려줘요. 각성은 그대로 남아요', 16, C.dim), 620));
  }
}
