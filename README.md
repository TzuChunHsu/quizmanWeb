# quizman.codegi.org

Bilingual (Traditional Chinese / English) website of the mobile game **QuizMan 考考你**. Plain HTML, CSS and one small
script, put together by a build script with no dependencies.

## Preview

```sh
node build.mjs --serve   # http://localhost:8000
```

## Deploy (Cloudflare Pages)

| Setting | Value |
| --- | --- |
| Repository / production branch | `TzuChunHsu/quizmanWeb` / `main` |
| Framework preset | None |
| Build command | `node build.mjs` |
| Build output directory | `dist` (also set in `wrangler.toml`) |
| Custom domain | `quizman.codegi.org` |

Leave the Root directory field empty. Every push to `main` rebuilds the site. The build stops with a message if a link, image or anchor is broken.

## Changing things

| To change | Edit |
| --- | --- |
| App Store / Google Play links, official badges | `stores` in `site.config.mjs` |
| Taiwan game rating | `ageRating` in `site.config.mjs` |
| Products, prices, chest odds, minimum systems, whether sales are open | `packs`, `gems`, `odds`, `requirements`, `salesOpen` in `site.config.mjs` |
| Operator details in the terms | `operator` in `site.config.mjs` |
| News on the home page | `news` in `site.config.mjs` |
| Text | `src/pages/zh/*.html` and the same file under `src/pages/en/` |
| Redemption page `/redeem/` (hidden while the site key is empty) | `redeem` in `site.config.mjs`; the hosts are also in `public/_headers`. Steps: `docs/REDEMPTION.md` in `quizman` |
| Date on the legal pages | `legalUpdated` in `site.config.mjs` |
| `lastmod` in the sitemap | `src/lastmod.json`, only when a page really changes |
| Pictures | `public/assets/` (all art comes from the QuizMan app) |

Setting a store link replaces "即將推出" everywhere, adds the download link to the structured data and, for the App Store,
turns on the Safari app banner. Download the official badges from Apple and Google and put them in
`public/assets/store/`; until then the buttons are plain text.

A new page needs both language files, an entry in `order` in `build.mjs` and a date in `src/lastmod.json`.

New characters in headings: rebuild the font with `tools/build_font.py` (instructions inside). Without that they show in
the system font. Set `redeem.turnstileSiteKey` to any text while rebuilding, or the redemption page's characters are left out.

Text between `{{#redeem}}` and `{{/redeem}}` shows only while the redemption page is open, `{{^redeem}}` only while it is not.

## Search

`sitemap.xml` and `robots.txt` are generated. In Search Console, submit `https://quizman.codegi.org/sitemap.xml`. A Domain
property for `codegi.org` covers this subdomain too.

## Keep in step with the app

Rules, prices and limits on `how-to-play`, `faq` and `terms` follow `packages/shared/src/config/schema.ts` in the
`quizman` repository. Retention periods on `privacy` follow `docs/DATA_RETENTION_POLICY.md`. Update both languages when
those change. Chest odds must equal `rewards.classicV2` in the published release. Music credits on `licenses` follow `apps/mobile/src/lib/music-credits.logic.ts`.

The paths `/r/*`, `/f/*` and `/.well-known/*` are left unused so the app's invite links could move to this domain.

When editing the terms, check 網路連線遊戲服務定型化契約應記載及不得記載事項 (https://law.moda.gov.tw/LawContent.aspx?id=GL000018). The legal pages are drafts for the owner to review, not legal advice.
