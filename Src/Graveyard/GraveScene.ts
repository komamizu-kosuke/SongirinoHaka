/**
 * キャンバスに描く墓の情報（保存された墓から、画面に出す形に直したもの）
 */

import type { Grave } from '../Domain/Grave';
import { getGraveGrade, type GraveGrade } from '../Domain/GraveGrade';
import { formatLoss } from '../Domain/Format';
import { formatHoldingPeriod } from '../Domain/HoldingPeriod';

export type PlaqueRow = {
  label: string;
  value: string;
  // 損額のように、色を変えて目立たせる行
  accent?: boolean;
};

export type GraveScene = {
  grade: GraveGrade;
  graveName: string;
  // 和洋型の墓名の下に入れる「証券コード 銘柄名」
  subLine: string;
  rows: PlaqueRow[];
  visitCount: number;
};

export function toGraveScene(grave: Grave, visitCount: number): GraveScene {
  const product = [grave.securityCode, grave.productName].filter(Boolean).join(' ');
  const rows: PlaqueRow[] = [
    { label: '銘柄', value: product },
    { label: '死因', value: grave.causeOfDeath },
    { label: '保有期間', value: formatHoldingPeriod(grave.holdingMonths) },
    { label: '損額', value: formatLoss(grave.lossManYen), accent: true },
  ];
  if (grave.will) {
    rows.push({ label: '遺言', value: `「${grave.will}」` });
  }
  return {
    grade: getGraveGrade(grave.lossManYen),
    graveName: grave.graveName,
    subLine: product,
    rows,
    visitCount,
  };
}
