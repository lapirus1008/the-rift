/** 업적: 오래 쌓이는 목표. 단계마다 보석을 한 번씩 준다 */
export type StatId = 'kills' | 'merges' | 'star4' | 'skills' | 'clears' | 'bosses' | 'summons' | 'supports';

export interface Achievement {
  id: string;
  name: string;
  /** {n} 자리에 목표 수가 들어간다 */
  desc: string;
  goals: number[];
  gems: number[];
}

const G5 = [10, 10, 20, 20, 30];
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'stage', name: '균열 탐험가', desc: '스테이지 {n}까지 클리어', goals: [5, 15, 30, 45, 60], gems: G5 },
  { id: 'stars', name: '별 수집가', desc: '별 {n}개 모으기', goals: [15, 45, 90, 135, 180], gems: G5 },
  { id: 'endless', name: '끝없는 도전', desc: '무한 균열 {n}웨이브 막기', goals: [5, 10, 15, 20, 30], gems: G5 },
  { id: 'kills', name: '몬스터 사냥꾼', desc: '몬스터 {n}마리 처치', goals: [100, 1000, 5000, 20000, 50000], gems: G5 },
  { id: 'bosses', name: '거인 사냥꾼', desc: '보스 {n}마리 처치', goals: [1, 5, 20, 50, 100], gems: G5 },
  { id: 'merges', name: '합체 장인', desc: '용사 {n}번 합체', goals: [30, 200, 1000, 3000, 8000], gems: G5 },
  { id: 'star4', name: '전설의 4성', desc: '4성 용사 {n}번 완성', goals: [1, 5, 20, 60, 150], gems: G5 },
  { id: 'skills', name: '낙뢰술사', desc: '균열 낙뢰 {n}번 사용', goals: [10, 100, 400, 1000, 3000], gems: G5 },
  { id: 'heroes', name: '용사단장', desc: '용사 {n}종 모으기', goals: [8, 9, 11, 13, 14], gems: G5 },
  { id: 'supports', name: '든든한 동료', desc: '지원군과 {n}번 함께 싸우기', goals: [1, 10, 30, 100, 300], gems: G5 },
];
/** 도감: 몬스터를 처음 처치하면 한 번 받는 보석 */
export const CODEX_GEMS = 5;
