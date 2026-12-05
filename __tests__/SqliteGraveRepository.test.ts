/**
 * SQLの書き方のテスト（本物のデータベースは動かさず、実行されたSQLとパラメータを記録して確かめる）
 * - 入力された文字がSQLの文字列につながれていない（パラメータで渡している）
 * - 上限の確認と追加、墓じまいの2つの削除が、それぞれ1つのトランザクションの中
 * - マイグレーションの適用
 */

import type { GraveInput } from '../Src/Domain/Grave';
import { LATEST_DB_VERSION, migrateGraveRowToV2, runMigrations, type Migration } from '../Src/Data/Migrations';
import { SqliteGraveRepository } from '../Src/Data/SqliteGraveRepository';
import { RecordingSqlExecutor } from '../TestSupport/RecordingSqlExecutor';

// SQLを壊そうとする文字
const EVIL = "x'); DROP TABLE graves; --";

const evilInput: GraveInput = {
  kind: 'stock',
  securityCode: EVIL,
  productName: EVIL,
  graveName: EVIL,
  causeOfDeath: EVIL,
  holdingMonths: 1,
  lossManYen: 1,
  will: EVIL,
  cutDate: EVIL,
};

// SELECT COUNT と UUID の作成に、それらしい答えを返す
function makeDb(count = 0, affected = 1) {
  return new RecordingSqlExecutor(sql => {
    if (sql.includes('COUNT(*)')) {
      return { rows: [{ n: count }] };
    }
    if (sql.includes('randomblob')) {
      return { rows: [{ id: '11111111-2222-4333-8444-555555555555' }] };
    }
    if (sql.startsWith('SELECT 1')) {
      return { rows: [{ ok: 1 }] };
    }
    return { rowsAffected: affected };
  });
}

describe('入力された文字はパラメータで渡す', () => {
  test('墓を建てるとき', async () => {
    const db = makeDb();
    await new SqliteGraveRepository(db).insertGraveIfBelowLimit(evilInput, 123, 30);
    const insert = db.calls.find(c => c.sql.startsWith('INSERT INTO graves'));
    expect(insert).toBeDefined();
    expect(insert?.params).toContain(EVIL);
    for (const c of db.calls) {
      expect(c.sql).not.toContain(EVIL);
      expect(c.sql).not.toContain('DROP');
    }
    // プレースホルダーの数と、パラメータの数が合っている
    expect((insert?.sql.match(/\?/g) ?? []).length).toBe(insert?.params.length);
  });

  test('読み出し・お参り・墓じまいのとき', async () => {
    const db = makeDb();
    const repo = new SqliteGraveRepository(db);
    await repo.getGrave(EVIL);
    await repo.insertVisitLog(EVIL, 1);
    await repo.listVisitLogs(EVIL);
    await repo.getVisitSummary(EVIL);
    await repo.deleteGraveWithLogs(EVIL);
    for (const c of db.calls) {
      expect(c.sql).not.toContain(EVIL);
    }
    expect(db.calls.filter(c => c.params.includes(EVIL)).length).toBeGreaterThanOrEqual(6);
  });
});

describe('トランザクション', () => {
  test('上限の確認と追加は、同じトランザクションの中', async () => {
    const db = makeDb(5);
    const grave = await new SqliteGraveRepository(db).insertGraveIfBelowLimit(evilInput, 123, 30);
    expect(grave?.id).toBe('11111111-2222-4333-8444-555555555555');
    const count = db.calls.find(c => c.sql.includes('COUNT(*)'));
    const insert = db.calls.find(c => c.sql.startsWith('INSERT INTO graves'));
    expect(count?.transaction).not.toBeNull();
    expect(insert?.transaction).toBe(count?.transaction);
  });

  test('上限に達していれば追加しない', async () => {
    const db = makeDb(30);
    const grave = await new SqliteGraveRepository(db).insertGraveIfBelowLimit(evilInput, 123, 30);
    expect(grave).toBeNull();
    expect(db.calls.some(c => c.sql.startsWith('INSERT'))).toBe(false);
  });

  test('墓じまいは、お参りログ → 墓 の順に、同じトランザクションで消す', async () => {
    const db = makeDb();
    expect(await new SqliteGraveRepository(db).deleteGraveWithLogs('g1')).toBe(true);
    const deletes = db.calls.filter(c => c.sql.startsWith('DELETE'));
    expect(deletes.map(c => c.sql)).toEqual([
      'DELETE FROM visit_logs WHERE grave_id = ?',
      'DELETE FROM graves WHERE id = ?',
    ]);
    expect(deletes[0].transaction).not.toBeNull();
    expect(deletes[0].transaction).toBe(deletes[1].transaction);
    expect(deletes.every(c => c.params[0] === 'g1')).toBe(true);
  });

  test('全データを消すときは、お参りログ → 墓 の順に、同じトランザクションで消す', async () => {
    const db = makeDb();
    await new SqliteGraveRepository(db).deleteAll();
    const deletes = db.calls.filter(c => c.sql.startsWith('DELETE'));
    expect(deletes.map(c => c.sql)).toEqual(['DELETE FROM visit_logs', 'DELETE FROM graves']);
    expect(deletes[0].transaction).not.toBeNull();
    expect(deletes[0].transaction).toBe(deletes[1].transaction);
  });

  test('消す墓が無ければ false', async () => {
    const db = makeDb(0, 0);
    expect(await new SqliteGraveRepository(db).deleteGraveWithLogs('none')).toBe(false);
  });
});

