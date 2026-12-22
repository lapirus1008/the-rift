import { UNITS, levelMul, awakenMul } from '../data/units';
import { SaveData, awakenOf, isUnlocked, BAG_SIZE, maxCopies } from './save';

/**
 * 전투력: 용사 1명 = 100 × 강화 배율 × 각성 배율, 가방 = 8명 합.
 * 권장 전투력(recommendedPower)과 같은 기준이라 숫자를 그대로 비교하면 된다.
 */
export const heroPower = (lv: number, awaken: number) => Math.round(100 * levelMul(lv) * awakenMul(awaken));
export const unitPower = (s: SaveData, id: string) => heroPower(s.levels[id] ?? 1, awakenOf(s, id));
export const bagPower = (s: SaveData, bag = s.bag) => bag.reduce((a, id) => a + unitPower(s, id), 0);

export type Verdict = { text: string; tone: 'good' | 'mid' | 'bad' };
/** 권장 대비 내 전투력 */
export function verdict(mine: number, need: number): Verdict {
  const r = mine / need;
  if (r >= 1.25) return { text: '여유 있어요', tone: 'good' };
  if (r >= 1) return { text: '해볼 만해요', tone: 'good' };
  if (r >= 0.8) return { text: '아슬아슬해요', tone: 'mid' };
  return { text: '강화가 필요해요', tone: 'bad' };
}

/**
 * 추천 편성: 역할 뼈대(탱커 2 · 근접 1 · 지원 1 · 화력 4)를 강한 순으로 채운다.
 * 합체를 노릴 수 있게 같은 용사 2명씩을 우선.
 */
export function suggestBag(s: SaveData): string[] {
  const rarity = { common: 0, rare: 1, epic: 2, legend: 3 } as const;
  const own = Object.keys(UNITS).filter((id) => isUnlocked(s, id));
  const score = (id: string) => unitPower(s, id) * (1 + rarity[UNITS[id].rarity] * 0.25);
  const out: string[] = [];
  const count = (id: string) => out.filter((x) => x === id).length;
  const take = (roles: string[], n: number) => {
    const pool = own.filter((id) => roles.includes(UNITS[id].role)).sort((a, b) => score(b) - score(a));
    for (const id of pool) while (n > 0 && count(id) < Math.min(2, maxCopies(id))) (out.push(id), n--);
  };
  take(['탱커'], 2);
  take(['근접'], 1);
  take(['지원'], 1);
  take(['원거리', '마법'], 4);
  // 모자라면 아무나 강한 순
  for (const id of [...own].sort((a, b) => score(b) - score(a))) while (out.length < BAG_SIZE && count(id) < maxCopies(id)) out.push(id);
  return out.slice(0, BAG_SIZE);
}
