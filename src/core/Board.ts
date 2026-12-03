/**
 * 중력 보드 (사목/커넥트포 방식).
 * columns[c][0] 이 가장 아래(후열), 위로 쌓일수록 적과 가까운 전열.
 * 순수 로직만 담당 — 렌더링/전투와 분리해서 테스트 가능하게 유지.
 */
export interface Stackable {
  defId: string;
  star: number;
}

export const MAX_STAR = 3;

export type DropResult =
  | { kind: 'place'; col: number; row: number }
  | { kind: 'merge'; col: number; row: number }
  | { kind: 'blocked'; col: number };

export class Board<T extends Stackable> {
  readonly columns: T[][];

  /** 어떤 용사 위에 떨어져도 합체되는 만능 용사 id 목록 */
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
    // 같은 캐릭터를 같은 캐릭터 위에 떨어뜨리면 합체(★+1)
    if (t && (t.defId === defId || this.wildcards.has(defId)) && t.star < MAX_STAR) {
      return { kind: 'merge', col, row: this.columns[col].length - 1 };
    }
    if (this.columns[col].length >= this.rows) return { kind: 'blocked', col };
    return { kind: 'place', col, row: this.columns[col].length };
  }

  /**
   * 실제로 떨어뜨린다. place 면 makeUnit 으로 만든 유닛을 쌓고,
   * merge 면 맨 위 유닛의 별을 올린다(onMerge 콜백).
   */
  drop(col: number, defId: string, makeUnit: () => T, onMerge?: (u: T) => void): DropResult {
    const r = this.preview(col, defId);
    if (r.kind === 'place') this.columns[col].push(makeUnit());
    else if (r.kind === 'merge') {
      const t = this.top(col)!;
      t.star += 1;
      onMerge?.(t);
    }
    return r;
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
