/** 코드로 그린 배경 (그림 파일이 없을 때). 챕터마다 색·바닥·가장자리 장식이 다르다 */
import { W, H } from '../ui/theme';

export type BgId = 'lobby' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'endless';

interface Theme {
  top: string;
  mid: string;
  low: string;
  /** 균열 빛 r,g,b */
  glow: string;
  mote: string;
  decor: 'pillar' | 'bone' | 'mushroom' | 'stake' | 'tree' | 'crystal' | 'star' | 'none';
  a: string;
  b: string;
}
const T: Record<BgId, Theme> = {
  lobby: { top: '#4a6292', mid: '#34466c', low: '#26324e', glow: '170,205,255', mote: '220,235,255', decor: 'none', a: '', b: '' },
  ch1: { top: '#35195a', mid: '#251a44', low: '#181128', glow: '192,138,255', mote: '230,200,255', decor: 'pillar', a: '#54457e', b: '#2f2550' },
  ch2: { top: '#1f3a30', mid: '#1c2c2a', low: '#111b1a', glow: '140,240,180', mote: '190,255,210', decor: 'bone', a: '#c9ceb8', b: '#6f7a68' },
  ch3: { top: '#12305c', mid: '#12233f', low: '#0b1526', glow: '110,220,255', mote: '150,240,255', decor: 'mushroom', a: '#58d8f0', b: '#2b5f86' },
  ch4: { top: '#5a2a16', mid: '#3b2118', low: '#22140f', glow: '255,160,80', mote: '255,190,110', decor: 'stake', a: '#7a5230', b: '#40291a' },
  ch5: { top: '#0f4244', mid: '#10292c', low: '#0a1a1c', glow: '90,240,210', mote: '150,255,220', decor: 'tree', a: '#24484a', b: '#122a2c' },
  ch6: { top: '#5c1020', mid: '#331019', low: '#1a0a10', glow: '255,90,100', mote: '255,140,120', decor: 'crystal', a: '#ff5a6a', b: '#7a1830' },
  endless: { top: '#151340', mid: '#0f0e2a', low: '#090818', glow: '255,214,110', mote: '255,240,190', decor: 'star', a: '#f0cf4a', b: '#5a4a90' },
};

