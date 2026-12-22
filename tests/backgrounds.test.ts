import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';

it.each(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'endless', 'splash_dragon', 'splash_riftchild'])('배경 %s: 있고 화면 크기와 같다', async (id) => {
  const f = `src/assets/bg/${id}.webp`;
  expect(existsSync(f)).toBe(true);
  const m = await sharp(f).metadata();
  expect([m.width, m.height]).toEqual([720, 1280]);
});
