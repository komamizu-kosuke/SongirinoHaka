/**
 * 層4：刻字（墓名、台に刻む情報、右上のお参り回数）
 * - 墓名：縦書きは1文字ずつ配置（長音記号やかっこは90度回す）。和洋型は横書き
 * - 台の情報：銘柄・死因・保有期間・損額・遺言。入りきらないときは文字を小さくする
 * フォントは、明朝体を同梱するまで端末のセリフ体で仮に表示する
 */

import { memo, useMemo } from 'react';
import { Group, Paragraph, Skia, type SkParagraph } from '@shopify/react-native-skia';
import type { GraveyardPalette, PlaqueColors } from '../GraveyardAssets';
import { GRAVE_LAYOUTS, type Box, type GraveLayout } from '../GraveyardLayout';
import type { GraveScene, PlaqueRow } from '../GraveScene';

// 縦書きのときに90度回す文字
const ROTATE_CHARS = new Set([
  'ー', '－', '—', '〜', '～', '…',
  '「', '」', '『', '』', '（', '）', '(', ')', '【', '】', '［', '］',
]);

const FONT_FAMILIES = ['serif'];

type TextOptions = { color: string; fontSize: number; width?: number; letterSpacing?: number };

// 文字列を1つの段落として組む（width を渡すと、その幅で折り返す）
function buildText(text: string, o: TextOptions): SkParagraph {
  const p = Skia.ParagraphBuilder.Make()
    .pushStyle({
      color: Skia.Color(o.color),
      fontSize: o.fontSize,
      fontFamilies: FONT_FAMILIES,
      letterSpacing: o.letterSpacing ?? 0,
    })
    .addText(text)
    .build();
  p.layout(o.width ?? 2000);
  return p;
}

type Placed = { paragraph: SkParagraph; x: number; y: number; width: number; height: number; rotate?: boolean };

// 縦書きの墓名：枠に入るよう、1文字の間隔と大きさを決める
function layoutVerticalName(name: string, box: Box, baseSize: number, color: string): Placed[] {
  const chars = Array.from(name);
  const step = Math.min(baseSize * 1.18, box.height / Math.max(1, chars.length));
  const fontSize = Math.min(baseSize, step / 1.12);
  const top = box.y + (box.height - step * chars.length) / 2;
  const cx = box.x + box.width / 2;
  return chars.map((ch, i) => {
    const paragraph = buildText(ch, { color, fontSize });
    const width = paragraph.getMaxIntrinsicWidth();
    const height = paragraph.getHeight();
    return {
      paragraph,
      x: cx - width / 2,
      y: top + i * step + (step - height) / 2,
      width,
      height,
      rotate: ROTATE_CHARS.has(ch),
    };
  });
}

