/**
 * 전투 스킬: 적을 처치하면 모든 장착 스킬이 같이 충전된다. 스테이지를 깨면 스킬과 장착 칸이 하나씩 열린다.
 *  - aim 'none'  누르면 바로 나간다 (목표는 자동)
 *  - aim 'point' 버튼을 누르고 원하는 곳을 탭 (또는 버튼에서 끌어다 놓기)
 *  - aim 'lane'  세로 줄을 고른다
 *  - aim 'row'   가로 줄을 고른다
 * 속성(el)이 몬스터의 약점과 맞으면 피해 1.5배 → 스테이지마다 들고 갈 스킬이 달라진다
 */
import { ENEMIES, Element, horde } from './enemies';
import type { StageDef } from './stages';

export type SkillId = 'bolt' | 'chain' | 'log' | 'lance' | 'frost' | 'heal' | 'meteor' | 'cannon' | 'spike' | 'firewall' | 'beam' | 'guard';

export interface SkillDef {
  id: SkillId;
  name: string;
  desc: string;
  aim: 'none' | 'point' | 'lane' | 'row';
  /** 조준할 때 화면 위에 나오는 말 */
  hint?: string;
  /** 속성. 없으면 도움 스킬 */
  el?: Element;
  /** 충전에 필요한 처치 수 */
  need: number;
  /** 피해 (적 배율을 곱하기 전) */
  dmg: number;
  /** 이 스테이지를 클리어하면 열림 */
  unlock: number;
  color: number;
}

/** 열리는 순서대로 */
export const SKILLS: Record<SkillId, SkillDef> = {
  chain: { id: 'chain', name: '번개 사슬', desc: '성벽에 가까운 적부터 8마리에게 번개가 튄다', aim: 'none', el: 'volt', need: 22, dmg: 28, unlock: 0, color: 0x6fd0ff },
  log: { id: 'log', name: '통나무 굴리기', desc: '고른 세로 줄의 적을 위로 밀어내며 피해를 준다', aim: 'lane', hint: '통나무를 굴릴 줄을 누르세요', el: 'force', need: 26, dmg: 14, unlock: 1, color: 0xd99a52 },
  bolt: { id: 'bolt', name: '균열 낙뢰', desc: '고른 곳에 큰 번개. 맞은 적은 느려진다', aim: 'point', hint: '번개를 떨어뜨릴 곳을 누르세요', el: 'volt', need: 24, dmg: 30, unlock: 2, color: 0xb9a0ff },
  lance: { id: 'lance', name: '빛의 창', desc: '가장 체력이 높은 적 하나를 꿰뚫는다', aim: 'none', el: 'light', need: 20, dmg: 220, unlock: 3, color: 0xffe07a },
  meteor: { id: 'meteor', name: '운석 낙하', desc: '고른 곳에 운석이 떨어져 넓게 터지고 3초 동안 불탄다', aim: 'point', hint: '운석을 떨어뜨릴 곳을 누르세요', el: 'fire', need: 26, dmg: 36, unlock: 5, color: 0xff7a4a },
  frost: { id: 'frost', name: '서리 폭풍', desc: '모든 적을 2초 동안 얼린다', aim: 'none', el: 'ice', need: 28, dmg: 14, unlock: 7, color: 0xa8ecff },
  cannon: { id: 'cannon', name: '성벽 포격', desc: '성벽에서 포탄 6발을 적이 많은 곳에 쏜다', aim: 'none', el: 'force', need: 26, dmg: 13, unlock: 9, color: 0xc8b090 },
  heal: { id: 'heal', name: '치유의 종', desc: '모든 용사의 체력을 40% 회복한다', aim: 'none', need: 30, dmg: 0, unlock: 12, color: 0x86e89a },
  spike: { id: 'spike', name: '얼음 가시', desc: '고른 세로 줄에 가시가 솟는다. 맞은 적은 4초 느려진다', aim: 'lane', hint: '가시가 솟을 줄을 누르세요', el: 'ice', need: 24, dmg: 30, unlock: 15, color: 0x7fd4f5 },
  firewall: { id: 'firewall', name: '불의 장벽', desc: '고른 높이에 5초 동안 불길을 깐다. 지나는 적이 불탄다', aim: 'row', hint: '불길을 깔 높이를 누르세요', el: 'fire', need: 26, dmg: 16, unlock: 19, color: 0xff9a3a },
  beam: { id: 'beam', name: '심판의 빛', desc: '고른 세로 줄에 빛기둥이 네 번 내리꽂힌다', aim: 'lane', hint: '빛을 내릴 줄을 누르세요', el: 'light', need: 26, dmg: 20, unlock: 24, color: 0xfff0a8 },
  guard: { id: 'guard', name: '수호의 방패', desc: '6초 동안 용사가 받는 피해가 절반이고 성벽은 다치지 않는다', aim: 'none', need: 32, dmg: 0, unlock: 28, color: 0x8fb4ff },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const DEFAULT_SKILLS: SkillId[] = ['chain', 'log', 'bolt'];
/** 장착 칸이 열리는 스테이지 (처음 1칸 → 1단계 2칸 → 4단계 3칸) */
export const SLOT_UNLOCK = [0, 1, 4];
export const SKILL_SLOTS = SLOT_UNLOCK.length;
export const skillSlots = (cleared: number) => SLOT_UNLOCK.filter((n) => cleared >= n).length;

/** 장착 목록 정리: 모르는 것·중복·아직 안 열린 것을 빼고, 열린 칸 수만큼 기본 스킬로 채운다 */
export function cleanSkills(raw: unknown, cleared: number): SkillId[] {
  const ok = (id: unknown): id is SkillId => typeof id === 'string' && Object.hasOwn(SKILLS, id) && SKILLS[id as SkillId].unlock <= cleared;
  const list = (Array.isArray(raw) ? raw.slice(0, 20) : []).filter(ok);
  return [...new Set([...list, ...DEFAULT_SKILLS.filter(ok)])].slice(0, skillSlots(cleared));
}

/** 이 스테이지 몬스터들의 약점: 총 체력이 많은 속성부터 (비율 0~1) */
export function stageWeakness(stage: StageDef): { el: Element; share: number }[] {
  const sum = new Map<Element, number>();
  let all = 0;
  for (const w of stage.waves)
    for (const [id, n] of w.spawns) {
      const e = ENEMIES[id];
      const hp = e.hp * horde(id, n);
      all += hp;
      if (e.weak) sum.set(e.weak, (sum.get(e.weak) ?? 0) + hp);
    }
  return [...sum].map(([el, hp]) => ({ el, share: hp / all })).sort((a, b) => b.share - a.share);
}

/** 추천 스킬: 지금 열린 공격 스킬 중 이 스테이지의 약점 상위 두 속성에 맞는 것 */
export function recommendSkills(stage: StageDef, cleared: number): SkillId[] {
  const top = stageWeakness(stage).slice(0, 2).map((w) => w.el);
  return top.flatMap((el) => SKILL_IDS.filter((id) => SKILLS[id].el === el && SKILLS[id].unlock <= cleared)).slice(0, SKILL_SLOTS);
}
