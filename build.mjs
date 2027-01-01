/**
 * Static site builder with no dependencies: src/pages/{zh,en}/*.html + public/ → dist/.
 *   node build.mjs           build
 *   node build.mjs --serve   build, then preview at http://localhost:8000
 */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cfg from './site.config.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const LANGS = ['zh', 'en'];
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

for (const [name, store] of Object.entries(cfg.stores)) {
  if (store.url && !/^https:\/\/(apps\.apple\.com|play\.google\.com)\//.test(store.url))
    throw new Error(`site.config.mjs: stores.${name}.url must be an App Store or Google Play https link`);
}

/** Content hash for cache busting: assets are cached for a long time, pages are not. */
const version = (p) => createHash('sha256').update(readFileSync(join(ROOT, 'public', p))).digest('hex').slice(0, 8);
const asset = (p) => `${p}?v=${version(p)}`;

/** Parts of pages that only make sense while the redemption page is open: {{#redeem}}…{{/redeem}}, or {{^redeem}} for while it is not. */
const redeemOpen = cfg.redeem.turnstileSiteKey !== '';
const whenRedeem = (html) => html.replace(/\{\{([#^])redeem\}\}([\s\S]*?)\{\{\/redeem\}\}/g, (_, sign, part) => ((sign === '#') === redeemOpen ? part : ''));
const redeemLink = (l) => (redeemOpen ? [[l === 'zh' ? '/redeem/' : '/en/redeem/', l === 'zh' ? '兌換碼' : 'Redeem a code']] : []);

const T = {
  zh: {
    lang: 'zh-Hant', locale: 'zh_TW', other: 'en_US', site: '考考你 QuizMan', base: '/', skip: '跳至主要內容', menu: '主要導覽',
    switchTo: 'English', switchLang: 'en', soon: '即將推出', get: { appStore: '從 App Store 下載', googlePlay: '從 Google Play 下載' }, storeName: { appStore: 'App Store', googlePlay: 'Google Play' },
    nav: [['/how-to-play/', '玩法'], ['/products/', '費用'], ['/faq/', '常見問題'], ['/support/', '客服']], cta: '下載遊戲',
    foot: [
      ['遊戲', [['/', '首頁'], ['/how-to-play/', '玩法說明'], ...redeemLink('zh'), ['/faq/', '常見問題'], ['/support/', '客服與回報']]],
      ['條款', [['/terms/', '使用條款'], ['/terms/#disclaimer', '免責聲明'], ['/privacy/', '隱私權政策'], ['/products/', '商品、費用與機率'], ['/licenses/', '授權聲明'], ['https://codegi.org/account-deletion/', '刪除帳號與資料']]],
      ['Codegi Studio', [['https://codegi.org/', '工作室官網'], ['https://codegi.org/games/', '其他遊戲'], [`mailto:${cfg.email}`, cfg.email]]],
    ],
    warn: '注意使用時間，避免沉迷；遊戲虛擬情節請勿模仿。', by: 'Codegi Studio 製作', updated: '最後更新',
    marks: 'App Store 是 Apple Inc. 的服務標章；Google Play 是 Google LLC 的商標。',
    op: { name: '業者名稱', form: '性質', representative: '代表人', phone: '電話', address: '營業所', taxId: '統一編號' },
  },
  en: {
    lang: 'en', locale: 'en_US', other: 'zh_TW', site: 'QuizMan 考考你', base: '/en/', skip: 'Skip to content', menu: 'Main',
    switchTo: '繁體中文', switchLang: 'zh-Hant', soon: 'Coming soon', get: { appStore: 'Download on the App Store', googlePlay: 'Get it on Google Play' }, storeName: { appStore: 'App Store', googlePlay: 'Google Play' },
    nav: [['/en/how-to-play/', 'How to play'], ['/en/products/', 'Prices'], ['/en/faq/', 'FAQ'], ['/en/support/', 'Support']], cta: 'Get the app',
    foot: [
      ['Game', [['/en/', 'Home'], ['/en/how-to-play/', 'How to play'], ...redeemLink('en'), ['/en/faq/', 'FAQ'], ['/en/support/', 'Support']]],
      ['Legal', [['/en/terms/', 'Terms of use'], ['/en/terms/#disclaimer', 'Disclaimer'], ['/en/privacy/', 'Privacy policy'], ['/en/products/', 'Products, prices and odds'], ['/en/licenses/', 'Licences'], ['https://codegi.org/en/account-deletion/', 'Delete account and data']]],
      ['Codegi Studio', [['https://codegi.org/en/', 'Studio site'], ['https://codegi.org/en/games/', 'Other games'], [`mailto:${cfg.email}`, cfg.email]]],
    ],
    warn: 'Mind your playing time. Do not imitate anything shown in the game.', by: 'Made by Codegi Studio', updated: 'Last updated',
    marks: 'App Store is a service mark of Apple Inc. Google Play is a trademark of Google LLC.',
    op: { name: 'Operator', form: 'Type', representative: 'Representative', phone: 'Phone', address: 'Place of business', taxId: 'Business ID' },
  },
};

const stores = (l) => {
  const t = T[l];
  const one = (key) => {
    const s = cfg.stores[key];
    const badge = s.badge?.[l] ?? s.badge?.zh;
    if (s.url && badge) return `<a class="badge" href="${esc(s.url)}"><img src="${badge}" alt="${t.get[key]}" height="56"></a>`;
    if (s.url) return `<a class="key" href="${esc(s.url)}">${t.get[key]}</a>`;
    return `<span class="key slate soon"><b>${t.storeName[key]}</b><small>${t.soon}</small></span>`;
  };
  const r = cfg.ageRating;
  const rating = r ? `<p class="rating">${r.image ? `<img src="${r.image}" alt="" height="48">` : ''}${esc(r[l])}</p>` : '';
  return `<div class="stores">${one('appStore')}${one('googlePlay')}</div>${rating}`;
};
const news = (l) => `<ul class="news">${cfg.news
  .map((n) => `<li><time datetime="${n.date}">${n.date}</time><div><h3>${n[l].href ? `<a href="${n[l].href}">${esc(n[l].title)}</a>` : esc(n[l].title)}</h3><p>${esc(n[l].body)}</p></div></li>`)
  .join('')}</ul>`;
const zhen = (l, zh, en) => (l === 'zh' ? zh : en);
const table = (head, rows) =>
  `<div class="scroll"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map(([h, ...c]) => `<tr><th scope="row">${h}</th>${c.map((x, i) => `<td${head.length > 2 ? ` data-l="${head[i + 1]}${zhen(l0, '：', ': ')}"` : ''}>${x}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
let l0 = 'zh';
const n = (x) => x.toLocaleString('en-US');
const operator = (l) => {
  const o = cfg.operator;
  return table([zhen(l, '項目', 'Item'), zhen(l, '業者資料', 'Operator')], [
    ...Object.keys(o).filter((k) => o[k]).map((k) => [T[l].op[k], esc(o[k][l] ?? o[k])]),
    [zhen(l, '網址', 'Website'), 'quizman.codegi.org'],
    [zhen(l, '客服聯絡', 'Support'), `<a href="mailto:${cfg.email}">${cfg.email}</a>`],
  ]);
};
const facts = {
  rating: (l) => (cfg.ageRating ? esc(cfg.ageRating[l]) : zhen(l, '上架時公布級別與適合年齡', 'Level and suitable ages will be published at release')),
  sales: (l) => (cfg.salesOpen ? zhen(l, '已開放', 'Open') : zhen(l, '尚未開放。以下是預定內容，上架時以 App 內顯示的為準', 'Not open yet. The lists below are planned contents; the app is final at release')),
  minIos: () => cfg.requirements.ios,
  minAndroid: () => cfg.requirements.android,
  packs: (l) => table(
    [zhen(l, '商品', 'Product'), zhen(l, '參考價', 'Reference price'), zhen(l, '付費汪鑽', 'Paid gems'), zhen(l, '加贈汪鑽', 'Bonus gems'), zhen(l, '其他內容', 'Also includes'), zhen(l, '限購', 'Limit')],
    cfg.packs.map((p) => [p[l], `NT$${n(p.twd)}`, n(p.paid), n(p.bonus), zhen(l, p.extraZh, p.extraEn), p.limit ? zhen(l, `每個帳號 ${p.limit} 次`, `${p.limit} per account`) : zhen(l, '不限', 'None')])),
  gems: (l) => table(
    [zhen(l, '付費汪鑽', 'Paid gems'), zhen(l, '參考價', 'Reference price'), zhen(l, '第一次購買加贈', 'First-purchase bonus')],
    cfg.gems.map(([g, twd, b]) => [n(g), `NT$${n(twd)}`, n(b)])),
  odds: (l) => table(
    [zhen(l, '柯基幣', 'Corgi coins'), zhen(l, '機率', 'Chance')],
    [...cfg.odds, [1, 100 - cfg.odds.reduce((sum, [, pct]) => sum + pct, 0)]].map(([times, pct]) => [
      `${n(times * cfg.dailyChestCoins)}${times > 1 ? zhen(l, `（${times} 倍）`, ` (×${times})`) : ''}`,
      `${pct}%`,
    ])),
};

const pagePath = (l, slug) => T[l].base + (slug === 'index' ? '' : `${slug}/`);
const alternates = (slug) =>
  [['zh-Hant', 'zh'], ['zh-TW', 'zh'], ['zh', 'zh'], ['en-TW', 'zh'], ['en', 'en'], ['x-default', 'zh']].map(([h, l]) => [h, cfg.origin + pagePath(l, slug)]);

function structured(l, slug, meta) {
  const url = cfg.origin + pagePath(l, slug);
  const out = [];
  if (slug === 'index') {
    const live = Object.values(cfg.stores).map((s) => s.url).filter(Boolean);
    out.push({
      '@context': 'https://schema.org', '@type': ['VideoGame', 'MobileApplication'], name: '考考你 QuizMan', alternateName: ['QuizMan', '考考你'], slogan: cfg.slogan[l],
      description: meta.description, url: cfg.origin + '/', image: `${cfg.origin}/assets/og-image.jpg`, genre: ['Trivia', 'Quiz'], gamePlatform: ['iOS', 'Android'],
      operatingSystem: 'iOS, Android', applicationCategory: 'GameApplication', inLanguage: 'zh-Hant', playMode: ['SinglePlayer', 'MultiPlayer'],
      author: { '@type': 'Organization', name: 'Codegi Studio', url: 'https://codegi.org/' },
      ...(live.length ? { installUrl: live, offers: { '@type': 'Offer', price: 0, priceCurrency: 'TWD' } } : {}),
    });
    out.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: '考考你 QuizMan', alternateName: ['QuizMan', '考考你'], url: cfg.origin + '/', inLanguage: ['zh-Hant', 'en'] });
  } else {
    out.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: T[l].site, item: cfg.origin + T[l].base },
      { '@type': 'ListItem', position: 2, name: meta.h1, item: url } ] });
  }
  return out.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
}

function render(l, slug, src) {
  const m = /^<!--\n([\s\S]*?)\n-->\n/.exec(src);
  if (!m) throw new Error(`${l}/${slug}: missing header comment`);
  const meta = Object.fromEntries(m[1].split('\n').map((x) => [x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1).trim()]));
  const t = T[l];
  l0 = l;
  let body = whenRedeem(src.slice(m[0].length))
    .replaceAll('{{redeemData}}', `data-api="${esc(cfg.redeem.api)}" data-auth="${esc(cfg.redeem.auth)}" data-auth-key="${esc(cfg.redeem.authKey)}" data-site-key="${esc(cfg.redeem.turnstileSiteKey)}"`)
    .replaceAll('{{stores}}', stores(l)).replaceAll('{{news}}', news(l)).replaceAll('{{operator}}', operator(l))
    .replace(/\{\{(rating|sales|minIos|minAndroid|packs|gems|odds)\}\}/g, (_, k) => facts[k](l))
    .replaceAll('{{updated}}', `${t.updated}${l === 'zh' ? '：' : ': '}${cfg.legalUpdated}`);
  if (meta.paper) {
    const toc = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)].map(([, id, h]) => `<li><a href="#${id}">${h}</a></li>`).join('');
    // on phones each table row is stacked, so its third cell carries the column name
    body = body.replace(/<thead>(.*?)<\/thead>(<tbody>[\s\S]*?<\/tbody>)/g, (all, head, rows) => {
      const third = [...head.matchAll(/<th[^>]*>([^<]+)<\/th>/g)][2]?.[1];
      return third ? all.replace(rows, rows.replace(/<\/td><td>/g, `</td><td data-l="${third}${l === 'zh' ? '：' : ': '}">`)) : all;
    });
    body = `<div class="wrap legal"><header class="pagehead"><h1>${meta.h1}</h1><p class="lead">${meta.lead}</p><p class="when">${t.updated}${l === 'zh' ? '：' : ': '}${cfg.legalUpdated}</p></header>
<nav class="toc" aria-label="${l === 'zh' ? '本頁目錄' : 'On this page'}"><ol>${toc}</ol></nav>
<details class="toc-m"><summary>${l === 'zh' ? '本頁目錄' : 'On this page'}</summary><ol>${toc}</ol></details>
<article class="paper prose">${body}</article></div>`;
  }
  if (/\{\{/.test(body)) throw new Error(`${l}/${slug}: unknown {{token}}`);
  const path = pagePath(l, slug);
  const other = pagePath(l === 'zh' ? 'en' : 'zh', slug);
  const cur = (h) => (h === path ? ' aria-current="page"' : '');
  const is404 = slug === '404';
  const ios = /id(\d+)/.exec(cfg.stores.appStore.url)?.[1];
  const title = slug === 'index' ? meta.title : `${meta.title} | ${t.site}`;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description)}">
${is404 ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${cfg.origin}${path}">
${alternates(slug).map(([h, u]) => `<link rel="alternate" hreflang="${h}" href="${u}">`).join('\n')}
<meta property="og:site_name" content="${t.site}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${cfg.origin}${path}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${t.locale}">
<meta property="og:locale:alternate" content="${t.other}">
<meta property="og:image" content="${cfg.origin}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`}${ios ? `\n<meta name="apple-itunes-app" content="app-id=${ios}">` : ''}
<meta name="theme-color" content="#0c1422">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/brand/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/quizman-round.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('/assets/style.css')}">
${is404 ? '' : structured(l, slug, meta)}
${slug === 'index' ? `<script src="${asset('/assets/quiz.js')}" defer></script>` : ''}${slug === 'redeem' ? `<script src="${asset('/assets/redeem.js')}" defer></script>` : ''}
</head>
<body class="${slug === 'index' ? 'home' : 'inner'}">
<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap bar">
<a class="mark" href="${t.base}"><img src="/assets/brand/wordmark.webp" alt="${t.site}" width="872" height="336"></a>
<a class="key small" href="${t.base}#download">${t.cta}</a>
<button class="menu-btn" type="button" popovertarget="menu">${l === 'zh' ? '選單' : 'Menu'}</button>
<nav id="menu" aria-label="${t.menu}" popover>${t.nav.map(([h, n]) => `<a href="${h}"${cur(h)}>${n}</a>`).join('')}<a class="lang" href="${is404 ? T[l === 'zh' ? 'en' : 'zh'].base : other}" lang="${t.switchLang}" hreflang="${t.switchLang}">${t.switchTo}</a></nav>
</div></header>
<main id="main">
${body}
</main>
<footer class="end"><div class="wrap">
<div class="cols">
<div class="who"><img src="/assets/brand/icon-192.png" alt="" width="64" height="64" loading="lazy"><p>${t.site}<br><span class="slogan">${cfg.slogan[l]}</span><br><a href="https://codegi.org/${l === 'en' ? 'en/' : ''}">${t.by}</a></p></div>
${t.foot.map(([h, links]) => `<div><h2>${h}</h2><ul>${links.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div>`).join('\n')}
</div>
<p class="fine">${t.warn}</p>
<p class="fine">© 2026 Codegi Studio. ${t.marks}</p>
</div></footer>
</body>
</html>
`;
}

/** lastmod per page: the newest of its two language files and, for the home page, the news list. */
const lastmod = JSON.parse(read('src/lastmod.json'));

rmSync(OUT, { recursive: true, force: true });
cpSync(join(ROOT, 'public'), OUT, { recursive: true });
const slugs = readdirSync(join(ROOT, 'src/pages/zh')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).filter((s) => s !== 'redeem' || redeemOpen);
for (const l of LANGS)
  for (const slug of slugs) {
    const html = render(l, slug, read(`src/pages/${l}/${slug}.html`));
    if (slug === '404') { if (l === 'zh') writeFileSync(join(OUT, '404.html'), html); else { mkdirSync(join(OUT, 'en'), { recursive: true }); writeFileSync(join(OUT, 'en/404.html'), html); } continue; }
    const dir = join(OUT, pagePath(l, slug));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
  }

const order = ['index', 'how-to-play', ...(redeemOpen ? ['redeem'] : []), 'products', 'faq', 'support', 'terms', 'privacy', 'licenses'];
for (const s of slugs) if (s !== '404' && (!order.includes(s) || !lastmod[s])) throw new Error(`Add "${s}" to the sitemap order and src/lastmod.json`);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${order.flatMap((slug) => LANGS.map((l) => `  <url>
    <loc>${cfg.origin}${pagePath(l, slug)}</loc>
    <lastmod>${lastmod[slug]}</lastmod>
${alternates(slug).map(([h, u]) => `    <xhtml:link rel="alternate" hreflang="${h}" href="${u}"/>`).join('\n')}
  </url>`)).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${cfg.origin}/sitemap.xml\n`);

/** Every internal link, image and #anchor must exist. */
const htmlFiles = readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith('.html'));
const missing = [];
for (const f of htmlFiles) {
  const html = readFileSync(join(OUT, f), 'utf8');
  for (const [, u] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
    const [p, hash] = u.split('?')[0].split('#');
    const target = p ? join(OUT, p.endsWith('/') ? p + 'index.html' : p) : join(OUT, f);
    if (!existsSync(target)) missing.push(`${f} → ${u}`);
    else if (hash && !readFileSync(target, 'utf8').includes(`id="${hash}"`)) missing.push(`${f} → ${u} (anchor)`);
  }
}
if (missing.length) throw new Error('Broken links:\n' + missing.join('\n'));
console.log(`Built ${htmlFiles.length} pages into dist/`);

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };
  const [csp, redeemCsp] = [...read('public/_headers').matchAll(/^  Content-Security-Policy: (.+)/gm)].map((m) => m[1]);
  createServer((req, res) => {
    let p = join(OUT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    const ok = p.startsWith(OUT) && existsSync(p);
    res.writeHead(ok ? 200 : 404, { 'Content-Type': types[extname(ok ? p : '404.html')] ?? 'application/octet-stream', 'Content-Security-Policy': /\/redeem\//.test(req.url) ? redeemCsp : csp });
    res.end(readFileSync(ok ? p : join(OUT, '404.html')));
  }).listen(8000, () => console.log('http://localhost:8000'));
}
