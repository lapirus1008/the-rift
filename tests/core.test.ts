import { describe, it, expect } from 'vitest';
import { Bag, mulberry32 } from '../src/core/Bag';
import { Board, Stackable, bingoAtk, bingoLines, bingoSpd } from '../src/core/Board';
import { ENEMIES, ENEMY_IDS } from '../src/data/enemies';
import { SKILLS, recommendSkills, stageWeakness } from '../src/data/skills';
import { STAGES } from '../src/data/stages';

describe('Bag (팀 8명 순서 섞기)', () => {
  it('한 사이클 안에서 모든 칸이 정확히 한 번씩 나온다', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const bag = new Bag(items, mulberry32(1));
    for (let cycle = 0; cycle < 5; cycle++) {
      const drawn = Array.from({ length: items.length }, () => bag.next());
      expect(drawn.slice().sort()).toEqual(items.slice().sort());
    }
  });

  it('peek 은 next 순서와 일치한다 (사이클 경계 포함)', () => {
    const bag = new Bag(['a', 'b', 'c'], mulberry32(7));
    bag.next();
    const seen = bag.peek(5);
    expect(Array.from({ length: 5 }, () => bag.next())).toEqual(seen);
  });

  it('중복 칸도 사이클마다 개수만큼 나온다', () => {
    const bag = new Bag(['k', 'k', 'a'], mulberry32(3));
    const drawn = [bag.next(), bag.next(), bag.next()];
    expect(drawn.filter((x) => x === 'k')).toHaveLength(2);
  });
});

type U = Stackable & { name: string; dead?: boolean };
const mk = (defId: string, name = defId): (() => U) => () => ({ defId, star: 1, name });

describe('Board (중력 배치)', () => {
  it('아래부터 쌓이고 가득 차면 막힌다', () => {
    const b = new Board<U>(2, 3);
    expect(b.drop(0, 'a', mk('a'))).toMatchObject({ kind: 'place', row: 0 });
    expect(b.drop(0, 'b', mk('b'))).toMatchObject({ kind: 'place', row: 1 });
    expect(b.drop(0, 'c', mk('c'))).toMatchObject({ kind: 'place', row: 2 });
    expect(b.drop(0, 'd', mk('d'))).toMatchObject({ kind: 'blocked' });
    expect(b.validColumns('d')).toEqual([1]);
  });

  it('같은 용사 ★1끼리 합체해서 ★2', () => {
    const b = new Board<U>(1, 4);
    b.drop(0, 'k', mk('k'));
    expect(b.drop(0, 'k', mk('k')).kind).toBe('merge');
    expect(b.top(0)!.star).toBe(2);
    // ★2 위에 ★1을 떨어뜨리면 합체하지 않고 쌓인다
    expect(b.drop(0, 'k', mk('k')).kind).toBe('place');
    expect(b.columns[0]).toHaveLength(2);
  });

  it('같은 ★이 위아래로 만나면 연쇄 합체 (★4 = 8명)', () => {
    const b = new Board<U>(1, 4);
    const absorbed: string[] = [];
    const drop = () => b.drop(0, 'k', mk('k'), undefined, (g) => absorbed.push(g.name));
    drop(); drop(); // ★2
    drop(); drop(); // ★2 위에 ★2 → ★3
    expect(b.columns[0].map((u) => u.star)).toEqual([3]);
    for (let i = 0; i < 4; i++) drop(); // ★3 하나 더 → ★4
    expect(b.columns[0].map((u) => u.star)).toEqual([4]);
    expect(absorbed).toHaveLength(3);
    // ★4가 최대
    drop(); drop(); drop(); drop();
    drop(); drop(); drop(); drop();
    expect(b.columns[0].map((u) => u.star)).toEqual([4, 4]);
  });

  it('다른 용사 위에서는 합체하지 않는다', () => {
    const b = new Board<U>(1, 4);
    b.drop(0, 'a', mk('a'));
    expect(b.drop(0, 'k', mk('k')).kind).toBe('place');
  });

  it('가득 찬 열이라도 맨 위와 같으면 합체 가능', () => {
    const b = new Board<U>(1, 2);
    b.drop(0, 'a', mk('a'));
    b.drop(0, 'k', mk('k'));
    expect(b.preview(0, 'k').kind).toBe('merge');
    expect(b.preview(0, 'a').kind).toBe('blocked');
  });

  it('중간 유닛이 죽으면 앞 유닛이 아래로 내려온다', () => {
    const b = new Board<U>(1, 4);
    b.drop(0, 'a', mk('a'));
    b.drop(0, 'b', mk('b'));
    b.drop(0, 'c', mk('c'));
    b.columns[0][1].dead = true;
    const removed = b.removeWhere((u) => !!u.dead);
    expect(removed.map((u) => u.name)).toEqual(['b']);
    expect(b.columns[0].map((u) => u.name)).toEqual(['a', 'c']);
    expect(b.front(0)!.name).toBe('c');
  });
});

