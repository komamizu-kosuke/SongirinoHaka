/**
 * 層4：刻字（墓石の墓名、台の銘柄名と損切り額、右上のお参り回数）
 * - 墓名：2案（開発時に切り替えて見比べる）
 *   案1：墓石の中央に1列の縦書き（例：レーザーテック株之墓）。文字数に合わせて字の大きさを変える
 *   案2：2列の縦書き（右の列に銘柄名を大きく、左の列に「株之墓」などを小さく）
 *   縦書きは1文字ずつ配置し、長音記号やかっこは90度回す。和洋型の墓石は横書き（案2は2行）
 * - 台：銘柄名と損切り額の2行だけを、読める大きさ（最小12）で刻む。長い銘柄名は折り返す
 * フォントは、明朝体を同梱するまで端末のセリフ体で仮に表示する
 */

import { memo, useMemo } from 'react';
import { Group, Paragraph, Skia, TextAlign, type SkParagraph } from '@shopify/react-native-skia';
import type { GraveyardPalette, PlaqueColors } from '../GraveyardAssets';
import { GRAVE_LAYOUTS, MIN_ENGRAVE_FONT_SIZE, type Box, type GraveLayout } from '../GraveyardLayout';
import type { GraveScene } from '../GraveScene';
import { useGraveStyleStore, type NameStyle } from '../../Store/GraveStyleStore';

// 縦書きのときに90度回す文字
const ROTATE_CHARS = new Set([
  'ー', '－', '—', '〜', '～', '…',
  '「', '」', '『', '』', '（', '）', '(', ')', '【', '】', '［', '］',
]);

const FONT_FAMILIES = ['serif'];

type TextOptions = { color: string; fontSize: number; width?: number; letterSpacing?: number; center?: boolean };

