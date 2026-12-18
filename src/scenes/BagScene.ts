import Phaser from 'phaser';
import { UNITS, UNIT_IDS, levelMul, awakenMul, upgradeCost, MAX_LEVEL, RARITY_COLOR, RARITY_NAME } from '../data/units';
import { load, persist, isUnlocked, awakenOf, maxCopies, BAG_SIZE } from '../core/save';
import { W, H, C, txt, button, panel, toast, Button, topBar, TopBar, fit } from '../ui/theme';
import { openSettings } from '../ui/settings';
import { texKey } from './BootScene';

/** 가방 편성: 8칸에 용사를 채운다 (같은 용사 최대 개수는 등급별) */
export class BagScene extends Phaser.Scene {
  private selected = 'knight';
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bar!: TopBar;

  constructor() {
    super('BagEdit');
  }

  create() {
    this.add.image(W / 2, H / 2, 'bg');
    const save = load();
    this.bar = topBar(this, save.gold, save.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, W / 2, 104, '가방 편성', 30, C.white, true);
    this.redraw();
  }

  private clearDyn() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private keepBtn(b: Button) {
    this.dyn.push(b.root);
    return b;
  }

  private redraw() {
    this.clearDyn();
    const save = load();

    this.bar.refresh(save.gold, save.gems);
    this.keep(txt(this, W - 70, 104, `${save.bag.length}/${BAG_SIZE}`, 22, save.bag.length === BAG_SIZE ? C.good : C.gold, true));

    // 가방 8칸 (4 x 2)
    for (let i = 0; i < BAG_SIZE; i++) {
      const x = 135 + (i % 4) * 150;
      const y = 196 + Math.floor(i / 4) * 118;
      const id = save.bag[i];
      const border = id && UNITS[id].rarity !== 'common' ? RARITY_COLOR[UNITS[id].rarity] : C.line;
      this.keep(panel(this, x, y, 124, 106, 0x1b1430, border, 12));
      if (id) {
        this.keep(this.add.image(x, y - 10, texKey(id)).setDisplaySize(70, 70));
        this.keep(txt(this, x, y + 36, UNITS[id].name, 18));
        const z = this.keep(this.add.zone(x, y, 124, 106).setInteractive({ useHandCursor: true }));
        z.on('pointerup', () => {
          save.bag.splice(i, 1);
          persist();
          this.redraw();
        });
      } else {
        this.keep(txt(this, x, y, '+', 40, C.dim));
      }
    }
    this.keep(txt(this, W / 2, 390, '칸을 누르면 빼기 · 아래에서 골라 넣기', 18, C.dim));

    // 용사 목록 (4열)
    UNIT_IDS.forEach((id, i) => {
      const x = 135 + (i % 4) * 150;
      const y = 462 + Math.floor(i / 4) * 124;
      const d = UNITS[id];
      const unlocked = isUnlocked(save, id);
      const sel = id === this.selected;
      const special = d.rarity !== 'common';
      const border = sel ? C.white : special ? RARITY_COLOR[d.rarity] : C.line;
      this.keep(panel(this, x, y, 136, 118, sel ? 0x4a3a78 : C.panel, border, 12));
      if (special && unlocked) {
        const aura = this.keep(this.add.image(x, y - 24, 'orb').setTint(RARITY_COLOR[d.rarity]).setScale(3.6).setAlpha(0.4));
        this.tweens.add({ targets: aura, alpha: 0.15, yoyo: true, repeat: -1, duration: 800 });
      }
      const img = this.keep(this.add.image(x, y - 24, texKey(id)).setDisplaySize(56, 56));
      if (!unlocked) img.setTint(0x1a1426);
      this.keep(fit(txt(this, x, y + 18, d.name, 16, unlocked ? C.white : C.dim), 128));
      const sub = !unlocked ? (special ? '소환 필요' : `${d.unlockStage}스테이지`) : `Lv.${save.levels[id]}${awakenOf(save, id) ? ` 각${awakenOf(save, id)}` : ''}`;
      this.keep(txt(this, x, y + 45, sub, 15, unlocked ? C.gold : special ? RARITY_COLOR[d.rarity] : C.dim));
      if (special) this.keep(txt(this, x - 40, y - 46, RARITY_NAME[d.rarity], 14, RARITY_COLOR[d.rarity], true));
      const count = save.bag.filter((b) => b === id).length;
      if (count) this.keep(txt(this, x + 46, y - 44, `x${count}`, 18, C.good, true));
      const z = this.keep(this.add.zone(x, y, 136, 118).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => {
        this.selected = id;
        this.redraw();
      });
    });

    // 상세 정보
    const d = UNITS[this.selected];
    const lv = save.levels[d.id];
    const unlocked = isUnlocked(save, d.id);
    const special = d.rarity !== 'common';
    this.keep(panel(this, W / 2, 1024, 680, 210, C.panel, special ? RARITY_COLOR[d.rarity] : C.line));
    this.keep(txt(this, W / 2, 946, `${d.name}  [${d.role}${special ? ' · ' + RARITY_NAME[d.rarity] : ''}]`, 26, special ? RARITY_COLOR[d.rarity] : C.white, true));
    const m = levelMul(lv) * awakenMul(awakenOf(save, d.id));
    const stat = d.atk > 0
      ? `체력 ${Math.round(d.hp * m)}  공격 ${Math.round(d.atk * m)}  사거리 ${d.range >= 99 ? '전체' : d.range + '칸'}  붙잡기 ${d.block}`
      : `체력 ${Math.round(d.hp * m)}   치유 ${Math.round(16 * m)}/초`;
    this.keep(txt(this, W / 2, 982, stat, 18, C.dim));
    this.keep(txt(this, W / 2, 1024, d.trait, 19, C.accent).setWordWrapWidth(640));
    if (!unlocked) {
      this.keep(txt(this, W / 2, 1084, special ? '균열 소환에서 획득할 수 있어요' : `스테이지 ${d.unlockStage} 클리어 시 해금`, 20, C.gold, true));
      if (special) this.keepBtn(button(this, W / 2, 1170, 300, 70, '소환하러 가기', () => this.scene.start('Summon'), 0x7a4a1a, 24));
    } else {
      const add = this.keepBtn(button(this, 200, 1090, 260, 56, '가방에 넣기', () => {
        if (save.bag.length >= BAG_SIZE) return toast(this, '가방이 가득 찼어요', 880, C.bad);
        if (save.bag.filter((b) => b === d.id).length >= maxCopies(d.id))
          return toast(this, `${RARITY_NAME[d.rarity]} 용사는 ${maxCopies(d.id)}명까지`, 880, C.bad);
        save.bag.push(d.id);
        persist();
        this.redraw();
      }, 0x3d6b4a, 22));
      add.setEnabled(true);
      const cost = upgradeCost(lv);
      const up = this.keepBtn(button(this, 520, 1090, 260, 56, lv >= MAX_LEVEL ? '최대 레벨' : `강화 ${cost}G`, () => {
        if (save.gold < cost) return toast(this, '골드가 부족해요', 880, C.bad);
        save.gold -= cost;
        save.levels[d.id] = lv + 1;
        persist();
        this.redraw();
      }, 0x7a4a1a, 22));
      up.setEnabled(lv < MAX_LEVEL && save.gold >= cost);
    }

    if (unlocked || !special)
      this.keepBtn(button(this, W / 2, 1218, 300, 70, '완료', () => {
        if (save.bag.length !== BAG_SIZE) return toast(this, `가방 ${BAG_SIZE}칸을 모두 채워주세요`, 880, C.bad);
        this.scene.start('Menu');
      }, C.panelLight, 28));
    else
      this.keepBtn(button(this, 90, 1218, 140, 60, '완료', () => {
        if (save.bag.length !== BAG_SIZE) return toast(this, `가방 ${BAG_SIZE}칸을 모두 채워주세요`, 880, C.bad);
        this.scene.start('Menu');
      }, C.panelLight, 22));
  }
}
