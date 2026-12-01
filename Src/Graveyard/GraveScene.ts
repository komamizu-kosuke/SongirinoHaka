/**
 * キャンバスに描く墓の情報（保存された墓から、画面に出す形に直したもの）
 * 台には銘柄名と損切り額の2つだけを刻む（ほかの情報は「墓誌を見る」のパネルで見る）
 */

import type { Grave } from '../Domain/Grave';
import { getGraveGrade, type GraveGrade } from '../Domain/GraveGrade';
import { GRAVE_SUFFIX } from '../Domain/GraveKind';
import { formatLoss } from '../Domain/Format';

export type GraveScene = {
  grade: GraveGrade;
  // 墓に刻む名前（利用者が決めた、最大7文字）
  baseName: string;
  // 種類から決まる「株之墓」「之墓」
  suffix: string;
  // 台に刻む2行
  productName: string;
  lossText: string;
  // 損切り額の見出しと額（墓誌で2行に分けて刻むとき）
  lossLabel: string;
  lossAmount: string;
  visitCount: number;
};

const LOSS_LABEL = '損切り額';

export function toGraveScene(grave: Grave, visitCount: number): GraveScene {
  return {
    grade: getGraveGrade(grave.lossManYen),
    baseName: grave.graveName,
    suffix: GRAVE_SUFFIX[grave.kind],
    productName: grave.productName,
    lossText: `${LOSS_LABEL}　${formatLoss(grave.lossManYen)}`,
    lossLabel: LOSS_LABEL,
    lossAmount: formatLoss(grave.lossManYen),
    visitCount,
  };
}
