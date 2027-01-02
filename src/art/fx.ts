/** 전투 이펙트·스킬 아이콘 그림 (모두 코드로 그린다) */
import Phaser from 'phaser';
import { roundRectPath, shade } from '../ui/theme';
import { SKILLS, SKILL_IDS, SkillId } from '../data/skills';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export const DMG_FONT = 'dmgfont';
const CHARS = '0123456789,K+-';

function tex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  scene.textures.addCanvas(key, cv);
}

export function makeFx(scene: Phaser.Scene) {
  // 부드러운 빛
  tex(scene, 'glow', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.7)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  // 퍼지는 고리
  // 글자 뒤에 까는 어두운 띠 (가장자리가 흐려진다)
  tex(scene, 'strip', 256, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    for (const [p, al] of [[0, 0], [0.18, 0.62], [0.82, 0.62], [1, 0]]) g.addColorStop(p, `rgba(12,18,32,${al})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 64);
    const v = c.createLinearGradient(0, 0, 0, 64);
    for (const [p, al] of [[0, 0], [0.25, 1], [0.75, 1], [1, 0]]) v.addColorStop(p, `rgba(0,0,0,${al})`);
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = v;
    c.fillRect(0, 0, 256, 64);
  });
  // 운석: 아래 바위, 위로 불꼬리 (그림 fx_meteor 가 오면 그것을 쓴다)
  tex(scene, 'meteor', 128, 192, (c) => {
    const t = c.createLinearGradient(0, 0, 0, 160);
    t.addColorStop(0, 'rgba(255,120,30,0)');
    t.addColorStop(0.6, 'rgba(255,140,40,0.8)');
    t.addColorStop(1, '#ffe08a');
    c.fillStyle = t;
    c.beginPath();
    c.moveTo(70, 0);
    c.quadraticCurveTo(118, 90, 112, 148);
    c.lineTo(16, 148);
    c.quadraticCurveTo(14, 90, 70, 0);
    c.fill();
    const r = c.createRadialGradient(52, 134, 6, 64, 142, 48);
    r.addColorStop(0, '#b87850');
    r.addColorStop(0.6, '#6a3c2c');
    r.addColorStop(1, '#341a16');
    c.fillStyle = r;
    c.beginPath();
    for (const [x, y] of [[30, 108], [66, 96], [100, 112], [112, 146], [94, 178], [58, 188], [26, 172], [16, 138]]) c.lineTo(x, y);
    c.fill();
    c.strokeStyle = '#ffb04a';
    c.lineWidth = 4;
    for (const p of [[[40, 120], [58, 136], [50, 158]], [[84, 118], [76, 142], [94, 160]]]) {
      c.beginPath();
      p.forEach(([x, y]) => c.lineTo(x, y));
      c.stroke();
    }
  });
  // 불길 한 덩이
  tex(scene, 'flame', 96, 112, (c) => {
    for (const [k, col] of [[1, '#e8481e'], [0.72, '#ff9a2a'], [0.42, '#fff0a0']] as [number, string][]) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(48 - 40 * k, 110);
      c.quadraticCurveTo(48 - 46 * k, 110 - 50 * k, 48 - 16 * k, 110 - 72 * k);
      c.quadraticCurveTo(48 - 14 * k, 110 - 52 * k, 48 - 4 * k, 110 - 50 * k);
      c.quadraticCurveTo(48 - 6 * k, 110 - 86 * k, 48 + 12 * k, 110 - 106 * k);
      c.quadraticCurveTo(48 + 10 * k, 110 - 72 * k, 48 + 30 * k, 110 - 60 * k);
      c.quadraticCurveTo(48 + 48 * k, 110 - 30 * k, 48 + 38 * k, 110);
      c.fill();
    }
  });
  tex(scene, 'ring', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 34, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.86, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  // 빛 꼬리 (위쪽이 머리)
  tex(scene, 'streak', 20, 72, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 72);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(10, 0);
    c.quadraticCurveTo(20, 10, 12, 72);
    c.lineTo(8, 72);
    c.quadraticCurveTo(0, 10, 10, 0);
    c.fill();
  });
  // 조각
  tex(scene, 'shard', 12, 12, (c) => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(6, 0);
    c.lineTo(12, 5);
    c.lineTo(7, 12);
    c.lineTo(0, 7);
    c.fill();
  });
  // 연기 뭉치
  tex(scene, 'puff', 48, 48, (c) => {
    for (const [x, y, r] of [[24, 26, 17], [13, 28, 10], [35, 28, 10], [24, 16, 11]]) {
      const g = c.createRadialGradient(x, y - 3, 1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 48, 48);
    }
  });
  // 베기 (초승달)
  tex(scene, 'crescent', 120, 60, (c) => {
    const g = c.createLinearGradient(0, 0, 120, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(4, 50);
    c.quadraticCurveTo(60, -34, 116, 50);
    c.quadraticCurveTo(60, 2, 4, 50);
    c.fill();
  });
  // 통나무
  tex(scene, 'log', 200, 56, (c) => {
    const g = c.createLinearGradient(0, 4, 0, 52);
    g.addColorStop(0, '#d9a066');
    g.addColorStop(0.35, '#a86a38');
    g.addColorStop(1, '#5a3218');
    c.fillStyle = '#2c170b';
    roundRectPath(c, 0, 2, 200, 52, 20);
    c.fill();
    c.fillStyle = g;
    roundRectPath(c, 4, 6, 192, 44, 17);
    c.fill();
    c.strokeStyle = 'rgba(50,24,8,0.55)';
    c.lineWidth = 3;
    for (const [x, y, l] of [[34, 16, 60], [110, 14, 50], [28, 28, 40], [84, 30, 76], [44, 41, 90], [150, 40, 26]]) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l, y);
      c.stroke();
    }
    // 쇠 띠와 가시
    for (const x of [22, 164]) {
      c.fillStyle = '#59657a';
      c.fillRect(x, 4, 14, 48);
      c.fillStyle = '#a9b8cf';
      c.fillRect(x, 6, 14, 8);
      c.fillStyle = '#dfe8f5';
      c.fillRect(x + 4, 24, 6, 6);
    }
  });
  // 빛의 창
  tex(scene, 'lance', 56, 260, (c) => {
    c.shadowColor = '#fff2b0';
    c.shadowBlur = 14;
    const g = c.createLinearGradient(14, 0, 42, 0);
    g.addColorStop(0, '#ffd65a');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, '#ffb93a');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(28, 252); // 끝이 아래
    c.lineTo(46, 176);
    c.lineTo(34, 184);
    c.lineTo(32, 10);
    c.lineTo(24, 10);
    c.lineTo(22, 184);
    c.lineTo(10, 176);
    c.fill();
  });
  // 얼음
  tex(scene, 'ice', 72, 72, (c) => {
    const spike = (x: number, w: number, h: number) => {
      const g = c.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, '#e8fbff');
      g.addColorStop(0.5, '#9fe2fb');
      g.addColorStop(1, '#5aaede');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x, 68 - h);
      c.lineTo(x + w, 58);
      c.lineTo(x + w * 0.5, 70);
      c.lineTo(x - w * 0.5, 70);
      c.lineTo(x - w, 58);
      c.fill();
    };
    spike(18, 10, 34);
    spike(54, 10, 38);
    spike(36, 14, 60);
  });
  for (const id of SKILL_IDS) tex(scene, `sk_${id}`, 96, 96, (c) => icon(c, id));
  makeFont(scene);
}

/** 피해 숫자 글꼴: 글자마다 새 텍스처를 만들지 않아 수십 개가 떠도 가볍다 */
function makeFont(scene: Phaser.Scene) {
  const cw = 24;
  const chh = 34;
  tex(scene, DMG_FONT, cw * CHARS.length, chh, (c) => {
    c.font = '30px GameTextBold, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    [...CHARS].forEach((ch, i) => {
      const x = i * cw + cw / 2;
      c.strokeStyle = '#1b2233';
      c.lineWidth = 7;
      c.strokeText(ch, x, chh / 2 + 1);
      c.fillStyle = '#fff';
      c.fillText(ch, x, chh / 2 + 1);
    });
  });
  const cfg = { image: DMG_FONT, width: cw, height: chh, chars: CHARS, charsPerRow: CHARS.length } as Phaser.Types.GameObjects.BitmapText.RetroFontConfig;
  scene.cache.bitmapFont.add(DMG_FONT, Phaser.GameObjects.RetroFont.Parse(scene, cfg));
}

function icon(c: Ctx, id: SkillId) {
  const col = SKILLS[id].color;
  const bg = c.createRadialGradient(48, 36, 6, 48, 48, 60);
  bg.addColorStop(0, shade(col, -0.25));
  bg.addColorStop(1, shade(col, -0.78));
  c.fillStyle = bg;
  roundRectPath(c, 2, 2, 92, 92, 22);
  c.fill();
  c.lineJoin = c.lineCap = 'round';
  c.shadowColor = shade(col, 0.2);
  c.shadowBlur = 10;
  const line = (pts: number[][], w: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const light = shade(col, 0.55);
  switch (id) {
    case 'chain': {
      const p = [[14, 66], [30, 44], [38, 56], [54, 30], [62, 46], [82, 24]];
      line(p, 9, shade(col, 0));
      line(p, 4, '#fff');
      for (const [x, y] of [[14, 66], [54, 30], [82, 24]]) (c.beginPath(), c.arc(x, y, 8, 0, TAU), (c.fillStyle = '#fff'), c.fill());
      break;
    }
    case 'bolt':
      c.fillStyle = '#fff';
      c.beginPath();
      for (const [x, y] of [[56, 10], [28, 52], [45, 52], [36, 86], [70, 40], [52, 40]]) c.lineTo(x, y);
      c.fill();
      break;
    case 'log':
      c.save();
      c.translate(48, 56);
      c.rotate(-0.15);
      c.fillStyle = '#8a5228';
      roundRectPath(c, -38, -15, 76, 30, 14);
      c.fill();
      c.fillStyle = '#e8b87e';
      c.beginPath();
      c.ellipse(28, 0, 10, 15, 0, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = '#8a5228';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(28, 0, 5, 8, 0, 0, TAU);
      c.stroke();
      c.restore();
      for (const x of [28, 48, 68]) line([[x - 7, 28], [x, 18], [x + 7, 28]], 5, '#fff');
      break;
    case 'lance':
      c.fillStyle = '#fff';
      c.beginPath();
      for (const [x, y] of [[22, 78], [30, 46], [38, 52], [74, 14], [82, 22], [46, 60], [54, 68]]) c.lineTo(x, y);
      c.fill();
      break;
    case 'frost':
      for (let i = 0; i < 6; i++) {
        c.save();
        c.translate(48, 48);
        c.rotate((i * TAU) / 6);
        line([[0, 0], [0, -34]], 6, '#fff');
        line([[-10, -30], [0, -20], [10, -30]], 5, light);
        c.restore();
      }
      break;
    case 'heal':
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(48, 16);
      c.quadraticCurveTo(74, 20, 74, 54);
      c.lineTo(82, 66);
      c.lineTo(14, 66);
      c.lineTo(22, 54);
      c.quadraticCurveTo(22, 20, 48, 16);
      c.fill();
      c.beginPath();
      c.arc(48, 74, 8, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = shade(col, -0.35);
      c.fillRect(43, 32, 10, 28);
      c.fillRect(34, 41, 28, 10);
      break;
    case 'meteor':
      line([[70, 12], [52, 40]], 9, light);
      line([[86, 26], [66, 48]], 7, light);
      line([[50, 10], [40, 32]], 6, light);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(42, 62, 22, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = shade(col, -0.3);
      for (const [x, y, r] of [[34, 56, 6], [49, 68, 5], [46, 52, 3]]) (c.beginPath(), c.arc(x, y, r, 0, TAU), c.fill());
      break;
    case 'cannon':
      c.save();
      c.translate(42, 54);
      c.rotate(-0.6);
      c.fillStyle = '#fff';
      roundRectPath(c, -20, -13, 58, 26, 8);
      c.fill();
      c.fillRect(32, -17, 9, 34);
      c.restore();
      c.fillStyle = light;
      c.beginPath();
      c.arc(36, 68, 15, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = shade(col, -0.5);
      c.beginPath();
      c.arc(36, 68, 6, 0, TAU);
      c.fill();
      break;
    case 'spike':
      for (const [x, w, h] of [[24, 11, 38], [72, 11, 44], [48, 15, 66]]) {
        c.fillStyle = x === 48 ? '#fff' : light;
        c.beginPath();
        c.moveTo(x, 82 - h);
        c.lineTo(x + w, 82);
        c.lineTo(x - w, 82);
        c.fill();
      }
      break;
    case 'firewall':
      for (const [x, k] of [[24, 0.72], [72, 0.72], [48, 1]]) {
        c.fillStyle = k === 1 ? '#fff' : light;
        c.beginPath();
        c.moveTo(x - 17 * k, 82);
        c.quadraticCurveTo(x - 20 * k, 82 - 34 * k, x + 2 * k, 82 - 66 * k);
        c.quadraticCurveTo(x + 2 * k, 82 - 40 * k, x + 15 * k, 82 - 36 * k);
        c.quadraticCurveTo(x + 24 * k, 82 - 14 * k, x + 16 * k, 82);
        c.fill();
      }
      break;
    case 'beam':
      c.fillStyle = light;
      c.fillRect(30, 10, 36, 66);
      c.fillStyle = '#fff';
      c.fillRect(40, 10, 16, 66);
      c.beginPath();
      c.ellipse(48, 76, 32, 9, 0, 0, TAU);
      c.fill();
      break;
    case 'guard':
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(48, 12);
      c.lineTo(78, 22);
      c.quadraticCurveTo(80, 64, 48, 86);
      c.quadraticCurveTo(16, 64, 18, 22);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = shade(col, -0.2);
      c.beginPath();
      c.moveTo(48, 22);
      c.lineTo(69, 29);
      c.quadraticCurveTo(70, 59, 48, 75);
      c.fill();
      break;
  }
}
