import Phaser from 'phaser';
import { SPRITES, renderSprite } from '../art/pixels';
import { UNIT_IDS } from '../data/units';
import { ENEMIES } from '../data/enemies';
import { W, H } from '../ui/theme';

/**
 * src/assets/sprites/<id>.png 가 있으면 그 그림을 쓰고, 없으면 임시 도트를 그린다.
 * (드리미나 결과물은 tools/process-sprite.mjs 로 다듬어서 이 폴더에 넣기)
 */
const overrides = import.meta.glob('../assets/sprites/*.png', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

function overrideUrl(id: string): string | undefined {
  return overrides[`../assets/sprites/${id}.png`];
}

export const texKey = (id: string) => `spr_${id}`;

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  scene.textures.addCanvas(key, cv);
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    for (const id of [...UNIT_IDS, ...Object.keys(ENEMIES)]) {
      const url = overrideUrl(id);
      if (url) this.load.image(texKey(id), url);
    }
  }

  create() {
    for (const id of [...UNIT_IDS, ...Object.keys(ENEMIES)]) {
      if (!this.textures.exists(texKey(id))) this.textures.addCanvas(texKey(id), renderSprite(SPRITES[id], 4));
    }

    canvasTex(this, 'px', 4, 4, (c) => ((c.fillStyle = '#fff'), c.fillRect(0, 0, 4, 4)));
    canvasTex(this, 'arrow', 8, 28, (c) => {
      c.fillStyle = '#8a5a2b'; c.fillRect(3, 6, 2, 20);
      c.fillStyle = '#f4f4f4'; c.fillRect(2, 0, 4, 6);
      c.fillStyle = '#4fae4f'; c.fillRect(1, 24, 6, 4);
    });
    canvasTex(this, 'orb', 20, 20, (c) => {
      const g = c.createRadialGradient(10, 10, 1, 10, 10, 10);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 20, 20);
    });
    canvasTex(this, 'bg', W, H, (c) => drawBackground(c));

    this.scene.start('Menu');
  }
}

function drawBackground(c: CanvasRenderingContext2D) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1446');
  g.addColorStop(0.25, '#1d1533');
  g.addColorStop(1, '#151022');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // 바닥 타일 느낌의 도트 노이즈
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(rnd() * (W / 8)) * 8;
    const y = Math.floor(rnd() * (H / 8)) * 8;
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
    c.fillRect(x, y, 8, 8);
  }
  // 상단 균열
  c.fillStyle = 'rgba(180,138,224,0.18)';
  c.fillRect(0, 0, W, 130);
  const crack = [[0, 96], [90, 110], [160, 92], [250, 116], [330, 98], [420, 120], [500, 94], [590, 112], [720, 100]];
  c.strokeStyle = '#d9b8ff';
  c.lineWidth = 6;
  c.shadowColor = '#b48ae0';
  c.shadowBlur = 24;
  c.beginPath();
  crack.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.shadowBlur = 0;
}
