import Phaser from 'phaser';
import { SPRITES, renderSprite } from '../art/pixels';
import { UNIT_IDS } from '../data/units';
import { ENEMIES } from '../data/enemies';
import { STAGES_PER_CHAPTER } from '../data/stages';
import { W, H, drawBox, roundRectPath } from '../ui/theme';
import { drawBackground, BgId } from '../art/backgrounds';
import { makeFx } from '../art/fx';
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

/** 자세 그림: src/assets/sprites/<id>_<자세>.png. 있는 것만 쓴다 */
const POSES = ['atk0', 'atk1', 'atk', 'atk3', 'atk20', 'atk2', 'hurt', 'win', 'down', 'walk1', 'walk2'];

/** 배경 그림: src/assets/bg/<ch1~ch6|endless>.webp, 없으면 코드로 그린 배경 */
const bgFiles = import.meta.glob('../assets/bg/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const bgUrl = (id: string) => bgFiles[`../assets/bg/${id}.webp`];

/** 스테이지 배경: 챕터 안에서 1~3 / 4~6 / 7~9 / 보스마다 다른 그림(ch1_1~ch1_4). 아직 없는 구간은 바로 앞 구간 그림, 그것도 없으면 챕터 기본 배경 */
export function stageBg(chapter: number, id: number, boss: boolean): string {
  const part = boss ? 4 : Math.min(3, Math.ceil((((id - 1) % STAGES_PER_CHAPTER) + 1) / 3));
  for (let n = part; n > 0; n--) if (bgUrl(`ch${chapter}_${n}`)) return `ch${chapter}_${n}`;
  return `ch${chapter}`;
}

/** 무한 균열 배경: 8웨이브마다 더 깊은 풍경 (endless_1~endless_4) */
export function endlessBg(waveIdx: number): string {
  for (let n = Math.min(4, 1 + Math.floor(waveIdx / 8)); n > 0; n--) if (bgUrl(`endless_${n}`)) return `endless_${n}`;
  return 'endless';
}

/** 구간별 배경은 한 장이 메모리 약 3.7MB 라서 전투에 들어갈 때 그 한 장만 불러오고, 앞서 쓰던 것은 지운다 */
export function loadStageBg(scene: Phaser.Scene, id: string) {
  for (const k of scene.textures.getTextureKeys()) if (/^bg_(ch\d|endless)_\d$/.test(k) && k !== `bg_${id}`) scene.textures.remove(k);
  if (/_\d$/.test(id) && !scene.textures.exists(`bg_${id}`)) scene.load.image(`bg_${id}`, bgUrl(id));
}

/** 배경 텍스처 이름. 코드 배경은 처음 쓸 때 만든다 (시작이 느려지지 않게) */
export function ensureBg(scene: Phaser.Scene, id: BgId | string): string {
  const key = `bg_${id}`;
  if (!scene.textures.exists(key) && /_\d$/.test(id)) return ensureBg(scene, id.slice(0, -2)); // 불러오지 못했으면 챕터 기본 배경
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
      for (const id of [base, ...POSES.map((p) => `${base}_${p}`)]) {
        const url = overrideUrl(id);
        if (url) this.load.image(texKey(id), url);
      }
    for (const [path, url] of Object.entries(bgFiles)) if (!/_\d\.webp$/.test(path)) this.load.image(`bg_${path.split('/').pop()!.replace('.webp', '')}`, url);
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
    makeFx(this);

    this.scene.start('Menu');
  }
}

