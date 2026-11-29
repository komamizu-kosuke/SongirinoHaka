/**
 * 画面の外（開発用パネルなど）から画面遷移するための参照と、起動時と同じ振り分けで画面を入れ替える処理
 */

import { createNavigationContainerRef } from '@react-navigation/native';
import { getGraveService, getSettings } from '../Data/AppData';
import { decideEntryRoute, type EntryRoute } from './EntryRoute';
import type { RootDrawerParamList } from './Types';

export const navigationRef = createNavigationContainerRef<RootDrawerParamList>();

/**
 * サイドバーで選んだ墓のお参りの画面を開く。積み重ねは「画面7 → その墓」の2枚に作り直す
 * （墓を切り替えるたびに画面が裏に積み重なり、見えないキャンバスが増えて重くなるのを防ぐ）
 * 今その墓を表示しているときは、何もしない
 */
export function openGraveFromSidebar(graveId: string): void {
  if (!navigationRef.isReady()) {
    return;
  }
  const current = navigationRef.getCurrentRoute();
  if (current?.name === 'Visit' && (current.params as { graveId?: string } | undefined)?.graveId === graveId) {
    return;
  }
  navigationRef.reset({
    index: 0,
    routes: [{ name: 'Main', state: { index: 1, routes: [{ name: 'Home' }, { name: 'Visit', params: { graveId } }] } }],
  });
}

/**
 * 起動時と同じ振り分けで、画面を入れ替える（戻るボタンで前の画面に戻れないよう、積み重ねを作り直す）
 * checkTerms：利用規約の同意も確かめるか（起動時だけ true）
 */
export async function resetToEntry(checkTerms = false): Promise<void> {
  let route: EntryRoute = 'Start';
  try {
    route = await decideEntryRoute(await getGraveService(), getSettings(), checkTerms);
  } catch {
    // 読み込めないときは初期画面にする
  }
  if (!navigationRef.isReady()) {
    return;
  }
  const screen =
    route === 'TermsConsent'
      ? { name: 'Terms' as const, params: { mode: 'consent' as const } }
      : { name: route };
  navigationRef.reset({ index: 0, routes: [{ name: 'Main', state: { index: 0, routes: [screen] } }] });
}
