import Phaser from 'phaser';
import { load, awakenOf } from '../core/save';
import { UNITS } from '../data/units';
import { Friend, FRIEND_MAX, isOnlineCode } from '../core/profileCode';
import { bagPower } from '../core/power';
import {
  acceptRequest, addFriend, agoText, deleteOnline, dropRequest, friendRequests, myCode, myHero, myShareCode, onlineReady, publish, refreshFriends, removeFriend, startOnline,
} from '../core/friends';
import { clearedStage } from '../core/save';
import { askName } from '../ui/profile';
import { openSettings } from '../ui/settings';
import { W, H, C, txt, button, panel, toast, topBar, fit, popup } from '../ui/theme';
import { texKey } from './BootScene';

/** 친구: 내 코드 공유 · 친구 추가 · 서로의 스테이지와 전투력 보기 */
export class FriendsScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private page = 0;
  private reqs: Friend[] = [];
  private busy = false;
  /** 새로 받는 중 (다른 버튼은 막지 않는다) */
  private syncing = false;

  constructor() {
    super('Friends');
  }

  create() {
    this.dyn = [];
    this.page = 0;
    this.reqs = [];
    this.busy = false;
    this.syncing = false;
    const s = load();
    this.add.image(W / 2, H / 2, 'bg');
    topBar(this, s.gold, s.gems, () => openSettings(this, () => this.scene.restart()), () => this.scene.start('Shop'));
    txt(this, W / 2, 112, '친구', 34, C.white, true);
    button(this, W / 2, 1220, 280, 74, '로비로', () => this.scene.start('Menu'), C.panelLight, 26);
    this.redraw();
    void this.sync(false);
  }

  private keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  /** 서버에서 친구 정보·받은 신청 새로 받기 */
  private async sync(tell: boolean) {
    if (!myCode() || this.syncing) return;
    this.syncing = true;
    const s = load();
    await publish(s);
    const err = await refreshFriends(s);
    const reqs = await friendRequests(s);
    this.syncing = false;
    if (!this.scene.isActive()) return;
    this.reqs = reqs;
    this.redraw();
    if (err) toast(this, err, 640, C.bad);
    else if (tell) toast(this, '친구 정보를 새로 받았어요', 640, C.good);
  }

  private async copy(text: string, done: string) {
    try {
      if (navigator.share && /android/i.test(navigator.userAgent)) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast(this, done, 640, C.good);
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return; // 공유 창을 그냥 닫음
      window.prompt('아래 글을 길게 눌러 복사하세요', text);
    }
  }

  private share() {
    const s = load();
    if (!s.name && !askName(this)) return;
    const code = myCode();
    this.redraw();
    if (code) void this.copy(`[균열 스택] 친구 해요! 내 친구 코드: ${code}`, '친구 코드를 복사했어요. 친구에게 보내 주세요');
    else void this.copy(`[균열 스택] ${s.name}의 명함\n${myShareCode(s)}`, '명함을 복사했어요. 친구에게 보내 주세요');
  }

  private async invite() {
    if (this.busy) return;
    const raw = window.prompt(onlineReady() ? '친구 코드 8자리 또는 명함 코드(RF1-)를 붙여넣으세요' : '친구가 보낸 명함 글(RF1- 포함)을 붙여넣으세요');
    if (!raw) return;
    this.busy = true;
    const r = await addFriend(load(), raw);
    this.busy = false;
    if (!this.scene.isActive()) return;
    if (!r.ok) return toast(this, r.error, 640, C.bad);
    toast(this, r.updated ? `${r.friend.name}의 정보를 새로 고쳤어요` : `${r.friend.name}, 친구가 됐어요!`, 640, C.good);
    this.redraw();
  }

  private async start() {
    if (this.busy) return;
    const s = load();
    if (!s.name && !askName(this)) return;
    if (!window.confirm('온라인 친구를 시작할까요?\n\n별명, 스테이지, 전투력, 무한 균열 기록, 가방 용사가 서버에 올라가고, 내 친구 코드를 아는 사람이 볼 수 있어요.\n언제든 이 화면에서 삭제할 수 있어요.')) return;
    this.busy = true;
    const err = await startOnline(s);
    this.busy = false;
    if (!this.scene.isActive()) return;
    if (err) return toast(this, err, 640, C.bad);
    toast(this, '친구 코드가 생겼어요!', 640, C.good);
    this.redraw();
    void this.sync(false);
  }

  private redraw() {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
    const s = load();
    const code = myCode();

    // ── 내 명함 ──
    this.keep(panel(this, W / 2, 248, 684, 200, 0x241a3a, C.gold));
    this.keep(this.add.image(94, 214, texKey(myHero(s))).setDisplaySize(100, 100));
    this.keep(fit(txt(this, 164, 184, s.name || '이름 없는 용사', 25, C.white, true).setOrigin(0, 0.5), 260));
    this.keep(txt(this, 164, 222, `전투력 ${bagPower(s).toLocaleString()} · ${clearedStage(s)}단계`, 19, C.gold).setOrigin(0, 0.5));
    this.keep(txt(this, 164, 256, code ? `친구 코드 ${code}` : onlineReady() ? '온라인 친구를 시작해 보세요' : '명함을 보내 친구를 맺어요', 19, code ? C.good : C.dim, !!code).setOrigin(0, 0.5));
    this.keep(button(this, 608, 200, 144, 56, '별명', () => askName(this) && this.redraw(), C.panelLight, 19).root);
    const b: [string, () => void, number][] = [];
    if (onlineReady() && !code) b.push(['온라인 친구 시작', () => void this.start(), 0x7a5a1a]);
    b.push([code ? '내 코드 보내기' : '내 명함 보내기', () => this.share(), 0x3d6b4a], ['친구 추가', () => void this.invite(), 0x3a4a8a]);
    const bw = (652 - (b.length - 1) * 10) / b.length;
    b.forEach(([l, fn, c], i) => {
      const btn = button(this, 34 + bw / 2 + i * (bw + 10), 312, bw, 60, l, fn, c, 20);
      fit(btn.label, bw - 14);
      this.keep(btn.root);
    });

    let y = 386;
    // ── 받은 신청 ──
    for (const f of this.reqs.slice(0, 2)) {
      this.keep(panel(this, W / 2, y + 20, 684, 72, 0x1f3a2a, C.good, 12));
      this.keep(fit(txt(this, 36, y + 20, `${f.name} (전투력 ${f.power.toLocaleString()})의 친구 신청`, 18).setOrigin(0, 0.5), 400));
      this.keep(button(this, 520, y + 20, 116, 54, '수락', async () => {
        const err = await acceptRequest(load(), f);
        this.reqs = this.reqs.filter((x) => x !== f);
        if (err) toast(this, err, 640, C.bad);
        this.redraw();
      }, 0x3d6b4a, 19).root);
      this.keep(button(this, 640, y + 20, 104, 54, '거절', () => {
        void dropRequest(f.code);
        this.reqs = this.reqs.filter((x) => x !== f);
        this.redraw();
      }, 0x6b2a2a, 19).root);
      y += 80;
    }

    // ── 친구 목록 (전투력 순, 나도 함께) ──
    this.keep(txt(this, 26, y + 6, `친구 ${s.friends.length}/${FRIEND_MAX}`, 22, C.accent, true).setOrigin(0, 0.5));
    if (code) this.keep(button(this, 622, y + 4, 152, 50, '새로 고침', () => void this.sync(true), C.panelLight, 18).root);
    y += 44;
    if (!s.friends.length) {
      this.keep(panel(this, W / 2, y + 130, 684, 240, 0x1b1430));
      this.keep(txt(this, W / 2, y + 90, '아직 친구가 없어요', 26, C.white, true));
      this.keep(txt(this, W / 2, y + 158, '친구를 맺으면 서로의 스테이지와 전투력을 보고\n친구의 대표 용사를 전투에 부를 수 있어요', 19, C.dim));
    }
    const list = [...s.friends].sort((a, b2) => b2.power - a.power);
    const per = Math.floor((1090 - y) / 104);
    const pages = Math.max(1, Math.ceil(list.length / per));
    this.page = Math.min(this.page, pages - 1);
    list.slice(this.page * per, this.page * per + per).forEach((f, i) => {
      const cy = y + 46 + i * 104;
      this.keep(panel(this, W / 2, cy, 684, 96, 0x1b1430, C.line, 12));
      this.keep(this.add.image(76, cy, texKey(f.hero)).setDisplaySize(76, 76));
      this.keep(fit(txt(this, 130, cy - 20, f.name, 22, C.white, true).setOrigin(0, 0.5), 230));
      this.keep(txt(this, 130, cy + 18, `${f.stage}단계 · 무한 ${f.endless}`, 18, C.dim).setOrigin(0, 0.5));
      this.keep(txt(this, 560, cy - 20, `전투력 ${f.power.toLocaleString()}`, 20, C.gold, true).setOrigin(1, 0.5));
      this.keep(txt(this, 560, cy + 18, isOnlineCode(f.code) ? agoText(f.at) : `${agoText(f.at)} 명함`, 16, C.dim).setOrigin(1, 0.5));
      this.keep(button(this, 634, cy, 116, 60, '보기', () => this.show(f), C.panelLight, 19).root);
    });
    if (pages > 1) this.keep(button(this, W / 2, 1130, 260, 54, `다음 (${this.page + 1}/${pages})`, () => ((this.page = (this.page + 1) % pages), this.redraw()), C.panelLight, 19).root);
    else if (code) this.keep(button(this, W / 2, 1130, 340, 54, '온라인 정보 삭제', () => void this.wipe(), 0x6b2a2a, 18).root);
  }

  private async wipe() {
    if (this.busy || !window.confirm('서버에 올린 내 정보와 친구 코드를 지울까요?\n친구들이 더는 내 정보를 볼 수 없어요.')) return;
    this.busy = true;
    const err = await deleteOnline();
    this.busy = false;
    if (!this.scene.isActive()) return;
    toast(this, err ?? '서버에서 모두 지웠어요', 640, err ? C.bad : C.good);
    this.redraw();
  }

  /** 친구 상세: 나와 비교 */
  private show(f: Friend) {
    const s = load();
    const { layer, top, bottom, close } = popup(this, f.name, 800);
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => (layer.add(o), o);
    add(this.add.image(W / 2, top + 160, texKey(f.hero)).setDisplaySize(140, 140));
    add(txt(this, W / 2, top + 250, `대표 용사 ${UNITS[f.hero].name} Lv.${f.lv}${f.aw ? ` 각성${f.aw}` : ''}`, 21, C.gold, true));
    add(txt(this, 440, top + 300, '친구', 19, C.accent, true));
    add(txt(this, 590, top + 300, '나', 19, C.accent, true));
    const h = myHero(s);
    const rows: [string, number, number][] = [
      ['최고 스테이지', f.stage, clearedStage(s)], ['전투력', f.power, bagPower(s)], ['무한 균열', f.endless, s.endlessBest], ['대표 용사 Lv', f.lv, s.levels[h] ?? 1], ['대표 용사 각성', f.aw, awakenOf(s, h)],
    ];
    rows.forEach(([k, a, b], i) => {
      const y = top + 342 + i * 42;
      add(txt(this, 80, y, k, 20, C.dim).setOrigin(0, 0.5));
      add(txt(this, 440, y, a.toLocaleString(), 23, a >= b ? C.good : C.white, true));
      add(txt(this, 590, y, b.toLocaleString(), 23, b >= a ? C.good : C.white, true));
    });
    add(txt(this, W / 2, top + 564, `가방 구성 · ${agoText(f.at)} 정보`, 18, C.dim));
    f.bag.forEach((id, i) => add(this.add.image(W / 2 + (i - (f.bag.length - 1) / 2) * 72, top + 620, texKey(id)).setDisplaySize(64, 64)));
    add(button(this, W / 2 - 150, bottom - 66, 270, 76, '친구 끊기', () => {
      if (!window.confirm(`${f.name}과(와) 친구를 끊을까요?`)) return;
      removeFriend(load(), f.code);
      close();
      this.redraw();
    }, 0x6b2a2a, 22).root);
    add(button(this, W / 2 + 150, bottom - 66, 270, 76, '닫기', close, 0x3d6b4a, 24).root);
  }
}
