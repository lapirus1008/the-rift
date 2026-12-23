/**
 * 전투 배경을 눈에 편하게: 어두운 원본을 밝히고 채도를 낮춘 뒤, 몬스터가 걷는 가운데 길을 옅은 색으로 깐다.
 *   node tools/brighten-bg.mjs            art/bg/*.webp(원본) → src/assets/bg/*.webp
 */
import sharp from 'sharp';
const W = 720, H = 1280;
// [밝기 배수, 더하는 값, 채도, 길 색, 길 진하기, 색 입히기]
const CFG = {
  ch1: [1.75, 34, 0.42, '#bfc3dc', 0.5],
  ch2: [1.7, 26, 0.8, '#c4d2b8', 0.4],
  ch3: [2.2, 26, 0.75, '#a9d2e6', 0.42],
  ch4: [2.1, 34, 0.7, '#e2bd92', 0.45],
  ch5: [2.3, 26, 0.75, '#a8d8c2', 0.42],
  ch6: [2.0, 40, 0.65, '#dcaaa8', 0.4],
  endless: [2.0, 34, 0.8, '#b8b4d6', 0.42],
};
for (const [id, [a, b, sat, path, op]] of Object.entries(CFG)) {
  const road = `<svg width="${W}" height="${H}"><defs>
    <linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${path}" stop-opacity="0.1"/><stop offset=".18" stop-color="${path}" stop-opacity="1"/><stop offset="1" stop-color="${path}" stop-opacity="1"/></linearGradient>
    <filter id="f" x="-30%" width="160%"><feGaussianBlur stdDeviation="34"/></filter></defs>
    <path d="M250 60 C120 260 110 500 90 700 L60 1320 L660 1320 L630 700 C610 500 600 260 470 60Z" fill="url(#v)" opacity="${op}" filter="url(#f)"/></svg>`;
  const base = await sharp(`art/bg/${id}.webp`).resize(W, H, { fit: 'fill' }).modulate({ saturation: sat }).linear(a, b).toBuffer();
  await sharp(base).composite([{ input: Buffer.from(road) }]).webp({ quality: 82 }).toFile(`src/assets/bg/${id}.webp`);
}
