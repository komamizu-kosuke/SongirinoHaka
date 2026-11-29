/**
 * Jest用の実行環境
 * React Native の標準の環境に、Skia のテスト用の描画エンジン（canvaskit-wasm。Skia と一緒に入っているもの）を読み込む
 * Skia が用意している jestEnv.js と同じことを、React Native の環境の上で行う
 */

const path = require('path');
const CanvasKitInit = require('canvaskit-wasm/bin/full/canvaskit');

// React Native の Jest 用の環境（@react-native/jest-preset に入っているもの）
const ReactNativeEnv = require(
  path.join(
    path.dirname(require.resolve('@react-native/jest-preset/jest-preset')),
    'jest',
    'react-native-env.js',
  ),
);

module.exports = class JestSkiaEnvironment extends ReactNativeEnv {
  async setup() {
    await super.setup();
    this.global.CanvasKit = await CanvasKitInit({});
  }
};
