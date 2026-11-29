/**
 * 墓の種類（株式／投資信託／その他）と、墓名の後ろに付く言葉
 * 墓に眠っているのは会社ではなく、自分が買った株や投資商品なので、それが分かる墓名にする
 * - 株式：（銘柄名）株之墓　例：レーザーテック株之墓
 * - 投資信託：（商品名）口之墓　例：オルカン口之墓
 * - その他（金、不動産、FX、暗号資産など）：（商品名）之墓　例：金之墓
 */

export type GraveKind = 'stock' | 'fund' | 'other';

export const GRAVE_KINDS: readonly GraveKind[] = ['stock', 'fund', 'other'];

export const GRAVE_KIND_LABEL: Record<GraveKind, string> = {
  stock: '株式',
  fund: '投資信託',
  other: 'その他',
};

// 墓名の後ろに付く言葉（種類から自動で決まる。利用者は編集しない）
export const GRAVE_SUFFIX: Record<GraveKind, string> = {
  stock: '株之墓',
  fund: '口之墓',
  other: '之墓',
};

export function isGraveKind(value: unknown): value is GraveKind {
  return value === 'stock' || value === 'fund' || value === 'other';
}

// 表示用の墓名（銘柄名の部分＋種類の言葉）
export function fullGraveName(baseName: string, kind: GraveKind): string {
  return baseName + GRAVE_SUFFIX[kind];
}
