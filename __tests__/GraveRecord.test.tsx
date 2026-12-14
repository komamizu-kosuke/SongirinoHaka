/**
 * 墓誌のボタンとパネルのテスト
 * - 「墓誌を見る」を決めた位置に出し、押すとパネルが開き、閉じると消える
 */

import { createElement } from 'react';
import { Modal, StyleSheet } from 'react-native';
import { GraveRecord } from '../Src/Components/GraveRecord';
import type { Grave } from '../Src/Domain/Grave';
import { computeViewport } from '../Src/Theme/Viewport';

const Renderer = require('react-test-renderer');

jest.mock('../Src/Audio/Se', () => ({ playSe: () => undefined }));

const GRAVE: Grave = {
  id: 'g1',
  kind: 'stock',
  securityCode: null,
  productName: '架空ホールディングス',
  graveName: '架空ＨＤ',
  causeOfDeath: '決算またぎ',
  holdingMonths: 14,
  lossManYen: 80,
  will: null,
  cutDate: '2026-11-29',
  createdAt: 0,
};

test('決めた位置にボタンを出し、押すと開き、閉じると消える', async () => {
  // 仮想の画面（390×844）の2倍の大きさ
  const viewport = computeViewport(780, 1688);
  let tree: any;
  await Renderer.act(async () => {
    tree = Renderer.create(createElement(GraveRecord, { grave: GRAVE, visit: { count: 3, lastVisitAt: null }, viewport }));
  });
  const pressable = (label: string) =>
    tree.root.findAll((n: any) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
  const isOpen = () => tree.root.findByType(Modal).props.visible;

  const style = pressable('墓誌を見る').props.style;
  expect(StyleSheet.flatten(typeof style === 'function' ? style({ pressed: false }) : style)).toMatchObject({
    left: 230,
    top: 1416,
    width: 320,
    paddingVertical: 14,
  });
  expect(isOpen()).toBe(false);
  await Renderer.act(async () => pressable('墓誌を見る').props.onPress());
  expect(isOpen()).toBe(true);
  expect(JSON.stringify(tree.toJSON())).toContain('架空ＨＤ株之墓');
  await Renderer.act(async () => pressable('閉じる').props.onPress());
  expect(isOpen()).toBe(false);
  await Renderer.act(async () => tree.unmount());
});
