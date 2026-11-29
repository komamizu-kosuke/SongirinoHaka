/**
 * プライバシーポリシー（サイドバーから読む）
 * 公開ページ用の HTML は、同じ本文（Src/Texts/PrivacyPolicy.json）から Tools/ExportDocuments.js で作る
 */

import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DocumentHeader } from '../Components/DocumentHeader';
import { DocumentView } from '../Components/DocumentView';
import { PRIVACY_POLICY } from '../Texts/Documents';
import { COLORS } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

export function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  return (
    <View style={styles.root}>
      <DocumentHeader title={PRIVACY_POLICY.title} scale={s} onBack={() => navigation.goBack()} />
      <DocumentView document={PRIVACY_POLICY} scale={s} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
