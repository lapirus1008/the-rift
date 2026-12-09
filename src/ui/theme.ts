import Phaser from 'phaser';
import { sfx } from '../core/sfx';

export const W = 720;
export const H = 1280;

export const FONT = 'Galmuri11';
export const FONT_BOLD = 'Galmuri11Bold';

export const C = {
  bg: 0x140f22,
  panel: 0x241a3a,
  panelLight: 0x35285a,
  line: 0x5a4790,
  accent: 0xb48ae0,
  gold: 0xf0cf4a,
  good: 0x5fd47a,
  bad: 0xe85a5a,
  white: 0xf4f0ff,
  dim: 0x8a80a8,
};

export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/**
 * 글자 크기 보정: 720px 캔버스가 폰 화면 폭(약 360dp)으로 줄어들기 때문에, 코드에 적은 크기보다 키워서 그린다.
 * (최소 22px ≈ 폰에서 11dp)
 */
export const fontPx = (size: number) => Math.max(22, Math.round(size * 1.15 + 2));

export function txt(
  scene: Phaser.Scene, x: number, y: number, s: string, size = 24, color = C.white, bold = false,
): Phaser.GameObjects.Text {
  size = fontPx(size);
  return scene.add
    .text(x, y, s, {
      fontFamily: bold ? FONT_BOLD : FONT,
      fontSize: `${size}px`,
      color: hex(color),
      stroke: '#0d0916',
      strokeThickness: Math.max(2, Math.round(size / 7)),
      align: 'center',
    })
    .setOrigin(0.5)
    .setResolution(2);
}

export function panel(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = C.panel, border = C.line, r = 14,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35).fillRoundedRect(x - w / 2 + 4, y - h / 2 + 6, w, h, r);
  g.fillStyle(fill, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, r);
  g.lineStyle(3, border, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, r);
  return g;
}

export interface Button {
  root: Phaser.GameObjects.Container;
  label: Phaser.GameObjects.Text;
  setEnabled(v: boolean): void;
  setText(s: string): void;
}

export function button(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string,
  onClick: () => void, fill = C.panelLight, size = 26,
): Button {
  const root = scene.add.container(x, y);
  const g = scene.add.graphics();
  const draw = (f: number, pressed = false) => {
    g.clear();
    const oy = pressed ? 4 : 0;
    g.fillStyle(0x000000, 0.4).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 12);
    g.fillStyle(f, 1).fillRoundedRect(-w / 2, -h / 2 + oy, w, h, 12);
    g.fillStyle(0xffffff, 0.12).fillRoundedRect(-w / 2 + 4, -h / 2 + 4 + oy, w - 8, h / 2 - 6, 8);
    g.lineStyle(3, 0x0d0916, 1).strokeRoundedRect(-w / 2, -h / 2 + oy, w, h, 12);
  };
  draw(fill);
  const t = txt(scene, 0, 0, label, size, C.white, true);
  const zone = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
  root.add([g, t, zone]);
  let enabled = true;
  zone.on('pointerdown', () => enabled && (draw(fill, true), t.setY(4)));
  zone.on('pointerout', () => (draw(enabled ? fill : 0x3a3448), t.setY(0)));
  zone.on('pointerup', () => {
    draw(enabled ? fill : 0x3a3448);
    t.setY(0);
    if (enabled) {
      sfx.click();
      onClick();
    }
  });
  return {
    root,
    label: t,
    setEnabled(v) {
      enabled = v;
      draw(v ? fill : 0x3a3448);
      t.setAlpha(v ? 1 : 0.5);
    },
    setText(s) {
      t.setText(s);
    },
  };
}

export function toast(scene: Phaser.Scene, s: string, y = H / 2, color = C.white) {
  const t = txt(scene, W / 2, y, s, 30, color, true).setDepth(5000);
  scene.tweens.add({ targets: t, y: y - 60, alpha: 0, delay: 700, duration: 600, onComplete: () => t.destroy() });
}

export function starsText(n: number, max = 3) {
  return '★'.repeat(n) + '☆'.repeat(max - n);
}

const fmt = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : n.toLocaleString());

export interface TopBar {
  refresh(gold: number, gems: number): void;
}

/**
 * 모든 화면 공통 상단 바: [골드] [보석 +] [톱니바퀴]
 * 보석 + 는 상점으로, 톱니바퀴는 설정 창.
 */
export function topBar(scene: Phaser.Scene, gold: number, gems: number, onSettings: () => void, onShop?: () => void): TopBar {
  const d = 900;
  const pill = (x: number, icon: string, color: number) => {
    const g = scene.add.graphics().setDepth(d);
    g.fillStyle(0x000000, 0.45).fillRoundedRect(x - 118, 20, 236, 52, 26);
    g.lineStyle(2, C.line, 1).strokeRoundedRect(x - 118, 20, 236, 52, 26);
    scene.add.image(x - 90, 46, icon).setDisplaySize(36, icon === 'ic_gem' ? 30 : 36).setDepth(d + 1);
    return txt(scene, x + 22, 46, '', 26, color, true).setDepth(d + 1);
  };
  const goldT = pill(150, 'ic_gold', C.gold);
  const gemT = pill(410, 'ic_gem', 0x8fc4ff);
  if (onShop) {
    const plus = button(scene, 506, 46, 44, 44, '+', onShop, 0x3d6b4a, 22);
    plus.root.setDepth(d + 2);
  }
  const gear = scene.add.container(664, 46).setDepth(d + 2);
  const gb = scene.add.graphics();
  gb.fillStyle(0x000000, 0.45).fillRoundedRect(-34, -28, 68, 56, 14);
  gb.lineStyle(2, C.line, 1).strokeRoundedRect(-34, -28, 68, 56, 14);
  const gi = scene.add.image(0, 0, 'ic_gear').setDisplaySize(40, 40);
  const z = scene.add.zone(0, 0, 68, 56).setInteractive({ useHandCursor: true });
  z.on('pointerup', () => {
    sfx.click();
    scene.tweens.add({ targets: gi, angle: gi.angle + 90, duration: 200 });
    onSettings();
  });
  gear.add([gb, gi, z]);
  const bar: TopBar = {
    refresh(g, m) {
      goldT.setText(fmt(g));
      gemT.setText(fmt(m));
    },
  };
  bar.refresh(gold, gems);
  return bar;
}
