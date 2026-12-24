#!/usr/bin/env node
/**
 * 드리미나(Dreamina) 등 AI 이미지 → 게임용 도트 스프라이트 변환기
 *
 *   npm run sprite -- <입력 이미지> <캐릭터 id> [--size 64] [--tol 48] [--colors 24]
 *   예) npm run sprite -- ~/Downloads/knight.png knight
 *
 *   2×2 시트(한 장에 4명): id를 쉼표로 (왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래)
 *   예) npm run sprite -- ~/Downloads/sheet1.png knight,archer,spear,priest
 *       건너뛸 칸은 - 로 (knight,-,spear,priest)
 *   --holes archer,oracle : 지정한 캐릭터는 몸에 둘러싸인 흰 배경 구멍도 투명하게
 *       (흰 옷 캐릭터에는 쓰지 말 것)
 *   --crop x,y,w,h : 이미지의 이 부분만 사용 (워터마크나 필요 없는 캐릭터를 뺄 때)
 *   --px 27 --cx 859 : 공격 자세용. 원본 27픽셀 = 게임 1픽셀, 몸 중심은 원본 x=859.
 *       기본 그림(64)과 몸 크기를 맞추고 무기는 96칸 캔버스 밖으로 뻗게 둔다 (발끝 위치도 같음)
 *   --canvas 240 : 자세 그림 캔버스를 더 넓게 (무기를 높이 들어 기본 1.5배를 넘을 때). --foot 1718 : 무기가 발보다 내려갈 때 발끝의 원본 y
 *   --clear 668,1045 : 몸에 갇힌 흰 배경을 원본의 이 점에서부터 지운다 (흰 옷·흰 수염 캐릭터용, 여러 곳은 ; 로)
 *   --keep : 축소 뒤 밝은 가장자리 점 지우기를 하지 않는다 (창끝처럼 밝고 가는 무기)
 *   --flop : 좌우를 먼저 뒤집는다. 공격 자세는 모두 오른쪽을 봐야 한다 (--crop·--cx·--clear 는 뒤집은 뒤 좌표)
 *   --mirror 800,1220,500,570 : 이 사각형 안만 좌우를 뒤집는다 (걷기 두 장이 같은 발일 때 다리만 뒤집어 반대 발을 만든다)
 *   --bright 1.3 : 너무 어두워 전장에 묻히는 캐릭터를 밝게
 *
 * 1) 테두리에서 시작해 배경색과 비슷한 픽셀을 투명하게 (flood fill → 캐릭터 내부 색은 보존)
 * 2) 내용 영역만 잘라내고 정사각형으로 맞춤 (발끝 기준 하단 정렬)
 * 3) 최근접 보간으로 축소 → 도트 느낌 유지
 * 4) 팔레트 색 수 제한 → AI 특유의 미세 노이즈 제거
 * 결과: src/assets/sprites/<id>.png  (게임이 자동으로 임시 도트 대신 사용)
 */
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return def;
  const v = Number(args[i + 1]);
  args.splice(i, 2);
  return v;
};
const size = opt('size', 64);
const tol = opt('tol', 48);
const colors = opt('colors', 24);
const bright = opt('bright', 1);
const pxPer = opt('px', 0);
const cx = opt('cx', -1);
const canvas = opt('canvas', 0);
const foot = opt('foot', 0);
// --holes archer,oracle : 캐릭터 안에 갇힌 흰 배경(활 시위 안쪽 등)도 투명하게
const hi = args.indexOf('--holes');
const holes = hi < 0 ? [] : args.splice(hi, 2)[1].split(',');
const ci = args.indexOf('--crop');
const crop = ci < 0 ? null : args.splice(ci, 2)[1].split(',').map(Number);
const li = args.indexOf('--clear');
const clears = li < 0 ? [] : args.splice(li, 2)[1].split(';').map((t) => t.split(',').map(Number));
const ki = args.indexOf('--keep');
const keep = ki >= 0 && !!args.splice(ki, 1);
const fi = args.indexOf('--flop');
const flop = fi >= 0 && !!args.splice(fi, 1);
const mi = args.indexOf('--mirror');
const mirror = mi < 0 ? null : args.splice(mi, 2)[1].split(',').map(Number);
const [input, idArg] = args;
if (!input || !idArg) {
  console.error('사용법: npm run sprite -- <입력 이미지> <캐릭터 id> [--size 64] [--tol 48] [--colors 24]');
  process.exit(1);
}

