/**
 * Everything you are likely to change after launch lives here. Edit, commit, push: Cloudflare Pages rebuilds the site.
 */
export default {
  /** The game's slogan: footer of every page and the search data. The home page headline and title carry it too. */
  slogan: { zh: '讓我考考你', en: 'Let me quiz you' },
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
  ageRating: { zh: '普遍級，任何年齡皆可使用', en: 'Taiwan rating: General, suitable for all ages' },

  /**
   * Operator details printed in section 1 of the terms. Empty fields are left out of the page.
   */
  operator: { name: 'Codegi Studio', form: { zh: '個人工作室，非公司組織', en: 'One-person studio, not a company' }, representative: '', phone: '', address: '', taxId: { zh: '不適用（自然人營運）', en: 'Not applicable (run by an individual)' } },

  /**
   * The redemption page (/redeem/). While `turnstileSiteKey` is empty the page is not built and nothing links to it.
   * Steps and the matching secret: docs/REDEMPTION.md in the quizman repository. None of these values is secret; the
   * hosts also have to be in the /redeem/ rules of public/_headers.
   */
  redeem: {
    turnstileSiteKey: '',
    api: 'https://quizman-api.xuzijun0201.workers.dev',
    auth: 'https://ooaamvfpxflwybwmippj.supabase.co',
    authKey: 'sb_publishable_Cch6KN_VlSUuFQgYLJ-2UQ_iW6tVCAE',
  },

  /** Lowest system versions of the current app build (Expo SDK 58: Expo.podspec and libs.versions.toml). */
  requirements: { ios: '16.4', android: '7.0' },

  /** Set to true on the day purchases open in both stores. */
  salesOpen: false,

  /**
   * Store products, copied from DEFAULT_STORE_PRODUCTS and shop.clubPass in the quizman repository
   * (packages/shared/src/config/schema.ts). Update this list 30 days before a price goes up.
   */
  packs: [
    { zh: '首儲大禮包', en: 'Starter pack', twd: 33, paid: 150, bonus: 150, limit: 1,
      extraZh: '3,000 柯基幣、15 靈感、拔河動物「黃金獵犬」、頭像框「冰晶之翼」、稱號「考考你好夥伴」', extraEn: '3,000 corgi coins, 15 sparks, golden retriever, one frame, one title' },
    { zh: '俱樂部月卡', en: 'Club pass (30 days)', twd: 150, paid: 100, bonus: 200, limit: 0,
      extraZh: '拔河動物「黑貓」、30 天每日內容（見下方）', extraEn: 'Black cat, 30 days of daily items (listed below)' },
    { zh: '咖啡廳野餐籃', en: 'Café basket', twd: 100, paid: 200, bonus: 0, limit: 0, extraZh: '2,500 柯基幣、10 靈感', extraEn: '2,500 corgi coins, 10 sparks' },
    { zh: '夥伴出場包', en: 'Partners pack', twd: 170, paid: 600, bonus: 0, limit: 1, extraZh: '2,000 柯基幣、5 靈感、拔河動物「薩摩耶」「三花貓」', extraEn: '2,000 corgi coins, 5 sparks, Samoyed, calico cat' },
    { zh: '夜市豐收籃', en: 'Night market basket', twd: 330, paid: 1250, bonus: 350, limit: 1, extraZh: '6,000 柯基幣、20 靈感、拔河動物「大麥町」「哈士奇」「虎斑貓」', extraEn: '6,000 corgi coins, 20 sparks, Dalmatian, husky, tabby cat' },
    { zh: '皇家典藏箱', en: 'Royal chest', twd: 670, paid: 2700, bonus: 900, limit: 1, extraZh: '10,000 柯基幣、30 靈感、頭像框「赤金海潮」、名牌「銀河沙漏」', extraEn: '10,000 corgi coins, 30 sparks, one legendary frame, one legendary name plate' },
  ],
  /** [gems, NT$, bonus on the first purchase] */
  gems: [[100, 33, 100], [330, 100, 330], [600, 170, 600], [1250, 330, 1250], [2700, 670, 1350], [7200, 1690, 2200], [15000, 3290, 3000]],

  /** Daily chest: [times the coins are multiplied, percent]. They must equal missions.dailyChestLuck in the published release. */
  odds: [[5, 5], [2, 25]],
  dailyChestCoins: 100,

  /** Newest first. `href` is optional. */
  news: [
    {
      date: '2026-12-23',
      zh: { title: '考考你官網上線', body: '玩法、常見問題、使用條款與隱私權政策都在這裡。App 上架後，這一頁會換上下載連結。' },
      en: { title: 'The QuizMan site is live', body: 'Rules, FAQ, terms and privacy policy are all here. Download links will appear on this page once the app is in the stores.' },
    },
  ],

  /** "Last updated" date printed on the legal pages. Change it whenever their text changes. */
  legalUpdated: '2026-12-31',

  email: 'hello@codegi.org',
};
