import { describe, it, expect } from 'vitest';
import { Bag, mulberry32 } from '../src/core/Bag';
import { Board, Stackable } from '../src/core/Board';

describe('Bag (테트리스식 가방)', () => {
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
  it('2성 이상 위에서는 합체하지 않고 그냥 쌓인다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    b.drop(0, 'knight', mk('knight'));
    b.drop(0, 'knight', mk('knight')); // ★2
    expect(b.preview(0, 'rift').kind).toBe('place');
    b.drop(0, 'rift', mk('rift'));
    expect(b.columns[0].map((u) => [u.defId, u.star])).toEqual([['knight', 2], ['rift', 1]]);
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
  it('균열의 아이끼리 합쳐져 화면 기준 1성 → 2성 → 3성까지 오른다 (다른 1성 용사 위에서도)', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    b.drop(0, 'knight', mk('knight'));
    b.drop(0, 'knight', mk('knight'));
    const seen: number[] = [];
    for (let i = 0; i < 8; i++) {
      b.drop(0, 'rift', mk('rift'));
      seen.push(Math.max(...b.columns[0].filter((u) => u.defId === 'rift').map((u) => u.star)));
    }
    expect(seen).toEqual([1, 2, 2, 3, 3, 3, 3, 4]);
    expect(b.columns[0].map((u) => [u.defId, u.star])).toEqual([['knight', 2], ['rift', 4]]);
  });
  it('빈 열에는 그냥 놓인다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('place');
  });
});
