/**
 * 保有期間（月数で保存する）
 * 選択肢：
 * - 「1ヶ月未満（日計り含む）」= 0ヶ月
 * - 「1年未満」= 1〜11ヶ月
 * - 「1年以上」= 1〜50年 と 0〜11ヶ月
 */

export type HoldingKind = 'underMonth' | 'underYear' | 'overYear';

export const HOLDING_KIND_LABEL: Record<HoldingKind, string> = {
  underMonth: '1ヶ月未満（日計り含む）',
  underYear: '1年未満',
  overYear: '1年以上',
};

export const MAX_HOLDING_YEARS = 50;
// 保存できる月数の上限（50年11ヶ月）
export const MAX_HOLDING_MONTHS = MAX_HOLDING_YEARS * 12 + 11;

export type HoldingPeriod = {
  kind: HoldingKind;
  years: number;
  months: number;
};

// 選択と入力から月数を求める。範囲外なら null
export function toHoldingMonths(p: HoldingPeriod): number | null {
  const { kind, years, months } = p;
  if (!Number.isInteger(years) || !Number.isInteger(months)) {
    return null;
  }
  switch (kind) {
    case 'underMonth':
      return 0;
    case 'underYear':
      return months >= 1 && months <= 11 ? months : null;
    case 'overYear':
      return years >= 1 && years <= MAX_HOLDING_YEARS && months >= 0 && months <= 11
        ? years * 12 + months
        : null;
  }
}

// 月数から選択と入力の状態に戻す（墓の情報を表示・編集するとき用）
export function fromHoldingMonths(total: number): HoldingPeriod {
  if (total <= 0) {
    return { kind: 'underMonth', years: 0, months: 0 };
  }
  if (total < 12) {
    return { kind: 'underYear', years: 0, months: total };
  }
  return { kind: 'overYear', years: Math.floor(total / 12), months: total % 12 };
}

// 表示用の文字（例：1ヶ月未満、3ヶ月、2年、2年5ヶ月）
export function formatHoldingPeriod(total: number): string {
  const p = fromHoldingMonths(total);
  if (p.kind === 'underMonth') {
    return '1ヶ月未満';
  }
  if (p.kind === 'underYear') {
    return `${p.months}ヶ月`;
  }
  return p.months === 0 ? `${p.years}年` : `${p.years}年${p.months}ヶ月`;
}
