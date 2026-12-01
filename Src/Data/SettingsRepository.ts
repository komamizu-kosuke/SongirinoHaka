/**
 * アプリ設定（react-native-mmkv に保存する）
 * 連続日数・最後にお参りした日・BGMと効果音のオン／オフ・同意済みの利用規約の版
 * MMKV を開くのは AppData.ts（このファイルはネイティブの部品に依存しないので、テストでそのまま使える）
 */

import type { StreakState } from '../Domain/VisitStats';
import { isDateKey } from '../Domain/VisitStats';

// 設定を入れる場所の決まり（MMKV と、テスト用の代わりの部品が同じ形を持つ）
export interface KeyValueStorage {
  getString(key: string): string | undefined;
  getNumber(key: string): number | undefined;
  getBoolean(key: string): boolean | undefined;
  set(key: string, value: string | number | boolean): void;
  remove(key: string): boolean;
}

const KEYS = {
  streakDays: 'streakDays',
  lastVisitDate: 'lastVisitDate',
  bgmEnabled: 'bgmEnabled',
  seEnabled: 'seEnabled',
  agreedTermsVersion: 'agreedTermsVersion',
} as const;

// 前の版の「お鈴の音のオン／オフ」。効果音（seEnabled）に置き換えた。残っていれば効果音の値として引き継ぐ
const OLD_SOUND_KEY = 'soundEnabled';

export class SettingsRepository {
  constructor(private readonly storage: KeyValueStorage) {}

  getStreakState(): StreakState {
    const days = this.storage.getNumber(KEYS.streakDays);
    const date = this.storage.getString(KEYS.lastVisitDate);
    return {
      streakDays: days !== undefined && Number.isInteger(days) && days > 0 ? days : 0,
      lastVisitDate: date !== undefined && isDateKey(date) ? date : null,
    };
  }

  setStreakState(state: StreakState): void {
    this.storage.set(KEYS.streakDays, state.streakDays);
    if (state.lastVisitDate === null) {
      this.storage.remove(KEYS.lastVisitDate);
    } else {
      this.storage.set(KEYS.lastVisitDate, state.lastVisitDate);
    }
  }

  // BGM（はじめはオン）
  getBgmEnabled(): boolean {
    return this.storage.getBoolean(KEYS.bgmEnabled) ?? true;
  }

  setBgmEnabled(enabled: boolean): void {
    this.storage.set(KEYS.bgmEnabled, enabled);
  }

  // 効果音（ボタンの音・お鈴の音。はじめはオン）
  getSeEnabled(): boolean {
    return this.storage.getBoolean(KEYS.seEnabled) ?? this.storage.getBoolean(OLD_SOUND_KEY) ?? true;
  }

  setSeEnabled(enabled: boolean): void {
    this.storage.set(KEYS.seEnabled, enabled);
    this.storage.remove(OLD_SOUND_KEY);
  }

  // 同意済みの利用規約の版。まだ同意していなければ null
  getAgreedTermsVersion(): string | null {
    return this.storage.getString(KEYS.agreedTermsVersion) ?? null;
  }

  setAgreedTermsVersion(version: string): void {
    this.storage.set(KEYS.agreedTermsVersion, version);
  }

  // すべての設定を消して、はじめの状態に戻す（開発時の「全データを消す」用）
  clearAll(): void {
    for (const key of [...Object.values(KEYS), OLD_SOUND_KEY]) {
      this.storage.remove(key);
    }
  }
}
