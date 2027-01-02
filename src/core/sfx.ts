/**
 * 효과음 — 음원 파일 없이 WebAudio로 즉석 합성 (용량 0, 저작권 걱정 없음).
 * 8비트 게임 느낌의 짧은 사각파/삼각파/노이즈.
 */
import { load, persist } from './save';

let ctx: AudioContext | null = null;
/** 효과음 */
let master: GainNode | null = null;
/** 배경음 */
let music: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
const lastPlay = new Map<string, number>();

/** 단계(0~4) → 음량 */
const VOL = [0, 0.18, 0.35, 0.55, 0.8];

function ac(): AudioContext | null {
  if (!ctx) {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = VOL[load().settings.sfx];
      master.connect(ctx.destination);
      music = ctx.createGain();
      music.gain.value = VOL[load().settings.bgm] * 0.5;
      music.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

/** 같은 소리가 너무 자주 겹치지 않게 (타격음 수십 개 동시 재생 방지) */
function throttle(key: string, ms: number): boolean {
  const now = performance.now();
  if (now - (lastPlay.get(key) ?? -1e9) < ms) return false;
  lastPlay.set(key, now);
  return true;
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.12, slideTo?: number, delay = 0, out?: GainNode) {
  if (!out && load().settings.sfx === 0) return;
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out ?? master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.15, cutoff = 1800, delay = 0, out?: GainNode) {
  if (!out && load().settings.sfx === 0) return;
  const c = ac();
  if (!c || !master) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(80, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out ?? master!);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const arp = (notes: number[], step: number, type: OscillatorType = 'square', vol = 0.1, len = step * 1.6) =>
  notes.forEach((n, i) => tone(n, len, type, vol, undefined, i * step));

export const sfx = {
  click: () => throttle('click', 40) && tone(880, 0.05, 'square', 0.06),
  drop: () => (tone(300, 0.12, 'triangle', 0.18, 90), noise(0.08, 0.08, 900)),
  merge: (star: number) => arp(star >= 4 ? [523, 659, 784, 1047, 1319] : [440 + star * 60, 554 + star * 70, 659 + star * 80], 0.06, 'square', 0.1),
  hit: () => throttle('hit', 45) && noise(0.05, 0.05, 2500),
  kill: () => throttle('kill', 60) && tone(520, 0.08, 'square', 0.06, 260),
  boom: () => (noise(0.45, 0.3, 1200), tone(110, 0.35, 'triangle', 0.2, 40)),
  leak: () => throttle('leak', 120) && tone(180, 0.25, 'sawtooth', 0.1, 70),
  skill: () => (noise(0.5, 0.32, 5000), tone(1400, 0.25, 'sawtooth', 0.08, 120)),
  chain: () => (noise(0.35, 0.22, 7000), [0, 0.06, 0.12, 0.18].forEach((d, i) => tone(1500 - i * 160, 0.09, 'sawtooth', 0.06, 300, d))),
  log: () => (noise(0.8, 0.26, 500), [0, 0.12, 0.24, 0.36].forEach((d) => tone(90, 0.1, 'triangle', 0.2, 55, d))),
  lance: () => (tone(1760, 0.24, 'triangle', 0.12, 500), noise(0.2, 0.1, 6000)),
  frost: () => (noise(0.5, 0.18, 9000), arp([1568, 1976, 2349, 2794], 0.05, 'triangle', 0.07)),
  bingo: () => arp([659, 784, 988, 1319, 1568], 0.055, 'square', 0.1),
  ready: () => arp([784, 1175], 0.08, 'triangle', 0.1),
  waveStart: () => arp([330, 392], 0.09, 'square', 0.08),
  waveClear: () => arp([523, 659, 784], 0.08, 'square', 0.09),
  bless: () => arp([659, 880, 1109, 1319], 0.05, 'triangle', 0.12),
  win: () => arp([523, 659, 784, 1047, 784, 1047], 0.11, 'square', 0.1, 0.2),
  lose: () => arp([392, 349, 311, 262], 0.16, 'triangle', 0.14, 0.3),
  coin: () => arp([988, 1319], 0.06, 'square', 0.07),
  summon: (rarity: string) => {
    noise(0.6, 0.15, 3000);
    if (rarity === 'legend') arp([523, 659, 784, 1047, 1319, 1568], 0.08, 'square', 0.11, 0.25);
    else if (rarity === 'epic') arp([523, 659, 784, 1047], 0.08, 'square', 0.1);
    else arp([523, 659], 0.08, 'triangle', 0.1);
  },
  boss: () => (tone(70, 0.8, 'sawtooth', 0.16, 45), noise(0.6, 0.15, 600)),
};

/** 진동 (설정에서 끌 수 있음). 지원하지 않는 기기에서는 무시 */
export function vibrate(ms: number | number[]) {
  if (!load().settings.vib) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* 미지원 */
  }
}

export function setVolume(kind: 'sfx' | 'bgm', level: number) {
  const s = load();
  s.settings[kind] = Math.max(0, Math.min(4, Math.round(level)));
  persist();
  const c = ac();
  if (!c) return;
  if (kind === 'sfx' && master) master.gain.setTargetAtTime(VOL[s.settings.sfx], c.currentTime, 0.05);
  if (kind === 'bgm' && music) {
    music.gain.setTargetAtTime(VOL[s.settings.bgm] * 0.5, c.currentTime, 0.05);
    if (s.settings.bgm > 0) startMusic();
  }
}

export function setVibration(on: boolean) {
  load().settings.vib = on;
  persist();
  if (on) vibrate(40);
}

/** 앱이 백그라운드로 가면 소리 정지, 돌아오면 재개 */
export function pauseAudio(paused: boolean) {
  if (!ctx) return;
  if (paused) void ctx.suspend().catch(() => {});
  else void ctx.resume().catch(() => {});
}

// ── 배경음: 칩튠 루프를 즉석 합성 ─────────────────────────────
// 4마디 코드 진행(Am - F - C - G) 위에 베이스 + 아르페지오. 전투 중에는 템포가 빨라지고 하이햇이 붙는다.
const CHORDS = [
  [220, 261.6, 329.6], // Am
  [174.6, 220, 261.6], // F
  [196, 261.6, 329.6], // C
  [196, 246.9, 293.7], // G
];
let mode: 'menu' | 'battle' = 'menu';
let timer: ReturnType<typeof setInterval> | null = null;
let nextTime = 0;
let step = 0;

function scheduleStep(t: number) {
  if (!ctx || !music) return;
  const bar = Math.floor(step / 8) % 4;
  const chord = CHORDS[bar];
  const i = step % 8;
  const len = mode === 'battle' ? 0.16 : 0.24;
  if (i % 4 === 0) tone(chord[0] / 2, len * 3.5, 'triangle', 0.22, undefined, t - ctx.currentTime, music);
  const arpNote = chord[[0, 1, 2, 1, 0, 2, 1, 2][i]] * (i >= 4 ? 2 : 1);
  tone(arpNote, len * 0.9, 'square', 0.05, undefined, t - ctx.currentTime, music);
  if (mode === 'battle' && i % 2 === 1) noise(0.04, 0.05, 6000, t - ctx.currentTime, music);
  step++;
}

export function startMusic() {
  if (timer || load().settings.bgm === 0) return;
  const c = ac();
  if (!c) return;
  nextTime = c.currentTime + 0.1;
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (load().settings.bgm === 0) return stopMusic();
    const len = mode === 'battle' ? 0.16 : 0.24;
    while (nextTime < ctx.currentTime + 0.3) {
      scheduleStep(nextTime);
      nextTime += len;
    }
  }, 90);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
}

export function setMusicMode(m: 'menu' | 'battle') {
  mode = m;
}
