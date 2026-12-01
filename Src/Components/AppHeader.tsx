/**
 * 画面上部：左に「☰」（サイドバーを開く）、中央にアプリ名、右に時刻（例：22:14）
 * 大きさは墓地の画面と同じ拡大率に合わせる
 */

import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TapPressable } from './TapPressable';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock, useTimeOfDay } from '../Graveyard/TimeOfDay';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenY, type Viewport } from '../Theme/Viewport';

// ヘッダーの高さ（仮想の座標）
export const HEADER_TOP = 50;
export const HEADER_HEIGHT = 46;

type Props = {
  viewport: Viewport;
  // お参り中・供養中は、サイドバーを開けないようにする（「☰」もスワイプも止める）
  menuDisabled?: boolean;
};

export function AppHeader({ viewport, menuDisabled = false }: Props) {
  const navigation = useNavigation();

  // サイドバー（Drawer）のスワイプでの開き方も止める
  useEffect(() => {
    const drawer = navigation.getParent();
    if (!menuDisabled || !drawer) {
      return;
    }
    drawer.setOptions({ swipeEnabled: false });
    return () => drawer.setOptions({ swipeEnabled: true });
  }, [menuDisabled, navigation]);
  const insets = useSafeAreaInsets();
  const { now } = useTimeOfDay();
  const s = viewport.scale;
  const top = Math.max(insets.top + 4, toScreenY(viewport, HEADER_TOP));

  return (
    <View
      style={[
        styles.row,
        { top, left: viewport.offsetX + 16 * s, right: viewport.offsetX + 16 * s, height: HEADER_HEIGHT * s },
      ]}
    >
      <TapPressable
        // サイドバーの開閉では音を鳴らさない
        silent
        accessibilityRole="button"
        accessibilityLabel="サイドバーを開く"
        accessibilityState={{ disabled: menuDisabled }}
        disabled={menuDisabled}
        onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        hitSlop={8}
        style={({ pressed }) => [
          styles.menu,
          { width: 40 * s, height: 40 * s },
          pressed && styles.pressed,
          menuDisabled && styles.menuDisabled,
        ]}
      >
        {[0, 1, 2].map(i => (
          <View key={i} style={[styles.menuLine, { width: 20 * s, marginVertical: 2.5 * s }]} />
        ))}
      </TapPressable>

      <Text style={[styles.title, { fontSize: 17 * s, letterSpacing: 7 * s }]} numberOfLines={1}>
        損切りの墓
      </Text>

      <Text style={[styles.clock, { fontSize: 11.5 * s }]}>
        {formatClock(now)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menu: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#4a4538',
    backgroundColor: 'rgba(8,8,10,0.55)',
  },
  pressed: {
    opacity: 0.6,
  },
  menuDisabled: {
    opacity: 0.3,
  },
  menuLine: {
    height: 1.2,
    backgroundColor: COLORS.text,
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
  },
  clock: {
    minWidth: 40,
    textAlign: 'right',
    color: COLORS.text,
    fontFamily: SERIF,
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
  },
});
