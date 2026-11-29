/**
 * 墓格（損額で墓の規模が変わる）
 * 境界の金額ちょうどは上の墓格に含める。損額は万円単位
 */

export type GraveGrade = 'normal' | 'ichi' | 'ni' | 'san';

// 墓格の名前
export const GRAVE_GRADE_LABEL: Record<GraveGrade, string> = {
  normal: '普通の墓',
  ichi: '壱',
  ni: '弐',
  san: '参',
};

// 各墓格になる損額の下限（万円）
export const GRAVE_GRADE_THRESHOLD = {
  ichi: 100,
  ni: 1000,
  san: 10000,
} as const;

// 損額から墓格を求める（墓格は保存せず、毎回ここで計算する）
export function getGraveGrade(lossManYen: number): GraveGrade {
  if (lossManYen >= GRAVE_GRADE_THRESHOLD.san) {
    return 'san';
  }
  if (lossManYen >= GRAVE_GRADE_THRESHOLD.ni) {
    return 'ni';
  }
  if (lossManYen >= GRAVE_GRADE_THRESHOLD.ichi) {
    return 'ichi';
  }
  return 'normal';
}
