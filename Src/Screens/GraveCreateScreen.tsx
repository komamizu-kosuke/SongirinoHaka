/**
 * 画面2 墓を作成
 * 証券コード・銘柄名・墓名・死因・保有期間・損切り日・損額・遺言を入力して、墓を建てる
 * - 損切り日は年・月・日の3つの欄で入れる。初めは今日（日本時間）の日付が入っている。未来の日付は選べない
 * - 証券コードを4桁入れると、内蔵の銘柄一覧から銘柄名を入れる。名前の一部で探すこともできる
 * - 種類（株式／投資信託／その他）を選ぶ。銘柄一覧から選んだときは株式にする
 * - 墓に刻む名前（最大7文字・必須）は、銘柄名を入れたあとに出す。案を入れておき、利用者が書き換えられる
 *   後ろに種類の「株之墓」「之墓」が付く。完成した墓名を下に表示する
 * - 損額に合わせて、予定の墓格を表示する
 * - 同じ銘柄の墓があるときは警告だけ出し、建てるのは許す
 * - 入力の上限は、画面（上限を超えたら知らせて保存しない）と保存処理（GraveService）の両方でかける
 *   文字の欄は、日本語の変換とぶつからないよう maxLength で切らない（数字と証券コードの欄だけ切る）
 * - キーボードが出たら、その高さの分だけ入力欄の下を空け、入力中の欄がキーボードの上に見えるようにスクロールする
 *   （画面の端まで表示する設定では、キーボードが出ても画面が縮まないため。Src/Hooks/UseKeyboardInset.ts）
 *   入力欄の外を押すと、キーボードを閉じる
 * このファイルは画面の並びだけ。入力の状態と建てる処理は Src/Hooks/UseGraveForm.ts、入力欄の部品は Src/Components/FormFields.tsx
 */

import { useRef } from 'react';
import { Keyboard, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader, HEADER_HEIGHT, HEADER_TOP } from '../Components/AppHeader';
import { Text } from '../Components/AppText';
import { ChoiceTabs, FocusVisibleContext, Hint, Input, Label, NumberInput } from '../Components/FormFields';
import { FramedButton } from '../Components/FramedButton';
import { TapPressable } from '../Components/TapPressable';
import { fullGraveName, GRAVE_KIND_LABEL, GRAVE_KINDS, GRAVE_SUFFIX } from '../Domain/GraveKind';
import { countChars, normalizeEngravedName } from '../Domain/GraveName';
import { MAX_GRAVES } from '../Domain/GraveRules';
import { GRAVE_LIMITS, overLimitMessage } from '../Domain/GraveValidation';
import { HOLDING_KIND_LABEL, MAX_HOLDING_YEARS, type HoldingKind } from '../Domain/HoldingPeriod';
import type { ProductNameForm } from '../Domain/ProductNameForm';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import { useGraveForm } from '../Hooks/UseGraveForm';
import { useKeyboardInset } from '../Hooks/UseKeyboardInset';
import type { MainStackParamList } from '../Navigation/Types';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'GraveCreate'>;

const GRAVE_KIND_CHOICES = GRAVE_KINDS.map(value => ({ value, label: GRAVE_KIND_LABEL[value] }));

const HOLDING_SHORT_LABEL: Record<HoldingKind, string> = {
  underMonth: '1ヶ月未満',
  underYear: '1年未満',
  overYear: '1年以上',
};
const HOLDING_CHOICES = (['underMonth', 'underYear', 'overYear'] as const).map(value => ({
  value,
  label: HOLDING_SHORT_LABEL[value],
  accessibilityLabel: HOLDING_KIND_LABEL[value],
}));
const HOLDING_HINT: Record<HoldingKind, string> = {
  underMonth: '日計りで切った場合もこちら',
  underYear: '1〜11ヶ月',
  overYear: `1〜${MAX_HOLDING_YEARS}年、0〜11ヶ月`,
};

