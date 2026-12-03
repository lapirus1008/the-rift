import Phaser from 'phaser';
import { UNITS, UNIT_IDS, levelMul, upgradeCost, MAX_LEVEL } from '../data/units';
import { load, persist, isUnlocked, BAG_SIZE, MAX_COPIES } from '../core/save';
import { W, H, C, txt, button, panel, toast, Button } from '../ui/theme';
import { texKey } from './BootScene';

/** 가방 편성: 8칸에 캐릭터를 채운다 (같은 캐릭터 최대 3개) */
export class BagScene extends Phaser.Scene {
  private selected = 'knight';
  private dyn: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('BagEdit');
  }

  create() {
    this.add.image(W / 2, H / 2, 'bg');
    txt(this, W / 2, 60, '가방 편성', 40, C.white, true);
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

    this.keep(txt(this, W / 2, 108, `골드 ${save.gold}   ·   가방 ${save.bag.length}/${BAG_SIZE}`, 22, C.gold));
    this.keep(txt(this, W / 2, 140, '칸을 누르면 빼기 · 아래에서 골라 넣기', 20, C.dim));

    // 가방 8칸 (4 x 2)
    for (let i = 0; i < BAG_SIZE; i++) {
      const x = 135 + (i % 4) * 150;
      const y = 225 + Math.floor(i / 4) * 140;
      this.keep(panel(this, x, y, 124, 124, 0x1b1430, C.line, 12));
      const id = save.bag[i];
      if (id) {
        this.keep(this.add.image(x, y - 8, texKey(id)).setDisplaySize(84, 84));
        this.keep(txt(this, x, y + 46, UNITS[id].name, 20));
        const z = this.keep(this.add.zone(x, y, 124, 124).setInteractive({ useHandCursor: true }));
        z.on('pointerup', () => {
          save.bag.splice(i, 1);
          persist();
          this.redraw();
        });
      } else {
        this.keep(txt(this, x, y, '+', 40, C.dim));
      }
    }

    // 보유 캐릭터 (4 x 2)
    UNIT_IDS.forEach((id, i) => {
      const x = 135 + (i % 4) * 150;
      const y = 540 + Math.floor(i / 4) * 160;
      const unlocked = isUnlocked(save, id);
      const sel = id === this.selected;
      this.keep(panel(this, x, y, 136, 146, sel ? 0x4a3a78 : C.panel, sel ? C.gold : C.line, 12));
      const img = this.keep(this.add.image(x, y - 20, texKey(id)).setDisplaySize(80, 80));
      if (!unlocked) img.setTint(0x222222);
      this.keep(txt(this, x, y + 34, UNITS[id].name, 20));
      this.keep(txt(this, x, y + 58, unlocked ? `Lv.${save.levels[id]}` : '잠김', 18, unlocked ? C.gold : C.dim));
      const count = save.bag.filter((b) => b === id).length;
      if (count) this.keep(txt(this, x + 48, y - 58, `x${count}`, 18, C.good, true));
      const z = this.keep(this.add.zone(x, y, 136, 146).setInteractive({ useHandCursor: true }));
      z.on('pointerup', () => {
        this.selected = id;
        this.redraw();
      });
    });

    // 상세 정보
    const d = UNITS[this.selected];
    const lv = save.levels[d.id];
    const unlocked = isUnlocked(save, d.id);
    this.keep(panel(this, W / 2, 1005, 660, 220));
    this.keep(txt(this, W / 2, 925, `${d.name}  [${d.role}]`, 28, C.white, true));
    const m = levelMul(lv);
    const stat = d.atk > 0
      ? `체력 ${Math.round(d.hp * m)}   공격 ${Math.round(d.atk * m)}   사거리 ${d.range}칸`
      : `체력 ${Math.round(d.hp * m)}   치유 ${Math.round(16 * m)}/초`;
    this.keep(txt(this, W / 2, 965, stat, 20, C.dim));
    this.keep(
      txt(this, W / 2, 1012, unlocked ? d.trait : `스테이지 ${d.unlockStage} 클리어 시 해금`, 20, C.accent)
        .setWordWrapWidth(600),
    );

    const add = this.keepBtn(button(this, 200, 1075, 260, 64, '가방에 넣기', () => {
      if (save.bag.length >= BAG_SIZE) return toast(this, '가방이 가득 찼어요', 900, C.bad);
      if (save.bag.filter((b) => b === d.id).length >= MAX_COPIES)
        return toast(this, `같은 캐릭터는 ${MAX_COPIES}개까지`, 900, C.bad);
      save.bag.push(d.id);
      persist();
      this.redraw();
    }, 0x3d6b4a, 24));
    add.setEnabled(unlocked);

    const cost = upgradeCost(lv);
    const up = this.keepBtn(button(this, 520, 1075, 260, 64, lv >= MAX_LEVEL ? '최대 레벨' : `강화 ${cost}G`, () => {
      if (save.gold < cost) return toast(this, '골드가 부족해요', 900, C.bad);
      save.gold -= cost;
      save.levels[d.id] = lv + 1;
      persist();
      this.redraw();
    }, 0x7a5a1a, 24));
    up.setEnabled(unlocked && lv < MAX_LEVEL && save.gold >= cost);

    this.keepBtn(button(this, W / 2, 1200, 300, 70, '완료', () => {
      if (save.bag.length !== BAG_SIZE) return toast(this, `가방 ${BAG_SIZE}칸을 모두 채워주세요`, 900, C.bad);
      this.scene.start('Menu');
    }, C.panelLight, 28));
  }
}
