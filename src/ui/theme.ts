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

export function txt(
  scene: Phaser.Scene, x: number, y: number, s: string, size = 24, color = C.white, bold = false,
): Phaser.GameObjects.Text {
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