const CODE_HINT: Record<ProductNameForm['codeStatus'], string> = {
  none: '証券コードで検索／商品名を直接入力',
  found: '銘柄一覧から入れました',
  notFound: '一覧にありません。名前を直接入力できます',
};

/**
 * 文字数の上限を超えているときのメッセージ（超えていなければ undefined）
 * 日本語の変換中に文字を書き換えないよう、入力欄では文字を切らず（maxLength を使わない）、
 * 入力された結果を見て知らせる。上限を超えたままでは「墓を建てる」で保存しない
 */
function overLimit(text: string, max: number): string | undefined {
  return countChars(text) > max ? overLimitMessage(max) : undefined;
}

export function GraveCreateScreen() {
  const navigation = useNavigation<Nav>();
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const s = viewport.scale;
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { keyboardInset, ensureFocusedVisible, onScroll } = useKeyboardInset(scrollRef);

  const form = useGraveForm(graveId => navigation.replace('GraveBuilt', { graveId }));
  const { code, codeStatus, productName, graveKind, graveName } = form.product;
  const { errors, holdingKind } = form;
  // 墓に刻む形にした名前（英数字は全角）
  const engravedName = normalizeEngravedName(graveName);

  const top = toScreenY(viewport, HEADER_TOP + HEADER_HEIGHT + 4);

  return (
    <FocusVisibleContext.Provider value={ensureFocusedVisible}>
      <View style={styles.root}>
        <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={null} />
        {/* 入力の画面は、どの時間帯でも暗くする。入力欄の外を押すと、キーボードを閉じる */}
        <TapPressable
          silent
          accessible={false}
          onPress={Keyboard.dismiss}
          style={[StyleSheet.absoluteFill, styles.dim]}
        />
        <AppHeader viewport={viewport} />

        <View style={[styles.titleRow, { top, height: 44 * s, paddingHorizontal: 18 * s }]}>
          <TapPressable
            accessibilityRole="button"
            accessibilityLabel="戻る"
            hitSlop={12}
            onPress={() => navigation.goBack()}
            style={styles.back}
          >
            <Text style={[styles.backText, { fontSize: 22 * s }]}>‹</Text>
          </TapPressable>
          <Text style={[styles.title, { fontSize: 18 * s, letterSpacing: 7 * s }]}>墓を建てる</Text>
        </View>

        <ScrollView
          ref={scrollRef}
          // キーボードが出ている間は、キーボードの上までを入力の範囲にする（一番下の「墓を建てる」まで届く）
          style={[styles.scroll, { top: top + 46 * s, bottom: keyboardInset }]}
          contentContainerStyle={styles.grow}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={32}
        >
          {/* 入力欄・ボタン以外の所を押すと、キーボードを閉じる */}
          <TapPressable
            silent
            accessible={false}
            onPress={Keyboard.dismiss}
            style={[
              styles.grow,
              // キーボードが無いときは、画面下のナビゲーションバーの上まで
              { paddingHorizontal: 24 * s, paddingBottom: 60 * s + (keyboardInset > 0 ? 0 : insets.bottom) },
            ]}
          >
            {/* 種類 */}
            <Label text="種類" scale={s} />
            <ChoiceTabs choices={GRAVE_KIND_CHOICES} selected={graveKind} onSelect={form.onChangeGraveKind} scale={s} />
            <Hint scale={s} left={`墓名は「〇〇${GRAVE_SUFFIX[graveKind]}」になります`} error={errors.kind} />

            {/* 銘柄 */}
            <Label text="損切りした株・投資商品名" scale={s} />
            <View style={styles.row}>
              <Input
                scale={s}
                value={code}
                onChangeText={form.onChangeCode}
                placeholder="証券コード"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={4}
                style={{ width: 96 * s, marginRight: 8 * s }}
              />
              <Input
                scale={s}
                value={productName}
                onChangeText={form.onChangeProductName}
                onFocus={() => form.setNameFocused(true)}
                onBlur={() => form.setNameFocused(false)}
                placeholder="銘柄・投資商品名"
                style={styles.flex}
              />
            </View>
            <Hint
              scale={s}
              left={CODE_HINT[codeStatus]}
              right={`${countChars(productName)} / ${GRAVE_LIMITS.productName}`}
              error={errors.securityCode ?? errors.productName ?? overLimit(productName, GRAVE_LIMITS.productName)}
            />
            {form.suggestions.length > 0 && (
              <View style={[styles.suggestions, { marginBottom: 8 * s }]}>
                {form.suggestions.map(item => (
                  <TapPressable
                    key={item.code}
                    onPress={() => form.onPickSuggestion(item)}
                    style={({ pressed }) => [styles.suggestion, { padding: 8 * s }, pressed && styles.pressed]}
                  >
                    <Text style={[styles.suggestionText, { fontSize: 12.5 * s }]} numberOfLines={1}>
                      {item.code}　{item.name}
                    </Text>
                  </TapPressable>
                ))}
              </View>
            )}
            {form.duplicate && (
              <Text style={[styles.warning, { fontSize: 11 * s, marginBottom: 8 * s }]}>
                ※ 同じ銘柄の墓がすでにあります（このまま建てることもできます）
              </Text>
            )}

            {/* 墓に刻む名前（銘柄・商品名を入れたあとに出す） */}
            {productName.trim() !== '' && (
              <>
                <Label text={`墓に刻む名前（${GRAVE_LIMITS.graveName}文字まで）`} scale={s} />
                <Input scale={s} value={graveName} onChangeText={form.onChangeGraveName} placeholder="例：レーザーテック" />
                <Hint
                  scale={s}
                  left="銘柄名から作った案です。自由に書き換えられます"
                  right={`${countChars(graveName.trim())} / ${GRAVE_LIMITS.graveName}`}
                  error={errors.graveName ?? overLimit(graveName.trim(), GRAVE_LIMITS.graveName)}
                />
                {/* 完成した墓名（英数字は全角にして刻む） */}
                <Text style={[styles.preview, { fontSize: 15 * s, marginTop: 6 * s, letterSpacing: 2 * s }]}>
                  墓名：
                  {engravedName === '' ? '（未入力）' : fullGraveName(engravedName, graveKind)}
                </Text>
              </>
            )}

            {/* 死因 */}
            <Label text="死因" scale={s} />
            <Input scale={s} value={form.cause} onChangeText={form.setCause} placeholder="例：含み損により寝れなくなった" />
            <Hint
              scale={s}
              left="損切りした理由を端的に"
              right={`${countChars(form.cause)} / ${GRAVE_LIMITS.causeOfDeath}`}
              error={errors.causeOfDeath ?? overLimit(form.cause, GRAVE_LIMITS.causeOfDeath)}
            />

            {/* 保有期間 */}
            <Label text="保有期間" scale={s} />
            <ChoiceTabs choices={HOLDING_CHOICES} selected={holdingKind} onSelect={form.setHoldingKind} scale={s} />
            {holdingKind !== 'underMonth' && (
              <View style={[styles.row, { marginTop: 8 * s }]}>
                {holdingKind === 'overYear' && (
                  <NumberInput
                    scale={s}
                    value={form.years}
                    onChangeNumber={form.setYears}
                    maxDigits={2}
                    width={64}
                    unit="年"
                    placeholder="1"
                  />
                )}
                <NumberInput
                  scale={s}
                  value={form.months}
                  onChangeNumber={form.setMonths}
                  maxDigits={2}
                  width={64}
                  unit="ヶ月"
                  placeholder={holdingKind === 'underYear' ? '1' : '0'}
                />
              </View>
            )}
            <Hint scale={s} left={HOLDING_HINT[holdingKind]} error={errors.holdingMonths} />

            {/* 損切り日 */}
            <Label text="損切り日" scale={s} />
            <View style={styles.row}>
              <NumberInput
                scale={s}
                value={form.cutYear}
                onChangeNumber={form.setCutYear}
                maxDigits={4}
                width={80}
                unit="年"
                accessibilityLabel="損切り日の年"
              />
              <NumberInput
                scale={s}
                value={form.cutMonth}
                onChangeNumber={form.setCutMonth}
                maxDigits={2}
                width={56}
                unit="月"
                accessibilityLabel="損切り日の月"
              />
              <NumberInput
                scale={s}
                value={form.cutDay}
                onChangeNumber={form.setCutDay}
                maxDigits={2}
                width={56}
                unit="日"
                accessibilityLabel="損切り日の日"
              />
            </View>
            <Hint scale={s} left="損切りした日" error={errors.cutDate} />

            {/* 損額 */}
            <Label text="損額" scale={s} />
            <View style={[styles.row, styles.center]}>
              <Text style={[styles.minus, { fontSize: 18 * s, marginRight: 8 * s }]}>−</Text>
              <NumberInput
                scale={s}
                value={form.loss}
                onChangeNumber={form.setLoss}
                maxDigits={6}
                width={120}
                unit="万円"
                placeholder="80"
                style={styles.lossBox}
              />
              <View style={styles.flex} />
              {form.plannedGrade && (
                <View style={[styles.gradeTag, { paddingHorizontal: 8 * s, paddingVertical: 4 * s }]}>
                  <Text style={[styles.gradeText, { fontSize: 11.5 * s }]}>{form.plannedGrade}</Text>
                </View>
              )}
            </View>
            <Hint scale={s} left="万円単位の整数（1〜999,999）" error={errors.lossManYen} />

            {/* 遺言 */}
            <Label text="その他（遺言等）" scale={s} />
            <Input
              scale={s}
              value={form.will}
              onChangeText={form.setWill}
              placeholder="例：損切りラインを決めて買え"
              multiline
              style={{ minHeight: 64 * s, textAlignVertical: 'top' }}
            />
            <Hint
              scale={s}
              left="最後に株が自分に残してくれた言葉"
              right={`${countChars(form.will)} / ${GRAVE_LIMITS.will}`}
              error={errors.will ?? overLimit(form.will, GRAVE_LIMITS.will)}
            />

            {form.formError && <Text style={[styles.formError, { fontSize: 12 * s, marginTop: 6 * s }]}>{form.formError}</Text>}
            {form.canBuild === false && !form.formError && (
              <Text style={[styles.formError, { fontSize: 12 * s, marginTop: 6 * s }]}>
                墓は{MAX_GRAVES}基までです。墓じまいをしてから建ててください
              </Text>
            )}

            <FramedButton
              label={form.saving ? '建てています…' : '墓を建てる'}
              scale={s}
              disabled={form.saving || form.canBuild === false}
              onPress={form.onSubmit}
              style={{ marginTop: 14 * s }}
            />
          </TapPressable>
        </ScrollView>
      </View>
    </FocusVisibleContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dim: {
    backgroundColor: COLORS.formDim,
  },
  titleRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: 16,
    paddingHorizontal: 8,
  },
  backText: {
    color: COLORS.text,
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  scroll: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  grow: {
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
  },
  center: {
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  lossBox: {
    color: COLORS.danger,
  },
  minus: {
    color: COLORS.danger,
  },
  warning: {
    color: COLORS.warning,
  },
  formError: {
    color: COLORS.danger,
    textAlign: 'center',
  },
  gradeTag: {
    borderWidth: 1,
    borderColor: COLORS.goldDim,
  },
  gradeText: {
    color: COLORS.gold,
    fontFamily: SERIF,
  },
  suggestions: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.suggestionBackground,
  },
  suggestion: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.inputBorder,
  },
  pressed: {
    backgroundColor: COLORS.selectedFill,
  },
  preview: {
    color: COLORS.goldBright,
    fontFamily: SERIF,
  },
  suggestionText: {
    color: COLORS.text,
  },
});
