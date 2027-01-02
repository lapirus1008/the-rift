import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { BagScene } from './scenes/BagScene';
import { BattleScene } from './scenes/BattleScene';
import { SummonScene } from './scenes/SummonScene';
import { ShopScene } from './scenes/ShopScene';
import { RecordsScene } from './scenes/RecordsScene';
import { FriendsScene } from './scenes/FriendsScene';
import { UpgradeScene } from './scenes/UpgradeScene';
import { GuildScene } from './scenes/GuildScene';
import { initFriends } from './core/friends';
import { initBilling } from './core/billing';
import { initAds } from './core/ads';
import { W, H, C } from './ui/theme';
import { restoreFromNative } from './core/save';
import { pauseAudio, startMusic } from './core/sfx';
import { App } from '@capacitor/app';

/** 화면을 기기 픽셀에 맞춰 더 촘촘히 그린다 (글자가 또렷해진다). 좌표는 그대로 720×1280 */
const ZOOM = (() => {
  const css = Math.min(window.innerWidth / W, window.innerHeight / H);
  return Math.min(1.5, Math.max(1, css * (window.devicePixelRatio || 1)));
})();

async function start() {
  // 한글 폰트가 로드된 뒤 게임을 시작해야 텍스트가 깨지지 않는다
  await Promise.all([document.fonts.load('20px GameText'), document.fonts.load('20px GameTextBold')]).catch(() => {});
  await restoreFromNative();
  await initFriends();
  // 결제 모듈은 실패해도 게임은 시작되게
  initBilling().catch((e) => console.warn('billing', e));
  initAds().catch((e) => console.warn('ads', e));

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: Math.round(W * ZOOM),
    height: Math.round(H * ZOOM),
    backgroundColor: C.bg,
    pixelArt: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 2 },
    scene: [BootScene, MenuScene, BagScene, BattleScene, SummonScene, ShopScene, RecordsScene, FriendsScene, UpgradeScene, GuildScene],
  });
  // 모든 화면의 카메라를 ZOOM 배로: 코드의 좌표는 720×1280 그대로 쓴다
  game.events.once(Phaser.Core.Events.READY, () => {
    for (const s of game.scene.scenes) {
      const zoom = () => s.cameras.main.setOrigin(0, 0).setZoom(ZOOM);
      s.events.on(Phaser.Scenes.Events.START, zoom);
      if (s.cameras?.main) zoom();
    }
  });
  // 개발 서버에서만 콘솔/자동 테스트용으로 노출 (출시 빌드에서는 게임 내부에 접근할 수 없게)
  if (import.meta.env.MODE !== 'production') (window as unknown as { game: Phaser.Game }).game = game;

  // 브라우저 정책상 소리는 첫 터치 이후에만 재생 가능 → 첫 터치에 배경음 시작
  window.addEventListener('pointerdown', () => startMusic(), { once: true });

  // 안드로이드 뒤로가기: 전투 중이면 일시정지, 하위 화면이면 로비로, 로비면 앱 종료
  App.addListener('backButton', () => {
    const sm = game.scene;
    if (sm.isActive('Battle')) (sm.getScene('Battle') as BattleScene).onBackButton();
    else if (sm.isActive('BagEdit')) (sm.getScene('BagEdit') as BagScene).leave();
    else if (sm.isActive('Summon')) sm.getScene('Summon').scene.start('Menu');
    else if (sm.isActive('Shop')) sm.getScene('Shop').scene.start('Menu');
    else if (sm.isActive('Records')) sm.getScene('Records').scene.start('Menu');
    else if (sm.isActive('Friends')) sm.getScene('Friends').scene.start('Menu');
    else if (sm.isActive('Upgrade')) sm.getScene('Upgrade').scene.start('Menu');
    else if (sm.isActive('Guild')) sm.getScene('Guild').scene.start('Menu');
    else App.exitApp();
  }).catch(() => {});

  // 앱이 백그라운드로 가면 전투 자동 일시정지
  App.addListener('pause', () => {
    pauseAudio(true);
    if (game.scene.isActive('Battle')) (game.scene.getScene('Battle') as BattleScene).onBackButton(true);
  }).catch(() => {});
  App.addListener('resume', () => pauseAudio(false)).catch(() => {});
}

start();
