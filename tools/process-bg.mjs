#!/usr/bin/env node
/**
 * 배경·소환 연출 그림 → 720x1280 으로 잘라 줄이고 webp 로 저장
 *   npm run bg -- 04.png ch1      # ch1~ch6, endless, splash_dragon, splash_riftchild
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
const [input, id] = process.argv.slice(2);
if (!input || !/^(ch[1-6]|endless|splash_\w+)$/.test(id ?? '')) {
  console.error('사용법: npm run bg -- <그림> <ch1~ch6 | endless | splash_용사id>');
  process.exit(1);
}
mkdirSync('src/assets/bg', { recursive: true });
const out = `src/assets/bg/${id}.webp`;
const r = await sharp(input).resize(720, 1280, { fit: 'cover' }).webp({ quality: 82 }).toFile(out);
console.log(`완료: ${out} (${Math.round(r.size / 1024)}KB)`);
