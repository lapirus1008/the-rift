#!/usr/bin/env node
/**
 * 배경·소환 연출 그림 → 720x1280 으로 잘라 줄이고 webp 로 저장
 *   npm run bg -- 04.png ch1      # ch1~ch6, endless, splash_dragon, splash_riftchild
 *   npm run bg -- 04.png ch1_2    # 챕터 안에서 구간별로 다른 배경 (1: 1~3, 2: 4~6, 3: 7~9, 4: 보스)
 *   --crop x,y,w,h : 원본에서 이 부분만 쓴다
 *   가장자리의 "AI" 배지와 워터마크 줄은 잘라낸다 (위 3.4%, 아래 4.6%). 그대로 쓰려면 --full
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2).filter((a) => a !== '--full');
const ci = args.indexOf('--crop');
const crop = ci >= 0 ? args.splice(ci, 2)[1].split(',').map(Number) : null;
const full = process.argv.includes('--full');
const [input, id] = args;
if (!input || !/^(ch[1-6](_[1-4])?|endless(_[1-4])?|splash_\w+)$/.test(id ?? '')) {
  console.error('사용법: npm run bg -- <그림> <ch1~ch6(_1~4) | endless(_1~4) | splash_용사id>');
  process.exit(1);
}
mkdirSync('src/assets/bg', { recursive: true });
const out = `src/assets/bg/${id}.webp`;
const { width: w, height: h } = await sharp(input).metadata();
const top = full ? 0 : Math.round(h * 0.034);
const ch = full ? h : Math.round(h * 0.92);
const r = await sharp(input).extract(crop ? { left: crop[0], top: crop[1], width: crop[2], height: crop[3] } : { left: 0, top, width: w, height: ch }).resize(720, 1280, { fit: 'cover' }).webp({ quality: 82 }).toFile(out);
console.log(`완료: ${out} (${Math.round(r.size / 1024)}KB)`);
