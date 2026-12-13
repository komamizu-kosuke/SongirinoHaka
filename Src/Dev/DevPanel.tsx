/**
 * 開発時だけ表示する確認用のパネル
 * - 墓石への墓名の刻み方の切り替え（案1：1列 / 案2：2列。見比べ用）
 * - 時間帯の手動切り替え（昼・夕焼け・夜・自動）
 * - 時刻を指定する（5:59・6:00・16:59・17:00・18:59・19:00。指定した時刻から時計が進む）
 * - テスト用の墓を一括で作る（墓格4種＋最大文字数の墓）
 * - デモデータを作る（墓30基。今の墓とお参りの記録は消える）
 * - 全データを消す（墓・お参りログ・アプリ設定）
 *
 * App.tsx で、__DEV__ で、かつ Src/Config/DevTools.ts の設定がオンのときだけ読み込む。本番（リリースビルド）では __DEV__ が false になるため、
 * このパネルは表示されず、中の処理も実行されない
 */

import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { TapPressable } from '../Components/TapPressable';
import { getGraveService } from '../Data/AppData';
import { formatLoss } from '../Domain/Format';
import type { Grave } from '../Domain/Grave';
import { fullGraveName } from '../Domain/GraveKind';
import { getGraveGrade, GRAVE_GRADE_LABEL } from '../Domain/GraveGrade';
import { MAX_GRAVES } from '../Domain/GraveRules';
import { offsetForClock } from '../Graveyard/TimeOfDay';
import { navigationRef, resetToEntry } from '../Navigation/NavigationRef';
import { useGraveStyleStore } from '../Store/GraveStyleStore';
import { useTimeOfDayStore } from '../Store/TimeOfDayStore';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';
import { seedDemoData } from './DemoData';
import { TEST_GRAVES } from './TestGraves';
import { TimeOfDaySwitch } from './TimeOfDaySwitch';

