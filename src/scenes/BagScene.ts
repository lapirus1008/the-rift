import Phaser from 'phaser';
import { UNITS, UNIT_IDS, levelMul, awakenMul, upgradeCost, MAX_LEVEL, RARITY_COLOR, RARITY_NAME, UnitRole } from '../data/units';
import { load, persist, isUnlocked, awakenOf, awakenState, canLevel, maxCopies, BAG_SIZE, BAG_PRESETS, bagAdd, bagRemoveAt, switchBag, upgradeTo } from '../core/save';
import { bagPower, unitPower, suggestBag } from '../core/power';
import { sfx } from '../core/sfx';
import { W, H, C, txt, button, panel, toast, topBar, TopBar, fit, popup } from '../ui/theme';
import { openSettings } from '../ui/settings';
import { texKey } from './BootScene';

const SORTS = ['기본순', '강한순', '등급순'] as const;
const ROLES: ('전체' | UnitRole)[] = ['전체', '탱커', '근접', '원거리', '마법', '지원'];
const RANK = { common: 0, rare: 1, epic: 2, legend: 3 };
const slotXY = (i: number) => ({ x: 96 + (i % 4) * 176, y: 262 + Math.floor(i / 4) * 122 });
const LIST_Y = 610;

/**
 * 가방 편성
 *  - 아래 용사를 누르면 바로 들어가고, 가방 칸을 누르면 바로 빠진다
 *  - 끌어서 원하는 칸에 놓으면 그 자리와 교체, 가방 밖으로 끌면 빼기
 *  - 길게 누르거나 [i] 를 누르면 상세·강화
 */
