import { existsSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';

const parts = readdirSync('src/assets/bg').filter((f) => /_\d\.webp$/.test(f)).map((f) => f.replace('.webp', ''));
it.each([...parts, 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'endless', 'splash_dragon', 'splash_riftchild'])('배경 %s: 있고 화면 크기와 같다', async (id) => {
  const f = `src/assets/bg/${id}.webp`;
  expect(existsSync(f)).toBe(true);
  const m = await sharp(f).metadata();
  expect([m.width, m.height]).toEqual([720, 1280]);
});