let image = sharp(input);
if (flop) image = sharp(await image.flop().png().toBuffer());
if (mirror) {
  const [left, top, width, height] = mirror;
  const src = await image.png().toBuffer();
  const part = await sharp(src).extract({ left, top, width, height }).flop().png().toBuffer();
  image = sharp(await sharp(src).composite([{ input: part, left, top }]).png().toBuffer());
}
if (crop) {
  if (crop.length !== 4 || crop.some((n) => !Number.isInteger(n) || n < 0)) {
    console.error('--crop 은 x,y,너비,높이 (정수 4개)로 적어주세요.');
    process.exit(1);
  }
  image = image.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
}
const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const px = (x, y) => (y * w + x) * 4;

// 네 모서리 평균을 배경색으로 본다
const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => px(x, y));
const bg = [0, 1, 2].map((k) => corners.reduce((s, i) => s + data[i + k], 0) / 4);
const isBg = (i) => data[i + 3] < 16 || Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]) < tol;

// 테두리(와 --clear 로 찍은 점)에서 flood fill
const seen = new Uint8Array(w * h);
const stack = [];
for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1]);
for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y]);
for (const [x, y] of clears) stack.push([x - (crop ? crop[0] : 0), y - (crop ? crop[1] : 0)]);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= w || y >= h) continue;
  const n = y * w + x;
  if (seen[n]) continue;
  seen[n] = 1;
  const i = n * 4;
  if (!isBg(i)) continue;
  data[i + 3] = 0;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}

// 외곽 흰 잔여물(JPEG 번짐) 제거: 투명과 맞닿은 밝고 채도 낮은 픽셀을 2번 깎는다
for (let pass = 0; pass < 2; pass++) {
  const kill = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = px(x, y);
      if (data[i + 3] === 0) continue;
      const nearClear = data[px(x + 1, y) + 3] === 0 || data[px(x - 1, y) + 3] === 0 || data[px(x, y + 1) + 3] === 0 || data[px(x, y - 1) + 3] === 0;
      if (!nearClear) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (Math.hypot(r - bg[0], g - bg[1], b - bg[2]) < tol * 2.2 && sat < 40) kill.push(i);
    }
  for (const i of kill) data[i + 3] = 0;
}

const ids = idArg.split(',').map((t) => t.trim());
const outDir = path.resolve('src/assets/sprites');
fs.mkdirSync(outDir, { recursive: true });

// 열/행마다 캐릭터 픽셀 수 → 가운데 근처에서 가장 비어 있는 선을 칸 경계로
const occ = (n, at) => {
  const v = new Array(n).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[px(x, y) + 3] > 0) v[at(x, y)]++;
  return v;
};
const gutter = (v) => {
  const n = v.length;
  let best = Math.floor(n / 2);
  for (let i = Math.floor(n * 0.3); i < n * 0.7; i++)
    if (v[i] < v[best] || (v[i] === v[best] && Math.abs(i - n / 2) < Math.abs(best - n / 2))) best = i;
  return best;
};

let regions;
if (ids.length === 1) regions = [{ x0: 0, y0: 0, x1: w, y1: h }];
else if (ids.length === 4) {
  const gx = gutter(occ(w, (x) => x));
  const gy = gutter(occ(h, (_, y) => y));
  regions = [
    { x0: 0, y0: 0, x1: gx, y1: gy }, { x0: gx, y0: 0, x1: w, y1: gy },
    { x0: 0, y0: gy, x1: gx, y1: h }, { x0: gx, y0: gy, x1: w, y1: h },
  ];
  console.log(`시트 분할: 세로선 x=${gx}, 가로선 y=${gy} (이미지 ${w}x${h})`);
} else {
  console.error('id는 1개 또는 4개(쉼표 구분)여야 해요.');
  process.exit(1);
}

for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  if (id === '-' || !id) continue;
  await saveRegion(id, regions[k]);
}

