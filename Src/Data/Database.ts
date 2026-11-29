/**
 * アプリのデータベース（op-sqlite）を開く
 * 起動時に1回だけ開き、マイグレーションを適用してから使う
 */

import { open } from '@op-engineering/op-sqlite';
import { runMigrations } from './Migrations';
import type { SqlExecutor, SqlResult, SqlValue } from './SqlExecutor';

const DB_NAME = 'songirinohaka.sqlite';

let opened: Promise<SqlExecutor> | null = null;

// op-sqlite の結果を、アプリの中の形にそろえる
function toResult(result: { rows: Record<string, unknown>[]; rowsAffected?: number }): SqlResult {
  return { rows: result.rows ?? [], rowsAffected: result.rowsAffected ?? 0 };
}

async function openDatabase(): Promise<SqlExecutor> {
  const db = open({ name: DB_NAME });
  const executor: SqlExecutor = {
    execute: async (sql: string, params: SqlValue[] = []) =>
      toResult(await db.execute(sql, params)),
    transaction: fn =>
      db.transaction(async tx => {
        await fn({
          execute: async (sql: string, params: SqlValue[] = []) =>
            toResult(await tx.execute(sql, params)),
        });
      }),
  };
  // 表どうしのつながり（お参りログ → 墓）を守る
  await executor.execute('PRAGMA foreign_keys = ON');
  await runMigrations(executor);
  return executor;
}

// データベースを返す（2回目以降は、開いたものを使い回す）
export function getDatabase(): Promise<SqlExecutor> {
  if (!opened) {
    opened = openDatabase().catch(error => {
      // 失敗したときは、次に呼ばれたときにもう一度開き直せるようにする
      opened = null;
      throw error;
    });
  }
  return opened;
}
