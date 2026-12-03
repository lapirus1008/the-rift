import { Preferences } from '@capacitor/preferences';
import { UNITS, UNIT_IDS, RARITY_COPIES, MAX_AWAKEN } from '../data/units';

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