// 文字列を1つの段落として組む（width を渡すと、その幅で折り返す）
function buildText(text: string, o: TextOptions): SkParagraph {
  const p = Skia.ParagraphBuilder.Make(o.center ? { textAlign: TextAlign.Center } : undefined)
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

// 縦書きの1列：1文字ずつ、指定の大きさと間隔で並べる
function layoutColumn(text: string, cx: number, top: number, fontSize: number, step: number, color: string): Placed[] {
  return Array.from(text).map((ch, i) => {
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

// 案1：墓石の中央に1列（墓名全体）。文字数に合わせて大きさを決め、枠の上下の中央に置く
function layoutSingleColumn(fullName: string, box: Box, maxFont: number, color: string): Placed[] {
  const n = Math.max(1, Array.from(fullName).length);
  const step = Math.min(maxFont * 1.18, box.height / n);
  const fontSize = Math.min(maxFont, step / 1.12);
  const top = box.y + (box.height - step * n) / 2;
  return layoutColumn(fullName, box.x + box.width / 2, top, fontSize, step, color);
}

// 案2：右の列に銘柄名を大きく、左の列に「株之墓」などを小さく（下をそろえる）
function layoutDoubleColumn(baseName: string, suffix: string, box: Box, maxFont: number, color: string): Placed[] {
  const n = Math.max(1, Array.from(baseName).length);
  const step = Math.min(maxFont * 1.15, box.height / n);
  const fontSize = Math.min(maxFont, step / 1.08);
  const top = box.y + (box.height - step * n) / 2;
  const bottom = top + step * n;

  const sFont = Math.min(22, Math.max(14, fontSize * 0.72));
  const sStep = sFont * 1.1;
  const sCount = Array.from(suffix).length;
  const sTop = Math.max(box.y, bottom - sStep * sCount);

  return [
    ...layoutColumn(baseName, box.x + box.width * 0.66, top, fontSize, step, color),
    ...layoutColumn(suffix, box.x + box.width * 0.28, sTop, sFont, sStep, color),
  ];
}

// 1行の文字を、枠の幅に入るように縮めて中央に置く
function layoutLine(text: string, box: Box, baseSize: number, color: string, spacingRatio: number): Placed {
  let fontSize = baseSize;
  let paragraph = buildText(text, { color, fontSize, letterSpacing: fontSize * spacingRatio });
  let width = paragraph.getMaxIntrinsicWidth();
  if (width > box.width) {
    fontSize = Math.max(MIN_ENGRAVE_FONT_SIZE, (fontSize * box.width) / width);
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

function layoutName(scene: GraveScene, layout: GraveLayout, style: NameStyle, color: string): Placed[] {
  const full = scene.baseName + scene.suffix;
  if (layout.nameMode === 'vertical') {
    return style === 'single'
      ? layoutSingleColumn(full, layout.nameBox, layout.nameFontSize, color)
      : layoutDoubleColumn(scene.baseName, scene.suffix, layout.nameBox, layout.nameFontSize, color);
  }
  // 和洋型は横書き（案1：1行 / 案2：上に銘柄名、下に「株之墓」など）
  if (!layout.suffixLineBox) {
    return [layoutLine(full, layout.nameBox, layout.nameFontSize, color, 0.06)];
  }
  if (style === 'single') {
    // 1行のときは、2行目の場所も含めた墓石の面全体の、上下の中心に刻む
    const top = layout.nameBox.y;
    const bottom = layout.suffixLineBox.y + layout.suffixLineBox.height;
    const faceBox = { x: layout.nameBox.x, y: top, width: layout.nameBox.width, height: bottom - top };
    return [layoutLine(full, faceBox, layout.nameFontSize, color, 0.06)];
  }
  return [
    layoutLine(scene.baseName, layout.nameBox, layout.nameFontSize, color, 0.06),
    layoutLine(scene.suffix, layout.suffixLineBox, 20, color, 0.3),
  ];
}

/**
 * 台に刻む2行（銘柄名・損切り額）：中央にそろえ、全体が台に入る大きさを探す
 * 銘柄名は長いと折り返す。最小の大きさ（12）より小さくしない
 */
function layoutPlaque(scene: GraveScene, area: GraveLayout['plaqueText'], colors: PlaqueColors): Placed[] {
  let result: Placed[] = [];
  for (let size = area.nameFontSize; size >= MIN_ENGRAVE_FONT_SIZE - 0.01; size -= 0.5) {
    const lossSize = Math.max(MIN_ENGRAVE_FONT_SIZE, Math.min(area.lossFontSize, size));
    const name = buildText(scene.productName, { color: colors.value, fontSize: size, width: area.width, center: true });
    // 幅の狭い墓誌では「損切り額」とその額を2行に分ける
    const lossText = area.splitLoss ? `${scene.lossLabel}\n${scene.lossAmount}` : scene.lossText;
    const loss = buildText(lossText, { color: colors.accent, fontSize: lossSize, width: area.width, center: true });
    const gap = size * 0.4;
    const total = name.getHeight() + gap + loss.getHeight();
    const top = area.y + Math.max(0, (area.height - total) / 2);
    result = [
      { paragraph: name, x: area.x, y: top, width: area.width, height: name.getHeight() },
      { paragraph: loss, x: area.x, y: top + name.getHeight() + gap, width: area.width, height: loss.getHeight() },
    ];
    if (total <= area.height + 0.01) {
      break;
    }
  }
  return result;
}

type Props = {
  palette: GraveyardPalette;
  scene: GraveScene;
  // 「参拝 N回」の位置（右端と上端、仮想座標）。指定しないときは、墓ごとの決まった位置
  visitCountPos?: { right: number; top: number };
};

function InscriptionLayerBase({ palette, scene, visitCountPos }: Props) {
  const layout = GRAVE_LAYOUTS[scene.grade];
  const style = useGraveStyleStore(s => s.nameStyle);
  const isNormal = scene.grade === 'normal';
  const nameColor = isNormal ? palette.inscriptionColor : palette.goldColor;
  // 明るい石の上（昼の普通の墓）は暗い文字、それ以外は明るい文字
  const plaqueColors = isNormal ? palette.plaqueOnLight : palette.plaqueOnDark;

  const name = useMemo(() => layoutName(scene, layout, style, nameColor), [scene, layout, style, nameColor]);

  const extra = useMemo<Placed[]>(() => {
    if (!layout.plaqueTitle) {
      return [];
    }
    const title = buildText('墓　誌', { color: plaqueColors.label, fontSize: MIN_ENGRAVE_FONT_SIZE, letterSpacing: 2 });
    const w = title.getMaxIntrinsicWidth();
    return [{ paragraph: title, x: layout.plaqueTitle.x - w / 2, y: layout.plaqueTitle.y, width: w, height: title.getHeight() }];
  }, [layout, plaqueColors]);

  const plaque = useMemo(() => layoutPlaque(scene, layout.plaqueText, plaqueColors), [scene, layout, plaqueColors]);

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

      {/* 台の2行（最小の大きさでも入りきらないときは、枠の外を切る） */}
      <Group clip={clip}>
        {plaque.map((p, i) => (
          <Paragraph key={i} paragraph={p.paragraph} x={p.x} y={p.y} width={p.width} />
        ))}
      </Group>

      <Paragraph
        paragraph={visit.paragraph}
        x={(visitCountPos ?? layout.visitCount).right - visit.width}
        y={(visitCountPos ?? layout.visitCount).top}
        width={visit.width + 1}
      />
    </Group>
  );
}

export const InscriptionLayer = memo(InscriptionLayerBase);
