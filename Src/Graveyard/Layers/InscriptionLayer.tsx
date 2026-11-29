/**
 * 層4：刻字（墓名の縦書きと、右上のお参り回数）
 * 縦書きは1文字ずつ配置する。長音記号やかっこは90度回して縦向きにする
 * フォントは、明朝体を同梱するまで端末のセリフ体で仮に表示する
 */

import { memo, useMemo } from 'react';
import {
  Group,
  Paragraph,
  Skia,
  type SkParagraph,
} from '@shopify/react-native-skia';
import type { GraveyardPalette } from '../GraveyardAssets';
import { NORMAL_GRAVE, VISIT_COUNT_POSITION } from '../GraveyardLayout';

// 縦書きのときに90度回す文字
const ROTATE_CHARS = new Set([
  'ー', '－', '—', '〜', '～', '…',
  '「', '」', '『', '』', '（', '）', '(', ')', '【', '】', '［', '］',
]);

// 仮のフォント（端末のセリフ体）
const FONT_FAMILIES = ['serif'];

// 文字列を1つの段落として組む
function buildText(text: string, color: string, fontSize: number): SkParagraph {
  const paragraph = Skia.ParagraphBuilder.Make()
    .pushStyle({ color: Skia.Color(color), fontSize, fontFamilies: FONT_FAMILIES })
    .addText(text)
    .build();
  paragraph.layout(1000);
  return paragraph;
}

type Glyph = {
  paragraph: SkParagraph;
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: boolean;
};

// 縦書きの1文字ずつの位置を決める
function layoutVertical(
  text: string,
  color: string,
  centerX: number,
  top: number,
  fontSize: number,
  step: number,
): Glyph[] {
  return Array.from(text).map((ch, i) => {
    const paragraph = buildText(ch, color, fontSize);
    const width = paragraph.getMaxIntrinsicWidth();
    const height = paragraph.getHeight();
    // 文字の中心を、縦に並ぶ枠の中心に合わせる
    const cellCenterY = top + i * step + step / 2;
    return {
      paragraph,
      x: centerX - width / 2,
      y: cellCenterY - height / 2,
      width,
      height,
      rotate: ROTATE_CHARS.has(ch),
    };
  });
}

type Props = {
  palette: GraveyardPalette;
  graveName: string;
  visitCount: number;
};

function InscriptionLayerBase({ palette, graveName, visitCount }: Props) {
  const ins = NORMAL_GRAVE.inscription;

  const glyphs = useMemo(
    () =>
      layoutVertical(graveName, palette.inscriptionColor, ins.centerX, ins.top, ins.fontSize, ins.step),
    [graveName, palette.inscriptionColor, ins],
  );

  const visitText = useMemo(() => {
    const paragraph = buildText(`参拝 ${visitCount}回`, palette.visitCountColor, VISIT_COUNT_POSITION.fontSize);
    return { paragraph, width: paragraph.getMaxIntrinsicWidth() };
  }, [visitCount, palette.visitCountColor]);

  return (
    <Group>
      {glyphs.map((gl, i) => (
        <Paragraph
          key={i}
          paragraph={gl.paragraph}
          x={gl.x}
          y={gl.y}
          width={gl.width + 1}
          transform={gl.rotate ? [{ rotate: Math.PI / 2 }] : undefined}
          origin={gl.rotate ? { x: gl.x + gl.width / 2, y: gl.y + gl.height / 2 } : undefined}
        />
      ))}

      <Paragraph
        paragraph={visitText.paragraph}
        x={VISIT_COUNT_POSITION.right - visitText.width}
        y={VISIT_COUNT_POSITION.top}
        width={visitText.width + 1}
      />
    </Group>
  );
}

export const InscriptionLayer = memo(InscriptionLayerBase);
