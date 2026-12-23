/**
 * Everything you are likely to change after launch lives here. Edit, commit, push: Cloudflare Pages rebuilds the site.
 */
export default {
  origin: 'https://quizman.codegi.org',

  /**
   * Store links. While `url` is empty the site shows "即將推出 / Coming soon" instead of a link.
   * `badge` is optional: put the official badge file in public/assets/store/ and write its path here
   * ({ zh: '/assets/store/app-store-zh.svg', en: '/assets/store/app-store-en.svg' }) to replace the text button.
   */
  stores: {
    appStore: { url: '', badge: null }, // e.g. 'https://apps.apple.com/tw/app/id1234567890'
    googlePlay: { url: '', badge: null }, // e.g. 'https://play.google.com/store/apps/details?id=org.codegi.quizman'
  },

  /**
   * Taiwan game rating (遊戲軟體分級), shown next to the store buttons once filled in.
   * Example: { zh: '普遍級', en: 'Taiwan rating: General (0+)', image: '/assets/store/rating.webp' }
   */
  ageRating: null,

  /**
   * Operator details printed in the terms (第 1 節). Empty fields are left out.
   * Fill these in before opening purchases: Taiwan's online-game contract rules ask for them.
   */
  operator: { name: '', representative: '', phone: '', address: '', taxId: '' },

  /** Newest first. `href` is optional. */
  news: [
    {
      date: '2026-12-23',
      zh: { title: '考考你官網上線', body: '玩法、常見問題、使用條款與隱私權政策都在這裡。App 上架後，這一頁會換上下載連結。' },
      en: { title: 'The QuizMan site is live', body: 'Rules, FAQ, terms and privacy policy are all here. Download links will appear on this page once the app is in the stores.' },
    },
  ],

  /** "Last updated" date printed on the legal pages. Change it whenever their text changes. */
  legalUpdated: '2026-12-23',

  email: 'hello@codegi.org',
};
