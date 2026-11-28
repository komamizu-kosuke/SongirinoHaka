module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Reanimated・Skiaのワークレット用プラグイン（必ず最後に置く）
  plugins: ['react-native-worklets/plugin'],
};
