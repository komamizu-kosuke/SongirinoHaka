/**
 * 墓とお参りログの型
 * 日時は、端末の時刻のミリ秒（Date.getTime() の値）で持つ
 */

import type { GraveKind } from './GraveKind';

// 墓（保存されている1基）
export type Grave = {
  id: string;
  // 種類（株式／投資信託／その他）。墓名の後ろの「株之墓」「之墓」が決まる
  kind: GraveKind;
  // 証券コード。英数字4桁（半角・大文字）。空欄なら null
  securityCode: string | null;
  productName: string;
  // 墓に刻む名前（利用者が決める、7文字以内）。表示するときは fullGraveName で後ろの言葉を付ける
  graveName: string;
  causeOfDeath: string;
  holdingMonths: number;
  // 損額（万円・正の数）
  lossManYen: number;
  // 遺言。空欄なら null
  will: string | null;
  // 損切り日（利用者が入力する。「2026-11-29」の形、日本時間）。Src/Domain/CutDate.ts
  cutDate: string;
  // 墓を建てた日時（保存時に決める）。並び順に使う
  createdAt: number;
};

// 墓を建てるときの入力（id と建立日は保存時に決める）
export type GraveInput = Omit<Grave, 'id' | 'createdAt'>;

// お参りログ（お参りが完了するたびに1行）
export type VisitLog = {
  id: string;
  graveId: string;
  visitedAt: number;
};
