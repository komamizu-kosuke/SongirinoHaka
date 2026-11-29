/**
 * テスト用：実行されたSQLとパラメータを記録する代わりの部品
 * 本物のデータベースは動かさない。結果は respond に渡した関数で返す
 * SQLに入力された文字がつながれていないか、トランザクションの中で実行されたか、を確かめるのに使う
 */

import type { SqlExecutor, SqlResult, SqlTransaction, SqlValue } from '../Src/Data/SqlExecutor';

export type RecordedCall = {
  sql: string;
  params: SqlValue[];
  // 何番目のトランザクションの中か（外なら null）
  transaction: number | null;
};

export class RecordingSqlExecutor implements SqlExecutor {
  calls: RecordedCall[] = [];
  private txCount = 0;

  constructor(
    private readonly respond: (sql: string, params: SqlValue[]) => Partial<SqlResult> = () => ({}),
  ) {}

  private run(sql: string, params: SqlValue[], transaction: number | null): SqlResult {
    this.calls.push({ sql, params, transaction });
    const r = this.respond(sql, params);
    return { rows: r.rows ?? [], rowsAffected: r.rowsAffected ?? 0 };
  }

  async execute(sql: string, params: SqlValue[] = []): Promise<SqlResult> {
    return this.run(sql, params, null);
  }

  async transaction(fn: (tx: SqlTransaction) => Promise<void>): Promise<void> {
    this.txCount += 1;
    const id = this.txCount;
    await fn({ execute: async (sql, params = []) => this.run(sql, params, id) });
  }
}
