import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

/** 변환 실수(배경이 안 지워짐, 다리 사이 흰 배경이 남음, 워터마크까지 들어감)를 잡는다 */
const DIR = 'src/assets/sprites';
/** 원래 몸이나 눈에 넓은 흰색이 있는 그림 */
const WHITE_BODY = /^(priest|mage|bard|slime)(_\w+)?\.png$/;
/** 자세 그림. 기본 그림과 도트 크기가 같고 캔버스만 넓다 (기본 1.5배, 무기를 높이 들면 --canvas 로 2배까지) */
const POSE = /_(atk[013]?|atk20?|hurt|win|down|walk[12])\.png$/;

describe('캐릭터 그림', () => {
  for (const f of readdirSync(DIR).filter((n) => n.endsWith('.png')))
    it(f, async () => {
      const { data, info } = await sharp(`${DIR}/${f}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const { width: w, height: h } = info;
      expect(w).toBe(h);
      if (POSE.test(f)) {
        const base = (await sharp(`${DIR}/${f.replace(POSE, '.png')}`).metadata()).width!;
        expect(w, '자세 그림은 --px 로 변환 (캔버스 1.5배 이상)').toBeGreaterThanOrEqual(base * 1.5);
        expect(w, '자세 그림 캔버스는 2배까지').toBeLessThanOrEqual(base * 2);
      }
      let solid = 0;
      const white = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        if (data[i * 4 + 3] < 128) continue;
        solid++;
        if (Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 235) white[i] = 1;
      }
      expect(data[3], '왼쪽 위 배경').toBe(0);
      expect(data[(w - 1) * 4 + 3], '오른쪽 위 배경').toBe(0);
      expect(solid / (w * h)).toBeGreaterThan(POSE.test(f) ? 0.05 : 0.12);
      expect(solid / (w * h)).toBeLessThan(0.85);
      let big = 0;
      for (let i = 0; i < w * h; i++) {
        if (!white[i]) continue;
        let n = 0;
        const st = [i];
        white[i] = 0;
        while (st.length) {
          const k = st.pop()!;
          n++;
          for (const m of [k % w ? k - 1 : -1, k % w < w - 1 ? k + 1 : -1, k - w, k + w]) if (m >= 0 && m < w * h && white[m]) (white[m] = 0), st.push(m);
        }
        big = Math.max(big, n);
      }
      if (!WHITE_BODY.test(f)) expect(big / (w * h), '흰 배경이 남은 구멍').toBeLessThan(0.012);
    });
});
