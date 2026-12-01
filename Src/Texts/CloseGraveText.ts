/**
 * 画面6-1 墓じまいの確認文（{墓名} に選んだ墓の名前が入る）
 * 墓じまい完了後の「お疲れさまでした。早速（銘柄）にエントリーをしてみましょう。」は CloseGraveDoneScreen にあり、変えない
 */

export function closeGraveConfirmText(graveName: string): string {
  return [
    `「${graveName}」をしまいます。`,
    '',
    '思い出してください。あの地獄を。',
    '含み損に眠れなかった夜を。',
    '自分の手で切った、あの瞬間を。',
    '',
    'それでも、もう一度挑みますか？',
  ].join('\n');
}
