/**
 * 墓じまいの確認文が、決めた文章と一字一句同じかを確かめる
 */

import { closeGraveConfirmText } from '../Src/Texts/CloseGraveText';

test('墓名を入れた確認文', () => {
  expect(closeGraveConfirmText('レーザーテック株之墓')).toBe(
    `「レーザーテック株之墓」をしまいます。

思い出してください。あの地獄を。
含み損に眠れなかった夜を。
自分の手で切った、あの瞬間を。

それでも、もう一度挑みますか？`,
  );
});
