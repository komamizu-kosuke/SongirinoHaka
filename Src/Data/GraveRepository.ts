/**
 * 墓とお参りログの保存・読み出し・削除の決まり
 * 本番は SqliteGraveRepository、テストはメモリ上で動く代わりの部品を使う
 */

import type { Grave, GraveInput, VisitLog } from '../Domain/Grave';

export type VisitSummary = {
  // お参り回数
  count: number;
  // 前回のお参り日時。まだなら null
  lastVisitAt: number | null;
};

export interface GraveRepository {
  // すべての墓（並び順は決めない。並べ替えは GraveRules で行う）
  listGraves(): Promise<Grave[]>;
  getGrave(id: string): Promise<Grave | null>;
  countGraves(): Promise<number>;
  // 墓の数が上限より少ないときだけ建てる。上限に達していたら null（数えると建てるを1つのトランザクションで行う）
  insertGraveIfBelowLimit(input: GraveInput, createdAt: number, maxGraves: number): Promise<Grave | null>;
  // 墓と、その墓のお参りログを、1つのトランザクションで消す。消した墓が無ければ false
  deleteGraveWithLogs(id: string): Promise<boolean>;
  // お参りログを1行足す。墓が無ければ null
  insertVisitLog(graveId: string, visitedAt: number): Promise<VisitLog | null>;
  listVisitLogs(graveId: string): Promise<VisitLog[]>;
  getVisitSummary(graveId: string): Promise<VisitSummary>;
  // すべての墓とお参りログを1つのトランザクションで消す（開発時の「全データを消す」用）
  deleteAll(): Promise<void>;
}
