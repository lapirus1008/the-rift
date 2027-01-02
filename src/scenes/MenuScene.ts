import Phaser from 'phaser';
import { STAGES, CHAPTERS, STAGES_PER_CHAPTER, ENDLESS_UNLOCK } from '../data/stages';
import { load, persist, clearedStage, claimMonthly, MISSIONS, ALL_DONE, dailyOf, claimMission, claimableMissions, missionDone, summonDaily, replaceSave, claimables, upgradable, raidLeft } from '../core/save';
import { RAID_UNLOCK } from '../data/raid';
import { bagPower } from '../core/power';
import { myHero, publish } from '../core/friends';
import { sfx, setMusicMode } from '../core/sfx';
import { openSettings } from '../ui/settings';
import { openStageInfo } from '../ui/stageInfo';
import { openSkills } from '../ui/skillPicker';
import { openProfile } from '../ui/profile';
import { cloudAvailable, cloudState, cloudLoad, progressOf } from '../core/cloud';
import { adsAvailable, adsLeft, showRewarded, AD_GEMS } from '../core/ads';
import { W, H, C, txt, button, panel, toast, starsText, topBar, drawBar, popup, fit } from '../ui/theme';
import { texKey, ensureBg } from './BootScene';
import { RARITY_COLOR } from '../data/units';
import { SUMMON_COST_1 } from '../core/gacha';
import { NEWS, NEWS_ID } from '../data/news';

/** 지도 위 스테이지 자리 (아래에서 위로 굽이치는 길) */
const NODE = [
  [130, 905], [285, 940], [445, 915], [600, 860], [500, 765],
  [340, 745], [175, 700], [150, 590], [310, 545], [520, 575],
];
const MAP_TOP = 420;
const MAP_BOTTOM = 990;

export class MenuScene extends Phaser.Scene {
  private chapter = -1;
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bgImg!: Phaser.GameObjects.Image;

  constructor() {
    super('Menu');
  }

  init(data?: { chapter?: number }) {
    this.chapter = data?.chapter ?? -1;
    this.dyn = [];
  }

  /** 앱을 새로 설치한 기기: 로그인돼 있고 클라우드에 진행이 있으면 한 번 불러오기를 제안 */
  private static restoreChecked = false;
  private async offerRestore() {
    if (MenuScene.restoreChecked || !cloudAvailable()) return;
    MenuScene.restoreChecked = true;
    if (progressOf(load()) > 0) return;
    const st = await cloudState();
    if (!st.signedIn) return;
    const r = await cloudLoad();
    if (!r.data || progressOf(r.data) === 0 || !this.scene.isActive()) return;
    if (!window.confirm(`Google Play 게임즈에 저장된 진행이 있어요 (스테이지 ${progressOf(r.data)}개 클리어)\n불러올까요?`)) return;
    replaceSave(r.data);
    this.scene.restart();
    toast(this, '불러왔어요', 640, C.good);
  }

  create() {
    void this.offerRestore();
    const save = load();
    void publish(save);
    this.bgImg = this.add.image(W / 2, H / 2, 'bg');

    setMusicMode('menu');
    topBar(this, save.gold, save.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));

    const got = claimMonthly(save);
    if (got) this.time.delayedCall(300, () => toast(this, `월정액 보석 +${got}`, 600, RARITY_COLOR.rare));

