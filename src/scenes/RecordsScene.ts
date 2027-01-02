import Phaser from 'phaser';
import { ACHIEVEMENTS, CODEX_GEMS } from '../data/achievements';
import { ENEMIES, ENEMY_IDS, ELEMENTS } from '../data/enemies';
import { UNITS, UNIT_IDS, RARITY_COLOR, RARITY_NAME } from '../data/units';
import { load, achProgress, achTier, claimables, claimReward, isUnlocked } from '../core/save';
import { sfx } from '../core/sfx';
import { openSettings } from '../ui/settings';
import { W, H, C, txt, button, panel, toast, topBar, TopBar, drawBar, fit, popup } from '../ui/theme';
import { texKey } from './BootScene';

const TABS = ['업적', '몬스터', '용사'] as const;

/** 기록실: 업적 / 몬스터 도감 / 용사 도감 */
export class RecordsScene extends Phaser.Scene {
  private tab = 0;
  private page = 0;
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bar!: TopBar;

  constructor() {
    super('Records');
  }

  create() {
    this.dyn = [];
    const s = load();
    this.add.image(W / 2, H / 2, 'bg');
    this.bar = topBar(this, s.gold, s.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, W / 2, 112, '기록실', 34, C.white, true);
    button(this, W / 2, 1220, 280, 74, '로비로', () => this.scene.start('Menu'), C.panelLight, 26);
    this.redraw();
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private claim(keys: string[]) {
    let sum = 0;
    for (const k of keys) sum += claimReward(load(), k);
    if (!sum) return;
    sfx.coin();
    toast(this, `보석 +${sum}`, 640, RARITY_COLOR.rare);
    this.redraw();
  }

  private redraw() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const s = load();
    this.bar.refresh(s.gold, s.gems);
    const ready = claimables(s);
    TABS.forEach((t, i) => {
      const n = ready.filter((c) => (i === 0 ? !c.key.startsWith('m:') : i === 1 && c.key.startsWith('m:'))).length;
      this.keep(button(this, 126 + i * 234, 184, 222, 64, n ? `${t} (${n})` : t, () => ((this.tab = i), (this.page = 0), this.redraw()), this.tab === i ? 0xb98a2a : C.panelLight, 24).root);
    });
    if (this.tab === 0) this.drawAch(ready.map((c) => c.key));
    else if (this.tab === 1) this.drawMonsters(ready.map((c) => c.key));
    else this.drawHeroes();
  }

  private drawAch(ready: string[]) {
    const s = load();
    const mine = ready.filter((k) => !k.startsWith('m:'));
    const all = this.keep(button(this, W / 2, 256, 684, 56, mine.length ? `모두 받기 (${mine.length})` : '받을 보상이 없어요', () => this.claim(mine), 0x3f9560, 22).root);
    all.setAlpha(mine.length ? 1 : 0.55);
    ACHIEVEMENTS.forEach((a, i) => {
      const y = 332 + i * 86;
      const t = achTier(s, a.id);
      const done = t < 0;
      const k = done ? a.goals.length - 1 : t;
      const goal = a.goals[k];
      const p = achProgress(s, a.id);
      const can = !done && p >= goal;
      this.keep(panel(this, W / 2, y, 684, 80, 0x26314c, can ? C.gold : C.line, 12));
      this.keep(txt(this, 36, y - 18, a.name, 20, done ? C.good : C.white, true).setOrigin(0, 0.5));
      this.keep(txt(this, 536, y - 18, `${done ? a.goals.length : t}/${a.goals.length}단계`, 16, C.dim).setOrigin(1, 0.5));
      this.keep(fit(txt(this, 36, y + 16, a.desc.replace('{n}', goal.toLocaleString()), 17, C.dim).setOrigin(0, 0.5), 290));
      const g = this.keep(this.add.graphics());
      drawBar(g, 340, y + 8, 196, 14, Math.min(1, p / goal), can || done ? C.good : C.accent);
      const b = button(this, 624, y, 146, 60, done ? '완료' : `보석 ${a.gems[k]}`, () => this.claim([`${a.id}:${k}`]), 0x3f9560, 19);
      b.setEnabled(can);
      this.keep(b.root);
    });
  }

