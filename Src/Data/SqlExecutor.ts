/**
 * SQLを実行する部品の決まり
 * op-sqlite の接続を、この形に合わせて使う。テストでは、同じ形の代わりの部品を渡せる
 *
 * SQLは必ずパラメータ付き（? のプレースホルダー）で書き、入力された文字をSQLの文字列につなげないこと
 */

export type SqlValue = string | number | null;

export type SqlResult = {
  rows: Record<string, unknown>[];
  rowsAffected: number;
};

export type SqlTransaction = {
  execute: (sql: string, params?: SqlValue[]) => Promise<SqlResult>;
};

export type SqlExecutor = SqlTransaction & {
  // fn の中の実行をまとめて1つのトランザクションにする。途中で失敗したら全部取り消す
  transaction: (fn: (tx: SqlTransaction) => Promise<void>) => Promise<void>;
};
