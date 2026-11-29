/**
 * テスト用：アプリ設定をメモリ上に保存する代わりの部品（MMKV と同じ形）
 */

import type { KeyValueStorage } from '../Src/Data/SettingsRepository';

export class InMemoryStorage implements KeyValueStorage {
  private values = new Map<string, string | number | boolean>();

  getString(key: string): string | undefined {
    const v = this.values.get(key);
    return typeof v === 'string' ? v : undefined;
  }

  getNumber(key: string): number | undefined {
    const v = this.values.get(key);
    return typeof v === 'number' ? v : undefined;
  }

  getBoolean(key: string): boolean | undefined {
    const v = this.values.get(key);
    return typeof v === 'boolean' ? v : undefined;
  }

  set(key: string, value: string | number | boolean): void {
    this.values.set(key, value);
  }

  remove(key: string): boolean {
    return this.values.delete(key);
  }
}
