/**
 * 文字の大きさの上限（スマホの設定で文字を大きくしても、アプリの文字は 1.2 倍まで）
 * アプリの文字は Src/Components/AppText の Text・TextInput を使い、react-native の Text を直接使わない
 */

import fs from 'fs';
import path from 'path';
import { MAX_FONT_SCALE } from '../Src/Components/AppText';

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? sourceFiles(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

test('上限は1.2倍', () => {
  expect(MAX_FONT_SCALE).toBe(1.2);
});

test('react-native の Text・TextInput・Animated.Text を画面に直接描いていない', () => {
  const offenders: string[] = [];
  for (const file of sourceFiles(path.join(__dirname, '..', 'Src'))) {
    if (file.endsWith(path.join('Components', 'AppText.tsx'))) {
      continue;
    }
    const src = fs.readFileSync(file, 'utf8');
    const rnImport = src.match(/import \{([^}]*)\} from 'react-native';/s)?.[1] ?? '';
    const names = rnImport.split(',').map(n => n.trim());
    if (
      (names.includes('Text') && /<Text[\s>]/.test(src)) ||
      (names.includes('TextInput') && /<TextInput[\s>]/.test(src)) ||
      /<Animated\.Text[\s>]/.test(src)
    ) {
      offenders.push(path.relative(path.join(__dirname, '..'), file));
    }
  }
  expect(offenders).toEqual([]);
});
