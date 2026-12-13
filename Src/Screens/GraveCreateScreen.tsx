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
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
  type TextInputProps,
} from 'react-native';
import { Text, TextInput } from '../Components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TapPressable } from '../Components/TapPressable';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader, HEADER_HEIGHT, HEADER_TOP } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { getGraveService } from '../Data/AppData';
import { lookupStockName, searchStockList } from '../Data/StockListRepository';
import { toCutDate } from '../Domain/CutDate';
import type { GraveInput } from '../Domain/Grave';
import { getGraveGrade, GRAVE_GRADE_LABEL } from '../Domain/GraveGrade';
import { fullGraveName, GRAVE_KIND_LABEL, GRAVE_KINDS, GRAVE_SUFFIX, type GraveKind } from '../Domain/GraveKind';
import { countChars, makeGraveName, normalizeEngravedName } from '../Domain/GraveName';
import { MAX_GRAVES } from '../Domain/GraveRules';
import {
  GRAVE_LIMITS,
  normalizeGraveInput,
  normalizeSecurityCode,
  overLimitMessage,
  validateGraveInput,
  type GraveErrors,
} from '../Domain/GraveValidation';
import { HOLDING_KIND_LABEL, MAX_HOLDING_YEARS, toHoldingMonths, type HoldingKind } from '../Domain/HoldingPeriod';
import { toJstParts } from '../Domain/JapanTime';
import type { StockItem } from '../Domain/StockSearch';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import type { MainStackParamList } from '../Navigation/Types';
import { useKeyboardInset } from '../Hooks/UseKeyboardInset';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'GraveCreate'>;

const HOLDING_KINDS: HoldingKind[] = ['underMonth', 'underYear', 'overYear'];
const HOLDING_SHORT_LABEL: Record<HoldingKind, string> = {
  underMonth: '1ヶ月未満',
  underYear: '1年未満',
  overYear: '1年以上',
};

/**
 * 文字数の上限を超えているときのメッセージ（超えていなければ undefined）
 * 日本語の変換中に文字を書き換えないよう、入力欄では文字を切らず（maxLength を使わない）、
 * 入力された結果を見て知らせる。上限を超えたままでは「墓を建てる」で保存しない
 */
function overLimit(text: string, max: number): string | undefined {
  return countChars(text) > max ? overLimitMessage(max) : undefined;
}

// 入力欄が選ばれたときに、その欄をキーボードの上に見える位置までスクロールする処理
const FocusVisibleContext = createContext<() => void>(() => undefined);

// 数字だけを残す（全角の数字は半角にする）
function digitsOnly(text: string, maxLength: number): string {
  return text
    .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[^0-9]/g, '')
    .slice(0, maxLength);
}

