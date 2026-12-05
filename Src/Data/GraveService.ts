/**
 * 墓を建てる・お参りを記録する・墓じまいする、などのまとまった操作
 * 保存先（GraveRepository・SettingsRepository）は外から渡すので、テストではメモリ上の代わりの部品を使える
 */

import type { Grave, GraveInput, VisitLog } from '../Domain/Grave';
import { canBuildGrave, getLossRank, MAX_GRAVES, pickFeaturedGrave, sortGraves } from '../Domain/GraveRules';
import {
  normalizeGraveInput,
  normalizeSecurityCode,
  validateGraveInput,
  type GraveErrors,
} from '../Domain/GraveValidation';
import { getDisplayStreak, updateStreakOnVisit } from '../Domain/VisitStats';
import type { GraveRepository, VisitSummary } from './GraveRepository';
import type { SettingsRepository } from './SettingsRepository';

export type BuildGraveResult =
  | { ok: true; grave: Grave }
  | { ok: false; reason: 'invalid'; errors: GraveErrors }
  | { ok: false; reason: 'limit' };

// 2回目以降の初期画面に出す情報
export type FeaturedGraveInfo = {
  grave: Grave;
  // 損額の順位と、墓の数（例：3基中1位）
  rank: number;
  total: number;
  visit: VisitSummary;
  streakDays: number;
};

export class GraveService {
  constructor(
    private readonly graves: GraveRepository,
    private readonly settings: SettingsRepository,
  ) {}

  // 墓の一覧（損額の大きい順。同額なら建立日の古い順）
  async listGraves(): Promise<Grave[]> {
    return sortGraves(await this.graves.listGraves());
  }

  async getGrave(id: string): Promise<Grave | null> {
    return this.graves.getGrave(id);
  }

  async canBuildMore(): Promise<boolean> {
    return canBuildGrave(await this.graves.countGraves());
  }

  // 同じ銘柄の墓がすでにあるか（警告を出すだけで、建てるのは許す）
  async hasSameProduct(input: Pick<GraveInput, 'securityCode' | 'productName'>): Promise<boolean> {
    const code = input.securityCode === null ? '' : normalizeSecurityCode(input.securityCode);
    const name = input.productName.trim();
    const all = await this.graves.listGraves();
    // 証券コードがあれば証券コードで、なければ銘柄名で比べる
    return all.some(g => (code !== '' ? g.securityCode === code : g.productName === name));
  }

  // 墓を建てる。入力はここでもう一度チェックする（画面のチェックを通っていても）
  async buildGrave(input: GraveInput, now: Date): Promise<BuildGraveResult> {
    const normalized = normalizeGraveInput(input);
    const errors = validateGraveInput(normalized, now);
    if (Object.keys(errors).length > 0) {
      return { ok: false, reason: 'invalid', errors };
    }
    const grave = await this.graves.insertGraveIfBelowLimit(normalized, now.getTime(), MAX_GRAVES);
    return grave ? { ok: true, grave } : { ok: false, reason: 'limit' };
  }

  /**
   * お参りを記録する（合掌の5秒が終わって「完了」になったときだけ呼ぶ）
   * ログを保存できたときだけ、連続日数を更新する
   */
  async recordVisit(graveId: string, visitedAt: Date): Promise<VisitLog | null> {
    const log = await this.graves.insertVisitLog(graveId, visitedAt.getTime());
    if (log) {
      this.settings.setStreakState(updateStreakOnVisit(this.settings.getStreakState(), visitedAt));
    }
    return log;
  }

  async getVisitSummary(graveId: string): Promise<VisitSummary> {
    return this.graves.getVisitSummary(graveId);
  }

  // 画面に出す連続日数
  getStreakDays(now: Date): number {
    return getDisplayStreak(this.settings.getStreakState(), now);
  }

  // 墓じまい（墓とお参りログを一緒に消す。取り消しはない）
  async closeGrave(graveId: string): Promise<boolean> {
    return this.graves.deleteGraveWithLogs(graveId);
  }

  // すべての墓・お参りログと連続日数を消す。利用規約の同意とお鈴の音の設定は残す（開発時の「デモデータを作る」用）
  async deleteAllGraves(): Promise<void> {
    await this.graves.deleteAll();
    this.settings.setStreakState({ streakDays: 0, lastVisitDate: null });
  }

  // すべての墓・お参りログ・アプリ設定を消す（開発時の「全データを消す」用）
  async deleteAllData(): Promise<void> {
    await this.graves.deleteAll();
    this.settings.clearAll();
  }

  // 2回目以降の初期画面の情報。墓がなければ null
  async getFeaturedGraveInfo(now: Date): Promise<FeaturedGraveInfo | null> {
    const all = await this.graves.listGraves();
    const grave = pickFeaturedGrave(all);
    if (!grave) {
      return null;
    }
    return {
      grave,
      rank: getLossRank(all, grave.id) ?? 1,
      total: all.length,
      visit: await this.graves.getVisitSummary(grave.id),
      streakDays: this.getStreakDays(now),
    };
  }
}
