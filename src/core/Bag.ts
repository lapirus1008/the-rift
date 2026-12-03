/**
 * 테트리스식 "가방(7-bag)" 랜덤 생성기.
 * 유저가 편성한 가방(예: 8칸)을 통째로 섞어 순서대로 꺼내고,
 * 다 꺼내면 다시 섞는다. → 한 사이클 안에서는 모든 칸이 정확히 한 번씩 나온다.
 */
export type Rng = () => number;

export function shuffle<T>(arr: T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Bag<T> {
  private queue: T[] = [];

  constructor(private readonly items: readonly T[], private readonly rng: Rng = Math.random) {
    if (items.length === 0) throw new Error('Bag must not be empty');
  }

  private refillUntil(n: number) {
    while (this.queue.length < n) this.queue.push(...shuffle(this.items as T[], this.rng));
  }

  next(): T {
    this.refillUntil(1);
    return this.queue.shift() as T;
  }

  /** 다음에 나올 n개 미리보기 (NEXT 표시용) */
  peek(n: number): T[] {
    this.refillUntil(n);
    return this.queue.slice(0, n);
  }
}

/** 시드 고정 RNG (테스트/리플레이용) */
export function mulberry32(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
