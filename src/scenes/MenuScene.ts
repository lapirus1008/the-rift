import Phaser from 'phaser';
import { STAGES } from '../data/stages';
import { load, clearedStage, bagValid } from '../core/save';
import { W, H, C, txt, button, panel, toast, starsText } from '../ui/theme';
import { texKey } from './BootScene';
import { RARITY_COLOR } from '../data/units';
import { SUMMON_COST_1 } from '../core/gacha';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const save = load();
    this.add.image(W / 2, H / 2, 'bg');

    const title = txt(this, W / 2, 190, 'RIFT STACK', 76, C.white, true);
    txt(this, W / 2, 262, '균열 스택', 32, C.accent, true);
    this.tweens.add({ targets: title, y: 182, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.inOut' });

    panel(this, W / 2, 335, 440, 56);
    txt(this, W / 2 - 100, 335, `골드 ${save.gold}`, 26, C.gold, true);
    txt(this, W / 2 + 100, 335, `보석 ${save.gems}`, 26, RARITY_COLOR.rare, true);

    // 현재 가방 미리보기
    panel(this, W / 2, 445, 640, 130);
    txt(this, W / 2, 400, '내 가방', 22, C.dim);
    save.bag.forEach((id, i) => {
      this.add.image(W / 2 - 280 + i * 80, 460, texKey(id)).setDisplaySize(68, 68);
    });

    const cleared = clearedStage(save);
    STAGES.forEach((st, i) => {
      const y = 600 + i * 104;
      const locked = st.id > cleared + 1;
      const stars = save.stars[st.id] ?? 0;
      const label = locked ? `${st.id}. ${st.name}  - 잠김` : `${st.id}. ${st.name}   ${starsText(stars)}`;
      const b = button(this, W / 2, y, 560, 84, label, () => {
        if (!bagValid(save)) return toast(this, '가방 8칸을 먼저 채우세요', 400, C.bad);
        this.scene.start('Battle', { stageId: st.id });
      }, st.id === 5 ? 0x5a2a5a : C.panelLight, 26);
      b.setEnabled(!locked);
    });

    button(this, W / 2 - 150, 1160, 270, 96, '가방 편성', () => this.scene.start('BagEdit'), 0x3d6b4a, 30);

    // 소환 버튼: 전설 용사가 버튼 위에서 반짝이며 유혹
    const sx = W / 2 + 150;
    const glow = this.add.image(sx, 1160, 'orb').setTint(RARITY_COLOR.legend).setScale(9, 4.5).setAlpha(0.5);
    this.tweens.add({ targets: glow, alpha: 0.15, yoyo: true, repeat: -1, duration: 800 });
    button(this, sx, 1160, 270, 96, '용사 소환', () => this.scene.start('Summon'), 0x7a4a1a, 30);
    const peek = this.add.image(sx + 112, 1100, texKey('dragon')).setDisplaySize(72, 72);
    this.tweens.add({ targets: peek, y: 1092, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    if (save.gems >= SUMMON_COST_1) {
      const badge = txt(this, sx - 112, 1110, '소환 가능!', 18, C.good, true);
      this.tweens.add({ targets: badge, scale: 1.15, yoyo: true, repeat: -1, duration: 500 });
    }
  }
}
