/**
 * キーボードに隠れないように、入力画面をスクロールさせるためのフック
 *
 * Android の「画面の端まで表示する設定（edge-to-edge）」では、キーボードが出ても画面が縮まない
 * （android:windowSoftInputMode="adjustResize" が効かない）ため、キーボードの高さを自分で受け取って空ける
 * - keyboardInset：画面の下から、キーボードの上端までの高さ（dp）。キーボードが無いときは 0
 *   RN が知らせるキーボードの高さは、画面下のナビゲーションバーの分を引いた値なので、その分を足す
 * - ensureFocusedVisible：今入力している欄が、キーボードの上に見える位置までスクロールする
 */

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Keyboard,
  TextInput,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// 入力欄の下に空けておく余白（dp）。欄の下の説明の行まで見えるようにする
const MARGIN_BELOW = 56;

export function useKeyboardInset(scrollRef: RefObject<ScrollViewInstance | null>) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollY = useRef(0);

  const keyboardInset = keyboardHeight > 0 ? keyboardHeight + insets.bottom : 0;
  const insetRef = useRef(keyboardInset);
  insetRef.current = keyboardInset;

  const ensureFocusedVisible = useCallback(() => {
    // 画面の大きさが変わってから測るため、次の描画のあとに動かす
    requestAnimationFrame(() => {
      const input = TextInput.State.currentlyFocusedInput();
      const scroll = scrollRef.current;
      if (!input || !scroll || insetRef.current <= 0) {
        return;
      }
      input.measureInWindow((_x, y, _w, h) => {
        const visibleBottom = windowHeight - insetRef.current;
        const overflow = y + h + MARGIN_BELOW - visibleBottom;
        if (overflow > 0) {
          scroll.scrollTo({ y: scrollY.current + overflow, animated: true });
        }
      });
    });
  }, [scrollRef, windowHeight]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // キーボードが出た（高さが変わった）ら、入力中の欄が見えるようにする
  useEffect(() => {
    if (keyboardInset > 0) {
      ensureFocusedVisible();
    }
  }, [keyboardInset, ensureFocusedVisible]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  }, []);

  return { keyboardInset, ensureFocusedVisible, onScroll };
}
