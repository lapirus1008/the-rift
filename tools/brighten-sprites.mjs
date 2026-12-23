/** 밝아진 전장에서 묻히지 않게 어두운 몬스터 그림을 한 번 밝힌다 (투명도는 그대로). 새 그림에만 다시 쓸 것: node tools/brighten-sprites.mjs orc golem */
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
const dir = 'src/assets/sprites/';
for (const id of process.argv.slice(2))
  for (const f of readdirSync(dir).filter((n) => new RegExp(`^${id}(_atk0?)?\\.png$`).test(n))) {
    const { data, info } = await sharp(dir + f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) {
      const l = Math.max(data[i], data[i + 1], data[i + 2]);
      if (l < 26) continue; // 외곽선은 어둡게 둔다
      const k = Math.min(2.1, (255 * Math.pow(l / 255, 0.62)) / l);
      for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.round(data[i + c] * k));
    }
    await sharp(data, { raw: info }).png({ palette: true }).toFile(dir + f);
  }
