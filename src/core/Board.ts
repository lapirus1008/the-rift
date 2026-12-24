/**
 * 중력 보드 (사목/커넥트포 방식).
 * columns[c][0] 이 가장 아래(후열), 위로 쌓일수록 적과 가까운 전열.
 * 순수 로직만 담당 — 렌더링/전투와 분리해서 테스트 가능하게 유지.
 */
export interface Stackable {
  defId: string;
  star: number;
}

/** 내부 값 1~4 (화면에는 별 0~3개 = 0성~3성). 같은 용사 + 같은 ★끼리만 합체 (★4 = 같은 용사 8명) */
export const MAX_STAR = 4;

export type DropResult =
  | { kind: 'place'; col: number; row: number }
  | { kind: 'merge'; col: number; row: number }
  | { kind: 'blocked'; col: number };

export class Board<T extends Stackable> {
  readonly columns: T[][];

  /** 어떤 ★1 용사와도 합체되는 만능 용사 id 목록 */
  wildcards = new Set<string>();

  constructor(readonly cols: number, readonly rows: number) {
    this.columns = Array.from({ length: cols }, () => []);
  }

  top(col: number): T | undefined {
    const c = this.columns[col];
    return c[c.length - 1];
  }

  /** 떨어뜨렸을 때 어떻게 될지 미리 계산 (고스트 표시용) */
  preview(col: number, defId: string): DropResult {
    const t = this.top(col);
    // 같은 용사(★1)를 맨 위의 같은 용사 ★1 위에 떨어뜨리면 합체(★+1).
    // 만능 용사도 자신과 같은 성급(★1) 위에서만 합체 → 용사 1명 몫 (★3 위에서 4명 몫을 하던 것 방지).
    // 별이 붙은 다른 용사 위에는 그냥 쌓여 함께 서고, 만능 용사끼리는 보통 용사처럼 성급이 오른다
    const wild = this.wildcards.has(defId);
    if (t && t.star === 1 && (wild || t.defId === defId)) {
      return { kind: 'merge', col, row: this.columns[col].length - 1 };
    }
    if (this.columns[col].length >= this.rows) return { kind: 'blocked', col };
    return { kind: 'place', col, row: this.columns[col].length };
  }

  /**
   * 실제로 떨어뜨린다. place 면 makeUnit 으로 만든 유닛을 쌓고,
   * merge 면 맨 위 유닛의 별을 올린다(onMerge 콜백).
   * 그 결과 바로 아래 유닛과 같은 용사·같은 ★이 되면 연쇄 합체
   * (위 유닛이 아래로 흡수됨 → onAbsorb(흡수된 유닛, 받은 유닛)).
   */
  drop(
    col: number,
    defId: string,
    makeUnit: () => T,
    onMerge?: (u: T) => void,
    onAbsorb?: (gone: T, into: T) => void,
  ): DropResult {
    const r = this.preview(col, defId);
    if (r.kind === 'place') this.columns[col].push(makeUnit());
    else if (r.kind === 'merge') {
      const t = this.top(col)!;
      t.star += 1;
      onMerge?.(t);
      this.cascade(col, onMerge, onAbsorb);
    }
    return r;
  }

  /** 맨 위 두 유닛이 같은 용사·같은 ★이면 계속 합친다 */
  cascade(col: number, onMerge?: (u: T) => void, onAbsorb?: (gone: T, into: T) => void) {
    const c = this.columns[col];
    while (c.length >= 2) {
      const a = c[c.length - 1];
      const b = c[c.length - 2];
      if (a.defId !== b.defId || a.star !== b.star || b.star >= MAX_STAR) break;
      c.pop();
      b.star += 1;
      onAbsorb?.(a, b);
      onMerge?.(b);
    }
  }

  validColumns(defId: string): number[] {
    const out: number[] = [];
    for (let c = 0; c < this.cols; c++) if (this.preview(c, defId).kind !== 'blocked') out.push(c);
    return out;
  }

  rowOf(unit: T): { col: number; row: number } | null {
    for (let c = 0; c < this.cols; c++) {
      const r = this.columns[c].indexOf(unit);
      if (r >= 0) return { col: c, row: r };
    }
    return null;
  }

  /** 앞(위)쪽 유닛: row+1 */
  inFront(col: number, row: number): T | undefined {
    return this.columns[col][row + 1];
  }

  at(col: number, row: number): T | undefined {
    if (col < 0 || col >= this.cols) return undefined;
    return this.columns[col][row];
  }

  /** 각 열의 맨 앞(전열) 유닛 */
  front(col: number): T | undefined {
    return this.top(col);
  }

  /** 죽은 유닛 제거 → 위에 있던 유닛들이 중력으로 내려온다. 제거된 유닛 목록 반환 */
  removeWhere(pred: (u: T) => boolean): T[] {
    const removed: T[] = [];
    for (let c = 0; c < this.cols; c++) {
      const keep: T[] = [];
      for (const u of this.columns[c]) (pred(u) ? removed : keep).push(u);
      this.columns[c].length = 0;
      this.columns[c].push(...keep);
    }
    return removed;
  }

  all(): T[] {
    return this.columns.flat();
  }

  isFull(): boolean {
    return this.columns.every((c) => c.length >= this.rows);
  }
}
