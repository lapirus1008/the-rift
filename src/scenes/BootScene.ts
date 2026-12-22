import Phaser from 'phaser';
import { SPRITES, renderSprite } from '../art/pixels';
import { UNIT_IDS } from '../data/units';
import { ENEMIES } from '../data/enemies';
import { W, H, drawBox, roundRectPath } from '../ui/theme';
import { drawBackground, BgId } from '../art/backgrounds';
import { makeStandIns } from '../art/standins';

/**
 * src/assets/sprites/<id>.png 가 있으면 그 그림을 쓰고, 없으면 임시 도트를 그린다.
 * (드리미나 결과물은 tools/process-sprite.mjs 로 다듬어서 이 폴더에 넣기)
 */
const overrides = import.meta.glob('../assets/sprites/*.png', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

function overrideUrl(id: string): string | undefined {
  return overrides[`../assets/sprites/${id}.png`];
}

export const texKey = (id: string) => `spr_${id}`;

/** 배경 그림: src/assets/bg/<ch1~ch6|endless>.webp, 없으면 코드로 그린 배경 */
const bgFiles = import.meta.glob('../assets/bg/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/** 배경 텍스처 이름. 코드 배경은 처음 쓸 때 만든다 (시작이 느려지지 않게) */
export function ensureBg(scene: Phaser.Scene, id: BgId | string): string {
  const key = `bg_${id}`;
  if (!scene.textures.exists(key)) canvasTex(scene, key, W, H, (c) => drawBackground(c, id as BgId));
  return key;
}

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  scene.textures.addCanvas(key, cv);
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    for (const base of [...UNIT_IDS, ...Object.keys(ENEMIES)])
      for (const id of [base, `${base}_atk0`, `${base}_atk`]) {
        const url = overrideUrl(id);
        if (url) this.load.image(texKey(id), url);
      }
    for (const [path, url] of Object.entries(bgFiles)) this.load.image(`bg_${path.split('/').pop()!.replace('.webp', '')}`, url);
  }

  create() {
    makeStandIns(this, texKey);
    for (const id of [...UNIT_IDS, ...Object.keys(ENEMIES)]) {
      if (!this.textures.exists(texKey(id))) this.textures.addCanvas(texKey(id), renderSprite(SPRITES[id], 4));
    }

    canvasTex(this, 'px', 4, 4, (c) => ((c.fillStyle = '#fff'), c.fillRect(0, 0, 4, 4)));
    canvasTex(this, 'arrow', 8, 28, (c) => {
      c.fillStyle = '#8a5a2b'; c.fillRect(3, 6, 2, 20);
      c.fillStyle = '#f4f4f4'; c.fillRect(2, 0, 4, 6);
      c.fillStyle = '#4fae4f'; c.fillRect(1, 24, 6, 4);
    });
    canvasTex(this, 'orb', 20, 20, (c) => {
      const g = c.createRadialGradient(10, 10, 1, 10, 10, 10);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 20, 20);
    });
    canvasTex(this, 'bg', W, H, (c) => drawBackground(c, 'lobby'));
    drawIcons(this);
    drawBattleUi(this);

    this.scene.start('Menu');
  }
}

