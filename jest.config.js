module.exports = {
  preset: '@react-native/jest-preset',
  // ジェスチャー操作のライブラリをテスト環境で動かすための準備ファイル
  setupFiles: ['./node_modules/react-native-gesture-handler/jestSetup.js'],
  // ESモジュールのまま配布されているライブラリは、Babelで変換してから読み込む
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|@shopify/react-native-skia|@op-engineering/op-sqlite)/)',
  ],
};