// 1行の文字を、枠の幅に入るように縮めて中央に置く
function layoutLine(text: string, box: Box, baseSize: number, color: string, spacingRatio: number): Placed {
  let fontSize = baseSize;
  let paragraph = buildText(text, { color, fontSize, letterSpacing: fontSize * spacingRatio });
  let width = paragraph.getMaxIntrinsicWidth();
  if (width > box.width) {
    fontSize = Math.max(4, (fontSize * box.width) / width);
    paragraph = buildText(text, { color, fontSize, letterSpacing: fontSize * spacingRatio });
    width = paragraph.getMaxIntrinsicWidth();
  }
  const height = paragraph.getHeight();
  return {
    paragraph,
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
}

// 台に刻む情報：見出しと値を並べ、全体が枠に入る大きさを探す
function layoutPlaque(rows: PlaqueRow[], area: GraveLayout['plaqueText'], colors: PlaqueColors): Placed[] {
  const valueWidth = area.width - area.labelWidth;
  let result: Placed[] = [];
  for (let size = area.fontSize; size >= area.minFontSize - 0.01; size -= 0.5) {
    result = [];
    const labelSize = Math.min(size, area.labelWidth / 4.3);
    const gap = size * 0.42;
    let y = area.y;
    for (const row of rows) {
      const label = buildText(row.label, { color: colors.label, fontSize: labelSize });
      const value = buildText(row.value, {
        color: row.accent ? colors.accent : colors.value,
        fontSize: size,
        width: valueWidth,
      });
      const h = Math.max(label.getHeight(), value.getHeight());
      result.push(
        { paragraph: label, x: area.x, y: y + (size - labelSize) * 0.6, width: area.labelWidth, height: label.getHeight() },
        { paragraph: value, x: area.x + area.labelWidth, y, width: valueWidth, height: value.getHeight() },
      );
      y += h + gap;
    }
    if (y - area.y <= area.height + 0.01) {
      break;
    }
  }
  return result;
}

type Props = {
  palette: GraveyardPalette;
  scene: GraveScene;
};

function InscriptionLayerBase({ palette, scene }: Props) {
  const layout = GRAVE_LAYOUTS[scene.grade];
  const isNormal = scene.grade === 'normal';
  const nameColor = isNormal ? palette.inscriptionColor : palette.goldColor;
  // 明るい石の上（昼の普通の墓）は暗い文字、それ以外は明るい文字
  const plaqueColors = isNormal ? palette.plaqueOnLight : palette.plaqueOnDark;

  const name = useMemo<Placed[]>(
    () =>
      layout.nameMode === 'vertical'
        ? layoutVerticalName(scene.graveName, layout.nameBox, layout.nameFontSize, nameColor)
        : [layoutLine(scene.graveName, layout.nameBox, layout.nameFontSize, nameColor, 0.12)],
    [scene.graveName, layout, nameColor],
  );

  const extra = useMemo<Placed[]>(() => {
    const items: Placed[] = [];
    if (layout.subLineBox) {
      items.push(layoutLine(scene.subLine, layout.subLineBox, 9, plaqueColors.value, 0.25));
    }
    if (layout.plaqueTitle) {
      const title = buildText('墓　誌', { color: plaqueColors.label, fontSize: 8, letterSpacing: 2 });
      const w = title.getMaxIntrinsicWidth();
      items.push({ paragraph: title, x: layout.plaqueTitle.x - w / 2, y: layout.plaqueTitle.y, width: w, height: title.getHeight() });
    }
    return items;
  }, [scene.subLine, layout, plaqueColors]);

  const plaque = useMemo(
    () => layoutPlaque(scene.rows, layout.plaqueText, plaqueColors),
    [scene.rows, layout, plaqueColors],
  );

  const visit = useMemo(() => {
    const paragraph = buildText(`参拝 ${scene.visitCount}回`, { color: palette.visitCountColor, fontSize: 13 });
    return { paragraph, width: paragraph.getMaxIntrinsicWidth() };
  }, [scene.visitCount, palette.visitCountColor]);

  const area = layout.plaqueText;
  const clip = Skia.XYWHRect(area.x - 2, area.y - 2, area.width + 4, area.height + 6);

  return (
    <Group>
      {[...name, ...extra].map((p, i) => (
        <Paragraph
          key={i}
          paragraph={p.paragraph}
          x={p.x}
          y={p.y}
          width={p.width + 1}
          transform={p.rotate ? [{ rotate: Math.PI / 2 }] : undefined}
          origin={p.rotate ? { x: p.x + p.width / 2, y: p.y + p.height / 2 } : undefined}
        />
      ))}

      {/* 台の情報（最小の大きさでも入りきらないときは、枠の外を切る） */}
      <Group clip={clip}>
        {plaque.map((p, i) => (
          <Paragraph key={i} paragraph={p.paragraph} x={p.x} y={p.y} width={p.width} />
        ))}
      </Group>

      <Paragraph
        paragraph={visit.paragraph}
        x={layout.visitCount.right - visit.width}
        y={layout.visitCount.top}
        width={visit.width + 1}
      />
    </Group>
  );
}

export const InscriptionLayer = memo(InscriptionLayerBase);