/** 전투 화면 질감 (단색 대신) */
function drawBattleUi(scene: Phaser.Scene) {
  // 상단 HUD 띠: 어두운 금속판 + 아래쪽 금테
  canvasTex(scene, 'hud_band', W, 104, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, '#0a0614');
    g.addColorStop(1, '#22163a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 96);
    for (let x = 0; x < W; x += 48) {
      c.fillStyle = 'rgba(255,255,255,0.03)';
      c.fillRect(x, 0, 24, 96);
    }
    c.fillStyle = '#6a4fa8';
    c.fillRect(0, 92, W, 4);
    c.fillStyle = '#c9a8ff';
    c.fillRect(0, 92, W, 1);
    const sh = c.createLinearGradient(0, 96, 0, 104);
    sh.addColorStop(0, 'rgba(0,0,0,0.55)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh;
    c.fillRect(0, 96, W, 8);
    for (let x = 12; x < W; x += 120) {
      c.fillStyle = '#d9b8ff';
      c.fillRect(x, 90, 6, 6);
    }
  });
  // 하단 조작판
  canvasTex(scene, 'panel_bottom', W, H - 1062, (c) => {
    const h = H - 1062;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2a1d46');
    g.addColorStop(0.3, '#160f26');
    g.addColorStop(1, '#0b0714');
    c.fillStyle = g;
    c.fillRect(0, 0, W, h);
    let seed = 11;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.15)';
      c.fillRect(Math.floor(r() * W / 4) * 4, Math.floor(r() * h / 4) * 4, 4, 4);
    }
    c.fillStyle = '#0d0916';
    c.fillRect(0, 0, W, 5);
    c.fillStyle = '#7a5cc0';
    c.fillRect(0, 1, W, 3);
    c.fillStyle = '#d9b8ff';
    c.fillRect(0, 1, W, 1);
  });
  // 보드 칸: 움푹 들어간 돌 받침
  canvasTex(scene, 'cell', 128, 92, (c) => {
    roundRectPath(c, 0, 0, 128, 92, 10);
    const g = c.createLinearGradient(0, 0, 0, 92);
    g.addColorStop(0, 'rgba(8,5,16,0.55)');
    g.addColorStop(1, 'rgba(60,45,100,0.28)');
    c.fillStyle = g;
    c.fill();
    c.save();
    roundRectPath(c, 0, 0, 128, 92, 10);
    c.clip();
    const sh = c.createLinearGradient(0, 0, 0, 14);
    sh.addColorStop(0, 'rgba(0,0,0,0.45)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh;
    c.fillRect(0, 0, 128, 14);
    c.fillStyle = 'rgba(200,170,255,0.18)';
    c.fillRect(6, 89, 116, 2);
    c.restore();
    c.strokeStyle = 'rgba(120,95,190,0.55)';
    c.lineWidth = 2;
    roundRectPath(c, 1, 1, 126, 90, 9);
    c.stroke();
    // 모서리 장식
    c.fillStyle = 'rgba(217,184,255,0.45)';
    for (const [x, y] of [[6, 6], [118, 6], [6, 82], [118, 82]]) c.fillRect(x, y, 4, 4);
  });
  // 선택한 열 강조 (위로 갈수록 옅어지는 빛 기둥)
  canvasTex(scene, 'col_hl', 136, 460, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, 'rgba(200,160,255,0)');
    g.addColorStop(0.25, 'rgba(200,160,255,0.16)');
    g.addColorStop(1, 'rgba(240,210,120,0.3)');
    c.fillStyle = g;
    c.fillRect(0, 0, 136, 460);
    const e = c.createLinearGradient(0, 0, 136, 0);
    e.addColorStop(0, 'rgba(255,255,255,0.25)');
    e.addColorStop(0.08, 'rgba(255,255,255,0)');
    e.addColorStop(0.92, 'rgba(255,255,255,0)');
    e.addColorStop(1, 'rgba(255,255,255,0.25)');
    c.fillStyle = e;
    c.fillRect(0, 0, 136, 460);
  });
  // 몬스터가 나오는 균열 포털 (흰색으로 그리고 열기에 따라 색을 입힌다)
  canvasTex(scene, 'portal', 160, 160, (c) => {
    const cx = 80;
    const g = c.createRadialGradient(cx, cx, 4, cx, cx, 78);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.35, 'rgba(30,10,40,0.9)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 160, 160);
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a0 = (Math.PI * 2 * i) / 5;
      c.lineWidth = 4;
      c.beginPath();
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const a = a0 + t * 2.4;
        const r = 14 + t * 46;
        const x = cx + Math.cos(a) * r;
        const y = cx + Math.sin(a) * r;
        t ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  });
  // 숫자 배지
  canvasTex(scene, 'badge', 70, 44, (c) => drawBox(c, 4, 3, 60, 34, 17, 0x2a0f1e, 0xe85a5a, false));
}

/** 도트 그리드 → 캔버스 ("."=빈칸, 나머지는 팔레트 문자) */
function pix(scene: Phaser.Scene, key: string, rows: string[], pal: Record<string, string>, scale: number) {
  canvasTex(scene, key, rows[0].length * scale, rows.length * scale, (c) => {
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.' || !pal[ch]) return;
        c.fillStyle = pal[ch];
        c.fillRect(x * scale, y * scale, scale, scale);
      }),
    );
  });
}

function drawIcons(scene: Phaser.Scene) {
  // 골드 코인
  pix(scene, 'ic_gold', [
    '...kkkk...',
    '..kyyyyk..',
    '.kyywyyyk.',
    'kyywyyyyok',
    'kyywyyyyok',
    'kyyyyyyyok',
    'kyyyyyyyok',
    '.kyyyyyok.',
    '..kooook..',
    '...kkkk...',
  ], { k: '#5a3a10', y: '#f0cf4a', w: '#fff6c0', o: '#c8961e' }, 3);
  // 보석
  pix(scene, 'ic_gem', [
    '..kkkkkk..',
    '.kwwbbbbk.',
    'kwwbbbbbdk',
    'kbbbbbbbdk',
    '.kbbbbbdk.',
    '..kbbbdk..',
    '...kbdk...',
    '....kk....',
  ], { k: '#14234a', w: '#d8ecff', b: '#5aa0ff', d: '#2f62c8' }, 3);
  // 하트 (가득 / 반 / 빈)
  const heart = [
    '.kk.kk.',
    'kwfkffk',
    'kfffffk',
    'kfffffk',
    '.kfffk.',
    '..kfk..',
    '...k...',
  ];
  pix(scene, 'heart', heart, { k: '#2a0a12', f: '#ff3a50', w: '#ffd8de' }, 4);
  pix(scene, 'heart_empty', heart, { k: '#2a0a12', f: '#3a2432', w: '#3a2432' }, 4);
  pix(scene, 'heart_half', heart.map((r) => [...r].map((ch, x) => (ch === 'f' && x > 3 ? 'e' : ch)).join('')), { k: '#2a0a12', f: '#ff3a50', e: '#3a2432', w: '#ffd8de' }, 4);
  // 톱니바퀴
  canvasTex(scene, 'ic_gear', 48, 48, (c) => {
    c.translate(24, 24);
    c.fillStyle = '#d9cfee';
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      c.fillRect(-5, -22, 10, 10);
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 15, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#35285a';
    c.beginPath();
    c.arc(0, 0, 6, 0, Math.PI * 2);
    c.fill();
  });
  // 마법진 (흰색 → 틴트로 색 입힘)
  canvasTex(scene, 'magic', 256, 256, (c) => drawMagicCircle(c));
  // 성벽
  canvasTex(scene, 'wall', W, 64, (c) => drawWall(c));
}

