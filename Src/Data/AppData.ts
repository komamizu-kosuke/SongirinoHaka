/**
 * アプリで使う保存先をまとめて用意する（本番用）
 * - 墓とお参りログ：op-sqlite
 * - アプリ設定：react-native-mmkv
 * 画面からは getGraveService() と getSettings() だけを使う
 */

import { createMMKV } from 'react-native-mmkv';
import { getDatabase } from './Database';
import { GraveService } from './GraveService';
import { SettingsRepository } from './SettingsRepository';
import { SqliteGraveRepository } from './SqliteGraveRepository';

let settings: SettingsRepository | null = null;
let service: Promise<GraveService> | null = null;

// アプリの設定を返す（MMKV は最初に使うときに開く）
export function getSettings(): SettingsRepository {
  if (!settings) {
    settings = new SettingsRepository(createMMKV({ id: 'app-settings' }));
  }
  return settings;
}

// 墓の操作をまとめたものを返す（データベースを開き、マイグレーションを済ませてから）
export function getGraveService(): Promise<GraveService> {
  if (!service) {
    service = getDatabase()
      .then(db => new GraveService(new SqliteGraveRepository(db), getSettings()))
      .catch(error => {
        service = null;
        throw error;
      });
  }
  return service;
}
