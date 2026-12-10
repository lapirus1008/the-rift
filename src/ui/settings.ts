import Phaser from 'phaser';
import { W, H, C, txt, button, panel, toast } from './theme';
import { load, exportCode, parseCode, replaceSave } from '../core/save';
import { setVolume, setVibration, sfx, startMusic } from '../core/sfx';
import { cloudState, cloudSignIn, cloudSave, cloudLoad, progressOf } from '../core/cloud';
import { APP_VERSION } from '../version';

const SITE = 'https://lapirus1008.github.io/the-rift/';
const MAIL = 'lapirus1008@gmail.com';

/** 외부 링크: 앱에서는 시스템 브라우저/메일 앱으로 열린다 */
function openExternal(url: string) {
  window.location.href = url;
}

/**
 * 설정 창 (톱니바퀴). 소리·진동 / 계정 연동·백업 / 약관·문의.
 * onReload: 세이브를 바꿨을 때 화면을 다시 그리기
 */
export function openSettings(scene: Phaser.Scene, onReload: () => void) {
  const layer = scene.add.container(0, 0).setDepth(6000);
  layer.add(scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.72).setInteractive());
  layer.add(panel(scene, W / 2, 640, 660, 1160, C.panel, C.accent));
  layer.add(txt(scene, W / 2, 112, '설정', 40, C.white, true));
  const close = () => layer.destroy();

  // ── 소리 ─────────────────────────────
  const section = (y: number, title: string) => {
    layer.add(txt(scene, 70, y, title, 22, C.accent, true).setOrigin(0, 0.5));
    const g = scene.add.graphics();
    g.lineStyle(2, C.line, 1).lineBetween(70, y + 24, W - 70, y + 24);
    layer.add(g);
  };
  section(170, '소리');
  const slider = (y: number, label: string, kind: 'sfx' | 'bgm') => {
    layer.add(txt(scene, 80, y, label, 22, C.white).setOrigin(0, 0.5));
    const g = scene.add.graphics();
    layer.add(g);
    const lvTxt = txt(scene, 600, y, '', 20, C.dim);
    layer.add(lvTxt);
    const draw = () => {
      const v = load().settings[kind];
      g.clear();
      for (let i = 0; i < 4; i++) {
        g.fillStyle(i < v ? C.gold : 0x1b1430, 1).fillRoundedRect(310 + i * 52, y - 14, 44, 28, 6);
        g.lineStyle(2, C.line, 1).strokeRoundedRect(310 + i * 52, y - 14, 44, 28, 6);
      }
      lvTxt.setText(v ? `${v * 25}%` : '끔');
    };
    draw();
    layer.add(button(scene, 262, y, 56, 48, '-', () => (setVolume(kind, load().settings[kind] - 1), draw(), sfx.click()), C.panelLight, 24).root);
    layer.add(button(scene, 540, y, 56, 48, '+', () => {
      setVolume(kind, load().settings[kind] + 1);
      draw();
      sfx.click();
      if (kind === 'bgm') startMusic();
    }, C.panelLight, 24).root);
  };
  slider(232, '효과음', 'sfx');
  slider(296, '배경음', 'bgm');
  layer.add(txt(scene, 80, 360, '진동', 22, C.white).setOrigin(0, 0.5));
  const vib = button(scene, 430, 360, 220, 50, load().settings.vib ? '켜짐' : '꺼짐', () => {
    setVibration(!load().settings.vib);
    vib.setText(load().settings.vib ? '켜짐' : '꺼짐');
  }, C.panelLight, 20);
  layer.add(vib.root);

  // ── 계정 ─────────────────────────────
  section(430, '계정 연동 · 백업');
  const status = txt(scene, W / 2, 482, 'Google Play 게임즈 확인 중…', 16, C.dim).setAlign('center');
  layer.add(status);
  // 핸들러는 아래에서 정의 (클릭 시점에 호출되므로 순서 무관)
  const pgsBtn = button(scene, W / 2 - 150, 550, 270, 64, '로그인', () => onSignIn(), 0x3d6b4a, 20);
  const upBtn = button(scene, W / 2 + 150, 550, 270, 64, '클라우드에 저장', () => onUpload(), 0x3a4a8a, 20);
  const downBtn = button(scene, W / 2, 626, 560, 60, '클라우드에서 불러오기', () => onDownload(), C.panelLight, 20);
  layer.add([pgsBtn.root, upBtn.root, downBtn.root]);
  let busy = false;
  const guard = (fn: () => Promise<void>) => async () => {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } finally {
      busy = false;
    }
  };
  const refreshCloud = async () => {
    const st = await cloudState();
    if (!layer.active) return;
    if (!st.available) {
      status.setText('Google Play 게임즈 연동은 휴대폰 앱에서만 쓸 수 있어요\n아래 백업 코드로도 기기를 옮길 수 있어요');
      [pgsBtn, upBtn, downBtn].forEach((b) => b.setEnabled(false));
      return;
    }
    status.setText(st.signedIn ? `연동됨: ${st.player ?? 'Google Play 게임즈'}` : '로그인하면 진행을 Google 계정에 저장할 수 있어요');
    pgsBtn.setText(st.signedIn ? '연동됨' : '로그인');
    pgsBtn.setEnabled(!st.signedIn);
    upBtn.setEnabled(st.signedIn);
    downBtn.setEnabled(st.signedIn);
  };
  const onSignIn = guard(async () => {
    status.setText('로그인 중…');
    const st = await cloudSignIn();
    if (!st.signedIn) toast(scene, '로그인하지 못했어요', 700, C.bad);
    await refreshCloud();
  });
  const onUpload = guard(async () => {
    status.setText('클라우드 확인 중…');
    // 클라우드 쪽 진행이 더 많으면 덮어쓰기 전에 한 번 더 확인 (새 기기에서 실수로 덮는 것 방지)
    const cur = await cloudLoad();
    const local = load();
    if (cur.data && progressOf(cur.data) > progressOf(local)) {
      const ok = window.confirm(
        `클라우드에 더 많이 진행한 저장이 있어요\n클라우드: 스테이지 ${progressOf(cur.data)}개 클리어\n이 기기: 스테이지 ${progressOf(local)}개 클리어\n\n그래도 이 기기 진행으로 덮어쓸까요?`,
      );
      if (!ok) return void (await refreshCloud());
    }
    const err = await cloudSave(local);
    await refreshCloud();
    toast(scene, err ?? '클라우드에 저장했어요', 700, err ? C.bad : C.good);
  });
  const onDownload = guard(async () => {
    status.setText('불러오는 중…');
    const r = await cloudLoad();
    await refreshCloud();
    if (r.error || !r.data) return toast(scene, r.error ?? '클라우드에 저장된 진행이 없어요', 700, C.bad);
    const when = r.when ? new Date(r.when).toLocaleString('ko-KR') : '';
    if (!window.confirm(`클라우드 저장(${when}, 스테이지 ${progressOf(r.data)}개 클리어)을 불러올까요?\n이 기기 진행(스테이지 ${progressOf(load())}개)은 덮어써집니다.`)) return;
    replaceSave(r.data);
    close();
    onReload();
    toast(scene, '불러왔어요', 640, C.good);
  });
  void refreshCloud();

  layer.add(button(scene, W / 2 - 150, 712, 270, 60, '백업 코드 복사', async () => {
    const code = exportCode(load());
    try {
      await navigator.clipboard.writeText(code);
      toast(scene, '백업 코드를 복사했어요. 메모장 등에 붙여 두세요', 700, C.good);
    } catch {
      window.prompt('아래 코드를 길게 눌러 복사하세요', code);
    }
  }, C.panelLight, 20).root);
  layer.add(button(scene, W / 2 + 150, 712, 270, 60, '백업 코드로 복원', () => {
    const code = window.prompt('백업 코드를 붙여넣으세요 (RS1-로 시작)');
    if (!code) return;
    const d = parseCode(code);
    if (!d) return toast(scene, '올바른 백업 코드가 아니에요', 700, C.bad);
    if (!window.confirm('이 백업으로 복원할까요?\n지금 기기의 진행은 덮어써집니다.')) return;
    replaceSave(d);
    close();
    onReload();
    toast(scene, '복원했어요', 640, C.good);
  }, C.panelLight, 20).root);
  layer.add(txt(scene, W / 2, 778, '앱을 지우면 진행이 사라져요.\n기기를 바꿀 땐 백업 코드나 클라우드 저장을 이용하세요', 15, C.dim).setAlign('center'));

  // ── 정보 ─────────────────────────────
  section(842, '정보');
  const links: [string, () => void][] = [
    ['개인정보처리방침', () => openExternal(SITE + 'privacy.html')],
    ['이용약관', () => openExternal(SITE + 'terms.html')],
    ['확률 정보', () => openExternal(SITE + 'probability.html')],
    ['문의하기', () => openExternal(`mailto:${MAIL}?subject=${encodeURIComponent(`[Rift Stack ${APP_VERSION}] 문의`)}`)],
  ];
  links.forEach(([label, fn], i) => {
    const x = W / 2 + ((i % 2) - 0.5) * 300;
    const y = 906 + Math.floor(i / 2) * 72;
    layer.add(button(scene, x, y, 280, 60, label, fn, C.panelLight, 20).root);
  });
  layer.add(txt(scene, W / 2, 1060, `버전 ${APP_VERSION} · 문의 ${MAIL}`, 16, C.dim));
  layer.add(button(scene, W / 2, 1140, 260, 70, '닫기', close, 0x3d6b4a, 26).root);
}
