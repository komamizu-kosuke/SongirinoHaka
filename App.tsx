/**
 * 損切りの墓 アプリの入口
 */

import { useEffect, type ComponentType } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { startBgmService } from './Src/Audio/Bgm';
import { DEV_TOOLS_ENABLED } from './Src/Config/DevTools';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTimeOfDayTicker } from './Src/Graveyard/TimeOfDay';
import { RootNavigator } from './Src/Navigation/RootNavigator';

// 開発用のパネルは、開発時（__DEV__）で、かつ設定（Src/Config/DevTools.ts）がオンのときだけ読み込む
// 本番では、設定に関係なく読み込まず、表示もしない
const DevPanel: ComponentType | null =
  __DEV__ && DEV_TOOLS_ENABLED ? require('./Src/Dev/DevPanel').DevPanel : null;

function App() {
  // 時計（時間帯の自動切り替え）はアプリ全体でここだけで進める
  useTimeOfDayTicker();
  // BGM（アプリの前面・裏の切り替えと、ほかのアプリの音を見張る）
  useEffect(() => startBgmService(), []);

  return (
    // サイドバーのスワイプなどのため、ジェスチャーのルート部品で全体を囲む
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <RootNavigator>{DevPanel && <DevPanel />}</RootNavigator>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

export default App;
