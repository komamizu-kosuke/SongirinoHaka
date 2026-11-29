module.exports = {
  preset: '@react-native/jest-preset',
  // Skia をテストの中で動かすため、描画エンジン入りの環境を使う
  testEnvironment: './Tools/JestSkiaEnvironment.js',
  setupFiles: [
    './node_modules/react-native-gesture-handler/jestSetup.js',
    './Tools/JestSetup.js',
  ],
  // Skia のネイティブ部分を、テスト用の代わりの部品に置き換える（Skia が用意している設定）
  setupFilesAfterEnv: ['@shopify/react-native-skia/jestSetup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|@shopify/react-native-skia|@op-engineering/op-sqlite)/)',
  ],
};
