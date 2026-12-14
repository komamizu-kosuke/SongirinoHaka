/**
 * サイドバーを開いているときの、後ろの暗い幕（触ると閉じる）
 * サイドバー（Drawer）が用意している幕は、触ると Android のタッチ音が鳴り、止める方法が無いため、
 * そちらは消して（RootNavigator の overlayStyle）、共通のボタン部品の silent で作り直す
 */

import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useDrawerStatus } from '@react-navigation/drawer';
import { TapPressable } from './TapPressable';
import { COLORS } from '../Theme/Colors';

export function SidebarBackdrop() {
  const navigation = useNavigation();
  const open = useDrawerStatus() === 'open';
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: open ? 1 : 0, duration: 200, useNativeDriver: true }).start();
  }, [open, opacity]);

  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, styles.dim, { opacity }]}>
      <TapPressable
        // サイドバーを閉じるときは音を鳴らさない
        silent
        accessibilityLabel="サイドバーを閉じる"
        style={StyleSheet.absoluteFill}
        onPress={() => navigation.dispatch(DrawerActions.closeDrawer())}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dim: {
    backgroundColor: COLORS.overlay,
  },
});
