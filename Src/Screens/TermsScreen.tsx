/**
 * 利用規約
 * - consent：初回起動時（と規約の版が上がったとき）に表示。「同意して始める」で同意した版を保存し、画面1 か 画面7 へ
 *   同意するまでは、サイドバーを開けないようにする
 * - read：サイドバーから読む
 */

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { DocumentHeader } from '../Components/DocumentHeader';
import { DocumentView } from '../Components/DocumentView';
import { FramedButton } from '../Components/FramedButton';
import { getSettings } from '../Data/AppData';
import { resetToEntry } from '../Navigation/NavigationRef';
import type { MainStackParamList } from '../Navigation/Types';
import { TERMS_SECTIONS, TERMS_VERSION } from '../Texts/Terms';
import { COLORS } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

export function TermsScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainStackParamList, 'Terms'>>();
  const consent = route.params.mode === 'consent';
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);

  // 同意するまでは、サイドバー（Drawer）をスワイプで開けないようにする
  useEffect(() => {
    if (!consent) {
      return;
    }
    const drawer = navigation.getParent();
    drawer?.setOptions({ swipeEnabled: false });
    return () => drawer?.setOptions({ swipeEnabled: true });
  }, [consent, navigation]);

  const onAgree = () => {
    getSettings().setAgreedTermsVersion(TERMS_VERSION);
    resetToEntry();
  };

  return (
    <View style={styles.root}>
      <DocumentHeader title="利用規約" scale={s} onBack={consent ? undefined : () => navigation.goBack()} />
      <DocumentView
        sections={TERMS_SECTIONS}
        scale={s}
        lead={consent ? 'はじめに、利用規約をお読みください。' : undefined}
        footer={
          consent ? (
            <FramedButton label="同意して始める" scale={s} onPress={onAgree} style={{ marginTop: 24 * s }} />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
