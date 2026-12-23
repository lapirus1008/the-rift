/**
 * 길드 레이드: 1·2웨이브를 막으면 3웨이브에 길드 보스가 나온다. 보스는 쓰러지지 않고, 끝날 때까지 준 피해가 점수.
 *  - 적 강도는 내 가방 전투력에 맞춘다 → 누구나 보스를 만나고, 점수는 용사가 강하고 합체를 잘할수록 오른다
 *  - 하루 3번, 한 주(월요일 0시, 한국 시간) 동안 준 피해를 모두 더한 값이 길드 점수
 */
import type { StageDef } from './stages';
import { RAID_BOSS } from './enemies';

export const RAID_TRIES = 3;
/** 보스전 제한 시간(게임 초) */
export const RAID_TIME = 90;
/** 한 판에 인정하는 최대 피해. firebase/firestore.rules 의 cap 과 같아야 한다 */
export const RAID_RUN_CAP = 1_000_000;
/** 이 스테이지를 클리어하면 열린다 */
export const RAID_UNLOCK = 5;
export const GUILD_MAX = 20;

/** 지난주 길드 순위 보상 (보석). 그 주에 한 판이라도 한 사람만 */
export const RAID_REWARDS = [
  { rank: 1, gems: 300 }, { rank: 3, gems: 200 }, { rank: 10, gems: 150 }, { rank: 20, gems: 100 },
];
export const RAID_JOIN_GEMS = 60;
export const raidReward = (rank: number) => (rank > 0 && RAID_REWARDS.find((r) => rank <= r.rank)?.gems) || RAID_JOIN_GEMS;

const HOUR = 3_600_000;
/** 한국 시간 기준 날 번호 · 주 번호(월요일 시작) · 주의 몇째 날(0=월). 서버 규칙과 같은 식 */
export function raidClock(ms: number) {
  const day = Math.floor((ms + 9 * HOUR) / (24 * HOUR));
  const week = Math.floor((day - 4) / 7); // 1970-01-05 가 월요일
  return { day, week, dow: day - 4 - week * 7 };
}

/** 가방 전투력(8명 × 100 × 배율) → 적 배율 */
export function raidStage(power: number): StageDef {
  return {
    id: 0, chapter: 0, name: '길드 레이드', power: Math.round(Math.max(1, power / 800) * 1.35 * 100) / 100, placeTime: 15, baseHp: 20, reward: 0, gems: 0, boss: true,
    waves: [
      { spawns: [['slime', 6], ['goblin', 5]], interval: 1.1, draw: 6 },
      { spawns: [['orc', 3], ['skeleton', 4], ['goblin', 4]], interval: 1, draw: 4 },
      { spawns: [[RAID_BOSS, 1]], interval: 1, draw: 4 },
    ],
  };
}