export function drawBackground(c: CanvasRenderingContext2D, id: BgId) {
  const t = T[id] ?? T.lobby;
  let seed = 7 + id.length * 13 + id.charCodeAt(id.length - 1);
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, t.top);
  g.addColorStop(0.3, t.mid);
  g.addColorStop(1, t.low);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);

  // 바닥 돌판: 줄마다 어긋난 큰 타일 + 군데군데 금
  if (t.decor !== 'none')
    for (let y = 130, row = 0; y < H; y += 72, row++)
      for (let x = row % 2 ? -60 : 0; x < W; x += 120) {
        c.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${(0.02 + rnd() * 0.05).toFixed(3)})`;
        c.fillRect(x + 2, y + 2, 116, 68);
        c.fillStyle = 'rgba(0,0,0,0.22)';
        c.fillRect(x, y, 120, 3);
        c.fillRect(x, y, 3, 72);
        c.fillStyle = 'rgba(255,255,255,0.035)';
        c.fillRect(x + 3, y + 3, 116, 2);
        if (rnd() < 0.16) {
          let px = x + 20 + rnd() * 70;
          let py = y + 8;
          c.fillStyle = 'rgba(0,0,0,0.35)';
          for (let k = 0; k < 9; k++) (c.fillRect(Math.floor(px / 4) * 4, py, 4, 6), (px += (rnd() - 0.5) * 16), (py += 6));
        }
      }
  for (let i = 0; i < 1100; i++) {
    c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.11)';
    c.fillRect(Math.floor((rnd() * W) / 8) * 8, Math.floor((rnd() * H) / 8) * 8, 8, 8);
  }
  if (t.decor !== 'none') {
    // 양쪽 가장자리는 어둡게 → 가운데 싸움이 도드라지게
    for (const [x0, x1] of [[0, 130], [W, W - 130]]) {
      const e = c.createLinearGradient(x0, 0, x1, 0);
      e.addColorStop(0, 'rgba(0,0,0,0.5)');
      e.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = e;
      c.fillRect(Math.min(x0, x1), 0, 130, H);
    }
    for (let y = 190; y < 520; y += 82) for (const side of [0, 1]) decor(c, t, side ? W - 4 - rnd() * 18 : 4 + rnd() * 18, y + rnd() * 40, side ? -1 : 1, rnd);
  }

  // 위쪽 균열: 안개 → 갈라진 빛 → 잔가지 → 불티
  const fog = c.createLinearGradient(0, 0, 0, 230);
  fog.addColorStop(0, `rgba(${t.glow},0.42)`);
  fog.addColorStop(1, `rgba(${t.glow},0)`);
  c.fillStyle = fog;
  c.fillRect(0, 0, W, 230);
  for (let i = 0; i < 8; i++) {
    const x = rnd() * W;
    const y = 30 + rnd() * 90;
    const r = 40 + rnd() * 70;
    const rg = c.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${t.glow},0.2)`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const crack = [0, 90, 160, 250, 330, 420, 500, 590, W].map((x) => [x, 92 + rnd() * 26]);
  const stroke = (pts: number[][], w: number, col: string, blur: number) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.shadowColor = `rgb(${t.glow})`;
    c.shadowBlur = blur;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  stroke(crack, 14, `rgba(${t.glow},0.4)`, 36);
  stroke(crack, 6, `rgba(${t.glow},1)`, 22);
  stroke(crack, 2, '#ffffff', 8);
  for (let i = 1; i < crack.length - 1; i++) {
    const pts = [crack[i]];
    let [px, py] = crack[i];
    const dir = rnd() < 0.5 ? -1 : 1;
    for (let k = 0; k < 3; k++) pts.push([(px += dir * (8 + rnd() * 16)), (py += (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 14))]);
    stroke(pts, 2, `rgba(${t.glow},0.75)`, 10);
  }
  c.shadowBlur = 0;
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${t.mote},${(0.25 + rnd() * 0.4).toFixed(2)})`;
    const sz = rnd() < 0.8 ? 2 : 4;
    c.fillRect(Math.floor(rnd() * W), Math.floor(rnd() * (i < 55 ? 210 : H)), sz, sz);
  }
}

/** 가장자리 장식 1개 (4px 도트). dir: 안쪽 방향 */
function decor(c: CanvasRenderingContext2D, t: Theme, x: number, y: number, dir: number, rnd: () => number) {
  const P = 4;
  const px = (dx: number, dy: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round((x + dir * dx * P - (dir < 0 ? w * P : 0)) / P) * P, Math.round((y + dy * P) / P) * P, w * P, h * P);
  };
  switch (t.decor) {
    case 'pillar': {
      const h = 8 + Math.floor(rnd() * 8);
      px(0, 16 - h, 9, h, t.b);
      px(1, 16 - h, 6, h, t.a);
      px(0, 15 - h, 10, 2, t.a);
      px(2, 18 - h, 1, h - 3, t.b);
      break;
    }
    case 'bone':
      px(1, 14, 9, 2, t.a);
      px(0, 13, 2, 4, t.a);
      px(9, 13, 2, 4, t.a);
      if (rnd() < 0.5) (px(3, 6, 6, 5, t.a), px(4, 8, 1, 2, '#1a221e'), px(7, 8, 1, 2, '#1a221e'), px(4, 11, 4, 1, t.b));
      break;
    case 'mushroom': {
      const r = c.createRadialGradient(x + dir * 18, y + 40, 0, x + dir * 18, y + 40, 60);
      r.addColorStop(0, 'rgba(88,216,240,0.28)');
      r.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = r;
      c.fillRect(x - 60, y - 20, 120, 120);
      px(4, 10, 2, 6, '#b8e8f0');
      px(1, 7, 8, 3, t.a);
      px(3, 5, 4, 2, t.a);
      px(3, 8, 1, 1, '#ffffff');
      break;
    }
    case 'stake':
      for (let k = 0; k < 3; k++) {
        const h = 11 + Math.floor(rnd() * 5);
        px(k * 4, 18 - h, 3, h, k % 2 ? t.b : t.a);
        px(k * 4 + 1, 17 - h, 1, 1, t.a);
      }
      px(0, 11, 12, 1, '#2a1a10');
      if (rnd() < 0.3) (px(12, 4, 1, 14, t.b), px(11, 1, 3, 3, '#ffb040'), px(12, 0, 1, 2, '#fff0a0'));
      break;
    case 'tree':
      px(1, 0, 4, 20, t.a);
      px(2, 0, 1, 20, t.b);
      px(5, 4 + Math.floor(rnd() * 4), 6, 2, t.a);
      px(9, 1, 2, 5, t.a);
      px(4, 12, 5, 1, t.a);
      px(1, 18, 7, 2, '#3ad8b8');
      break;
    case 'crystal': {
      const h = 9 + Math.floor(rnd() * 7);
      px(2, 18 - h, 4, h, t.b);
      px(3, 16 - h, 2, h, t.a);
      px(3, 17 - h, 1, 5, '#ffc0c8');
      px(6, 12, 3, 6, t.b);
      px(7, 11, 1, 5, t.a);
      break;
    }
    case 'star':
      px(4, 6, 1, 7, t.a);
      px(1, 9, 7, 1, t.a);
      px(3, 8, 3, 3, '#fff6c0');
      px(8, 15, 2, 2, t.b);
      break;
  }
}
