/**
 * 損切りの墓 アプリの入口
 */

import type { ComponentType } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTimeOfDayTicker } from './Src/Graveyard/TimeOfDay';
import { RootNavigator } from './Src/Navigation/RootNavigator';

// 開発用のパネルは、開発時（__DEV__）だけ読み込む。本番では読み込まず、表示もしない
const DevPanel: ComponentType | null = __DEV__ ? require('./Src/Dev/DevPanel').DevPanel : null;

function App() {
  // 時計（時間帯の自動切り替え）はアプリ全体でここだけで進める
  useTimeOfDayTicker();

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
