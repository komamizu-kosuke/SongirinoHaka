/**
 * データベースの表の定義と、マイグレーション（項目を後から増やすための仕組み）
 *
 * データベースのバージョン番号は SQLite の PRAGMA user_version に持つ。
 * 項目を増やすときは、MIGRATIONS の末尾に新しいバージョンを足す（すでにあるものは書き換えない）。
 * 起動時に、まだ適用していないバージョンだけを順に、1つずつトランザクションで適用する。
 */

import type { GraveKind } from '../Domain/GraveKind';
import type { SqlExecutor, SqlTransaction } from './SqlExecutor';

export type Migration = {
  version: number;
  // 表の形を変えるSQL（入力された文字は入らない、決まったSQLだけ）
  statements: string[];
  // すでにあるデータを新しい形に直す処理（statements のあと、同じトランザクションで行う）
  migrate?: (tx: SqlTransaction) => Promise<void>;
};

/**
 * バージョン2：墓に「種類」を足し、墓名を「銘柄名の部分」だけにする
 * - 種類：証券コードがあれば株式（stock）、なければその他（other）
 * - 墓名：これまでは「（銘柄名）之墓」で保存していたので、末尾の「之墓」を外す
 *   （表示するときに、種類に合わせて「株之墓」「之墓」を付ける）
 */
export function migrateGraveRowToV2(row: {
  security_code: unknown;
  grave_name: unknown;
}): { kind: GraveKind; graveName: string } {
  const code = typeof row.security_code === 'string' ? row.security_code.trim() : '';
  const name = typeof row.grave_name === 'string' ? row.grave_name : '';
  const base = name.endsWith('之墓') && name.length > 2 ? name.slice(0, -2) : name;
  return { kind: code !== '' ? 'stock' : 'other', graveName: base };
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      // 墓。日時は端末の時刻のミリ秒
      `CREATE TABLE graves (
        id TEXT PRIMARY KEY NOT NULL,
        security_code TEXT,
        product_name TEXT NOT NULL,
        grave_name TEXT NOT NULL,
        cause_of_death TEXT NOT NULL,
        holding_months INTEGER NOT NULL CHECK (holding_months >= 0),
        loss_man_yen INTEGER NOT NULL CHECK (loss_man_yen BETWEEN 1 AND 999999),
        will TEXT,
        created_at INTEGER NOT NULL
      )`,
      // お参りログ。墓じまいのときは、墓と同じトランザクションで消す
      `CREATE TABLE visit_logs (
        id TEXT PRIMARY KEY NOT NULL,
        grave_id TEXT NOT NULL REFERENCES graves(id),
        visited_at INTEGER NOT NULL
      )`,
      'CREATE INDEX idx_visit_logs_grave ON visit_logs (grave_id, visited_at)',
    ],
  },
  {
    version: 2,
    statements: ["ALTER TABLE graves ADD COLUMN kind TEXT NOT NULL DEFAULT 'other'"],
    migrate: async tx => {
      const result = await tx.execute('SELECT id, security_code, grave_name FROM graves');
      for (const row of result.rows) {
        const next = migrateGraveRowToV2(row as { security_code: unknown; grave_name: unknown });
        await tx.execute('UPDATE graves SET kind = ?, grave_name = ? WHERE id = ?', [
          next.kind,
          next.graveName,
          String(row.id),
        ]);
      }
    },
  },
  {
    // バージョン3：墓に「損切り日」を足す
    // すでにある墓は、建てた日（日本時間）を損切り日にする（created_at はミリ秒。+9時間 = 32400秒）
    version: 3,
    statements: [
      "ALTER TABLE graves ADD COLUMN cut_date TEXT NOT NULL DEFAULT ''",
      "UPDATE graves SET cut_date = date(created_at / 1000 + 32400, 'unixepoch')",
    ],
  },
];

// 最新のバージョン番号
export const LATEST_DB_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

// 今のバージョン番号を読む
export async function getDbVersion(db: SqlExecutor): Promise<number> {
  const result = await db.execute('PRAGMA user_version');
  const value = result.rows[0]?.user_version;
  return typeof value === 'number' ? value : Number(value ?? 0);
}

/**
 * まだ適用していないマイグレーションを順に適用する。適用後のバージョン番号を返す
 * user_version はプレースホルダーが使えないため数字を直接書くが、
 * ここで使うのはこのファイルの中の整数だけで、入力された文字は入らない
 */
export async function runMigrations(
  db: SqlExecutor,
  migrations: Migration[] = MIGRATIONS,
): Promise<number> {
  let current = await getDbVersion(db);
  for (const m of migrations) {
    if (m.version <= current) {
      continue;
    }
    if (!Number.isInteger(m.version) || m.version !== current + 1) {
      throw new Error(`マイグレーションの番号が連続していません：${current} → ${m.version}`);
    }
    await db.transaction(async tx => {
      for (const sql of m.statements) {
        await tx.execute(sql);
      }
      if (m.migrate) {
        await m.migrate(tx);
      }
      await tx.execute(`PRAGMA user_version = ${m.version}`);
    });
    current = m.version;
  }
  return current;
}