    // ── 내 정보 (누르면 내 현황) ──
    panel(this, W / 2, 140, 684, 108, 0x2e3b5a, C.gold);
    const hero = this.add.image(82, 138, texKey(myHero(save))).setDisplaySize(84, 84);
    this.tweens.add({ targets: hero, scaleY: hero.scaleY * 1.04, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    fit(txt(this, 144, 116, save.name || '이름 없는 용사', 24, C.white, true).setOrigin(0, 0.5), 250);
    txt(this, 144, 160, `전투력 ${bagPower(save).toLocaleString()}`, 22, C.gold, true).setOrigin(0, 0.5);
    const stars = Object.values(save.stars).reduce((a, b) => a + b, 0);
    txt(this, 560, 116, `★ ${stars}/${STAGES.length * 3}`, 22, C.gold).setOrigin(1, 0.5);
    txt(this, 560, 160, `무한 ${save.endlessBest}웨이브`, 19, C.dim).setOrigin(1, 0.5);
    button(this, 632, 140, 104, 72, '현황', () => openProfile(this, () => this.scene.restart({ chapter: this.chapter })), 0x5c6fb0, 22);

    // ── 바로가기 한 줄 ──
    const daily = claimableMissions(save);
    const rec = claimables(save).length;
    const quick: [string, () => void, number, number][] = [
      ['일일 임무', () => this.showMissions(), 0x5c6fb0, daily],
      ['스킬', () => openSkills(this), 0x5c6fb0, 0],
      ['기록실', () => this.scene.start('Records'), 0x5c6fb0, rec],
      ['친구', () => this.scene.start('Friends'), 0x4a72c0, 0],
      ['길드', () => this.scene.start('Guild'), 0xc04a5a, 0],
    ];
    if (adsAvailable()) quick.push([adsLeft('gems') ? `광고 보석 +${AD_GEMS}` : '광고 내일', () => void this.adGems(), 0x3f9560, 0]);
    const qw = (684 - (quick.length - 1) * 12) / quick.length;
    quick.forEach(([label, fn, color, n], i) => {
      const x = 18 + qw / 2 + i * (qw + 12);
      const b = button(this, x, 240, qw, 62, label, fn, color, 20);
      fit(b.label, qw - 16);
      if (n) this.dot(x + qw / 2 - 12, 214, n);
    });

    // ── 챕터 지도 ──
    if (this.chapter < 0) this.chapter = Math.min(CHAPTERS.length - 1, Math.floor(clearedStage(save) / STAGES_PER_CHAPTER));
    this.drawChapter();

    // ── 이어서 도전 / 무한 균열 / 길드 레이드 ──
    const cleared = clearedStage(save);
    const next = STAGES[Math.min(cleared, STAGES.length - 1)];
    const go = button(this, 180, 1062, 324, 92, cleared >= STAGES.length ? '다시 도전' : `이어서 도전  ${next.id}`, () => openStageInfo(this, next), 0xe0952f, 30);
    this.tweens.add({ targets: go.root, scale: 1.025, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut' });
    const open = cleared >= ENDLESS_UNLOCK;
    button(this, 438, 1062, 168, 92, open ? '무한 균열' : `무한 균열\n${ENDLESS_UNLOCK}단계 해금`, () => {
      if (!open) return toast(this, `스테이지 ${ENDLESS_UNLOCK}을 클리어하면 열려요`, 960, C.gold);
      openStageInfo(this, null);
    }, open ? 0xb98a2a : 0x474f63, open ? 24 : 19);
    const raidOpen = cleared >= RAID_UNLOCK;
    const rb = button(this, 618, 1062, 168, 92, raidOpen ? '길드 레이드' : `길드 레이드\n${RAID_UNLOCK}단계 해금`, () => {
      if (!raidOpen) return toast(this, `스테이지 ${RAID_UNLOCK}을 클리어하면 열려요`, 960, C.gold);
      this.scene.start('Guild');
    }, raidOpen ? 0xc04a5a : 0x474f63, raidOpen ? 24 : 19);
    fit(rb.label, 140);
    if (raidOpen && raidLeft(save)) this.dot(686, 1022, raidLeft(save));

    // ── 하단 메뉴 ──
    button(this, 98, 1190, 160, 92, '팀 짜기', () => this.scene.start('BagEdit'), 0x3f9560, 24);
    const ups = upgradable(save);
    button(this, 273, 1190, 166, 92, '용사 강화', () => this.scene.start('Upgrade'), 0xd09a2a, 24);
    if (ups) this.dot(344, 1150, '▲');
    const glow = this.add.image(448, 1190, 'orb').setTint(RARITY_COLOR.legend).setScale(5.6, 4.5).setAlpha(0.5);
    this.tweens.add({ targets: glow, alpha: 0.15, yoyo: true, repeat: -1, duration: 800 });
    button(this, 448, 1190, 166, 92, '용사 소환', () => this.scene.start('Summon'), 0xc97a2a, 24);
    const freeLeft = summonDaily(save).free;
    if (freeLeft > 0 || save.gems >= SUMMON_COST_1) this.dot(516, 1150, freeLeft > 0 ? '무료' : '!');
    button(this, 622, 1190, 160, 92, '상점', () => this.scene.start('Shop'), 0x4a72c0, 24);
    this.showNews();
  }

  /** 업데이트로 바뀐 점을 한 번만 알린다 (아직 진행이 없는 사람에게는 안 보여 준다) */
  private showNews() {
    const s = load();
    if (s.news >= NEWS_ID) return;
    s.news = NEWS_ID;
    persist();
    if (!clearedStage(s)) return;
    const { layer, top, bottom, close } = popup(this, NEWS.title, 560, undefined, C.gold);
    NEWS.lines.forEach((l, i) => layer.add(fit(txt(this, 62, top + 130 + i * 58, `· ${l}`, 20).setOrigin(0, 0.5), 600)));
    layer.add(button(this, W / 2, bottom - 62, 260, 76, '확인', close, 0x3f9560, 26).root);
  }

  /** 빨간 알림 점 */
  private dot(x: number, y: number, n: number | string) {
    const t = txt(this, 0, 0, `${n}`, 15, C.white, true);
    const c = this.add.container(x, y, [this.add.rectangle(0, 0, Math.max(34, t.width + 14), 32, C.bad).setStrokeStyle(3, 0x141b2c), t]).setDepth(20);
    this.tweens.add({ targets: c, scale: 1.12, yoyo: true, repeat: -1, duration: 450 });
  }

  /** 보상형 광고: 하루 몇 번 무료 보석 */
  private adBusy = false;
  private async adGems() {
    if (!adsLeft('gems')) return toast(this, '오늘은 모두 봤어요. 내일 다시 만나요', 640, C.dim);
    if (this.adBusy) return;
    this.adBusy = true;
    const r = await showRewarded('gems');
    this.adBusy = false;
    if (!r.ok) return toast(this, r.reason ?? '광고 오류', 640, C.bad);
    const s = load();
    s.gems += AD_GEMS;
    persist();
    sfx.coin();
    toast(this, `보석 +${AD_GEMS}`, 640, RARITY_COLOR.rare);
    this.time.delayedCall(500, () => this.scene.restart({ chapter: this.chapter }));
  }

  private showMissions() {
    // 받아도 창은 그대로 둔다. 로비 숫자(보석·알림 점)는 창을 닫을 때 한 번에 맞춘다
    let got = 0;
    const { layer, top, bottom, close } = popup(this, '일일 임무', 760, () => got && this.scene.restart({ chapter: this.chapter }));
    layer.add(txt(this, W / 2, top + 96, '매일 자정에 초기화 · 보상은 보석', 18, C.dim));
    const body = this.add.container(0, 0);
    layer.add(body);
    const claim = (ids: string[]) => {
      let sum = 0;
      for (const id of ids) sum += claimMission(load(), id);
      if (!sum) return;
      got += sum;
      sfx.coin();
      toast(this, `보석 +${sum}`, 300, RARITY_COLOR.rare);
      draw();
    };
    const rows = [...MISSIONS.map((m) => ({ id: m.id, name: m.name, goal: m.goal, gems: m.gems })), { ...ALL_DONE, goal: MISSIONS.length }];
    const draw = () => {
      body.removeAll(true);
      const s = load();
      const d = dailyOf(s);
      rows.forEach((m, i) => {
        const y = top + 172 + i * 112;
        const all = m.id === ALL_DONE.id;
        const prog = all ? MISSIONS.filter((x) => missionDone(s, x.id)).length : d.prog[m.id] ?? 0;
        const claimed = d.claimed.includes(m.id);
        const done = missionDone(s, m.id);
        body.add(panel(this, W / 2, y, 600, 98, all ? 0x2a2410 : 0x26314c, done && !claimed ? C.gold : C.line, 12));
        body.add(txt(this, 82, y - 20, m.name, 22, all ? C.gold : C.white, true).setOrigin(0, 0.5));
        const g = this.add.graphics();
        drawBar(g, 82, y + 14, 260, 16, Math.min(prog, m.goal) / m.goal, done ? C.good : C.accent);
        body.add(g);
        body.add(txt(this, 360, y + 22, `${Math.min(prog, m.goal)}/${m.goal}`, 18, C.dim).setOrigin(0, 0.5));
        const b = button(this, 570, y, 150, 64, claimed ? '받음' : `보석 ${m.gems}`, () => claim([m.id]), done && !claimed ? 0x3f9560 : C.panelLight, 20);
        b.setEnabled(done && !claimed);
        body.add(b.root);
      });
      const n = claimableMissions(s);
      const all = button(this, W / 2 - 110, bottom - 66, 340, 76, n ? `모두 받기 (${n})` : '받을 보상이 없어요', () => claim(rows.map((m) => m.id)), 0x3f9560, 24);
      all.setEnabled(n > 0);
      body.add(all.root);
    };
    draw();
    layer.add(txt(this, W / 2, bottom - 128, '스킬은 전투 중 적을 처치하면 충전돼요', 17, C.dim));
    layer.add(button(this, W / 2 + 190, bottom - 66, 200, 76, '닫기', close, C.panelLight, 24).root);
  }

  // ── 챕터 지도 ───────────────────────────────────────────
  private drawChapter() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => (this.dyn.push(o), o);
    const save = load();
    const cleared = clearedStage(save);
    const ch = this.chapter;
    this.bgImg.setTexture(ensureBg(this, `ch${ch + 1}`));

    // 챕터 이름 + 이동
    keep(panel(this, W / 2, 344, 684, 84, 0x26314c, C.line));
    keep(txt(this, W / 2, 330, `챕터 ${ch + 1}. ${CHAPTERS[ch].name}`, 27, C.white, true));
    const chStars = STAGES.slice(ch * STAGES_PER_CHAPTER, (ch + 1) * STAGES_PER_CHAPTER).reduce((a, st) => a + (save.stars[st.id] ?? 0), 0);
    keep(txt(this, W / 2, 366, `★ ${chStars}/${STAGES_PER_CHAPTER * 3}`, 18, C.gold));
    const move = (d: number) => () => ((this.chapter = ch + d), this.drawChapter());
    const prev = button(this, 66, 344, 76, 64, '<', move(-1), C.panelLight, 28);
    const next = button(this, W - 66, 344, 76, 64, '>', move(1), C.panelLight, 28);
    prev.setEnabled(ch > 0);
    next.setEnabled(ch < CHAPTERS.length - 1);
    keep(prev.root);
    keep(next.root);

    // 길: 지나온 길은 금빛, 갈 길은 어두운 점선
    const g = keep(this.add.graphics());
    g.fillStyle(0x000000, 0.28).fillRoundedRect(18, MAP_TOP, W - 36, MAP_BOTTOM - MAP_TOP, 18);
    for (let i = 0; i < NODE.length - 1; i++) {
      const [x0, y0] = NODE[i];
      const [x1, y1] = NODE[i + 1];
      const open = ch * STAGES_PER_CHAPTER + i + 1 <= cleared;
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 16);
      for (let k = 1; k < n; k++) {
        const x = x0 + ((x1 - x0) * k) / n;
        const y = y0 + ((y1 - y0) * k) / n + Math.sin((k / n) * Math.PI) * 8;
        g.fillStyle(0x141b2c, 0.9).fillRect(x - 6, y - 5, 12, 12);
        g.fillStyle(open ? C.gold : 0x5a5470, 1).fillRect(x - 4, y - 4, 8, 8);
      }
    }
    NODE.forEach(([x, y], i) => {
      const st = STAGES[ch * STAGES_PER_CHAPTER + i];
      const locked = st.id > cleared + 1;
      const cur = st.id === cleared + 1;
      const stars = save.stars[st.id] ?? 0;
      const sz = st.boss ? 104 : 82;
      if (cur) {
        const glow = keep(this.add.image(x, y, 'orb').setTint(C.gold).setScale(8).setAlpha(0.7));
        this.tweens.add({ targets: glow, scale: 9.5, alpha: 0.3, yoyo: true, repeat: -1, duration: 650 });
      }
      const fill = locked ? 0x414b63 : st.boss ? 0xc04a5a : cur ? 0xd09a2a : 0x5c6fb0;
      const b = button(this, x, y, sz, sz, st.boss ? '' : `${st.id}`, () => {
        if (locked) return toast(this, `스테이지 ${st.id - 1}을 먼저 클리어하세요`, 700, C.gold);
        openStageInfo(this, st);
      }, fill, 28);
      keep(b.root);
      if (locked) b.label.setAlpha(0.6);
      if (st.boss) {
        const img = this.add.image(0, -10, texKey(CHAPTERS[ch].boss)).setDisplaySize(78, 78);
        if (locked) img.setTint(0x605870);
        b.root.addAt(img, 2);
        b.root.add(txt(this, 0, 36, `${st.id}`, 18, locked ? C.dim : C.white, true));
      }
      if (!locked && !cur) keep(txt(this, x, y + sz / 2 + 14, starsText(stars), 17, C.gold, true));
      if (cur) {
        const me = keep(this.add.image(x, y - sz / 2 - 34, texKey(myHero(save))).setDisplaySize(68, 68));
        this.tweens.add({ targets: me, y: me.y - 10, yoyo: true, repeat: -1, duration: 420, ease: 'Quad.out' });
      }
    });
  }
}
