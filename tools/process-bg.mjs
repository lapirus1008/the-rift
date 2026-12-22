#!/usr/bin/env node
/**
 * 배경·소환 연출 그림 → 720x1280 으로 잘라 줄이고 webp 로 저장
 *   npm run bg -- 04.png ch1      # ch1~ch6, endless, splash_dragon, splash_riftchild
 *   가장자리의 "AI" 배지와 워터마크 줄은 잘라낸다 (위 3.4%, 아래 4.6%). 그대로 쓰려면 --full
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2).filter((a) => a !== '--full');
const full = process.argv.includes('--full');
const [input, id] = args;
if (!input || !/^(ch[1-6]|endless|splash_\w+)$/.test(id ?? '')) {
  console.error('사용법: npm run bg -- <그림> <ch1~ch6 | endless | splash_용사id>');
  process.exit(1);
}
mkdirSync('src/assets/bg', { recursive: true });
const out = `src/assets/bg/${id}.webp`;
const { width: w, height: h } = await sharp(input).metadata();
const top = full ? 0 : Math.round(h * 0.034);
const ch = full ? h : Math.round(h * 0.92);
const r = await sharp(input).extract({ left: 0, top, width: w, height: ch }).resize(720, 1280, { fit: 'cover' }).webp({ quality: 82 }).toFile(out);
console.log(`완료: ${out} (${Math.round(r.size / 1024)}KB)`);
