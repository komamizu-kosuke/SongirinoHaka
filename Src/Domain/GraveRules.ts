/**
 * 墓の数の上限と、墓の並び順・選び方
 */

import type { Grave } from './Grave';

// 墓の登録の上限
export const MAX_GRAVES = 100;

// まだ墓を建てられるか
export function canBuildGrave(graveCount: number): boolean {
  return graveCount < MAX_GRAVES;
}

/**
 * 墓の並び順：損額の大きい順。同額なら建立日の古い順。それも同じなら id の順（並びを毎回同じにするため）
 * サイドバーの一覧と、最大の墓の選び方の両方で使う
 */
export function compareGraves(a: Grave, b: Grave): number {
  if (a.lossManYen !== b.lossManYen) {
    return b.lossManYen - a.lossManYen;
  }
  if (a.createdAt !== b.createdAt) {
    return a.createdAt - b.createdAt;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// 並べ替えた新しい配列を返す（元の配列は変えない）
export function sortGraves(graves: readonly Grave[]): Grave[] {
  return [...graves].sort(compareGraves);
}

// 2回目以降の初期画面に出す墓（損額が最大の墓。同額なら建立日が古い方）。墓がなければ null
export function pickFeaturedGrave(graves: readonly Grave[]): Grave | null {
  let best: Grave | null = null;
  for (const g of graves) {
    if (best === null || compareGraves(g, best) < 0) {
      best = g;
    }
  }
  return best;
}

// 損額の順位（1から）。見つからなければ null。画面7の「3基中1位」に使う
export function getLossRank(
  graves: readonly Grave[],
  graveId: string,
): number | null {
  const index = sortGraves(graves).findIndex(g => g.id === graveId);
  return index < 0 ? null : index + 1;
}

// すべての墓の損額の合計（万円）。サイドバーの一番上に出す
export function totalLossManYen(graves: Pick<Grave, 'lossManYen'>[]): number {
  return graves.reduce((sum, g) => sum + g.lossManYen, 0);
}
