/**
 * 墓とお参りログを op-sqlite に保存する
 * SQLはすべてパラメータ付き（?）。入力された文字はパラメータとしてだけ渡す
 */

import type { Grave, GraveInput, VisitLog } from '../Domain/Grave';
import { isGraveKind } from '../Domain/GraveKind';
import type { GraveRepository, VisitSummary } from './GraveRepository';
import type { SqlExecutor, SqlTransaction } from './SqlExecutor';

// SQLite の乱数（randomblob）から UUID（バージョン4の形）を作る式
export const UUID_SQL =
  "lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || " +
  "substr(lower(hex(randomblob(2))), 2) || '-' || " +
  "substr('89ab', 1 + (abs(random()) % 4), 1) || substr(lower(hex(randomblob(2))), 2) || '-' || " +
  'lower(hex(randomblob(6)))';

const GRAVE_COLUMNS =
  'id, kind, security_code, product_name, grave_name, cause_of_death, holding_months, loss_man_yen, will, cut_date, created_at';

// 表の1行を墓の形にする
function toGrave(row: Record<string, unknown>): Grave {
  return {
    id: String(row.id),
    kind: isGraveKind(row.kind) ? row.kind : 'other',
    securityCode: row.security_code == null ? null : String(row.security_code),
    productName: String(row.product_name),
    graveName: String(row.grave_name),
    causeOfDeath: String(row.cause_of_death),
    holdingMonths: Number(row.holding_months),
    lossManYen: Number(row.loss_man_yen),
    will: row.will == null ? null : String(row.will),
    cutDate: String(row.cut_date ?? ''),
    createdAt: Number(row.created_at),
  };
}

function toVisitLog(row: Record<string, unknown>): VisitLog {
  return {
    id: String(row.id),
    graveId: String(row.grave_id),
    visitedAt: Number(row.visited_at),
  };
}

async function newUuid(tx: SqlTransaction): Promise<string> {
  const result = await tx.execute(`SELECT ${UUID_SQL} AS id`);
  return String(result.rows[0].id);
}

export class SqliteGraveRepository implements GraveRepository {
  constructor(private readonly db: SqlExecutor) {}

  async listGraves(): Promise<Grave[]> {
    const result = await this.db.execute(`SELECT ${GRAVE_COLUMNS} FROM graves`);
    return result.rows.map(toGrave);
  }

  async getGrave(id: string): Promise<Grave | null> {
    const result = await this.db.execute(`SELECT ${GRAVE_COLUMNS} FROM graves WHERE id = ?`, [id]);
    return result.rows.length > 0 ? toGrave(result.rows[0]) : null;
  }

  async countGraves(): Promise<number> {
    const result = await this.db.execute('SELECT COUNT(*) AS n FROM graves');
    return Number(result.rows[0]?.n ?? 0);
  }

  async insertGraveIfBelowLimit(
    input: GraveInput,
    createdAt: number,
    maxGraves: number,
  ): Promise<Grave | null> {
    let created: Grave | null = null;
    await this.db.transaction(async tx => {
      const count = await tx.execute('SELECT COUNT(*) AS n FROM graves');
      if (Number(count.rows[0]?.n ?? 0) >= maxGraves) {
        return;
      }
      const id = await newUuid(tx);
      await tx.execute(
        `INSERT INTO graves (${GRAVE_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.kind,
          input.securityCode,
          input.productName,
          input.graveName,
          input.causeOfDeath,
          input.holdingMonths,
          input.lossManYen,
          input.will,
          input.cutDate,
          createdAt,
        ],
      );
      created = { ...input, id, createdAt };
    });
    return created;
  }

  async deleteGraveWithLogs(id: string): Promise<boolean> {
    let deleted = false;
    await this.db.transaction(async tx => {
      // ログを先に消してから墓を消す（つながりのチェックに引っかからないように）
      await tx.execute('DELETE FROM visit_logs WHERE grave_id = ?', [id]);
      const result = await tx.execute('DELETE FROM graves WHERE id = ?', [id]);
      deleted = result.rowsAffected > 0;
    });
    return deleted;
  }

  async insertVisitLog(graveId: string, visitedAt: number): Promise<VisitLog | null> {
    let log: VisitLog | null = null;
    await this.db.transaction(async tx => {
      const exists = await tx.execute('SELECT 1 AS ok FROM graves WHERE id = ?', [graveId]);
      if (exists.rows.length === 0) {
        return;
      }
      const id = await newUuid(tx);
      await tx.execute('INSERT INTO visit_logs (id, grave_id, visited_at) VALUES (?, ?, ?)', [
        id,
        graveId,
        visitedAt,
      ]);
      log = { id, graveId, visitedAt };
    });
    return log;
  }

  async listVisitLogs(graveId: string): Promise<VisitLog[]> {
    const result = await this.db.execute(
      'SELECT id, grave_id, visited_at FROM visit_logs WHERE grave_id = ? ORDER BY visited_at',
      [graveId],
    );
    return result.rows.map(toVisitLog);
  }

  async deleteAll(): Promise<void> {
    await this.db.transaction(async tx => {
      await tx.execute('DELETE FROM visit_logs');
      await tx.execute('DELETE FROM graves');
    });
  }

  async getVisitSummary(graveId: string): Promise<VisitSummary> {
    const result = await this.db.execute(
      'SELECT COUNT(*) AS n, MAX(visited_at) AS last FROM visit_logs WHERE grave_id = ?',
      [graveId],
    );
    const row = result.rows[0] ?? {};
    return {
      count: Number(row.n ?? 0),
      lastVisitAt: row.last == null ? null : Number(row.last),
    };
  }
}
