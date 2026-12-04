import { Preferences } from '@capacitor/preferences';
import { UNITS, UNIT_IDS, RARITY_COPIES, MAX_AWAKEN } from '../data/units';
import type { Grant } from '../data/shop';
import type { Rarity } from '../data/units';
import { pull, PullResult, OVERFLOW_GEMS, LOG_SIZE, SUMMON_COST_1, SUMMON_COST_10 } from './gacha';
import type { Rng } from './Bag';

export const BAG_SIZE = 8;
export const START_GEMS = 500;

export interface SaveData {
  version: 1;
  gold: number;
  /** 소환 재화 */
  gems: number;
  levels: Record<string, number>;
  /** 특별 용사 보유 수 (1 = 보유, 2 이상 = 각성) */
  owned: Record<string, number>;
  /** 마지막 전설 이후 소환 횟수 (천장) */
  pity: number;
  bag: string[];
  /** 스테이지 id → 최고 별 개수(0~3) */
  stars: Record<number, number>;
  /** 지급 완료한 결제 id (중복 지급 방지) */
  purchases: string[];
  /** 구매한 1회 한정 상품 */
  oneTime: string[];
  /** 월정액 만료 시각(ms) / 마지막 수령 날짜 */
  monthlyUntil: number;
  monthlyLast: string;
  /** 최근 소환 기록 (최신이 뒤). 문의 대응·유저 확인용 */
  summonLog: SummonLogEntry[];
  /** 보상형 광고 하루 시청 횟수 (날짜가 바뀌면 초기화) */
  adDay: string;
  adCount: Record<string, number>;
}

export interface SummonLogEntry {
  /** 시각(ms) */
  t: number;
  id: string;
  r: Rarity;
  /** 천장으로 확정된 결과 */
  p?: 1;
  /** 최대 각성 초과로 보석 환급된 양 */
  g?: number;
}

const KEY = 'riftstack.save.v1';

/**
 * 앱(WebView)의 localStorage 는 OS가 정리할 수 있어서, 네이티브 저장소(Preferences)에 이중 저장한다.
 * 게임 시작 전에 한 번 호출 → 네이티브 쪽 데이터를 localStorage 로 복원.
 */
export async function restoreFromNative() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value && !localStorage.getItem(KEY)) localStorage.setItem(KEY, value);
  } catch {
    /* 웹 환경 등 */
  }
}

function defaults(): SaveData {
  return {
    version: 1,
    gold: 0,
    gems: START_GEMS,
    levels: Object.fromEntries(UNIT_IDS.map((id) => [id, 1])),
    owned: {},
    pity: 0,
    bag: ['knight', 'knight', 'archer', 'archer', 'spear', 'priest', 'mage', 'bomber'],
    stars: {},
    purchases: [],
    oneTime: [],
    monthlyUntil: 0,
    monthlyLast: '',
    summonLog: [],
    adDay: '',
    adCount: {},
  };
}

let cache: SaveData | null = null;

export function load(): SaveData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? { ...defaults(), ...JSON.parse(raw) } : defaults();
  } catch {
    cache = defaults();
  }
  for (const id of UNIT_IDS) cache!.levels[id] ??= 1;
  return cache!;
}

export function persist() {
  if (!cache) return;
  const raw = JSON.stringify(cache);
  localStorage.setItem(KEY, raw);
  Preferences.set({ key: KEY, value: raw }).catch(() => {});
}

export function clearedStage(s: SaveData): number {
  let n = 0;
  while ((s.stars[n + 1] ?? 0) > 0) n++;
  return n;
}

export function isUnlocked(s: SaveData, unitId: string): boolean {
  const d = UNITS[unitId];
  if (d.rarity !== 'common') return (s.owned[unitId] ?? 0) > 0;
  return clearedStage(s) >= d.unlockStage;
}

/** 각성 단계 (보유 수 - 1, 최대 MAX_AWAKEN) */
export function awakenOf(s: SaveData, unitId: string): number {
  return Math.min(MAX_AWAKEN, Math.max(0, (s.owned[unitId] ?? 0) - 1));
}

export function maxCopies(unitId: string): number {
  return RARITY_COPIES[UNITS[unitId].rarity];
}

export function bagValid(s: SaveData): boolean {
  return (
    s.bag.length === BAG_SIZE &&
    s.bag.every((id) => isUnlocked(s, id) && s.bag.filter((b) => b === id).length <= maxCopies(id))
  );
}

const DAY = 24 * 60 * 60 * 1000;
const today = () => new Date().toISOString().slice(0, 10);

export function applyGrant(s: SaveData, g: Grant) {
  s.gems += g.gems ?? 0;
  s.gold += g.gold ?? 0;
  if (g.monthlyDays) {
    s.monthlyUntil = Math.max(Date.now(), s.monthlyUntil) + g.monthlyDays * DAY;
    s.monthlyLast = today(); // 구매 당일분은 즉시 지급 보석에 포함
  }
}

/** 월정액 일일 보석. 받았으면 지급량 반환 */
export function claimMonthly(s: SaveData): number {
  if (Date.now() > s.monthlyUntil || s.monthlyLast === today()) return 0;
  s.monthlyLast = today();
  s.gems += 100;
  persist();
  return 100;
}

export function monthlyDaysLeft(s: SaveData): number {
  return Math.max(0, Math.ceil((s.monthlyUntil - Date.now()) / DAY));
}

/** 가방 용사들의 평균 "실질 레벨" (각성 포함) — 권장 레벨과 비교용 */
export function bagLevel(s: SaveData): number {
  const muls = s.bag.map((id) => (1 + 0.15 * ((s.levels[id] ?? 1) - 1)) * (1 + 0.15 * awakenOf(s, id)));
  const avg = muls.reduce((a, b) => a + b, 0) / Math.max(1, muls.length);
  return Math.floor((avg - 1) / 0.15 + 1);
}

export type SummonOutcome = { kind: 'new' } | { kind: 'awaken'; level: number } | { kind: 'refund'; gems: number };

/**
 * 소환 1건을 원자적으로 처리: 보석 차감 → 추첨 → 보유/각성/환급 반영 → 기록 → 저장.
 * 연출 전에 저장까지 끝내므로 연출 중 앱이 꺼져도 결과는 보존된다.
 */
export function performSummon(
  s: SaveData,
  n: 1 | 10,
  rng: Rng = Math.random,
): { results: PullResult[]; outcomes: SummonOutcome[] } | { error: string } {
  const cost = n === 1 ? SUMMON_COST_1 : SUMMON_COST_10;
  if (s.gems < cost) return { error: '보석이 부족해요' };
  s.gems -= cost;
  const { results, pity } = pull(n, s.pity, rng);
  s.pity = pity;
  const now = Date.now();
  const outcomes = results.map((r): SummonOutcome => {
    const before = s.owned[r.id] ?? 0;
    const entry: SummonLogEntry = { t: now, id: r.id, r: r.rarity };
    if (r.pityHit) entry.p = 1;
    let out: SummonOutcome;
    if (before >= MAX_AWAKEN + 1) {
      const gems = OVERFLOW_GEMS[r.rarity as keyof typeof OVERFLOW_GEMS];
      s.gems += gems;
      entry.g = gems;
      out = { kind: 'refund', gems };
    } else {
      s.owned[r.id] = before + 1;
      out = before === 0 ? { kind: 'new' } : { kind: 'awaken', level: before };
    }
    s.summonLog.push(entry);
    return out;
  });
  if (s.summonLog.length > LOG_SIZE) s.summonLog.splice(0, s.summonLog.length - LOG_SIZE);
  persist();
  return { results, outcomes };
}