/** 전투 화면 질감 (단색 대신) */
function drawBattleUi(scene: Phaser.Scene) {
  // 상단 HUD 띠: 반투명 남색 → 아래로 갈수록 사라져 전장이 답답하지 않게
  canvasTex(scene, 'hud_band', W, 124, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 124);
    g.addColorStop(0, 'rgba(22,30,50,0.95)');
    g.addColorStop(0.72, 'rgba(26,36,60,0.86)');
    g.addColorStop(1, 'rgba(26,36,60,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, 124);
  });
  // 하단 조작판
  canvasTex(scene, 'panel_bottom', W, H - 1062, (c) => {
    const h = H - 1062;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a4a6c');
    g.addColorStop(0.12, '#2b3856');
    g.addColorStop(1, '#1a2338');
    c.fillStyle = g;
    c.fillRect(0, 0, W, h);
    c.fillStyle = '#141b2c';
    c.fillRect(0, 0, W, 4);
    c.fillStyle = '#8fa6d0';
    c.fillRect(0, 4, W, 2);
  });
  // 용사 진형이 서는 돌 발판
  canvasTex(scene, 'deck', 604, 420, (c) => {
    c.fillStyle = 'rgba(16,24,40,0.3)';
    roundRectPath(c, 4, 10, 596, 408, 26);
    c.fill();
    const g = c.createLinearGradient(0, 0, 0, 414);
    g.addColorStop(0, '#8c9bb8');
    g.addColorStop(1, '#5d6c8c');
    c.fillStyle = g;
    roundRectPath(c, 6, 4, 592, 408, 24);
    c.fill();
    c.fillStyle = '#4a5876';
    roundRectPath(c, 13, 13, 578, 392, 18);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(30, 7);
    c.lineTo(574, 7);
    c.stroke();
  });
  // 옆 성탑
  canvasTex(scene, 'tower', 84, 206, (c) => {
    const body = c.createLinearGradient(0, 0, 84, 0);
    body.addColorStop(0, '#6d7d9e');
    body.addColorStop(0.5, '#93a3c2');
    body.addColorStop(1, '#55637f');
    c.fillStyle = '#26304a';
    c.fillRect(8, 54, 68, 152);
    c.fillStyle = body;
    c.fillRect(11, 57, 62, 149);
    c.fillStyle = 'rgba(38,48,74,0.45)';
    for (let y = 74, k = 0; y < 206; y += 18, k++) {
      c.fillRect(11, y, 62, 2);
      for (let x = 11 + (k % 2) * 12; x < 73; x += 24) c.fillRect(x, y, 2, 18);
    }
    c.fillStyle = '#26304a';
    c.fillRect(1, 34, 82, 30);
    c.fillStyle = body;
    c.fillRect(4, 40, 76, 21);
    for (const x of [1, 31, 61]) {
      c.fillStyle = '#26304a';
      c.fillRect(x, 20, 22, 24);
      c.fillStyle = '#a9b8d4';
      c.fillRect(x + 3, 23, 16, 20);
    }
    // 깃발
    c.fillStyle = '#7a5230';
    c.fillRect(40, 0, 4, 34);
    c.fillStyle = '#e8944a';
    c.beginPath();
    c.moveTo(44, 1);
    c.lineTo(72, 9);
    c.lineTo(44, 18);
    c.fill();
    // 창문 불빛
    c.fillStyle = '#26304a';
    roundRectPath(c, 32, 92, 20, 34, 10);
    c.fill();
    c.fillStyle = '#ffd27a';
    roundRectPath(c, 36, 97, 12, 26, 6);
    c.fill();
  });
  // 보드 칸: 밝은 돌판
  canvasTex(scene, 'cell', 128, 92, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 92);
    g.addColorStop(0, '#6b7a99');
    g.addColorStop(1, '#7f8fae');
    c.fillStyle = '#3b4762';
    roundRectPath(c, 0, 0, 128, 92, 14);
    c.fill();
    c.fillStyle = g;
    roundRectPath(c, 2, 4, 124, 86, 12);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(16, 88);
    c.lineTo(112, 88);
    c.stroke();
  });
  // 선택한 열 강조 (위로 갈수록 옅어지는 빛 기둥)
  canvasTex(scene, 'col_hl', 136, 460, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 460);
    g.addColorStop(0, 'rgba(255,236,170,0)');
    g.addColorStop(0.25, 'rgba(255,236,170,0.16)');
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
  canvasTex(scene, 'badge', 70, 44, (c) => drawBox(c, 4, 3, 60, 34, 17, 0x2a0f1e, 0xf06a62, false));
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
  c.fillStyle = '#6f7f9f';
  c.fillRect(0, 14, W, h - 14);
  // 성가퀴(위쪽 요철)
  for (let x = 0; x < W; x += 48) {
    c.fillStyle = '#8494b4';
    c.fillRect(x + 4, 0, 28, 18);
    c.fillStyle = '#a9b8d4';
    c.fillRect(x + 4, 0, 28, 4);
  }
  // 벽돌 줄눈
  c.fillStyle = '#4a5876';
  for (let row = 0; row < 4; row++) {
    const y = 18 + row * 12;
    c.fillRect(0, y, W, 2);
    for (let x = (row % 2) * 24; x < W; x += 48) c.fillRect(x, y, 2, 12);
  }
  // 윗면 하이라이트
  c.fillStyle = '#b8c6e0';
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
