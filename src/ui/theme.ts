import Phaser from 'phaser';
import { sfx } from '../core/sfx';

export const W = 720;
export const H = 1280;

export const FONT = 'GameText';
export const FONT_BOLD = 'GameTextBold';

export const C = {
  bg: 0x1a2236,
  panel: 0x2e3b5a,
  panelLight: 0x4a5d88,
  line: 0x7d92c0,
  accent: 0x9fc4ff,
  gold: 0xf0cf4a,
  good: 0x5fd47a,
  bad: 0xf06a62,
  white: 0xffffff,
  dim: 0xc6d0e6,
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
  const t = scene.add
    .text(x, y, s, {
      fontFamily: bold ? FONT_BOLD : FONT,
      fontSize: `${size}px`,
      color: hex(color),
      stroke: '#141b2c',
      strokeThickness: Math.max(2, Math.round(size / 11)),
      align: 'center',
    })
    .setOrigin(0.5)
    .setResolution(2);
  // 그림은 도트 그대로, 글자만 부드럽게 줄인다
  t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return t;
}

// ── 질감 있는 상자 (단색 대신 그라데이션 + 테두리 빛 + 광택 + 미세한 도트 질감) ──────────
const rgbOf = (n: number) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
/** k>0 밝게, k<0 어둡게 */
export const shade = (n: number, k: number) => {
  const [r, g, b] = rgbOf(n).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
  return `rgb(${r},${g},${b})`;
};

export function roundRectPath(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** 캔버스에 질감 상자 그리기 (BootScene 텍스처에서도 사용) */
export function drawBox(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: number, border: number, shadow = true) {
  if (shadow) {
    c.fillStyle = 'rgba(0,0,0,0.45)';
    roundRectPath(c, x + 3, y + 6, w, h, r);
    c.fill();
  }
  c.fillStyle = '#141b2c';
  roundRectPath(c, x - 1.5, y - 1.5, w + 3, h + 3, r + 1.5);
  c.fill();
  const bg = c.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, shade(border, 0.35));
  bg.addColorStop(1, shade(border, -0.3));
  c.fillStyle = bg;
  roundRectPath(c, x, y, w, h, r);
  c.fill();
  const ix = x + 3;
  const iy = y + 3;
  const iw = w - 6;
  const ih = h - 6;
  const ir = Math.max(2, r - 3);
  const body = c.createLinearGradient(0, iy, 0, iy + ih);
  body.addColorStop(0, shade(fill, 0.2));
  body.addColorStop(0.45, shade(fill, 0));
  body.addColorStop(1, shade(fill, -0.35));
  c.fillStyle = body;
  roundRectPath(c, ix, iy, iw, ih, ir);
  c.fill();
  c.save();
  roundRectPath(c, ix, iy, iw, ih, ir);
  c.clip();
  // 도트 질감
  let seed = (w * 31 + h * 17 + fill) % 2147483647 || 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.floor((iw * ih) / 90);
  for (let i = 0; i < n; i++) {
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)';
    c.fillRect(ix + Math.floor(rnd() * iw / 3) * 3, iy + Math.floor(rnd() * ih / 3) * 3, 3, 3);
  }
  // 위쪽 광택
  const gl = c.createLinearGradient(0, iy, 0, iy + ih * 0.5);
  gl.addColorStop(0, 'rgba(255,255,255,0.20)');
  gl.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gl;
  c.fillRect(ix, iy, iw, ih * 0.5);
  // 아래 안쪽 그림자
  const sh = c.createLinearGradient(0, iy + ih - 10, 0, iy + ih);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = sh;
  c.fillRect(ix, iy + ih - 10, iw, 10);
  c.restore();
  // 윗변 반사광
  c.strokeStyle = 'rgba(255,255,255,0.28)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(ix + ir, iy + 1);
  c.lineTo(ix + iw - ir, iy + 1);
  c.stroke();
}

const PAD_X = 5;
const PAD_Y = 4;
/** 크기·색 조합마다 한 번만 만들어 재사용 */
function boxImage(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number, border: number, r: number) {
  w = Math.round(w);
  h = Math.round(h);
  const key = `box_${w}_${h}_${fill}_${border}_${r}`;
  const tw = w + PAD_X * 2 + 4;
  const th = h + PAD_Y * 2 + 8;
  if (!scene.textures.exists(key)) {
    const cv = document.createElement('canvas');
    cv.width = tw;
    cv.height = th;
    drawBox(cv.getContext('2d')!, PAD_X, PAD_Y, w, h, r, fill, border);
    scene.textures.addCanvas(key, cv);
  }
  return scene.add.image(x, y, key).setOrigin((PAD_X + w / 2) / tw, (PAD_Y + h / 2) / th);
}

export function panel(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill = C.panel, border = C.line, r = 18,
): Phaser.GameObjects.Image {
  return boxImage(scene, x, y, w, h, fill, border, r);
}

export interface Button {
  root: Phaser.GameObjects.Container;
  label: Phaser.GameObjects.Text;
  setEnabled(v: boolean): void;
  setText(s: string): void;
}

