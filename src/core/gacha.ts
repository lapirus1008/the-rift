/**
 * 특별 용사 소환 (확률형).
 * 확률은 게임 안 "확률 정보" 화면에 그대로 노출한다 (국내 확률형 아이템 정보 표시 의무 대응).
 */
import { UNITS, SPECIAL_IDS, Rarity } from '../data/units';
import type { Rng } from './Bag';

export const SUMMON_COST_1 = 100;
export const SUMMON_COST_10 = 1000;
/** 등급 확률 (합 = 1) */
export const RATES: Record<Exclude<Rarity, 'common'>, number> = { rare: 0.77, epic: 0.2, legend: 0.03 };
/** 천장: 이 횟수 안에 전설이 안 나오면 이번 소환은 전설 확정 */
export const PITY = 60;
/** 최대 각성(보유 MAX_AWAKEN+1)을 넘는 중복은 보석으로 돌려준다 */
export const OVERFLOW_GEMS: Record<Exclude<Rarity, 'common'>, number> = { rare: 10, epic: 30, legend: 100 };
/** 소환 기록 보관 개수 */
export const LOG_SIZE = 100;

/**
 * 천장을 포함한 실제 전설 획득률 (장기 평균).
 * 전설까지 걸리는 평균 횟수 = Σ_{k=0}^{PITY-1} (1-p)^k
 */
export function effectiveLegend(): { avgPulls: number; rate: number } {
  const q = 1 - RATES.legend;
  const avgPulls = (1 - Math.pow(q, PITY)) / RATES.legend;
  return { avgPulls, rate: 1 / avgPulls };
}

export function poolOf(r: Rarity): string[] {
  return SPECIAL_IDS.filter((id) => UNITS[id].rarity === r);
}

/** 용사별 개별 확률 (확률 정보 화면용) */
export function perUnitRates(): { id: string; rarity: Rarity; rate: number }[] {
  return (Object.keys(RATES) as (keyof typeof RATES)[]).flatMap((r) => {
    const pool = poolOf(r);
    return pool.map((id) => ({ id, rarity: r as Rarity, rate: RATES[r] / pool.length }));
  });
}

export interface PullResult {
  id: string;
  rarity: Rarity;
  pityHit: boolean;
}

function pickRarity(rng: Rng): keyof typeof RATES {
  const x = rng();
  if (x < RATES.legend) return 'legend';
  if (x < RATES.legend + RATES.epic) return 'epic';
  return 'rare';
}

function pickFrom(r: Rarity, rng: Rng): string {
  const pool = poolOf(r);
  return pool[Math.floor(rng() * pool.length)];
}

/** pity = 마지막 전설 이후 소환 횟수. 결과와 갱신된 pity 반환 */
export function pull(count: 1 | 10, pity: number, rng: Rng = Math.random): { results: PullResult[]; pity: number } {
  const results: PullResult[] = [];
  for (let i = 0; i < count; i++) {
    pity++;
    let r: Rarity = pickRarity(rng);
    let pityHit = false;
    if (r !== 'legend' && pity >= PITY) {
      r = 'legend';
      pityHit = true;
    }
    // 10연 소환은 영웅 이상 1개 확정: 앞 9개가 모두 희귀이고 10번째도 희귀면 영웅으로 올림
    // (공개 문구: 이 경우 10번째 결과는 전설 3% / 영웅 97%)
    if (count === 10 && i === 9 && r === 'rare' && results.every((x) => x.rarity === 'rare')) r = 'epic';
    if (r === 'legend') pity = 0;
    results.push({ id: pickFrom(r, rng), rarity: r, pityHit });
  }
  return { results, pity };
}