export function GraveCreateScreen() {
  const navigation = useNavigation<Nav>();
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const bump = useDataVersionStore(st => st.bump);
  const s = viewport.scale;
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { keyboardInset, ensureFocusedVisible, onScroll } = useKeyboardInset(scrollRef);

  const [code, setCode] = useState('');
  const [codeStatus, setCodeStatus] = useState<'none' | 'found' | 'notFound'>('none');
  const [productName, setProductName] = useState('');
  // 今の銘柄名が、銘柄一覧から自動で入ったものか（利用者が打った名前なら false）
  const [nameFromList, setNameFromList] = useState(false);
  // 種類（株式／投資信託／その他）。墓名の後ろの「株之墓」「之墓」が決まる
  const [graveKind, setGraveKind] = useState<GraveKind>('stock');
  // 墓に刻む名前（最大7文字）。銘柄名を入れると案が入り、利用者が書き換えられる
  const [graveName, setGraveName] = useState('');
  const [graveNameEdited, setGraveNameEdited] = useState(false);
  const [cause, setCause] = useState('');
  const [kind, setKind] = useState<HoldingKind>('underMonth');
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  // 損切り日（年・月・日）。初めは今日の日付
  const [today] = useState(() => toJstParts(new Date()));
  const [cutYear, setCutYear] = useState(String(today.year));
  const [cutMonth, setCutMonth] = useState(String(today.month));
  const [cutDay, setCutDay] = useState(String(today.day));
  const [loss, setLoss] = useState('');
  const [will, setWill] = useState('');
  const [errors, setErrors] = useState<GraveErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [canBuild, setCanBuild] = useState<boolean | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [suggestionsClosed, setSuggestionsClosed] = useState(false);

  // 上限（MAX_GRAVES）まであるときは建てられない
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getGraveService()
        .then(sv => sv.canBuildMore())
        .then(ok => alive && setCanBuild(ok))
        .catch(() => alive && setCanBuild(true));
      return () => {
        alive = false;
      };
    }, []),
  );

  // 同じ銘柄の墓があるか（入力が落ち着いてから調べる）
  useEffect(() => {
    if (code === '' && productName.trim() === '') {
      setDuplicate(false);
      return;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const sv = await getGraveService();
        const dup = await sv.hasSameProduct({ securityCode: code === '' ? null : code, productName });
        if (alive) {
          setDuplicate(dup);
        }
      } catch {
        // 調べられなくても、建てるのは続けられる
      }
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [code, productName]);

  // 銘柄名が決まったら、墓名も（利用者が書き換えていなければ）作り直す
  const applyProductName = (name: string) => {
    setProductName(name);
    if (!graveNameEdited) {
      setGraveName(name.trim() === '' ? '' : makeGraveName(name));
    }
  };

  const onChangeCode = (text: string) => {
    const next = normalizeSecurityCode(text).replace(/[^0-9A-Z]/g, '').slice(0, 4);
    if (next === code) {
      return;
    }
    setCode(next);
    const found = next.length === 4 ? lookupStockName(next) : null;
    if (!found && nameFromList) {
      // 前のコードで入った銘柄名と墓に刻む名前は、今のコードと合わないので消す（利用者が打った銘柄名は消さない）
      setProductName('');
      setGraveName('');
      setGraveNameEdited(false);
      setNameFromList(false);
    }
    if (next.length === 4) {
      if (found) {
        applyProductName(found);
        setNameFromList(true);
        // 銘柄一覧から選んだときは、種類を株式にする
        setGraveKind('stock');
        setCodeStatus('found');
      } else {
        setCodeStatus('notFound');
      }
    } else {
      setCodeStatus('none');
    }
  };

  const onChangeProductName = (text: string) => {
    setSuggestionsClosed(false);
    setNameFromList(false);
    applyProductName(text);
  };

  const onChangeGraveName = (text: string) => {
    setGraveName(text);
    // 空にしたら、銘柄名からの自動作成に戻す
    setGraveNameEdited(text !== '');
    if (text === '') {
      setGraveName(productName.trim() === '' ? '' : makeGraveName(productName));
    }
  };

  const onPickSuggestion = (item: StockItem) => {
    setCode(item.code);
    setCodeStatus('found');
    applyProductName(item.name);
    setNameFromList(true);
    setGraveKind('stock');
    setSuggestionsClosed(true);
  };

  // 名前の一部で探した候補（証券コードが空で、銘柄名を入力中のとき）
  const suggestions = useMemo(() => {
    if (!nameFocused || suggestionsClosed || code !== '' || productName.trim().length < 1) {
      return [];
    }
    return searchStockList(productName, 5);
  }, [nameFocused, suggestionsClosed, code, productName]);

  const lossNumber = loss === '' ? NaN : Number(loss);
  const plannedGrade =
    Number.isInteger(lossNumber) && lossNumber >= 1 ? GRAVE_GRADE_LABEL[getGraveGrade(lossNumber)] : null;

  const holdingMonths = toHoldingMonths({
    kind,
    years: years === '' ? 0 : Number(years),
    months: months === '' ? 0 : Number(months),
  });

  const onSubmit = async () => {
    setFormError(null);
    const input: GraveInput = normalizeGraveInput({
      kind: graveKind,
      securityCode: code === '' ? null : code,
      productName,
      graveName,
      causeOfDeath: cause,
      holdingMonths: holdingMonths ?? -1,
      lossManYen: lossNumber,
      will: will === '' ? null : will,
      // 欄が空なら、形が合わずにエラーになる
      cutDate:
        cutYear.length === 4 && cutMonth !== '' && cutDay !== ''
          ? toCutDate(Number(cutYear), Number(cutMonth), Number(cutDay))
          : '',
    });
    const found = validateGraveInput(input, new Date());
    if (holdingMonths === null) {
      found.holdingMonths =
        kind === 'underYear'
          ? '1〜11ヶ月で入力してください'
          : `1〜${MAX_HOLDING_YEARS}年、0〜11ヶ月で入力してください`;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('入力を確かめてください');
      return;
    }
    setSaving(true);
    try {
      const service = await getGraveService();
      const result = await service.buildGrave(input, new Date());
      if (result.ok) {
        bump();
        navigation.replace('GraveBuilt', { graveId: result.grave.id });
        return;
      }
      if (result.reason === 'limit') {
        setCanBuild(false);
        setFormError(`墓は${MAX_GRAVES}基までです。墓じまいをしてから建ててください`);
      } else {
        setErrors(result.errors);
        setFormError('入力を確かめてください');
      }
    } catch {
      setFormError('墓を建てられませんでした。もう一度お試しください');
    } finally {
      setSaving(false);
    }
  };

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
            <View style={styles.row}>
              {GRAVE_KINDS.map((k, i) => (
                <TapPressable
                  // タブ（種類の選択）では音を鳴らさない
                  silent
                  key={k}
                  accessibilityRole="button"
                  accessibilityState={{ selected: graveKind === k }}
                  onPress={() => setGraveKind(k)}
                  style={[
                    styles.kind,
                    { paddingVertical: 10 * s, marginRight: i === GRAVE_KINDS.length - 1 ? 0 : 6 * s },
                    graveKind === k && styles.kindSelected,
                  ]}
                >
                  <Text style={[styles.kindText, { fontSize: 12.5 * s }, graveKind === k && styles.kindTextSelected]}>
                    {GRAVE_KIND_LABEL[k]}
                  </Text>
                </TapPressable>
              ))}
            </View>
            <Hint scale={s} left={`墓名は「〇〇${GRAVE_SUFFIX[graveKind]}」になります`} error={errors.kind} />

            {/* 銘柄 */}
            <Label text="損切りした株・投資商品名" scale={s} />
            <View style={styles.row}>
              <Input
                scale={s}
                value={code}
                onChangeText={onChangeCode}
                placeholder="証券コード"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={4}
                style={{ width: 96 * s, marginRight: 8 * s }}
              />
              <Input
                scale={s}
                value={productName}
                onChangeText={onChangeProductName}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                placeholder="銘柄・投資商品名"
                style={styles.flex}
              />
            </View>
            <Hint
              scale={s}
              left={
                codeStatus === 'found'
                  ? '銘柄一覧から入れました'
                  : codeStatus === 'notFound'
                    ? '一覧にありません。名前を直接入力できます'
                    : '証券コードで検索／商品名を直接入力'
              }
              right={`${countChars(productName)} / ${GRAVE_LIMITS.productName}`}
              error={errors.securityCode ?? errors.productName ?? overLimit(productName, GRAVE_LIMITS.productName)}
            />
            {suggestions.length > 0 && (
              <View style={[styles.suggestions, { marginBottom: 8 * s }]}>
                {suggestions.map(item => (
                  <TapPressable
                    key={item.code}
                    onPress={() => onPickSuggestion(item)}
                    style={({ pressed }) => [styles.suggestion, { padding: 8 * s }, pressed && styles.pressed]}
                  >
                    <Text style={[styles.suggestionText, { fontSize: 12.5 * s }]} numberOfLines={1}>
                      {item.code}　{item.name}
                    </Text>
                  </TapPressable>
                ))}
              </View>
            )}
            {duplicate && (
              <Text style={[styles.warning, { fontSize: 11 * s, marginBottom: 8 * s }]}>
                ※ 同じ銘柄の墓がすでにあります（このまま建てることもできます）
              </Text>
            )}

            {/* 墓に刻む名前（銘柄・商品名を入れたあとに出す） */}
            {productName.trim() !== '' && (
              <>
                <Label text={`墓に刻む名前（${GRAVE_LIMITS.graveName}文字まで）`} scale={s} />
                <Input scale={s} value={graveName} onChangeText={onChangeGraveName} placeholder="例：レーザーテック" />
                <Hint
                  scale={s}
                  left="銘柄名から作った案です。自由に書き換えられます"
                  right={`${countChars(graveName.trim())} / ${GRAVE_LIMITS.graveName}`}
                  error={errors.graveName ?? overLimit(graveName.trim(), GRAVE_LIMITS.graveName)}
                />
                {/* 完成した墓名（英数字は全角にして刻む） */}
                <Text style={[styles.preview, { fontSize: 15 * s, marginTop: 6 * s, letterSpacing: 2 * s }]}>
                  墓名：
                  {normalizeEngravedName(graveName) === ''
                    ? '（未入力）'
                    : fullGraveName(normalizeEngravedName(graveName), graveKind)}
                </Text>
              </>
            )}

            {/* 死因 */}
            <Label text="死因" scale={s} />
            <Input
              scale={s}
              value={cause}
              onChangeText={setCause}
              placeholder="例：含み損により寝れなくなった"
            />
            <Hint
              scale={s}
              left="損切りした理由を端的に"
              right={`${countChars(cause)} / ${GRAVE_LIMITS.causeOfDeath}`}
              error={errors.causeOfDeath ?? overLimit(cause, GRAVE_LIMITS.causeOfDeath)}
            />

            {/* 保有期間 */}
            <Label text="保有期間" scale={s} />
            <View style={styles.row}>
              {HOLDING_KINDS.map(k => (
                <TapPressable
                  // タブ（保有期間の選択）では音を鳴らさない
                  silent
                  key={k}
                  accessibilityRole="button"
                  accessibilityState={{ selected: kind === k }}
                  accessibilityLabel={HOLDING_KIND_LABEL[k]}
                  onPress={() => setKind(k)}
                  style={[
                    styles.kind,
                    { paddingVertical: 10 * s, marginRight: k === 'overYear' ? 0 : 6 * s },
                    kind === k && styles.kindSelected,
                  ]}
                >
                  <Text style={[styles.kindText, { fontSize: 12.5 * s }, kind === k && styles.kindTextSelected]}>
                    {HOLDING_SHORT_LABEL[k]}
                  </Text>
                </TapPressable>
              ))}
            </View>
            {kind !== 'underMonth' && (
              <View style={[styles.row, { marginTop: 8 * s }]}>
                {kind === 'overYear' && (
                  <>
                    <Input
                      scale={s}
                      value={years}
                      onChangeText={t => setYears(digitsOnly(t, 2))}
                      keyboardType="number-pad"
                      placeholder="1"
                      maxLength={2}
                      style={[styles.numberBox, { width: 64 * s }]}
                    />
                    <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>年</Text>
                  </>
                )}
                <Input
                  scale={s}
                  value={months}
                  onChangeText={t => setMonths(digitsOnly(t, 2))}
                  keyboardType="number-pad"
                  placeholder={kind === 'underYear' ? '1' : '0'}
                  maxLength={2}
                  style={[styles.numberBox, { width: 64 * s }]}
                />
                <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>ヶ月</Text>
              </View>
            )}
            <Hint
              scale={s}
              left={kind === 'underMonth' ? '日計りで切った場合もこちら' : kind === 'underYear' ? '1〜11ヶ月' : `1〜${MAX_HOLDING_YEARS}年、0〜11ヶ月`}
              error={errors.holdingMonths}
            />

            {/* 損切り日 */}
            <Label text="損切り日" scale={s} />
            <View style={styles.row}>
              <Input
                scale={s}
                value={cutYear}
                onChangeText={t => setCutYear(digitsOnly(t, 4))}
                keyboardType="number-pad"
                accessibilityLabel="損切り日の年"
                maxLength={4}
                style={[styles.numberBox, { width: 80 * s }]}
              />
              <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>年</Text>
              <Input
                scale={s}
                value={cutMonth}
                onChangeText={t => setCutMonth(digitsOnly(t, 2))}
                keyboardType="number-pad"
                accessibilityLabel="損切り日の月"
                maxLength={2}
                style={[styles.numberBox, { width: 56 * s }]}
              />
              <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>月</Text>
              <Input
                scale={s}
                value={cutDay}
                onChangeText={t => setCutDay(digitsOnly(t, 2))}
                keyboardType="number-pad"
                accessibilityLabel="損切り日の日"
                maxLength={2}
                style={[styles.numberBox, { width: 56 * s }]}
              />
              <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>日</Text>
            </View>
            <Hint scale={s} left="損切りした日" error={errors.cutDate} />

            {/* 損額 */}
            <Label text="損額" scale={s} />
            <View style={[styles.row, styles.center]}>
              <Text style={[styles.minus, { fontSize: 18 * s, marginRight: 8 * s }]}>−</Text>
              <Input
                scale={s}
                value={loss}
                onChangeText={t => setLoss(digitsOnly(t, 6))}
                keyboardType="number-pad"
                placeholder="80"
                maxLength={6}
                style={[styles.numberBox, styles.lossBox, { width: 120 * s }]}
              />
              <Text style={[styles.unit, { fontSize: 14 * s, marginHorizontal: 8 * s }]}>万円</Text>
              <View style={styles.flex} />
              {plannedGrade && (
                <View style={[styles.gradeTag, { paddingHorizontal: 8 * s, paddingVertical: 4 * s }]}>
                  <Text style={[styles.gradeText, { fontSize: 11.5 * s }]}>{plannedGrade}</Text>
                </View>
              )}
            </View>
            <Hint scale={s} left="万円単位の整数（1〜999,999）" error={errors.lossManYen} />

            {/* 遺言 */}
            <Label text="その他（遺言等）" scale={s} />
            <Input
              scale={s}
              value={will}
              onChangeText={setWill}
              placeholder="例：損切りラインを決めて買え"
              multiline
              style={{ minHeight: 64 * s, textAlignVertical: 'top' }}
            />
            <Hint
              scale={s}
              left="最後に株が自分に残してくれた言葉"
              right={`${countChars(will)} / ${GRAVE_LIMITS.will}`}
              error={errors.will ?? overLimit(will, GRAVE_LIMITS.will)}
            />

            {formError && <Text style={[styles.formError, { fontSize: 12 * s, marginTop: 6 * s }]}>{formError}</Text>}
            {canBuild === false && !formError && (
              <Text style={[styles.formError, { fontSize: 12 * s, marginTop: 6 * s }]}>
                墓は{MAX_GRAVES}基までです。墓じまいをしてから建ててください
              </Text>
            )}

            <FramedButton
              label={saving ? '建てています…' : '墓を建てる'}
              scale={s}
              disabled={saving || canBuild === false}
              onPress={onSubmit}
              style={{ marginTop: 14 * s }}
            />
          </TapPressable>
        </ScrollView>
      </View>
    </FocusVisibleContext.Provider>
  );
}

