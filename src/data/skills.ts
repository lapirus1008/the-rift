/**
 * 전투 스킬: 적을 처치하면 모든 장착 스킬이 같이 충전된다. 3개를 골라 들고 간다.
 *  - aim 'none'  누르면 바로 나간다 (목표는 자동)
 *  - aim 'point' 버튼을 누르고 원하는 곳을 탭 (또는 버튼에서 끌어다 놓기)
 *  - aim 'lane'  세로 줄을 고른다
 */
export type SkillId = 'bolt' | 'chain' | 'log' | 'lance' | 'frost' | 'heal';

export interface SkillDef {
  id: SkillId;
  name: string;
  desc: string;
  aim: 'none' | 'point' | 'lane';
  /** 충전에 필요한 처치 수 */
  need: number;
  /** 피해 (적 배율을 곱하기 전) */
  dmg: number;
  /** 이 스테이지를 클리어하면 열림 */
  unlock: number;
  color: number;
}

export const SKILLS: Record<SkillId, SkillDef> = {
  chain: { id: 'chain', name: '번개 사슬', desc: '성벽에 가까운 적부터 8마리에게 번개가 튄다', aim: 'none', need: 22, dmg: 28, unlock: 0, color: 0x6fd0ff },
  log: { id: 'log', name: '통나무 굴리기', desc: '고른 줄의 적을 위로 밀어내며 피해를 준다', aim: 'lane', need: 24, dmg: 16, unlock: 0, color: 0xd99a52 },
  bolt: { id: 'bolt', name: '균열 낙뢰', desc: '고른 곳에 큰 번개. 맞은 적은 느려진다', aim: 'point', need: 24, dmg: 30, unlock: 0, color: 0xb9a0ff },
  lance: { id: 'lance', name: '빛의 창', desc: '가장 체력이 높은 적 하나를 꿰뚫는다', aim: 'none', need: 20, dmg: 190, unlock: 3, color: 0xffe07a },
  frost: { id: 'frost', name: '서리 폭풍', desc: '모든 적을 2초 동안 얼린다', aim: 'none', need: 30, dmg: 7, unlock: 7, color: 0xa8ecff },
  heal: { id: 'heal', name: '치유의 종', desc: '모든 용사의 체력을 40% 회복한다', aim: 'none', need: 30, dmg: 0, unlock: 12, color: 0x86e89a },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const SKILL_SLOTS = 3;
export const DEFAULT_SKILLS: SkillId[] = ['chain', 'log', 'bolt'];

/** 장착 목록 정리: 모르는 것·중복·아직 안 열린 것을 빼고 기본 스킬로 채운다 */
export function cleanSkills(raw: unknown, cleared: number): SkillId[] {
  const ok = (id: unknown): id is SkillId => typeof id === 'string' && Object.hasOwn(SKILLS, id) && SKILLS[id as SkillId].unlock <= cleared;
  const list = (Array.isArray(raw) ? raw.slice(0, 20) : []).filter(ok);
  return [...new Set([...list, ...DEFAULT_SKILLS])].slice(0, SKILL_SLOTS);
}