export class BagScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bar!: TopBar;
  private role: (typeof ROLES)[number] = '전체';
  private sort = 0;
  /** 지금 누르고 있는 것 (끌기·길게 누르기 판정) */
  private press?: { id: string; slot: number; x: number; y: number; img?: Phaser.GameObjects.Image; timer: Phaser.Time.TimerEvent };

  constructor() {
    super('BagEdit');
  }

  create() {
    this.dyn = [];
    this.press = undefined;
    this.add.image(W / 2, H / 2, 'bg');
    const save = load();
    this.bar = topBar(this, save.gold, save.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, W / 2, 1188, '누르면 넣기·빼기 · 끌어서 교체 · 길게 눌러 정보', 18, C.dim);
    button(this, 104, 1236, 172, 68, '추천 팀', () => {
      const s = load();
      s.bag = suggestBag(s);
      persist();
      toast(this, '강한 용사로 균형 있게 채웠어요', 560, C.good);
      this.redraw();
    }, 0x4a72c0, 22);
    button(this, 258, 1236, 120, 68, '비우기', () => {
      load().bag = [];
      persist();
      this.redraw();
    }, 0xb04848, 22);
    button(this, 413, 1236, 174, 68, '용사 강화', () => this.leave('Upgrade'), 0xd09a2a, 22);
    button(this, 606, 1236, 192, 68, '완료', () => this.leave(), 0x3f9560, 28);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.redraw();
  }

  /** 완료·뒤로가기. 8칸이 차지 않았으면 나가지 않는다 */
  leave(to = 'Menu') {
    if (load().bag.length !== BAG_SIZE) return toast(this, `팀 ${BAG_SIZE}명을 모두 채워 주세요`, 560, C.bad);
    this.scene.start(to);
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private redraw() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const save = load();
    this.bar.refresh(save.gold, save.gems);

    // ── 프리셋 + 전투력 ──
    for (let i = 0; i < BAG_PRESETS; i++) {
      const on = i === save.bagIdx;
      this.keep(button(this, 76 + i * 108, 120, 100, 60, `팀${i + 1}`, () => (switchBag(load(), i), this.redraw()), on ? 0xb98a2a : C.panelLight, 20).root);
    }
    this.keep(txt(this, W - 24, 104, `전투력 ${bagPower(save).toLocaleString()}`, 24, C.gold, true).setOrigin(1, 0.5));
    this.keep(txt(this, W - 24, 140, `${save.bag.length}/${BAG_SIZE}칸`, 20, save.bag.length === BAG_SIZE ? C.good : C.bad, true).setOrigin(1, 0.5));

    // ── 팀 8명 ──
    this.keep(panel(this, W / 2, 323, 700, 262, 0x1a1230, C.gold));
    for (let i = 0; i < BAG_SIZE; i++) {
      const { x, y } = slotXY(i);
      const id = save.bag[i];
      this.keep(panel(this, x, y, 164, 112, id ? 0x32265a : 0x1a2338, id ? RARITY_COLOR[UNITS[id].rarity] : C.line, 12));
      if (!id) {
        this.keep(txt(this, x, y, '+', 38, C.dim));
        continue;
      }
      this.keep(this.add.image(x - 34, y - 6, texKey(id)).setDisplaySize(82, 82));
      this.keep(fit(txt(this, x + 40, y - 18, UNITS[id].name, 17, C.white, true), 78));
      // 초록 ▲ = 지금 강화하거나 각성할 수 있음
      const can = canLevel(save, id) || awakenState(save, id).ready;
      this.keep(fit(txt(this, x + 40, y + 14, `Lv.${save.levels[id]}${can ? ' ▲' : ''}`, 16, can ? C.good : C.gold, can), 78));
      this.hit(x, y, 164, 112, id, i);
    }

    // ── 역할 거르기 / 정렬 ──
    ROLES.forEach((r, i) => {
      const b = button(this, 58 + i * 94, 494, 88, 54, r, () => ((this.role = r), this.redraw()), this.role === r ? 0xb98a2a : C.panelLight, 18);
      this.keep(b.root);
    });
    this.keep(button(this, 646, 494, 124, 54, SORTS[this.sort], () => ((this.sort = (this.sort + 1) % SORTS.length), this.redraw()), 0x4a72c0, 18).root);

    // ── 용사 목록 (4열) ──
    let ids = UNIT_IDS.filter((id) => this.role === '전체' || UNITS[id].role === this.role);
    if (this.sort === 1) ids = [...ids].sort((a, b) => Number(isUnlocked(save, b)) - Number(isUnlocked(save, a)) || unitPower(save, b) - unitPower(save, a));
    if (this.sort === 2) ids = [...ids].sort((a, b) => RANK[UNITS[b].rarity] - RANK[UNITS[a].rarity]);
    ids.forEach((id, i) => {
      const x = 96 + (i % 4) * 176;
      const y = LIST_Y + Math.floor(i / 4) * 144;
      const d = UNITS[id];
      const own = isUnlocked(save, id);
      const n = save.bag.filter((b) => b === id).length;
      const full = n >= maxCopies(id);
      this.keep(panel(this, x, y, 166, 134, n ? 0x3c4c74 : C.panel, own ? RARITY_COLOR[d.rarity] : C.line, 12));
      const img = this.keep(this.add.image(x - 30, y - 30, texKey(id)).setDisplaySize(70, 70));
      if (!own) img.setTint(0x35415f);
      this.keep(fit(txt(this, x, y + 19, d.name, 17, own ? C.white : C.dim, true), 152));
      const aw = awakenOf(save, id);
      const sub = !own ? (d.rarity === 'common' ? `${d.unlockStage}단계 해금` : '소환 필요') : `Lv.${save.levels[id]}${aw ? ` 각성${aw}` : ''}`;
      this.keep(txt(this, x, y + 48, sub, 15, own ? C.gold : C.dim));
      if (own) this.keep(txt(this, x + 44, y - 12, `${n}/${maxCopies(id)}`, 20, full ? C.good : n ? C.white : C.dim, true));
      this.hit(x, y, 166, 134, id, -1);
      this.keep(button(this, x + 60, y - 46, 40, 38, 'i', () => this.detail(id), 0x4a72c0, 16).root);
    });
  }

  /** 누르기·끌기·길게 누르기를 받는 자리. slot = 가방 칸 번호, 목록이면 -1 */
  private hit(x: number, y: number, w: number, h: number, id: string, slot: number) {
    const z = this.keep(this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }));
    z.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.press?.timer.remove();
      const timer = this.time.delayedCall(450, () => {
        if (!this.press || this.press.img) return;
        this.press = undefined;
        this.detail(id);
      });
      this.press = { id, slot, x: p.worldX, y: p.worldY, timer };
    });
  }

  private onMove(p: Phaser.Input.Pointer) {
    const d = this.press;
    if (!d) return;
    if (!d.img) {
      if (Math.hypot(p.worldX - d.x, p.worldY - d.y) < 22 || !isUnlocked(load(), d.id)) return;
      d.timer.remove();
      d.img = this.add.image(p.worldX, p.worldY, texKey(d.id)).setDisplaySize(110, 110).setAlpha(0.9).setDepth(2000);
    }
    d.img.setPosition(p.worldX, p.worldY - 20);
  }

  private onUp(p: Phaser.Input.Pointer) {
    const d = this.press;
    if (!d) return;
    this.press = undefined;
    d.timer.remove();
    d.img?.destroy();
    const save = load();
    if (!d.img) {
      // 짧게 누름: 넣기 / 빼기
      if (d.slot >= 0) {
        bagRemoveAt(save, d.slot);
        sfx.click();
        return this.redraw();
      }
      return this.add1(d.id);
    }
    // 끌어다 놓음
    const over = Array.from({ length: BAG_SIZE }, (_, i) => i).find((i) => Math.abs(p.worldX - slotXY(i).x) < 86 && Math.abs(p.worldY - slotXY(i).y) < 60);
    if (d.slot >= 0) {
      if (over === undefined) bagRemoveAt(save, d.slot); // 가방 밖 = 빼기
      else if (over < save.bag.length && over !== d.slot) {
        [save.bag[d.slot], save.bag[over]] = [save.bag[over], save.bag[d.slot]];
        persist();
      }
      sfx.click();
      return this.redraw();
    }
    if (over !== undefined) this.add1(d.id, over < save.bag.length ? over : undefined);
  }

  /** 용사 1명 넣기. 안 되면 이유와 방법을 알려 준다 */
  private add1(id: string, at?: number) {
    const save = load();
    const d = UNITS[id];
    const err = bagAdd(save, id, at);
    if (err === 'locked') return this.detail(id);
    if (err === 'copies') return toast(this, `${RARITY_NAME[d.rarity]} 용사는 ${maxCopies(id)}명까지예요`, 560, C.bad);
    if (err === 'full') return toast(this, '가득 찼어요. 뺄 칸을 누르거나 끌어서 교체하세요', 560, C.gold);
    sfx.drop();
    this.redraw();
    const { x, y } = slotXY(at ?? save.bag.length - 1);
    const f = this.add.image(x, y, 'orb').setTint(C.gold).setScale(4).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: f, scale: 9, alpha: 0, duration: 260, onComplete: () => f.destroy() });
  }

  /** 상세 창: 능력치 · 특성 · 강화 */
  private detail(id: string) {
    const save = load();
    const d = UNITS[id];
    const own = isUnlocked(save, id);
    const lv = save.levels[id];
    const { layer, top, bottom, close } = popup(this, d.name, 700, undefined, RARITY_COLOR[d.rarity]);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (layer.add(o), o);
    add(this.add.image(W / 2, top + 180, 'orb').setTint(RARITY_COLOR[d.rarity]).setScale(10).setAlpha(0.35));
    const img = add(this.add.image(W / 2, top + 176, texKey(id)).setDisplaySize(170, 170));
    if (!own) img.setTint(0x35415f);
    add(txt(this, W / 2, top + 290, `${d.role} · ${RARITY_NAME[d.rarity]}`, 20, d.rarity === 'common' ? C.dim : RARITY_COLOR[d.rarity], true));
    const mul = (l: number) => levelMul(l) * awakenMul(awakenOf(save, id));
    const row = (y: number, label: string, base: number) => {
      add(txt(this, 190, y, label, 20, C.dim));
      const up = own && lv < MAX_LEVEL ? `  →  ${Math.round(base * mul(lv + 1))}` : '';
      add(txt(this, 420, y, `${Math.round(base * mul(lv))}${up}`, 24, C.white, true));
    };
    row(top + 340, '체력', d.hp);
    row(top + 380, d.atk ? '공격' : '치유', d.atk || 16);
    add(txt(this, W / 2, top + 420, `사거리 ${d.range >= 99 ? '전체' : `${d.range}칸`} · 붙잡기 ${d.block}명 · 전투력 ${unitPower(save, id)}`, 18, C.dim));
    add(txt(this, W / 2, top + 482, d.trait, 20, C.accent).setWordWrapWidth(590));
    if (!own) {
      if (d.rarity === 'common') add(txt(this, W / 2, bottom - 80, `스테이지 ${d.unlockStage}을 클리어하면 얻어요`, 22, C.gold, true));
      else add(button(this, W / 2, bottom - 80, 320, 84, '소환하러 가기', () => this.scene.start('Summon'), 0xc97a2a, 26).root);
      return;
    }
    const cost = upgradeCost(lv);
    const a = awakenState(save, id);
    add(fit(txt(this, W / 2, bottom - 158, `${lv >= MAX_LEVEL ? `Lv.${lv} 최대` : `Lv.${lv} → Lv.${lv + 1}`} · 각성 ${a.aw} ${a.need ? `(카드 ${a.have}/${a.need})` : '최대'}`, 24, a.ready ? C.good : C.gold, true), 620));
    const put = add(button(this, W / 2 - 180, bottom - 80, 230, 84, '팀에 넣기', () => (close(), this.add1(id)), 0x3f9560, 24).root);
    put.setName('put');
    const up = button(this, W / 2 + 120, bottom - 80, 340, 104, lv >= MAX_LEVEL ? '최대 레벨' : `▲ 강화  ${cost.toLocaleString()}G`, () => {
      const s = load();
      if (!upgradeTo(s, id, lv + 1)) return toast(this, '골드가 부족해요', 700, C.bad);
      sfx.merge(2);
      layer.destroy();
      this.redraw();
      this.detail(id);
    }, 0xd09a2a, 28);
    up.setEnabled(lv < MAX_LEVEL && save.gold >= cost);
    add(up.root);
  }
}