// ---- 入力欄の部品 ----

function Label({ text, scale }: { text: string; scale: number }) {
  return (
    <Text style={[styles.label, { fontSize: 13.5 * scale, marginTop: 14 * scale, marginBottom: 6 * scale, letterSpacing: 2 * scale }]}>
      {text}
    </Text>
  );
}

function Input({ scale, style, ...props }: TextInputProps & { scale: number }) {
  const [focused, setFocused] = useState(false);
  const ensureFocusedVisible = useContext(FocusVisibleContext);
  return (
    <TextInput
      placeholderTextColor={COLORS.textFaint}
      {...props}
      onFocus={e => {
        setFocused(true);
        // キーボードが出たままほかの欄を選んだときも、その欄が見えるようにする
        ensureFocusedVisible();
        props.onFocus?.(e);
      }}
      onBlur={e => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        { fontSize: 14.5 * scale, paddingHorizontal: 12 * scale, paddingVertical: 9 * scale },
        focused && styles.inputFocused,
        style,
      ]}
    />
  );
}

function Hint({ scale, left, right, error }: { scale: number; left?: string; right?: string; error?: string }) {
  return (
    <View style={[styles.hintRow, { marginTop: 4 * scale }]}>
      <Text style={[error ? styles.error : styles.hint, styles.flex, { fontSize: 10.5 * scale }]}>{error ?? left}</Text>
      {right && <Text style={[styles.hint, { fontSize: 10.5 * scale, marginLeft: 8 * scale }]}>{right}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dim: {
    backgroundColor: 'rgba(6, 6, 8, 0.84)',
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
  label: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  input: {
    color: COLORS.text,
    fontFamily: SERIF,
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  inputFocused: {
    borderColor: COLORS.inputBorderFocused,
  },
  numberBox: {
    textAlign: 'right',
  },
  lossBox: {
    color: COLORS.danger,
  },
  unit: {
    color: COLORS.text,
    fontFamily: SERIF,
    alignSelf: 'center',
  },
  minus: {
    color: COLORS.danger,
  },
  hintRow: {
    flexDirection: 'row',
  },
  hint: {
    color: COLORS.textDim,
  },
  error: {
    color: COLORS.danger,
  },
  warning: {
    color: '#d0a85a',
  },
  formError: {
    color: COLORS.danger,
    textAlign: 'center',
  },
  kind: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.inputBackground,
  },
  kindSelected: {
    borderColor: COLORS.gold,
    backgroundColor: '#1c1913',
  },
  kindText: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
  kindTextSelected: {
    color: COLORS.goldBright,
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
    backgroundColor: '#101013',
  },
  suggestion: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.inputBorder,
  },
  pressed: {
    backgroundColor: '#1c1913',
  },
  preview: {
    color: COLORS.goldBright,
    fontFamily: SERIF,
  },
  suggestionText: {
    color: COLORS.text,
  },
});
