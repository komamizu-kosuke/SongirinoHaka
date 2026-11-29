/**
 * テスト用：墓とお参りログを、メモリ上で保存する代わりの部品
 * 本番の SqliteGraveRepository と同じ決まり（GraveRepository）で動く
 */

import type { Grave, GraveInput, VisitLog } from '../Src/Domain/Grave';
import type { GraveRepository, VisitSummary } from '../Src/Data/GraveRepository';

export class InMemoryGraveRepository implements GraveRepository {
  graves: Grave[] = [];
  logs: VisitLog[] = [];
  private seq = 0;

  private newId(prefix: string): string {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  async listGraves(): Promise<Grave[]> {
    return this.graves.map(g => ({ ...g }));
  }

  async getGrave(id: string): Promise<Grave | null> {
    const g = this.graves.find(x => x.id === id);
    return g ? { ...g } : null;
  }

  async countGraves(): Promise<number> {
    return this.graves.length;
  }

  async insertGraveIfBelowLimit(input: GraveInput, createdAt: number, maxGraves: number): Promise<Grave | null> {
    if (this.graves.length >= maxGraves) {
      return null;
    }
    const grave: Grave = { ...input, id: this.newId('grave'), createdAt };
    this.graves.push(grave);
    return { ...grave };
  }

  async deleteGraveWithLogs(id: string): Promise<boolean> {
    const before = this.graves.length;
    this.graves = this.graves.filter(g => g.id !== id);
    this.logs = this.logs.filter(l => l.graveId !== id);
    return this.graves.length < before;
  }

  async insertVisitLog(graveId: string, visitedAt: number): Promise<VisitLog | null> {
    if (!this.graves.some(g => g.id === graveId)) {
      return null;
    }
    const log: VisitLog = { id: this.newId('visit'), graveId, visitedAt };
    this.logs.push(log);
    return { ...log };
  }

  async listVisitLogs(graveId: string): Promise<VisitLog[]> {
    return this.logs.filter(l => l.graveId === graveId).sort((a, b) => a.visitedAt - b.visitedAt);
  }

  async deleteAll(): Promise<void> {
    this.graves = [];
    this.logs = [];
  }

  async getVisitSummary(graveId: string): Promise<VisitSummary> {
    const mine = this.logs.filter(l => l.graveId === graveId);
    return {
      count: mine.length,
      lastVisitAt: mine.length === 0 ? null : Math.max(...mine.map(l => l.visitedAt)),
    };
  }
}