function drawMagicCircle(c: CanvasRenderingContext2D) {
  const R = 124;
  c.translate(128, 128);
  c.strokeStyle = '#ffffff';
  c.fillStyle = '#ffffff';
  c.shadowColor = '#ffffff';
  c.shadowBlur = 6;
  const ring = (r: number, w: number) => {
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  };
  ring(R, 4);
  ring(R - 10, 2);
  ring(R - 34, 3);
  ring(42, 2);
  // 바깥 띠의 룬 문자 (짧은 획 조합)
  for (let i = 0; i < 24; i++) {
    c.save();
    c.rotate((i / 24) * Math.PI * 2);
    c.translate(0, -(R - 22));
    c.lineWidth = 2;
    c.beginPath();
    const v = i % 4;
    c.moveTo(-4, -6);
    c.lineTo(v === 0 ? 4 : 0, 6);
    if (v !== 1) (c.moveTo(4, -6), c.lineTo(-2, 2));
    if (v === 2 || v === 3) (c.moveTo(-5, 0), c.lineTo(5, 0));
    c.stroke();
    c.restore();
  }
  // 육망성
  c.lineWidth = 3;
  for (const off of [0, Math.PI / 3]) {
    c.beginPath();
    for (let k = 0; k <= 3; k++) {
      const a = off + (k * 2 * Math.PI) / 3 - Math.PI / 2;
      const x = Math.cos(a) * (R - 34);
      const y = Math.sin(a) * (R - 34);
      k ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  // 꼭짓점 점
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2;
    c.beginPath();
    c.arc(Math.cos(a) * (R - 34), Math.sin(a) * (R - 34), 5, 0, Math.PI * 2);
    c.fill();
  }
  // 가운데 눈 모양
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 6, 0, Math.PI * 2);
  c.fill();
}

function drawWall(c: CanvasRenderingContext2D) {
  const h = 64;
  // 몸통 돌벽
  c.fillStyle = '#4a3f66';
  c.fillRect(0, 14, W, h - 14);
  // 성가퀴(위쪽 요철)
  for (let x = 0; x < W; x += 48) {
    c.fillStyle = '#5c5080';
    c.fillRect(x + 4, 0, 28, 18);
    c.fillStyle = '#6e6296';
    c.fillRect(x + 4, 0, 28, 4);
  }
  // 벽돌 줄눈
  c.fillStyle = '#2e2645';
  for (let row = 0; row < 4; row++) {
    const y = 18 + row * 12;
    c.fillRect(0, y, W, 2);
    for (let x = (row % 2) * 24; x < W; x += 48) c.fillRect(x, y, 2, 12);
  }
  // 윗면 하이라이트
  c.fillStyle = '#7a6ea6';
  c.fillRect(0, 14, W, 3);
  // 가운데 성문
  const gx = W / 2;
  c.fillStyle = '#2a1d14';
  c.beginPath();
  c.moveTo(gx - 40, h);
  c.lineTo(gx - 40, 34);
  c.arc(gx, 34, 40, Math.PI, 0);
  c.lineTo(gx + 40, h);
  c.fill();
  c.fillStyle = '#6b4a2a';
  for (let x = gx - 34; x < gx + 34; x += 12) c.fillRect(x, 30, 8, h - 30);
  c.fillStyle = '#c8a040';
  c.fillRect(gx - 36, 44, 72, 4);
  // 횃불
  for (const tx of [gx - 70, gx + 66]) {
    c.fillStyle = '#5a3a20';
    c.fillRect(tx, 26, 4, 16);
    c.fillStyle = '#ffb040';
    c.fillRect(tx - 2, 18, 8, 8);
    c.fillStyle = '#fff0a0';
    c.fillRect(tx, 20, 4, 4);
  }
}
