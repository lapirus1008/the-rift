import Phaser from 'phaser';
import { load, raidLeft, clearedStage, nowMs, bagValid } from '../core/save';
import { myUid, onlineReady, startOnline } from '../core/friends';
import { claimRaidReward, createGuild, Guild, GuildHome, guildRanking, joinGuild, kickMember, leaveGuild, loadGuild, Member, openGuilds, RankRow, reportGuild } from '../core/guild';
import { GUILD_MAX, RAID_JOIN_GEMS, RAID_REWARDS, RAID_TIME, RAID_TRIES, RAID_UNLOCK, raidClock } from '../data/raid';
import { RAID_BOSS } from '../data/enemies';
import { askName } from '../ui/profile';
import { openSettings } from '../ui/settings';
import { W, H, C, txt, button, panel, toast, topBar, TopBar, fit, popup } from '../ui/theme';
import { texKey } from './BootScene';

type Tab = '레이드' | '길드원' | '순위';
const n0 = (n: number) => n.toLocaleString();

/** 길드: 만들기·가입 · 주간 레이드 · 길드 순위. 서버에 못 닿아도 레이드 연습은 된다 */
export class GuildScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private bar!: TopBar;
  private tab: Tab = '레이드';
  private home?: GuildHome;
  private open: Guild[] = [];
  private rank?: RankRow[];
  private error = '';
  private busy = false;
  private page = 0;

  constructor() {
    super('Guild');
  }

  create() {
    this.dyn = [];
    this.tab = '레이드';
    this.home = undefined;
    this.open = [];
    this.rank = undefined;
    this.error = '';
    this.busy = false;
    this.page = 0;
    const s = load();
    this.add.image(W / 2, H / 2, 'bg');
    this.bar = topBar(this, s.gold, s.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    button(this, W / 2, 1220, 280, 74, '로비로', () => this.scene.start('Menu'), C.panelLight, 26);
    this.redraw();
    if (myUid()) void this.sync();
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private async sync() {
    const s = load();
    const r = await loadGuild(s);
    let open: Guild[] = [];
    if (!('error' in r) && !r.guild) {
      const list = await openGuilds();
      if (!('error' in list)) open = list;
    }
    const gift = 'error' in r ? null : await claimRaidReward(s);
    if (!this.scene.isActive()) return;
    this.error = 'error' in r ? r.error : '';
    this.home = 'error' in r ? undefined : r;
    this.open = open;
    this.redraw();
    if (gift) this.showGift(gift);
  }

  private showGift(g: { rank: number; gems: number }) {
    const s = load();
    this.bar.refresh(s.gold, s.gems);
    const { layer, top, bottom, close } = popup(this, '지난주 길드 레이드', 380, undefined, C.gold);
    layer.add(txt(this, W / 2, top + 130, g.rank ? `우리 길드 ${g.rank}위!` : '레이드에 참여해 줘서 고마워요!', 32, C.gold, true));
    layer.add(txt(this, W / 2, top + 200, `보석 +${g.gems}`, 30, C.white, true));
    layer.add(button(this, W / 2, bottom - 70, 260, 76, '받기', close, 0x3d6b4a, 26).root);
  }

  /** 서버에 뭔가 하는 버튼: 두 번 눌리지 않게, 끝나면 새로 받기 */
  private async act(fn: () => Promise<string | null>, done: string) {
    if (this.busy) return;
    this.busy = true;
    const err = await fn();
    this.busy = false;
    if (!this.scene.isActive()) return;
    toast(this, err ?? done, 640, err ? C.bad : C.good);
    if (!err) {
      this.rank = undefined;
      this.tab = '레이드';
    }
    await this.sync();
  }

  private async start() {
    const s = load();
    if (!s.name && !askName(this)) return;
    if (!window.confirm('온라인을 시작할까요?\n\n별명, 스테이지, 전투력, 무한 균열 기록, 가방 용사, 길드 활동(레이드 피해)이 서버에 올라가고 다른 이용자가 볼 수 있어요.\n친구 화면에서 언제든 삭제할 수 있어요.')) return;
    await this.act(() => startOnline(s), '온라인을 시작했어요!');
  }

  private found() {
    const raw = window.prompt('길드 이름을 지어 주세요 (2~10자)\n길드 이름은 순위에, 내 별명·전투력·레이드 피해는 다른 이용자에게 보여요. 욕설이나 실명은 쓰지 마세요');
    if (raw) void this.act(() => createGuild(load(), raw), '길드를 만들었어요!');
  }
  private byCode() {
    const raw = window.prompt('길드 코드 6자리를 넣으세요');
    if (raw) this.join(raw);
  }
  private join(code: string) {
    if (!window.confirm('이 길드에 가입할까요?\n\n별명, 전투력, 대표 용사, 레이드 피해가 다른 이용자에게 보여요. 길드에서 나가면 별명은 바로 지워져요.')) return;
    void this.act(() => joinGuild(load(), code), '길드에 가입했어요!');
  }

  private fight(mode: 'raid' | 'practice') {
    const s = load();
    if (clearedStage(s) < RAID_UNLOCK) return toast(this, `스테이지 ${RAID_UNLOCK}을 클리어하면 열려요`, 640, C.gold);
    if (!bagValid(s)) return toast(this, '가방 8칸을 먼저 채우세요', 640, C.bad);
    if (mode === 'raid' && !raidLeft(s)) return toast(this, '오늘은 모두 도전했어요. 자정에 다시 채워져요', 640, C.gold);
    this.scene.start('Battle', { mode });
  }

  private redraw() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const g = this.home?.guild;
    if (g) return this.drawGuild(g);
    this.keep(txt(this, W / 2, 112, '길드', 34, C.white, true));
    this.bossCard(320);
    if (!onlineReady() || !myUid() || this.error || !this.home) {
      this.keep(panel(this, W / 2, 700, 684, 280, 0x1b1430));
      const wait = !!myUid() && !this.error;
      this.keep(txt(this, W / 2, 630, wait ? '길드 정보를 받는 중...' : this.error ? '길드에 연결하지 못했어요' : '함께 싸울 길드를 찾아보세요', 26, C.white, true));
      this.keep(fit(txt(this, W / 2, 690, this.error || (wait ? '' : '온라인을 시작하면 길드를 만들거나 가입할 수 있어요'), 20, C.dim), 640));
      if (!wait) this.keep(button(this, W / 2, 780, 320, 80, this.error ? '다시 연결' : '온라인 시작', () => (this.error ? ((this.error = ''), this.redraw(), void this.sync()) : void this.start()), 0x7a5a1a, 26).root);
      this.keep(button(this, W / 2, 920, 420, 84, '레이드 연습', () => this.fight('practice'), 0x7a2a3a, 28).root);
      this.keep(txt(this, W / 2, 984, '연습은 몇 번이든 할 수 있어요 (보상·순위 없음)', 18, C.dim));
      return;
    }
    // ── 길드 없음: 만들기 · 코드 · 목록 ──
    this.keep(button(this, 186, 566, 336, 80, '길드 만들기', () => this.found(), 0x7a5a1a, 26).root);
    this.keep(button(this, 534, 566, 336, 80, '코드로 가입', () => this.byCode(), 0x3a4a8a, 26).root);
    this.keep(txt(this, 26, 640, '가입할 수 있는 길드', 22, C.accent, true).setOrigin(0, 0.5));
    if (!this.open.length) this.keep(txt(this, W / 2, 780, '아직 길드가 없어요. 첫 길드를 만들어 보세요!', 22, C.dim));
    const per = 5;
    const pages = Math.max(1, Math.ceil(this.open.length / per));
    this.page %= pages;
    this.open.slice(this.page * per, this.page * per + per).forEach((o, i) => {
      const y = 708 + i * 88;
      this.keep(panel(this, W / 2, y, 684, 80, 0x1b1430, C.line, 12));
      this.keep(fit(txt(this, 42, y, o.name, 24, C.white, true).setOrigin(0, 0.5), 270));
      this.keep(txt(this, 440, y, `${o.n}/${GUILD_MAX}명`, 20, C.dim).setOrigin(1, 0.5));
      this.keep(button(this, 510, y, 96, 54, '신고', () => this.report(o.id), 0x3a3448, 17).root);
      this.keep(button(this, 630, y, 124, 58, '가입', () => this.join(o.id), 0x3d6b4a, 21).root);
    });
    this.keep(button(this, pages > 1 ? 210 : W / 2, 1140, 300, 60, '레이드 연습', () => this.fight('practice'), 0x7a2a3a, 21).root);
    if (pages > 1) this.keep(button(this, 510, 1140, 260, 60, `다음 (${this.page + 1}/${pages})`, () => (this.page++, this.redraw()), C.panelLight, 20).root);
  }

  private report(id: string) {
    if (!window.confirm('이 길드 이름이 부적절한가요?\n신고하면 내 화면에서는 이름이 바로 가려져요.')) return;
    this.rank = undefined;
    void this.act(() => reportGuild(id), '신고했어요. 이름을 가렸어요');
  }

  /** 보스 소개 */
  private bossCard(y: number) {
    this.keep(panel(this, W / 2, y, 684, 330, 0x2a1024, C.bad));
    this.keep(this.add.image(180, y, 'orb').setTint(0xff3a50).setScale(14).setAlpha(0.35));
    const boss = this.keep(this.add.image(180, y, texKey(RAID_BOSS)).setDisplaySize(250, 250));
    this.tweens.add({ targets: boss, scaleY: boss.scaleY * 1.03, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.inOut' });
    this.keep(txt(this, 510, y - 116, '균열의 군주', 32, 0xff9a9a, true));
    this.keep(fit(txt(this, 508, y - 10, `3웨이브에 나타나요. 쓰러지지 않아요!\n${RAID_TIME}초 동안 최대한 큰 피해를 주세요\n길드원 피해를 더해 순위를 겨뤄요`, 18, C.white), 340));
    const best = load().raid.best;
    this.keep(txt(this, 510, y + 100, best ? `내 한 판 최고 ${n0(best)}` : '매주 월요일 0시에 새로 시작', 20, C.gold, true));
  }

  private drawGuild(g: Guild) {
    const h = this.home!;
    this.keep(fit(txt(this, 24, 112, g.name, 32, C.gold, true).setOrigin(0, 0.5), 330));
    this.keep(txt(this, 24, 152, `길드원 ${g.n}/${GUILD_MAX} · 코드 ${g.id}`, 19, C.dim).setOrigin(0, 0.5));
    this.keep(button(this, 610, 128, 184, 62, '초대하기', () => void this.invite(g), 0x3d6b4a, 22).root);
    (['레이드', '길드원', '순위'] as Tab[]).forEach((t, i) =>
      this.keep(button(this, 132 + i * 228, 214, 216, 64, t, () => {
        this.tab = t;
        this.page = 0;
        this.redraw();
        if (t === '순위' && !this.rank) void this.loadRank();
      }, this.tab === t ? 0x7a5a1a : C.panelLight, 24).root));
    if (this.tab === '레이드') this.drawRaid(g, h);
    else if (this.tab === '길드원') this.drawMembers(g, h.members);
    else this.drawRank(g);
  }

  private drawRaid(g: Guild, h: GuildHome) {
    const s = load();
    this.bossCard(434);
    const box = (x: number, label: string, v: string, color: number) => {
      this.keep(panel(this, x, 682, 336, 120, 0x1b1430));
      this.keep(txt(this, x, 650, label, 19, C.dim));
      this.keep(fit(txt(this, x, 696, v, 34, color, true), 310));
    };
    box(186, '이번 주 길드 합계', n0(h.total), C.gold);
    box(534, '이번 주 내 피해', n0(h.mine?.dmg ?? 0), C.white);
    const away = h.mine && h.mine.gid !== g.id;
    const left = 7 - raidClock(nowMs(s)).dow;
    this.keep(fit(txt(this, W / 2, 776, away ? '이번 주 기록은 이전 길드에 더해져요. 이 길드에는 다음 월요일부터!' : `이번 주 레이드 종료까지 ${left > 1 ? `${left}일` : '하루 안 남음'} · 오늘 도전 ${raidLeft(s)}/${RAID_TRIES}번 남음`, 19, away ? C.bad : C.good), 680));
    const go = button(this, W / 2, 866, 520, 108, `레이드 출격 (${raidLeft(s)}/${RAID_TRIES})`, () => this.fight('raid'), 0x9a2a3a, 34);
    if (!raidLeft(s)) go.label.setAlpha(0.5);
    this.keep(go.root);
    this.keep(button(this, W / 2, 968, 300, 62, '연습하기', () => this.fight('practice'), C.panelLight, 22).root);
    this.keep(panel(this, W / 2, 1088, 684, 144, 0x1b1430, C.line, 12));
    this.keep(txt(this, W / 2, 1046, '주간 순위 보상 (보석)', 20, C.accent, true));
    let from = 1;
    const parts = RAID_REWARDS.map((r) => {
      const t = `${from === r.rank ? r.rank : `${from}~${r.rank}`}위 ${r.gems}`;
      from = r.rank + 1;
      return t;
    });
    this.keep(fit(txt(this, W / 2, 1086, parts.join('  ·  '), 21, C.gold, true), 650));
    this.keep(txt(this, W / 2, 1126, `그 밖에 참여만 해도 ${RAID_JOIN_GEMS} · 다음 주에 길드 화면에서 받아요`, 18, C.dim));
  }

  private drawMembers(g: Guild, ms: Member[]) {
    const uid = myUid();
    const boss = g.leader === uid;
    const per = 8;
    const pages = Math.max(1, Math.ceil(ms.length / per));
    this.page %= pages;
    ms.slice(this.page * per, this.page * per + per).forEach((m, i) => {
      const y = 306 + i * 96;
      const mine = m.uid === uid;
      this.keep(panel(this, W / 2, y, 684, 88, mine ? 0x33305e : 0x1b1430, m.uid === g.leader ? C.gold : C.line, 12));
      this.keep(this.add.image(70, y, texKey(m.hero)).setDisplaySize(70, 70));
      this.keep(fit(txt(this, 118, y - 18, m.name, 22, C.white, true).setOrigin(0, 0.5), 200));
      this.keep(txt(this, 118, y + 18, `${m.uid === g.leader ? '길드장 · ' : ''}전투력 ${n0(m.power)}`, 17, m.uid === g.leader ? C.gold : C.dim).setOrigin(0, 0.5));
      const kick = boss && !mine;
      this.keep(txt(this, kick ? 560 : 680, y - 18, '이번 주 피해', 15, C.dim).setOrigin(1, 0.5));
      this.keep(txt(this, kick ? 560 : 680, y + 14, n0(m.dmg), 24, C.gold, true).setOrigin(1, 0.5));
      if (kick)
        this.keep(button(this, 632, y, 112, 54, '내보내기', () => {
          if (window.confirm(`${m.name}을(를) 길드에서 내보낼까요?`)) void this.act(() => kickMember(g.id, m.uid), '내보냈어요');
        }, 0x6b2a2a, 17).root);
    });
    this.keep(button(this, pages > 1 ? 210 : W / 2, 1130, 300, 60, '길드 나가기', () => {
      const last = g.n <= 1;
      if (window.confirm(last ? '나가면 길드가 사라져요. 나갈까요?' : '길드에서 나갈까요?\n이번 주에 준 피해는 이 길드에 남아요.')) void this.act(leaveGuild, '길드에서 나왔어요');
    }, 0x6b2a2a, 20).root);
    if (pages > 1) this.keep(button(this, 510, 1130, 260, 60, `다음 (${this.page + 1}/${pages})`, () => (this.page++, this.redraw()), C.panelLight, 20).root);
  }

  private async loadRank() {
    const r = await guildRanking(load());
    if (!this.scene.isActive()) return;
    if ('error' in r) return toast(this, r.error, 640, C.bad);
    this.rank = r;
    if (this.tab === '순위') this.redraw();
  }

  private drawRank(g: Guild) {
    const rows = this.rank;
    if (!rows) return void this.keep(txt(this, W / 2, 600, '순위를 받는 중...', 24, C.dim));
    if (!rows.length) return void this.keep(txt(this, W / 2, 600, '이번 주 첫 기록을 세워 보세요!', 26, C.gold, true));
    const per = 10;
    const pages = Math.ceil(rows.length / per);
    this.page %= pages;
    rows.slice(this.page * per, this.page * per + per).forEach((r, i) => {
      const y = 296 + i * 76;
      const at = this.page * per + i + 1;
      const mine = r.id === g.id;
      this.keep(panel(this, W / 2, y, 684, 68, mine ? 0x4a3a10 : 0x1b1430, at <= 3 ? C.gold : C.line, 12));
      this.keep(txt(this, 62, y, `${at}`, at <= 3 ? 30 : 23, at <= 3 ? C.gold : C.white, true));
      this.keep(fit(txt(this, 106, y, r.name, 23, C.white, true).setOrigin(0, 0.5), 240));
      this.keep(txt(this, mine ? 680 : 590, y, n0(r.total), 23, C.gold, true).setOrigin(1, 0.5));
      if (!mine) this.keep(button(this, 650, y, 84, 48, '신고', () => this.report(r.id), 0x3a3448, 16).root);
    });
    const my = rows.findIndex((r) => r.id === g.id);
    this.keep(txt(this, pages > 1 ? 210 : W / 2, 1100, my >= 0 ? `우리 길드 ${my + 1}위` : this.home!.total ? '우리 길드 20위 밖' : '우리 길드는 아직 기록이 없어요', 24, C.good, true));
    if (pages > 1) this.keep(button(this, 540, 1100, 240, 60, `다음 (${this.page + 1}/${pages})`, () => (this.page++, this.redraw()), C.panelLight, 20).root);
  }

  private async invite(g: Guild) {
    const text = `[균열 스택] ${g.name} 길드로 와! 길드 코드: ${g.id}`;
    try {
      if (navigator.share && /android/i.test(navigator.userAgent)) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        toast(this, '초대 글을 복사했어요', 640, C.good);
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') window.prompt('아래 글을 길게 눌러 복사하세요', text);
    }
  }
}
