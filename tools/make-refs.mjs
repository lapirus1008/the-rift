#!/usr/bin/env node
/**
 * 공격 자세를 부탁할 때 첨부할 "한 명짜리" 참고 이미지를 원본 시트에서 잘라 만든다.
 *   node tools/make-refs.mjs   →  art/refs/<id>.jpg (1024×1024, 흰 배경, 한 명만)
 * 여러 명이 든 시트를 첨부하면 AI가 엉뚱한 캐릭터까지 따라 그리기 때문.
 */
import sharp from 'sharp';
import fs from 'node:fs';

const SHEETS = {
  sheet_a: ['knight', 'archer', 'spear', 'priest'],
  sheet_b: ['mage', 'bomber', 'bard', 'frost'],
  sheet_c2: ['dragon', 'riftchild', 'twin', 'oracle'],
  sheet_d: ['guard', 'sniper', 'slime', 'goblin'],
  sheet_e: ['orc', 'skeleton', 'bat', 'golem'],
};
/** 한 명씩 따로 그려진 원본: [x, y, 너비, 높이] */
const SINGLES = {
  shielder: [250, 80, 1520, 1880],
  shaman: [1040, 80, 800, 900],
  splitter: [10, 850, 1300, 1000],
  slimelet: [1330, 1420, 640, 460],
  boneking: [0, 0, 2000, 2000],
  voideye: [0, 0, 2000, 2000],
  riftlord: [0, 0, 2000, 2000],
};
const OUT = 1024;
const FILL = 0.72; // 무기를 뻗을 여백을 남긴다
fs.mkdirSync('art/refs', { recursive: true });

async function load(file, box) {
  let im = sharp(`art/source/${file}.jpg`);
  if (box) im = im.extract({ left: box[0], top: box[1], width: box[2], height: box[3] });
  const { data, info } = await im.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** 떨어진 덩어리들을 찾는다 (8픽셀 격자로 묶어 가까운 조각은 한 덩어리) */
function blobs({ data, w, h }) {
  const g = 8, gw = Math.ceil(w / g), gh = Math.ceil(h / g);
  const cnt = new Uint16Array(gw * gh);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      if (Math.min(data[i], data[i + 1], data[i + 2]) < 215) cnt[Math.floor(y / g) * gw + Math.floor(x / g)]++;
    }
  const label = new Int32Array(gw * gh).fill(-1);
  const list = [];
  for (let n0 = 0; n0 < cnt.length; n0++) {
    if (cnt[n0] < 6 || label[n0] >= 0) continue;
    const b = { id: list.length, n: 0, x0: gw, y0: gh, x1: 0, y1: 0 };
    const st = [n0];
    label[n0] = b.id;
    while (st.length) {
      const n = st.pop(), x = n % gw, y = (n - x) / gw;
      b.n++;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const m = ny * gw + nx;
          if (cnt[m] >= 6 && label[m] < 0) (label[m] = b.id), st.push(m);
        }
    }
    list.push(b);
  }
  return { g, gw, label, list: list.sort((a, b) => b.n - a.n) };
}

async function save(id, src, bl, b) {
  const { g, gw, label } = bl;
  const left = b.x0 * g, top = b.y0 * g;
  const cw = Math.min(src.w, (b.x1 + 1) * g) - left, ch = Math.min(src.h, (b.y1 + 1) * g) - top;
  const near = (x, y) => {
    const gx = Math.floor(x / g), gy = Math.floor(y / g);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (gx + dx >= 0 && gx + dx < gw && label[(gy + dy) * gw + gx + dx] === b.id) return true;
    return false;
  };
  const px = Buffer.alloc(cw * ch * 3, 255);
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const i = ((top + y) * src.w + left + x) * 3;
      // 다른 캐릭터 조각과 옅은 워터마크는 흰색으로 남긴다
      if (!near(left + x, top + y) || Math.min(src.data[i], src.data[i + 1], src.data[i + 2]) > 244) continue;
      src.data.copy(px, (y * cw + x) * 3, i, i + 3);
    }
  const s = Math.round(OUT * FILL);
  const fig = await sharp(px, { raw: { width: cw, height: ch, channels: 3 } })
    .resize(s, s, { fit: 'contain', background: '#ffffff', kernel: cw > s ? 'lanczos3' : 'nearest' })
    .png().toBuffer();
  const m = Math.round((OUT - s) / 2);
  await sharp({ create: { width: OUT, height: OUT, channels: 3, background: '#ffffff' } })
    .composite([{ input: fig, left: m, top: m }])
    .jpeg({ quality: 92 }).toFile(`art/refs/${id}.jpg`);
}

for (const [file, ids] of Object.entries(SHEETS)) {
  const src = await load(file);
  const bl = blobs(src);
  for (const b of bl.list.slice(0, 4)) {
    const cx = ((b.x0 + b.x1) / 2) * bl.g, cy = ((b.y0 + b.y1) / 2) * bl.g;
    await save(ids[(cy > src.h / 2 ? 2 : 0) + (cx > src.w / 2 ? 1 : 0)], src, bl, b);
  }
}
for (const [id, box] of Object.entries(SINGLES)) {
  const src = await load(id, box);
  const bl = blobs(src);
  await save(id, src, bl, bl.list[0]);
}
console.log(`참고 이미지 ${fs.readdirSync('art/refs').length}장 → art/refs/`);