async function saveRegion(id, r) {
  if (holes.includes(id)) clearHoles(r);
  // 내용 영역
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = r.y0; y < r.y1; y++)
    for (let x = r.x0; x < r.x1; x++)
      if (data[px(x, y) + 3] > 0) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
  if (maxX < 0) {
    console.error(`${id}: 배경을 지우고 나니 아무것도 남지 않았어요. --tol 값을 낮춰보세요.`);
    return;
  }
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const side = Math.max(cw, ch);

  const cropped = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: minX, top: minY, width: cw, height: ch })
    .png()
    .toBuffer();

  if (pxPer) return saveAttack(id, cropped, minX, minY, cw, ch);

  // 정사각형 캔버스에 하단 중앙 정렬
  const square = await sharp({
    create: { width: side, height: side, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: cropped, left: Math.floor((side - cw) / 2), top: side - ch }])
    .png()
    .toBuffer();

  const out = path.join(outDir, `${id}.png`);
  const small = await sharp(square)
    .resize(size, size, { kernel: 'nearest' })
    .modulate({ brightness: bright })
    .raw()
    .toBuffer();
  despeckle(small);
  await sharp(small, { raw: { width: size, height: size, channels: 4 } })
    .png({ palette: true, colors, dither: 0 })
    .toFile(out);

  console.log(`완료: ${path.relative(process.cwd(), out)} (${size}x${size}, 배경색 rgb(${bg.map(Math.round).join(',')}))`);
}

/** 공격 자세: 기본 그림과 같은 도트 크기로 줄여, 가운데가 기본 그림과 겹치는 큰 캔버스에 놓는다 */
async function saveAttack(id, cropped, minX, minY, cw, ch) {
  const C = canvas || Math.round(size * 1.5);
  const fw = Math.round(cw / pxPer), fh = Math.round(ch / pxPer);
  const bodyX = cx < 0 ? cw / 2 : cx - (crop ? crop[0] : 0) - minX;
  const left = Math.round(C / 2 - bodyX / pxPer);
  const footH = foot ? Math.round((foot - (crop ? crop[1] : 0) - minY) / pxPer) : fh;
  const top = (C + size) / 2 - footH;
  if (left < 0 || top < 0 || top + fh > C || left + fw > C) throw new Error(`${id}: 캔버스를 벗어나요 (왼쪽 ${left}, 위 ${top}, 너비 ${fw}/${C}). --px 를 키우거나 --cx 를 옮기세요`);
  const small = await sharp(cropped).resize(fw, fh, { kernel: 'nearest', fit: 'fill' }).modulate({ brightness: bright }).raw().toBuffer();
  despeckle(small, fw, fh);
  const fig = await sharp(small, { raw: { width: fw, height: fh, channels: 4 } }).png().toBuffer();
  await sharp({ create: { width: C, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: fig, left, top }])
    .png({ palette: true, colors, dither: 0 })
    .toFile(path.join(outDir, `${id}.png`));
  console.log(`완료: ${id}.png (${C}x${C}, 몸 ${fw}x${fh})`);
}

/** 축소 뒤 윤곽선 바깥에 한 점씩 남은 밝은 회색(흰 배경 번짐)을 지운다 */
function despeckle(d, w = size, h = size) {
  if (keep) return;
  const alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  const kill = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] === 0 || (alpha(x + 1, y) && alpha(x - 1, y) && alpha(x, y + 1) && alpha(x, y - 1))) continue;
      const hi = Math.max(d[i], d[i + 1], d[i + 2]);
      const lo = Math.min(d[i], d[i + 1], d[i + 2]);
      if (lo > 95 && hi - lo < 30) kill.push(i);
    }
  for (const i of kill) d[i + 3] = 0;
}

/** 영역 안에서 배경색과 거의 같은 덩어리(일정 크기 이상)를 투명하게 */
function clearHoles(r) {
  const strict = (i) => Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]) < tol * 0.6;
  const minArea = (r.x1 - r.x0) * (r.y1 - r.y0) * 0.0004;
  const done = new Uint8Array(w * h);
  let cleared = 0;
  for (let y = r.y0; y < r.y1; y++)
    for (let x = r.x0; x < r.x1; x++) {
      const n0 = y * w + x;
      if (done[n0] || data[n0 * 4 + 3] === 0 || !strict(n0 * 4)) continue;
      const comp = [];
      const st = [n0];
      done[n0] = 1;
      while (st.length) {
        const n = st.pop();
        comp.push(n);
        const cx = n % w, cy = (n - cx) / w;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < r.x0 || ny < r.y0 || nx >= r.x1 || ny >= r.y1) continue;
          const m = ny * w + nx;
          if (done[m] || data[m * 4 + 3] === 0 || !strict(m * 4)) continue;
          done[m] = 1;
          st.push(m);
        }
      }
      if (comp.length >= minArea) {
        for (const n of comp) data[n * 4 + 3] = 0;
        cleared += comp.length;
      }
    }
  console.log(`  구멍 정리: ${cleared}px 투명 처리`);
}