describe('만능 합체 (균열의 아이)', () => {
  it('1성이면 어떤 용사와도 합쳐져 2성이 된다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    b.drop(0, 'knight', mk('knight'));
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('merge');
    expect(b.top(0)).toMatchObject({ defId: 'knight', star: 2 });
    expect(b.columns[0]).toHaveLength(1);
  });
  it('1성(★2)까지 합체하고, 2성(★3)부터는 그냥 쌓인다', () => {
    const b = new Board<U>(1, 5);
    b.wildcards.add('rift');
    for (let i = 0; i < 2; i++) b.drop(0, 'knight', mk('knight')); // ★2
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('merge'); // ★3
    expect(b.top(0)).toMatchObject({ defId: 'knight', star: 3 });
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('place');
  });
  it('연쇄 합체도 일으킨다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    b.drop(0, 'knight', mk('knight'));
    b.drop(0, 'knight', mk('knight')); // ★2
    b.drop(0, 'knight', mk('knight')); // ★1 (위에 쌓임)
    b.drop(0, 'rift', mk('rift')); // 위 ★1 → ★2 → 아래 ★2와 연쇄 → ★3
    expect(b.columns[0].map((u) => u.star)).toEqual([3]);
  });
  it('균열의 아이끼리는 합쳐지지 않고 쌓인다', () => {
    const b = new Board<U>(1, 5);
    b.wildcards.add('rift');
    for (let i = 0; i < 3; i++) b.drop(0, 'rift', mk('rift'));
    expect(b.columns[0].map((u) => [u.defId, u.star])).toEqual([['rift', 1], ['rift', 1], ['rift', 1]]);
  });
  it('빈 열에는 그냥 놓인다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('place');
  });
});

describe('빙고', () => {
  const fill = (cells: [number, number, string?][]) => {
    const b = new Board<U>(5, 5);
    b.wildcards.add('rift');
    // 아래 칸부터 채운다 (합쳐지지 않게 모두 다른 용사)
    for (const [c, r, id] of [...cells].sort((a, z) => a[1] - z[1])) b.columns[c][r] = { defId: id ?? `u${c}${r}`, star: 1, name: '' };
    return b;
  };
  it('가로 5 · 세로 5 · 대각선 2 = 12줄', () => {
    expect(bingoLines(5, 5)).toHaveLength(12);
    expect(bingoLines(5, 4)).toHaveLength(9);
  });
  it('한 줄이 다 차면 빙고', () => {
    const row: [number, number][] = [0, 1, 2, 3].map((c) => [c, 0]);
    expect(fill(row).bingos()).toHaveLength(0);
    expect(fill([...row, [4, 0]]).bingos()).toHaveLength(1);
  });
  it('조커가 낀 줄은 4명이면 빙고, 3명이면 아니다', () => {
    expect(fill([[0, 0, 'rift'], [1, 0], [2, 0], [3, 0]]).bingos()).toHaveLength(1);
    expect(fill([[0, 0, 'rift'], [1, 0], [2, 0]]).bingos()).toHaveLength(0);
    // 조커가 없는 세로 줄은 그대로 5명이 필요하다
    expect(fill([[0, 0], [0, 1], [0, 2], [0, 3]]).bingos()).toHaveLength(0);
    expect(fill([[0, 0], [0, 1, 'rift'], [0, 2], [0, 3]]).bingos()).toHaveLength(1);
  });
  it('판을 다 채우면 12줄, 효과는 5줄에서 멈춘다', () => {
    const all = Array.from({ length: 25 }, (_, i): [number, number] => [i % 5, Math.floor(i / 5)]);
    expect(fill(all).bingos()).toHaveLength(12);
    expect(bingoAtk(12)).toBeCloseTo(1.5);
    expect([bingoSpd(2), bingoSpd(3)]).toEqual([1, 1.2]);
  });
});

describe('스킬 상성', () => {
  it('모든 몬스터(길드 보스 제외)에 약점이 있고, 다섯 속성이 모두 쓰인다', () => {
    expect(ENEMY_IDS.every((id) => ENEMIES[id].weak)).toBe(true);
    expect(new Set(ENEMY_IDS.map((id) => ENEMIES[id].weak)).size).toBe(5);
  });
  it('추천 스킬은 열린 것만, 그 스테이지의 약점에 맞게', () => {
    for (const st of STAGES) {
      const rec = recommendSkills(st, st.id - 1);
      const top = stageWeakness(st).slice(0, 2).map((w) => w.el);
      expect(rec.every((id) => SKILLS[id].unlock < st.id && top.includes(SKILLS[id].el!))).toBe(true);
      if (st.id > 9) expect(rec.length, `${st.id}단계`).toBeGreaterThan(0);
    }
  });
  it('한 단계에 스킬은 하나씩만 열리고 30단계 전에 모두 열린다', () => {
    const at = Object.values(SKILLS).map((k) => k.unlock);
    expect(new Set(at).size).toBe(at.length);
    expect(Math.max(...at)).toBeLessThan(30);
  });
});
