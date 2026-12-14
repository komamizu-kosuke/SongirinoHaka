/**
 * 「墓を建てる」（画面2）の入力の状態と、建てる処理
 * - 証券コード・銘柄名・墓に刻む名前・種類のつながりは Src/Domain/ProductNameForm.ts
 * - 同じ銘柄の墓があるときは知らせるだけで、建てるのは許す
 * - 入力の上限は、画面と保存処理（GraveService）の両方でかける
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getGraveService } from '../Data/AppData';
import { lookupStockName, searchStockList } from '../Data/StockListRepository';
import { toCutDate } from '../Domain/CutDate';
import type { GraveInput } from '../Domain/Grave';
import { getGraveGrade, GRAVE_GRADE_LABEL } from '../Domain/GraveGrade';
import type { GraveKind } from '../Domain/GraveKind';
import { MAX_GRAVES } from '../Domain/GraveRules';
import { normalizeGraveInput, validateGraveInput, type GraveErrors } from '../Domain/GraveValidation';
import { MAX_HOLDING_YEARS, toHoldingMonths, type HoldingKind } from '../Domain/HoldingPeriod';
import { toJstParts } from '../Domain/JapanTime';
import {
  changeCode,
  changeGraveName,
  changeProductName,
  EMPTY_PRODUCT_NAME_FORM,
  pickStock,
} from '../Domain/ProductNameForm';
import type { StockItem } from '../Domain/StockSearch';
import { useDataVersionStore } from '../Store/DataVersionStore';

// 入力が落ち着いてから、同じ銘柄の墓を調べるまでの時間
const DUPLICATE_CHECK_DELAY_MS = 300;
// 名前で探した候補を出す数
const MAX_SUGGESTIONS = 5;

// 上限（MAX_GRAVES）まであるときは建てられない。調べ終わるまでは null
function useCanBuild() {
  const [canBuild, setCanBuild] = useState<boolean | null>(null);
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
  return [canBuild, setCanBuild] as const;
}

// 同じ銘柄の墓があるか（入力が落ち着いてから調べる）
function useDuplicateCheck(code: string, productName: string): boolean {
  const [duplicate, setDuplicate] = useState(false);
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
    }, DUPLICATE_CHECK_DELAY_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [code, productName]);
  return duplicate;
}

// onBuilt：墓が建ったときに、その墓の id を渡して呼ぶ
export function useGraveForm(onBuilt: (graveId: string) => void) {
  const bump = useDataVersionStore(st => st.bump);
  const [canBuild, setCanBuild] = useCanBuild();

  const [product, setProduct] = useState(EMPTY_PRODUCT_NAME_FORM);
  const { code, productName, graveName, graveKind } = product;
  const duplicate = useDuplicateCheck(code, productName);
  const [nameFocused, setNameFocused] = useState(false);
  const [suggestionsClosed, setSuggestionsClosed] = useState(false);

  const [cause, setCause] = useState('');
  const [holdingKind, setHoldingKind] = useState<HoldingKind>('underMonth');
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

  const onChangeCode = (text: string) => setProduct(p => changeCode(p, text, lookupStockName));
  const onChangeProductName = (text: string) => {
    setSuggestionsClosed(false);
    setProduct(p => changeProductName(p, text));
  };
  const onChangeGraveName = (text: string) => setProduct(p => changeGraveName(p, text));
  const onChangeGraveKind = (kind: GraveKind) => setProduct(p => ({ ...p, graveKind: kind }));
  const onPickSuggestion = (item: StockItem) => {
    setProduct(p => pickStock(p, item));
    setSuggestionsClosed(true);
  };

  // 名前の一部で探した候補（証券コードが空で、銘柄名を入力中のとき）
  const suggestions = useMemo(() => {
    if (!nameFocused || suggestionsClosed || code !== '' || productName.trim().length < 1) {
      return [];
    }
    return searchStockList(productName, MAX_SUGGESTIONS);
  }, [nameFocused, suggestionsClosed, code, productName]);

  const lossNumber = loss === '' ? NaN : Number(loss);
  // 損額に合わせた、予定の墓格
  const plannedGrade =
    Number.isInteger(lossNumber) && lossNumber >= 1 ? GRAVE_GRADE_LABEL[getGraveGrade(lossNumber)] : null;

  const onSubmit = async () => {
    setFormError(null);
    const holdingMonths = toHoldingMonths({
      kind: holdingKind,
      years: years === '' ? 0 : Number(years),
      months: months === '' ? 0 : Number(months),
    });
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
        holdingKind === 'underYear'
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
        onBuilt(result.grave.id);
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

  return {
    product,
    onChangeCode,
    onChangeProductName,
    onChangeGraveName,
    onChangeGraveKind,
    setNameFocused,
    suggestions,
    onPickSuggestion,
    duplicate,
    cause,
    setCause,
    holdingKind,
    setHoldingKind,
    years,
    setYears,
    months,
    setMonths,
    cutYear,
    setCutYear,
    cutMonth,
    setCutMonth,
    cutDay,
    setCutDay,
    loss,
    setLoss,
    plannedGrade,
    will,
    setWill,
    errors,
    formError,
    canBuild,
    saving,
    onSubmit,
  };
}
