#!/usr/bin/env node
/**
 * 앱 아이콘 만들기: 원본 그림 한 장 → 안드로이드 아이콘 전부 + 스토어용 512
 *   node tools/make-icon.mjs
 * 폰은 108dp 그림의 가운데 72dp 만 보여 주고, 기기마다 동그라미·네모로 자른다.
 * 그래서 보이는 네모(VIEW)의 1.5배를 배경 층에 깔고, 전경 층은 비워 둔다. 원본 밖은 거울처럼 이어 붙인다 (평소에는 안 보이는 가장자리).
 */
import sharp from 'sharp';
import fs from 'node:fs';

const SRC = 'art/source/splash_riftchild.jpg';
/** 보이는 네모: 왼쪽, 위, 한 변 (원본 px) */
const VIEW = { x: 155, y: 385, s: 860 };
const RES = 'android/app/src/main/res';
const DPI = { ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const { width: W, height: H } = await sharp(SRC).metadata();
const square = async (x, y, s) => {
  const l = Math.max(0, -x), t = Math.max(0, -y), r = Math.max(0, x + s - W), b = Math.max(0, y + s - H);
  const part = await sharp(SRC).extract({ left: x + l, top: y + t, width: s - l - r, height: s - t - b }).toBuffer();
  return sharp(part).extend({ left: l, top: t, right: r, bottom: b, extendWith: 'mirror' }).png().toBuffer();
};
const view = await square(VIEW.x, VIEW.y, VIEW.s);
const pad = VIEW.s / 4;
const layer = await square(VIEW.x - pad, VIEW.y - pad, VIEW.s * 1.5);
const shape = (s, r) => Buffer.from(`<svg width="${s}" height="${s}"><rect width="${s}" height="${s}" rx="${r}"/></svg>`);

for (const [d, k] of Object.entries(DPI)) {
  const n = 48 * k;
  const dir = `${RES}/mipmap-${d}`;
  await sharp(layer).resize(108 * k).png().toFile(`${dir}/ic_launcher_background.png`);
  for (const [name, r] of [['ic_launcher', n * 0.2], ['ic_launcher_round', n / 2]])
    await sharp(view).resize(n).ensureAlpha().composite([{ input: shape(n, r), blend: 'dest-in' }]).png().toFile(`${dir}/${name}.png`);
}
for (const name of ['ic_launcher', 'ic_launcher_round'])
  fs.writeFileSync(`${RES}/mipmap-anydpi-v26/${name}.xml`, `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@android:color/transparent" />
</adaptive-icon>
`);
await sharp(view).resize(1024).png().toFile('assets/icon-only.png');
await sharp(view).resize(512).removeAlpha().png().toFile('store/icon-512.png');
console.log('완료: 안드로이드 아이콘, assets/icon-only.png, store/icon-512.png');
