/**
 * 問い合わせ先と、ほかのアプリのURL（「このアプリについて」に出す）
 * 値が空の間は、画面に「作成中」と出し、タップしても何もしない
 * 値を入れると、メールはメールアプリ、URLはブラウザで開く
 * URLは長いので、画面にはURLそのものではなく、短い名前（NEWS_JOURNEY_*_LABEL）を出し、その文字を押すと開く
 */

export const CONTACT_EMAIL = 'songiri.studio@gmail.com';
// ニュースジャーニーのアプリ（App Store のページ）
export const NEWS_JOURNEY_APP_URL =
  'https://apps.apple.com/jp/app/%E3%83%8B%E3%83%A5%E3%83%BC%E3%82%B9%E3%82%B8%E3%83%A3%E3%83%BC%E3%83%8B%E3%83%BC-%E5%9C%B0%E5%9B%B3%E3%81%8B%E3%82%89%E3%83%8B%E3%83%A5%E3%83%BC%E3%82%B9%E3%82%92%E6%8E%A2%E7%B4%A2/id6815728211';
export const NEWS_JOURNEY_APP_LABEL = 'アプリ（iOS版）';
// ニュースジャーニーのWebサイト
export const NEWS_JOURNEY_WEB_URL = 'https://newsjourney.net/';
export const NEWS_JOURNEY_WEB_LABEL = 'Webサイト';
