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

  it('같은 캐릭터 위에 떨어뜨리면 합체해서 별이 오른다 (최대 3)', () => {
    const b = new Board<U>(1, 4);
    b.drop(0, 'k', mk('k'));
    expect(b.drop(0, 'k', mk('k')).kind).toBe('merge');
    expect(b.top(0)!.star).toBe(2);
    expect(b.drop(0, 'k', mk('k')).kind).toBe('merge');
    expect(b.top(0)!.star).toBe(3);
    expect(b.drop(0, 'k', mk('k')).kind).toBe('place');
    expect(b.columns[0]).toHaveLength(2);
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
  it('어떤 용사 위에 떨어뜨려도 그 용사의 별이 오른다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    b.drop(0, 'knight', mk('knight'));
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('merge');
    expect(b.top(0)).toMatchObject({ defId: 'knight', star: 2 });
    expect(b.columns[0]).toHaveLength(1);
  });
  it('빈 열에는 그냥 놓인다', () => {
    const b = new Board<U>(1, 4);
    b.wildcards.add('rift');
    expect(b.drop(0, 'rift', mk('rift')).kind).toBe('place');
  });
});