export function DevPanel() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const bump = useDataVersionStore(s => s.bump);
  const { scale } = useViewport();
  const [graves, setGraves] = useState<Grave[] | null>(null);
  const nameStyle = useGraveStyleStore(s => s.nameStyle);
  const setNameStyle = useGraveStyleStore(s => s.setNameStyle);

  const toggleGraves = async () => {
    if (graves !== null) {
      setGraves(null);
      return;
    }
    try {
      const service = await getGraveService();
      setGraves(await service.listGraves());
    } catch (e) {
      setMessage(`読み込めませんでした：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  // 指定した時刻にして、時間帯は「自動」に戻す（時計が境目を越えると空が切り替わる）
  const setClock = (h: number, m: number) => {
    const store = useTimeOfDayStore.getState();
    store.setOverride(null);
    store.setOffsetMs(offsetForClock(new Date(), h, m, 50));
    setMessage(`時刻を ${h}:${String(m).padStart(2, '0')}:50 にしました（時間帯は自動）`);
  };

  const resetClock = () => {
    useTimeOfDayStore.getState().setOffsetMs(0);
    setMessage('端末の時刻に戻しました');
  };

  const openVisit = (graveId: string) => {
    setOpen(false);
    setGraves(null);
    if (navigationRef.isReady()) {
      navigationRef.navigate('Main', { screen: 'Visit', params: { graveId } });
    }
  };

  const seed = async () => {
    try {
      const service = await getGraveService();
      let built = 0;
      for (const input of TEST_GRAVES) {
        const result = await service.buildGrave(input, new Date());
        if (result.ok) {
          built += 1;
        } else if (result.reason === 'limit') {
          break;
        }
      }
      bump();
      // 墓ができたので、起動時と同じ振り分け（画面7）へ
      resetToEntry();
      setMessage(`テスト用の墓を${built}基建てました（上限${MAX_GRAVES}基）`);
    } catch (e) {
      setMessage(`作れませんでした：${e instanceof Error ? e.message : String(e)}`);
    }
  };

  // デモデータ（30基）を作る。今の墓とお参りログは消える
  const seedDemo = () => {
    Alert.alert('デモデータを作る', '今の墓とお参りの記録を消して、デモデータの墓を30基作ります。よろしいですか？', [
      { text: 'やめる', style: 'cancel' },
      {
        text: '作る',
        onPress: async () => {
          try {
            const service = await getGraveService();
            const built = await seedDemoData(service, new Date());
            bump();
            resetToEntry();
            setMessage(`デモデータの墓を${built}基作りました`);
          } catch (e) {
            setMessage(`作れませんでした：${e instanceof Error ? e.message : String(e)}`);
          }
        },
      },
    ]);
  };

  const clearAll = () => {
    Alert.alert('全データを消す', '墓・お参りログ・アプリ設定をすべて消します。よろしいですか？', [
      { text: 'やめる', style: 'cancel' },
      {
        text: '消す',
        style: 'destructive',
        onPress: async () => {
          try {
            const service = await getGraveService();
            await service.deleteAllData();
            bump();
            resetToEntry();
            setMessage('全データを消しました');
          } catch (e) {
            setMessage(`消せませんでした：${e instanceof Error ? e.message : String(e)}`);
          }
        },
      },
    ]);
  };

  if (!open) {
    return (
      <TapPressable accessibilityLabel="開発用のパネルを開く" onPress={() => setOpen(true)} style={styles.pill}>
        <Text style={styles.pillText}>{'D\nE\nV'}</Text>
      </TapPressable>
    );
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.title}>開発用（本番では表示されません）</Text>
      <TimeOfDaySwitch scale={Math.min(1, scale)} />
      {/* 墓石への墓名の刻み方（見比べ用の2案） */}
      <Text style={styles.caption}>墓石の刻み方（今：{nameStyle === 'single' ? '案1 1列' : '案2 2列'}）</Text>
      <View style={styles.wrapRow}>
        <DevChip label="案1：1列" onPress={() => setNameStyle('single')} />
        <DevChip label="案2：2列" onPress={() => setNameStyle('double')} />
      </View>
      {/* 時刻を指定する（境目の確認用）。指定した時刻の50秒から時計が進む */}
      <Text style={styles.caption}>時刻を指定する（その分の50秒から進みます）</Text>
      <View style={styles.wrapRow}>
        {CLOCK_PRESETS.map(([h, m]) => (
          <DevChip key={`${h}:${m}`} label={`${h}:${String(m).padStart(2, '0')}`} onPress={() => setClock(h, m)} />
        ))}
        <DevChip label="端末の時刻" onPress={resetClock} />
      </View>
      <View style={styles.row}>
        <DevButton label="テスト用の墓を作る" onPress={seed} />
        <DevButton label="全データを消す" onPress={clearAll} danger />
      </View>
      <DevButton label="デモデータを作る（30基）" onPress={seedDemo} />
      {message && <Text style={styles.message}>{message}</Text>}
      {/* サイドバーの墓の一覧を作るまでの代わり：墓を選んでお参りの画面を開く */}
      <DevButton label={graves === null ? '墓の一覧を出す' : '墓の一覧を閉じる'} onPress={toggleGraves} />
      {graves !== null && (
        <ScrollView style={styles.list}>
          {graves.length === 0 && <Text style={styles.message}>墓がありません</Text>}
          {graves.map(g => (
            <TapPressable key={g.id} onPress={() => openVisit(g.id)} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
              <Text style={styles.itemText} numberOfLines={1}>
                {GRAVE_GRADE_LABEL[getGraveGrade(g.lossManYen)]}　{fullGraveName(g.graveName, g.kind)}　{formatLoss(g.lossManYen)}
              </Text>
            </TapPressable>
          ))}
        </ScrollView>
      )}
      <DevButton label="閉じる" onPress={() => setOpen(false)} />
    </View>
  );
}

// 時間帯の境目の確認用の時刻
const CLOCK_PRESETS: [number, number][] = [
  [5, 59],
  [6, 0],
  [16, 59],
  [17, 0],
  [18, 59],
  [19, 0],
];

function DevChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TapPressable onPress={onPress} style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{label}</Text>
    </TapPressable>
  );
}

function DevButton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TapPressable onPress={onPress} style={({ pressed }) => [styles.button, danger && styles.danger, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, danger && styles.dangerText]}>{label}</Text>
    </TapPressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    left: 0,
    top: '46%',
    width: 18,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: 'rgba(60, 20, 20, 0.85)',
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  pillText: {
    color: '#f0c0b0',
    fontSize: 9,
    lineHeight: 11,
    fontWeight: 'bold',
  },
  panel: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: '30%',
    gap: 10,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6a3a30',
    backgroundColor: 'rgba(16, 10, 10, 0.96)',
  },
  title: {
    color: '#f0c0b0',
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: '#18181b',
  },
  danger: {
    borderColor: '#7a3a30',
  },
  pressed: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.text,
    fontSize: 12,
  },
  dangerText: {
    color: '#f09080',
  },
  message: {
    color: COLORS.gold,
    fontSize: 12,
  },
  caption: {
    color: '#c0a090',
    fontSize: 11,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: '#18181b',
  },
  list: {
    maxHeight: 220,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  item: {
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.inputBorder,
  },
  itemText: {
    color: COLORS.text,
    fontSize: 12,
  },
});
