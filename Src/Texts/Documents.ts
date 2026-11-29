/**
 * 利用規約・プライバシーポリシー・このアプリについて の本文
 * 本文は同じフォルダの JSON ファイルに置き、アプリと公開ページ（Tools/ExportDocuments.js で作る HTML）で同じ内容を使う
 * 利用規約を変えたときは Terms.json の version を上げる（起動時に、もう一度同意を求める）
 */

import AboutJson from './About.json';
import PrivacyPolicyJson from './PrivacyPolicy.json';
import TermsJson from './Terms.json';

export type DocumentSection = { heading: string; body: string };

export type AppDocument = {
  title: string;
  // 版と制定日（このアプリについて には無い）
  version?: string;
  enactedAt?: string;
  lead?: string;
  sections: DocumentSection[];
};

export const TERMS: AppDocument = TermsJson;
export const PRIVACY_POLICY: AppDocument = PrivacyPolicyJson;
export const ABOUT: AppDocument = AboutJson;

// 同意した利用規約の版（アプリ設定の agreedTermsVersion と比べる）
export const TERMS_VERSION = TERMS.version as string;