describe('マイグレーション', () => {
  // user_version を覚えておく代わりの部品
  function makeVersionedDb(start: number) {
    let version = start;
    const db = new RecordingSqlExecutor(sql => {
      if (sql === 'PRAGMA user_version') {
        return { rows: [{ user_version: version }] };
      }
      const m = sql.match(/^PRAGMA user_version = (\d+)$/);
      if (m) {
        version = Number(m[1]);
      }
      return {};
    });
    return { db, getVersion: () => version };
  }

  test('新しいデータベースには、表を作ってバージョンを最新にする', async () => {
    const { db, getVersion } = makeVersionedDb(0);
    expect(await runMigrations(db)).toBe(LATEST_DB_VERSION);
    expect(getVersion()).toBe(LATEST_DB_VERSION);
    const created = db.calls.filter(c => c.sql.startsWith('CREATE'));
    expect(created.some(c => c.sql.includes('CREATE TABLE graves'))).toBe(true);
    expect(created.some(c => c.sql.includes('CREATE TABLE visit_logs'))).toBe(true);
    expect(db.calls.some(c => c.sql.includes('ADD COLUMN kind'))).toBe(true);
    expect(created.every(c => c.transaction !== null)).toBe(true);
  });

  test('最新のデータベースには何もしない', async () => {
    const { db } = makeVersionedDb(LATEST_DB_VERSION);
    await runMigrations(db);
    expect(db.calls.some(c => c.transaction !== null)).toBe(false);
  });

  test('項目を増やしたときは、まだのバージョンだけを順に適用する', async () => {
    const migrations: Migration[] = [
      { version: 1, statements: ['CREATE TABLE a (x)'] },
      { version: 2, statements: ['ALTER TABLE a ADD COLUMN y'] },
      { version: 3, statements: ['ALTER TABLE a ADD COLUMN z'] },
    ];
    const { db, getVersion } = makeVersionedDb(1);
    await runMigrations(db, migrations);
    expect(getVersion()).toBe(3);
    const applied = db.calls.filter(c => c.sql.startsWith('CREATE') || c.sql.startsWith('ALTER'));
    expect(applied.map(c => c.sql)).toEqual(['ALTER TABLE a ADD COLUMN y', 'ALTER TABLE a ADD COLUMN z']);
    // バージョンごとに別のトランザクション
    expect(applied[0].transaction).not.toBe(applied[1].transaction);
  });

  test('バージョン1のデータを、バージョン2（種類・墓に刻む名前）に移す', async () => {
    let version = 1;
    // バージョン1の墓（墓名は「〇〇之墓」で保存していた）
    const oldRows = [
      { id: 'a', security_code: '7203', grave_name: 'トヨタ自動車之墓' },
      { id: 'b', security_code: null, grave_name: '純金積立之墓' },
      { id: 'c', security_code: '', grave_name: '之墓' },
      { id: 'd', security_code: '130A', grave_name: '手で付けた名前' },
    ];
    const db = new RecordingSqlExecutor(sql => {
      if (sql === 'PRAGMA user_version') {
        return { rows: [{ user_version: version }] };
      }
      const m = sql.match(/^PRAGMA user_version = (\d+)$/);
      if (m) {
        version = Number(m[1]);
      }
      if (sql.startsWith('SELECT id, security_code, grave_name FROM graves')) {
        return { rows: oldRows };
      }
      return {};
    });

    await runMigrations(db);
    expect(version).toBe(LATEST_DB_VERSION);
    const alter = db.calls.find(c => c.sql.includes('ADD COLUMN kind'));
    const updates = db.calls.filter(c => c.sql.startsWith('UPDATE graves SET kind = ?, grave_name = ? WHERE id = ?'));
    expect(updates.map(c => c.params)).toEqual([
      ['stock', 'トヨタ自動車', 'a'],
      ['other', '純金積立', 'b'],
      ['other', '之墓', 'c'],
      ['stock', '手で付けた名前', 'd'],
    ]);
    // 表の変更とデータの移し替えは、同じトランザクションの中
    expect(alter?.transaction).not.toBeNull();
    expect(updates.every(c => c.transaction === alter?.transaction)).toBe(true);
  });

  test('バージョン1から2への移し替えのきまり', () => {
    expect(migrateGraveRowToV2({ security_code: '7203', grave_name: 'トヨタ自動車之墓' })).toEqual({
      kind: 'stock',
      graveName: 'トヨタ自動車',
    });
    expect(migrateGraveRowToV2({ security_code: null, grave_name: '金之墓' })).toEqual({ kind: 'other', graveName: '金' });
    expect(migrateGraveRowToV2({ security_code: '  ', grave_name: '金' })).toEqual({ kind: 'other', graveName: '金' });
  });

  test('バージョン3：損切り日の項目を足し、すでにある墓は建てた日（日本時間）を入れる', async () => {
    const { db, getVersion } = makeVersionedDb(2);
    await runMigrations(db);
    expect(getVersion()).toBe(3);
    const sqls = db.calls.filter(c => c.transaction !== null).map(c => c.sql);
    expect(sqls).toContain("ALTER TABLE graves ADD COLUMN cut_date TEXT NOT NULL DEFAULT ''");
    expect(sqls).toContain("UPDATE graves SET cut_date = date(created_at / 1000 + 32400, 'unixepoch')");
  });

  test('番号が飛んでいたら止める', async () => {
    const { db } = makeVersionedDb(0);
    await expect(runMigrations(db, [{ version: 2, statements: [] }])).rejects.toThrow();
  });
});
