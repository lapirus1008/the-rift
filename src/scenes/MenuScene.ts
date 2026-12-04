import Phaser from 'phaser';
import { STAGES, CHAPTERS, STAGES_PER_CHAPTER, recommendedLevel } from '../data/stages';
import { load, persist, clearedStage, bagValid, bagLevel, claimMonthly } from '../core/save';
import { adsAvailable, adsLeft, showRewarded, AD_GEMS } from '../core/ads';
import { W, H, C, txt, button, panel, toast, starsText } from '../ui/theme';
import { texKey } from './BootScene';
import { RARITY_COLOR } from '../data/units';
import { SUMMON_COST_1 } from '../core/gacha';

export class MenuScene extends Phaser.Scene {
  private chapter = -1;
  private dyn: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Menu');
  }

  create() {
    const save = load();
    this.add.image(W / 2, H / 2, 'bg');

    const title = txt(this, W / 2, 150, 'RIFT STACK', 64, C.white, true);
    txt(this, W / 2, 208, '균열 스택', 26, C.accent, true);
    this.tweens.add({ targets: title, y: 144, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.inOut' });

    const got = claimMonthly(save);
    if (got) this.time.delayedCall(300, () => toast(this, `월정액 보석 +${got}`, 600, RARITY_COLOR.rare));

    panel(this, W / 2, 262, 460, 50);
    txt(this, W / 2 - 110, 262, `골드 ${save.gold.toLocaleString()}`, 22, C.gold, true);
    txt(this, W / 2 + 110, 262, `보석 ${save.gems.toLocaleString()}`, 22, RARITY_COLOR.rare, true);

    // 보상형 광고: 하루 몇 번 무료 보석
    if (adsAvailable()) {
      const left = adsLeft('gems');
      let busy = false;
      const b = button(this, 658, 262, 104, 56, left ? `광고 보석\n+${AD_GEMS} (${left})` : '내일\n다시', async () => {
        if (busy) return;
        busy = true;
        const r = await showRewarded('gems');
        busy = false;
        if (!r.ok) return toast(this, r.reason ?? '광고 오류', 640, C.bad);
        const s = load();
        s.gems += AD_GEMS;
        persist();
        toast(this, `보석 +${AD_GEMS}`, 640, RARITY_COLOR.rare);
        this.time.delayedCall(500, () => this.scene.restart());
      }, 0x3d6b4a, 15);
      b.setEnabled(left > 0);
    }

    // 가방 미리보기 + 평균 레벨
    panel(this, W / 2, 352, 660, 104);
    save.bag.forEach((id, i) => this.add.image(W / 2 - 280 + i * 80, 344, texKey(id)).setDisplaySize(60, 60));
    txt(this, W / 2, 392, `가방 평균 Lv.${bagLevel(save)}`, 18, C.dim);

    const cleared = clearedStage(save);
    if (this.chapter < 0) this.chapter = Math.min(CHAPTERS.length - 1, Math.floor(cleared / STAGES_PER_CHAPTER));
    this.drawChapter();

    // 하단 메뉴
    button(this, 125, 1185, 210, 92, '가방 편성', () => this.scene.start('BagEdit'), 0x3d6b4a, 26);
    const glow = this.add.image(W / 2, 1185, 'orb').setTint(RARITY_COLOR.legend).setScale(7, 4.5).setAlpha(0.5);
    this.tweens.add({ targets: glow, alpha: 0.15, yoyo: true, repeat: -1, duration: 800 });
    button(this, W / 2, 1185, 210, 92, '용사 소환', () => this.scene.start('Summon'), 0x7a4a1a, 26);
    const peek = this.add.image(W / 2 + 84, 1128, texKey('dragon')).setDisplaySize(64, 64);
    this.tweens.add({ targets: peek, y: 1120, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    if (save.gems >= SUMMON_COST_1) {
      const badge = txt(this, W / 2 - 60, 1136, '소환 가능!', 16, C.good, true);
      this.tweens.add({ targets: badge, scale: 1.15, yoyo: true, repeat: -1, duration: 500 });
    }
    button(this, W - 125, 1185, 210, 92, '상점', () => this.scene.start('Shop'), 0x3a4a8a, 26);
  }

  private drawChapter() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.dyn.push(o), o);
    const save = load();
    const cleared = clearedStage(save);
    const myLv = bagLevel(save);
    const ch = this.chapter;

    keep(txt(this, W / 2, 452, `챕터 ${ch + 1}. ${CHAPTERS[ch].name}`, 28, C.white, true));
    const prev = button(this, 70, 452, 80, 60, '<', () => ((this.chapter = ch - 1), this.drawChapter()), C.panelLight, 28);
    const next = button(this, W - 70, 452, 80, 60, '>', () => ((this.chapter = ch + 1), this.drawChapter()), C.panelLight, 28);
    prev.setEnabled(ch > 0);
    next.setEnabled(ch < CHAPTERS.length - 1 && cleared >= (ch + 1) * STAGES_PER_CHAPTER);
    keep(prev.root);
    keep(next.root);

    for (let i = 0; i < STAGES_PER_CHAPTER; i++) {
      const st = STAGES[ch * STAGES_PER_CHAPTER + i];
      const x = i % 2 === 0 ? W / 2 - 165 : W / 2 + 165;
      const y = 540 + Math.floor(i / 2) * 106;
      const locked = st.id > cleared + 1;
      const stars = save.stars[st.id] ?? 0;
      const rec = recommendedLevel(st);
      const fill = st.boss ? 0x5a2a5a : st.id === cleared + 1 ? 0x4a3a78 : C.panelLight;
      const b = button(this, x, y, 310, 92, '', () => {
        if (!bagValid(save)) return toast(this, '가방 8칸을 먼저 채우세요', 600, C.bad);
        this.scene.start('Battle', { stageId: st.id });
      }, fill, 22);
      b.label.setText(`${st.id}${st.boss ? ' BOSS' : ''}`).setY(-16);
      b.setEnabled(!locked);
      keep(b.root);
      if (!locked) {
        keep(txt(this, x + 90, y - 16, starsText(stars), 20, C.gold, true));
        // 권장 레벨: 내 가방이 모자라면 빨간색 → 강화/상점으로 유도
        keep(txt(this, x, y + 20, `권장 Lv.${rec}`, 18, myLv >= rec ? C.good : C.bad, true));
      } else keep(txt(this, x, y + 20, '잠김', 18, C.dim));
    }
  }
}
