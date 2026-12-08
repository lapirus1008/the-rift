import Phaser from 'phaser';
import { STAGES, CHAPTERS, STAGES_PER_CHAPTER, recommendedLevel } from '../data/stages';
import { load, persist, clearedStage, bagValid, bagLevel, claimMonthly, MISSIONS, ALL_DONE, dailyOf, claimMission, claimableMissions, missionDone } from '../core/save';
import { sfx, isMuted, setMuted } from '../core/sfx';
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

    // 일일 임무 (보상이 있으면 빨간 점)
    const ready = claimableMissions(save);
    button(this, 62, 262, 104, 56, '일일\n임무', () => this.showMissions(), 0x5a3a7a, 17);
    if (ready) {
      const dot = this.add.circle(106, 238, 13, C.bad).setStrokeStyle(3, 0x0d0916);
      txt(this, 106, 238, `${ready}`, 16, C.white, true);
      this.tweens.add({ targets: dot, scale: 1.25, yoyo: true, repeat: -1, duration: 450 });
    }

    // 효과음 켜기/끄기
    const snd = button(this, 664, 44, 96, 52, isMuted() ? '소리 끔' : '소리 켬', () => {
      setMuted(!isMuted());
      snd.setText(isMuted() ? '소리 끔' : '소리 켬');
      sfx.click();
    }, C.panelLight, 18);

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

  private showMissions() {
    const layer = this.add.container(0, 0).setDepth(3000);
    layer.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.7).setInteractive());
    layer.add(panel(this, W / 2, 625, 620, 710, C.panel, C.accent));
    layer.add(txt(this, W / 2, 345, '일일 임무', 38, C.white, true));
    layer.add(txt(this, W / 2, 390, '매일 자정에 초기화 · 보상은 보석', 18, C.dim));
    const s = load();
    const d = dailyOf(s);
    const rows = [...MISSIONS.map((m) => ({ id: m.id, name: m.name, goal: m.goal, gems: m.gems })), { ...ALL_DONE, goal: MISSIONS.length }];
    rows.forEach((m, i) => {
      const y = 460 + i * 112;
      const all = m.id === ALL_DONE.id;
      const prog = all ? MISSIONS.filter((x) => missionDone(s, x.id)).length : d.prog[m.id] ?? 0;
      const claimed = d.claimed.includes(m.id);
      const done = missionDone(s, m.id);
      layer.add(panel(this, W / 2, y, 560, 96, all ? 0x2a2410 : 0x1b1430, done && !claimed ? C.gold : C.line, 12));
      layer.add(txt(this, 100, y - 20, m.name, 22, all ? C.gold : C.white, true).setOrigin(0, 0.5));
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.6).fillRoundedRect(100, y + 10, 260, 16, 6);
      if (prog > 0) g.fillStyle(done ? C.good : C.accent, 1).fillRoundedRect(100, y + 10, Math.max(12, (260 * Math.min(prog, m.goal)) / m.goal), 16, 6);
      layer.add(g);
      layer.add(txt(this, 380, y + 18, `${Math.min(prog, m.goal)}/${m.goal}`, 18, C.dim).setOrigin(0, 0.5));
      const b = button(this, 560, y, 150, 64, claimed ? '받음' : `보석 ${m.gems}`, () => {
        const got = claimMission(load(), m.id);
        if (!got) return;
        sfx.coin();
        toast(this, `보석 +${got}`, 300, RARITY_COLOR.rare);
        layer.destroy();
        this.time.delayedCall(250, () => this.scene.restart());
      }, done && !claimed ? 0x3d6b4a : C.panelLight, 20);
      b.setEnabled(done && !claimed);
      layer.add(b.root);
    });
    layer.add(txt(this, W / 2, 880, '균열 낙뢰: 전투 중 적을 처치해 충전 → 버튼을 누르고 적을 탭', 16, C.dim));
    layer.add(button(this, W / 2, 930, 240, 64, '닫기', () => layer.destroy(), C.panelLight, 24).root);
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
