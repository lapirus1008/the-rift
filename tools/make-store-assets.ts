/**
 * 앱 아이콘 / 스플래시 / 스토어 그래픽 이미지 생성 (임시 도트 기반).
 * 드리미나 그림이 src/assets/sprites 에 있으면 그걸 우선 사용.
 *   npx tsx tools/make-store-assets.ts && npx @capacitor/assets generate --android
 */
import sharp from 'sharp';
import fs from 'node:fs';
import { SPRITES, PALETTE } from '../src/art/pixels';

async function spritePng(id: string, size: number): Promise<Buffer> {
  const real = `src/assets/sprites/${id}.png`;
  if (fs.existsSync(real)) return sharp(real).resize(size, size, { kernel: 'nearest' }).png().toBuffer();
  const rows = SPRITES[id];
  const buf = Buffer.alloc(16 * 16 * 4);
  rows.forEach((row, y) =>
    [...row.padEnd(16, '.')].forEach((ch, x) => {
      const hex = PALETTE[ch];
      if (!hex) return;
      const i = (y * 16 + x) * 4;
      buf[i] = parseInt(hex.slice(1, 3), 16);
      buf[i + 1] = parseInt(hex.slice(3, 5), 16);
      buf[i + 2] = parseInt(hex.slice(5, 7), 16);
      buf[i + 3] = 255;
    }),
  );
  return sharp(buf, { raw: { width: 16, height: 16, channels: 4 } }).resize(size, size, { kernel: 'nearest' }).png().toBuffer();
}

const bgSvg = (w: number, h: number, title = '') => `
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#4a2a7a"/><stop offset="1" stop-color="#140f22"/></radialGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="${w / 80}"/></filter>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <polyline points="0,${h * 0.18} ${w * 0.15},${h * 0.24} ${w * 0.3},${h * 0.15} ${w * 0.47},${h * 0.26} ${w * 0.62},${h * 0.16} ${w * 0.8},${h * 0.25} ${w},${h * 0.17}"
    fill="none" stroke="#d9b8ff" stroke-width="${w / 60}" filter="url(#glow)"/>
  <polyline points="0,${h * 0.18} ${w * 0.15},${h * 0.24} ${w * 0.3},${h * 0.15} ${w * 0.47},${h * 0.26} ${w * 0.62},${h * 0.16} ${w * 0.8},${h * 0.25} ${w},${h * 0.17}"
    fill="none" stroke="#ffffff" stroke-width="${w / 200}"/>
  ${title}
</svg>`;

async function compose(w: number, h: number, layers: { id: string; size: number; x: number; y: number }[], title = '') {
  const parts = await Promise.all(layers.map(async (l) => ({ input: await spritePng(l.id, l.size), left: Math.round(l.x - l.size / 2), top: Math.round(l.y - l.size / 2) })));
  return sharp(Buffer.from(bgSvg(w, h, title))).composite(parts).png();
}

fs.mkdirSync('assets', { recursive: true });
fs.mkdirSync('store', { recursive: true });

// 앱 아이콘 (1024) — 용기사 + 기사
const icon = await compose(1024, 1024, [
  { id: 'knight', size: 520, x: 330, y: 600 },
  { id: 'dragon', size: 640, x: 620, y: 560 },
]);
await icon.toFile('assets/icon-only.png');
await sharp('assets/icon-only.png').resize(512, 512).toFile('store/icon-512.png');
// 어댑티브 아이콘 (안드로이드): 전경/배경 분리
await (await compose(1024, 1024, [{ id: 'dragon', size: 560, x: 512, y: 540 }])).toFile('assets/icon-foreground.png');
await sharp(Buffer.from(bgSvg(1024, 1024))).png().toFile('assets/icon-background.png');
// 스플래시
const splashLayers = [{ id: 'dragon', size: 700, x: 1366, y: 1300 }];
await (await compose(2732, 2732, splashLayers)).toFile('assets/splash.png');
await (await compose(2732, 2732, splashLayers)).toFile('assets/splash-dark.png');

// 스토어 그래픽 이미지 1024x500
const title = `<text x="512" y="440" font-family="Galmuri11, sans-serif" font-weight="bold" font-size="64" fill="#ffffff" text-anchor="middle" stroke="#0d0916" stroke-width="6" paint-order="stroke">RIFT STACK</text>`;
await (await compose(1024, 500, [
  { id: 'archer', size: 170, x: 140, y: 300 },
  { id: 'knight', size: 200, x: 300, y: 290 },
  { id: 'dragon', size: 260, x: 512, y: 250 },
  { id: 'riftchild', size: 200, x: 724, y: 290 },
  { id: 'mage', size: 170, x: 884, y: 300 },
], title)).toFile('store/feature-1024x500.png');
console.log('done: assets/*.png, store/icon-512.png, store/feature-1024x500.png');