  private drawMonsters(ready: string[]) {
    const s = load();
    const mine = ready.filter((k) => k.startsWith('m:'));
    const all = this.keep(button(this, W / 2, 248, 684, 52, mine.length ? `모두 받기 (${mine.length})` : `처음 처치하면 보석 ${CODEX_GEMS} · 누르면 특징`, () => this.claim(mine), 0x3f9560, 22).root);
    all.setAlpha(mine.length ? 1 : 0.55);
    ENEMY_IDS.forEach((id, i) => {
      const x = 126 + (i % 3) * 234;
      const y = 376 + Math.floor(i / 3) * 206;
      const e = ENEMIES[id];
      const n = s.kills[id] ?? 0;
      const can = ready.includes(`m:${id}`);
      this.keep(panel(this, x, y, 222, 194, 0x26314c, can ? C.gold : e.boss ? C.bad : C.line));
      const img = this.keep(this.add.image(x, y - 34, texKey(id)).setDisplaySize(96, 96));
      if (!n) img.setTint(0x000000).setAlpha(0.6);
      this.keep(fit(txt(this, x, y + 32, n ? e.name : '???', 20, C.white, true), 206));
      this.keep(txt(this, x, y + 66, can ? `보상 보석 ${CODEX_GEMS}` : n ? `${n.toLocaleString()}마리 처치` : '아직 못 만남', 17, can ? C.gold : C.dim, can));
      const z = this.keep(this.add.zone(x, y, 222, 194).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => {
        sfx.click();
        if (!n) return toast(this, '아직 만나지 못한 몬스터예요', 640, C.dim);
        const { layer, top } = popup(this, e.name, 520, undefined, e.boss ? C.bad : C.accent);
        layer.add(this.add.image(W / 2, top + 190, texKey(id)).setDisplaySize(190, 190));
        layer.add(txt(this, W / 2, top + 330, e.trait, 22, C.gold).setWordWrapWidth(590));
        layer.add(txt(this, W / 2, top + 372, e.weak ? `약점: ${ELEMENTS[e.weak].name} 스킬 (피해 1.5배)` : '약점 없음', 20, e.weak ? ELEMENTS[e.weak].color : C.dim, true));
        layer.add(txt(this, W / 2, top + 418, `체력 ${e.hp} · 공격 ${e.atk} · 속도 ${e.speed}`, 19));
        layer.add(txt(this, W / 2, top + 450, `${n.toLocaleString()}마리 처치`, 19, C.dim));
      });
    });
  }

  private drawHeroes() {
    const s = load();
    const own = UNIT_IDS.filter((id) => isUnlocked(s, id)).length;
    this.keep(txt(this, W / 2, 252, `모은 용사 ${own}/${UNIT_IDS.length} · 모으기 보상은 업적에서`, 19, C.dim));
    UNIT_IDS.forEach((id, i) => {
      const x = 96 + (i % 4) * 176;
      const y = 376 + Math.floor(i / 4) * 206;
      const d = UNITS[id];
      const has = isUnlocked(s, id);
      this.keep(panel(this, x, y, 166, 194, 0x26314c, RARITY_COLOR[d.rarity]));
      const img = this.keep(this.add.image(x, y - 34, texKey(id)).setDisplaySize(96, 96));
      if (!has) img.setTint(0x000000).setAlpha(0.6);
      this.keep(fit(txt(this, x, y + 34, d.name, 18, has ? C.white : C.dim, true), 152));
      this.keep(txt(this, x, y + 66, RARITY_NAME[d.rarity], 16, d.rarity === 'common' ? C.dim : RARITY_COLOR[d.rarity]));
      const z = this.keep(this.add.zone(x, y, 166, 194).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => {
        sfx.click();
        const { layer, top } = popup(this, d.name, 500, undefined, RARITY_COLOR[d.rarity]);
        const im = this.add.image(W / 2, top + 190, texKey(id)).setDisplaySize(190, 190);
        if (!has) im.setTint(0x35415f);
        layer.add(im);
        layer.add(txt(this, W / 2, top + 310, `${d.role} · ${RARITY_NAME[d.rarity]}`, 20, C.dim));
        layer.add(txt(this, W / 2, top + 370, d.trait, 21, C.gold).setWordWrapWidth(590));
        if (!has) layer.add(txt(this, W / 2, top + 446, d.rarity === 'common' ? `스테이지 ${d.unlockStage} 클리어로 해금` : '용사 소환에서 만날 수 있어요', 19, C.good));
      });
    });
  }
}