const DISABLED = 0x474f63;

export function button(
  scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string,
  onClick: () => void, fill = C.panelLight, size = 26,
): Button {
  const root = scene.add.container(x, y);
  const on = boxImage(scene, 0, 0, w, h, fill, shadeNum(fill, 0.45), 18);
  const off = boxImage(scene, 0, 0, w, h, DISABLED, 0x5b647a, 18).setVisible(false);
  const t = txt(scene, 0, 0, label, size, C.white, true);
  const zone = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
  root.add([on, off, t, zone]);
  let enabled = true;
  const press = (v: boolean) => {
    const oy = v ? 4 : 0;
    on.setY(oy).setTint(v ? 0xd0d0d0 : 0xffffff);
    off.setY(oy);
    t.setY(oy);
  };
  // 이 버튼 위에서 누르기 시작한 것만 인정 (길게 눌러 연 창에서 손을 떼면 그 자리 버튼이 눌리는 것 방지)
  let down = false;
  zone.on('pointerdown', () => ((down = true), enabled && press(true)));
  zone.on('pointerout', () => ((down = false), press(false)));
  zone.on('pointerup', () => {
    press(false);
    const armed = down;
    down = false;
    if (enabled && armed) {
      sfx.click();
      onClick();
    }
  });
  return {
    root,
    label: t,
    setEnabled(v) {
      enabled = v;
      on.setVisible(v);
      off.setVisible(!v);
      t.setAlpha(v ? 1 : 0.5);
    },
    setText(s) {
      t.setText(s);
    },
  };
}

/** 그라데이션 막대 (체력·진행도·타이머) */
export function drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, ratio: number, color: number) {
  g.fillStyle(0x101828, 0.85).fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillGradientStyle(0x1a2338, 0x1a2338, 0x2b3856, 0x2b3856, 1).fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, ratio)) * w;
  if (fw < 1) return;
  const top = shadeNum(color, 0.4);
  const bot = shadeNum(color, -0.35);
  g.fillGradientStyle(top, top, bot, bot, 1).fillRect(x, y, fw, h);
  g.fillStyle(0xffffff, 0.35).fillRect(x, y + 1, fw, Math.max(1, Math.round(h * 0.18)));
}

/** 숫자 색을 밝게/어둡게 */
export function shadeNum(n: number, k: number) {
  const [r, g, b] = rgbOf(n).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
  return (r << 16) | (g << 8) | b;
}

/** 글자가 maxW 보다 넓으면 그만큼 줄인다 (긴 설명이 화면 밖으로 잘리지 않게) */
export function fit<T extends Phaser.GameObjects.Text>(t: T, maxW: number): T {
  t.setScale(1);
  if (t.width > maxW) t.setScale(maxW / t.width);
  return t;
}

export function toast(scene: Phaser.Scene, s: string, y = H / 2, color = C.white) {
  const t = fit(txt(scene, W / 2, y, s, 30, color, true), W - 40).setDepth(5000);
  scene.tweens.add({ targets: t, y: y - 60, alpha: 0, delay: 700, duration: 600, onComplete: () => t.destroy() });
}

/** 팝업 공통 틀: 어둡게 + 상자 + 제목 + 닫기. 반환한 layer 에 내용을 더한다. 바깥을 눌러도 닫힌다 */
export function popup(scene: Phaser.Scene, title: string, h: number, onClose?: () => void, border = C.accent) {
  const top = (H - h) / 2;
  const layer = scene.add.container(0, 0).setDepth(3000);
  const close = () => {
    if (!layer.active) return;
    layer.destroy();
    onClose?.();
  };
  const shade = scene.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.72).setInteractive();
  let down = false;
  shade.on('pointerdown', () => (down = true));
  shade.on('pointerup', () => down && close());
  const box = panel(scene, W / 2, H / 2, 660, h, C.panel, border);
  // 상자 위를 누르면 닫히지 않게 막는 판
  const block = scene.add.zone(W / 2, H / 2, 660, h).setInteractive();
  layer.add([shade, box, block, txt(scene, W / 2, top + 48, title, 34, C.white, true)]);
  layer.add(button(scene, W / 2 + 288, top + 44, 56, 56, 'X', close, C.panelLight, 22).root);
  return { layer, top, bottom: top + h, close };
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
    panel(scene, x, 46, 236, 52, 0x26314c, C.line, 26).setDepth(d);
    scene.add.image(x - 90, 46, icon).setDisplaySize(36, icon === 'ic_gem' ? 30 : 36).setDepth(d + 1);
    return txt(scene, x + 22, 46, '', 26, color, true).setDepth(d + 1);
  };
  const goldT = pill(150, 'ic_gold', C.gold);
  const gemT = pill(410, 'ic_gem', 0x8fc4ff);
  if (onShop) {
    const plus = button(scene, 506, 46, 44, 44, '+', onShop, 0x3f9560, 22);
    plus.root.setDepth(d + 2);
  }
  const gear = scene.add.container(664, 46).setDepth(d + 2);
  const gb = panel(scene, 0, 0, 68, 56, 0x35446a, C.line, 14);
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
