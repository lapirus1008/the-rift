/** 새 몬스터 임시 그림: 기존 그림의 색을 바꾸고 특징을 덧그린다. <id>.png 가 들어오면 자동으로 그쪽을 쓴다 */
import Phaser from 'phaser';

type Ctx = CanvasRenderingContext2D;
/** 좌표는 0~1 비율 */
const STAND: Record<string, { from: string; tint: string; extra?: (c: Ctx, s: number) => void }> = {
  shielder: {
    from: 'orc', tint: 'rgba(70,90,130,0.45)',
    extra: (c, s) => {
      const r = (x: number, y: number, w: number, h: number, col: string) => ((c.fillStyle = col), c.fillRect(x * s, y * s, w * s, h * s));
      r(0.22, 0.4, 0.56, 0.54, '#10141f');
      r(0.25, 0.43, 0.5, 0.48, '#5f6f8c');
      r(0.25, 0.43, 0.5, 0.06, '#9fb0cc');
      r(0.47, 0.43, 0.06, 0.48, '#3a465e');
      r(0.42, 0.58, 0.16, 0.16, '#d8b04a');
    },
  },
  shaman: {
    from: 'goblin', tint: 'rgba(110,40,150,0.5)',
    extra: (c, s) => {
      c.fillStyle = '#1a1020';
      c.fillRect(0.84 * s, 0.24 * s, 0.07 * s, 0.7 * s);
      c.fillStyle = '#7dff9a';
      c.fillRect(0.79 * s, 0.12 * s, 0.17 * s, 0.15 * s);
      c.fillStyle = '#10301a';
      c.fillRect(0.82 * s, 0.17 * s, 0.04 * s, 0.05 * s);
      c.fillRect(0.89 * s, 0.17 * s, 0.04 * s, 0.05 * s);
    },
  },
  splitter: {
    from: 'slime', tint: 'rgba(230,40,170,0.55)',
    extra: (c, s) => {
      c.fillStyle = 'rgba(60,0,50,0.8)';
      [0.36, 0.42, 0.48, 0.54, 0.6, 0.66].forEach((y, i) => c.fillRect((0.48 + (i % 2) * 0.04) * s, y * s, 0.04 * s, 0.06 * s));
    },
  },
  slimelet: { from: 'slime', tint: 'rgba(255,90,190,0.55)' },
  boneking: {
    from: 'skeleton', tint: 'rgba(120,170,90,0.35)',
    extra: (c, s) => {
      c.fillStyle = '#3a2808';
      c.fillRect(0.28 * s, 0.0, 0.44 * s, 0.13 * s);
      c.fillStyle = '#f0cf4a';
      c.fillRect(0.3 * s, 0.07 * s, 0.4 * s, 0.05 * s);
      for (const x of [0.3, 0.47, 0.64]) c.fillRect(x * s, 0.01 * s, 0.06 * s, 0.08 * s);
      c.fillStyle = '#e0405a';
      c.fillRect(0.48 * s, 0.07 * s, 0.04 * s, 0.04 * s);
    },
  },
};

export function makeStandIns(scene: Phaser.Scene, key: (id: string) => string) {
  for (const [id, d] of Object.entries(STAND)) {
    if (scene.textures.exists(key(id)) || !scene.textures.exists(key(d.from))) continue;
    const src = scene.textures.get(key(d.from)).getSourceImage() as HTMLImageElement;
    const cv = document.createElement('canvas');
    cv.width = src.width;
    cv.height = src.height;
    const c = cv.getContext('2d')!;
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = d.tint;
    c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-over';
    d.extra?.(c, cv.width);
    scene.textures.addCanvas(key(id), cv);
  }
  if (!scene.textures.exists(key('voideye'))) scene.textures.addCanvas(key('voideye'), eye());
}

/** 심연의 눈: 32×32 도트로 직접 그림 */
function eye(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  const dot = (x: number, y: number, col: string) => ((c.fillStyle = col), c.fillRect(x * 4, y * 4, 4, 4));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    for (let r = 9; r < 16; r += 0.5) {
      const b = a + Math.sin(r * 0.7 + k) * 0.25;
      const x = Math.round(16 + Math.cos(b) * r);
      const y = Math.round(16 + Math.sin(b) * r);
      dot(x, y, r > 14 ? '#c07cff' : '#4a2470');
      if (r < 13) dot(x + 1, y, '#2c1446');
    }
  }
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d < 11.5) dot(x, y, d > 10.5 ? '#160a24' : d > 8 ? (y < 14 ? '#6a3a98' : '#4a2470') : d > 7.2 ? '#160a24' : d > 5 ? '#f4e8e8' : d > 4.2 ? '#8a1020' : '#ff3a50');
    }
  for (let y = 11; y < 21; y++) (dot(15, y, '#14060a'), dot(16, y, '#14060a'));
  dot(13, 12, '#ffffff');
  dot(12, 13, '#ffffff');
  return cv;
}
