/**
 * ライセンス画面の内容（表示が必須のものだけ）
 * Licenses.json は Tools/CreateLicenses.js で作る（手で直さない）
 * 名前を Licenses.ts にすると、Metro が Licenses.json の方を読み込んでしまうので、別の名前にしている
 */

import LicensesJson from './Licenses.json';

export type LicenseDocument = {
  title: string;
  sections: {
    heading: string;
    // 同じライセンスでも文言が違うときは、分けて載せる
    parts: { copyrights: string[]; text: string }[];
  }[];
};

export const LICENSES: LicenseDocument = LicensesJson;

// 画面に並べる部分（heading：見出し / original：著作権表示やライセンスの原文 / line：区切り線）
export type LicenseBlock = { kind: 'heading' | 'original' | 'line'; text: string };

export function licenseBlocks(document: LicenseDocument): LicenseBlock[] {
  return document.sections.flatMap((section, index) => {
    const blocks: LicenseBlock[] = index > 0 ? [{ kind: 'line', text: '' }] : [];
    blocks.push({ kind: 'heading', text: section.heading });
    for (const part of section.parts) {
      if (part.copyrights.length > 0) {
        blocks.push({ kind: 'original', text: part.copyrights.join('\n') });
      }
      blocks.push({ kind: 'original', text: part.text });
    }
    return blocks;
  });
}
