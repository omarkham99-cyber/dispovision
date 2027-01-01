// dispovision.com: the DispoVision pages of the Color Precision Shopify store, shown on DispoVision's own address.
// Owen 12-18: "Can I just do a buy button from color precision on a new website?" "Yes build the site", then 12-19:
// "it should look just like how it looked like on color precision" and "when you click pre order, it needs to add to cart,
// then you can click checkout".
//
// So this script started as a COPY of the store's own rendered pages (styles, layout, theme scripts), changing only what has to change
// on another address. Then, 12-20: "THESE ARE DIFFERENT WEBSITES. THEY SHOULD LOOK DIFFERENT". Now every page has DispoVision's own bar
// (src/bar.html) in place of the store's, the About, Contact, and policy pages are written here in the home page's look, and the lens
// and cart pages keep the store's working parts (options, cart) under DispoVision's lettering and buttons (assets/pages.css).
// The addresses:
//   /        the store's /pages/dispovision
//   /lens/   the store's /products/dispovision-lens
//   /software/  the iPhone app or the editor, side by side, with no lens (Owen 12-30: "a page where you can select, mobile app, or desktop editor"; "you need to be able to buy a software on its own if you don't want a lens")
//   /cart/   the store's cart page, filled in by assets/cart.js from a cart kept through the store's public Storefront API
// Shopify's own tracking, wallet, and app scripts are left out (they only work on the store's address). Prices are shown in the
// visitor's currency by assets/site.js. Checkout is the store's checkout.
// Run: node build.mjs     (no keys needed)
import fs from 'fs'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
import { lean } from './tools/lean.mjs'; import { hosted } from './tools/hosted.mjs';
const STORE = 'https://www.colorprecision.com', API = STORE + '/api/2026-10/graphql.json', HERE = fileURLToPath(new URL('.', import.meta.url));
const LENS = '/products/dispovision-lens', HOME = '/pages/dispovision';

const gql = async q => { const r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({query: q})}); const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors)); return j.data; };
// every page is fetched as a US visitor, so the copy does not depend on where this script runs; site.js then shows local prices
const page = async (path, country = 'US', tries = 5) => {
  const r = await fetch(STORE + path + (path.includes('?') ? '&' : '?') + 'country=' + country);
  if (r.status === 429 && tries > 1) { const s = Math.min(90, +r.headers.get('retry-after') || 30) + 2; console.error(path + ': the store asks to wait ' + s + ' s'); await new Promise(ok => setTimeout(ok, s * 1000)); return page(path, country, tries - 1); }   // after many builds in a row
  if (!r.ok) throw new Error(path + ' answered ' + r.status); return r.text();
};

// ---- what site.js needs: the US prices as the pages print them, and how the store writes money in each currency ----
const d = await gql(`{ lens: product(handle:"dispovision-lens"){ variants(first:1){nodes{price{amount currencyCode}}} } caps: product(handle:"dispovision-cap-set"){ variants(first:1){nodes{price{amount currencyCode}}} }
  soft: product(handle:"dispovision-desktop-app"){ variants(first:1){nodes{id availableForSale price{amount currencyCode}}} }
  lic: product(handle:"dispovision-editor-license"){ variants(first:1){nodes{id availableForSale price{amount currencyCode}}} }
  solo: product(handle:"dispovision-editor-license-pre-order"){ variants(first:1){nodes{id availableForSale price{amount currencyCode}}} }
  localization { availableCountries { isoCode currency { isoCode } } } }`);
const first = {}; for (const c of d.localization.availableCountries) if (!first[c.currency.isoCode] || c.isoCode === 'US') first[c.currency.isoCode] = c.isoCode;
const formats = {};
const todo = Object.entries(first);
for (let i = 0; i < todo.length; i += 6) await Promise.all(todo.slice(i, i + 6).map(async ([cur, country]) => {
  const m = (await page('/pages/contact', country)).match(/theme\.moneyFormat = "((?:[^"\\]|\\.)*)"/);
  if (!m) throw new Error('no money format found for ' + cur);
  formats[cur] = JSON.parse('"' + m[1] + '"');
}));
if (!formats.USD) throw new Error('no US dollar format');
const price = p => p.variants.nodes[0].price;
// A US price as the store's pages print it. (The store answers "30.0" for $30.00: compared with that, any price that ends in 0 stopped the daily build.)
const usd = p => formats.USD.replace(/\{\{\s*\w+\s*\}\}/, Number(price(p).amount).toFixed(2));
if (price(d.lens).currencyCode !== 'USD') throw new Error('the store did not answer in US dollars');
// THE EDITOR IS FREE TO DOWNLOAD, on desktop and iPad; what is sold is its license, for saving, exporting, and logging in to the cloud (Owen 12-30: "like film effects"). So the price is never called the editor's.
// The license: $39.99 on its own, $29.99 with a lens (Owen, 1-1; $19.99 until then). The store shows it only once it is on sale there: until then the page says it is coming, and from then on it has the store's price and a button.
const soft = d.soft && d.soft.variants.nodes[0].availableForSale ? d.soft.variants.nodes[0] : null;

// THE LICENSE WITH A LENS, A PRE-ORDER (Owen, 12-31: "Where is the option to get any of the software add ons?", then "Pre-order with lens"): a product of its own at $29.99, so its
// price is a round one in every currency, and the key service (which knows the other product) sends no key before the editor is out. Its box is on the lens page while the store sells it.
// LICENSE_PREVIEW=29.99 shows the box without the product, to look at it; never set it for a build that goes online.
const lic = d.lic && d.lic.variants.nodes[0].availableForSale ? d.lic.variants.nodes[0]
  : process.env.LICENSE_PREVIEW ? {id: 'gid://shopify/ProductVariant/0', price: {amount: process.env.LICENSE_PREVIEW, currencyCode: 'USD'}} : null;

// THE LICENSE ON ITS OWN, A PRE-ORDER TOO (Owen, 1-1: 'It should say "pre-order" or the software page now'): a third product, which the key service doesn't know either, so no key goes out before
// the editor does. The software page's button puts it in the cart while the store sells it; with a lens in the cart it becomes the one above, at the price with a lens (assets/cart.js).
// SOLO_PREVIEW=1 shows the button without the product, to look at it; never set it for a build that goes online.
const solo = d.solo && d.solo.variants.nodes[0].availableForSale ? d.solo.variants.nodes[0]
  : process.env.SOLO_PREVIEW ? {id: 'gid://shopify/ProductVariant/0', price: {amount: '39.99', currencyCode: 'USD'}} : null;
const now = soft || solo, buy = now && (soft ? 'btn-add' : 'btn-pre-order');   // what the software page's button sells

// THE IPHONE APP IN THE APP STORE (Owen 12-30: "It should link to the App Store"). Apple is asked each time this runs: until the app is out there its buttons say it is coming, and from then on they go to its page.
// No answer from Apple stops the build, so the site that is up stays as it is: a guess would take the link away.
const APP = await (async () => { for (let i = 0; ; i++) try {
  const r = await fetch('https://itunes.apple.com/lookup?id=6850795282&country=us&t=' + Date.now()); if (!r.ok) throw new Error('Apple answered ' + r.status);
  return (await r.json()).resultCount ? 'https://apps.apple.com/app/id6850795282' : null;
} catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 3000)); } })();

// ---- the copy ----
const STAMP = String(Date.now()).slice(0, -3);
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + what); return [s.slice(0, i), s.slice(i, j + b.length), s.slice(j + b.length)]; };
// Headline lettering: each title, link, and button word is a picture of its letters (tools/headlines.py; assets/home/h/sizes.json has each
// picture's width at height 100 and a short code that changes with it).
const PICS = JSON.parse(fs.readFileSync(HERE + 'assets/home/h/sizes.json', 'utf8'));
const pic = (name, more = '') => { const p = PICS[name]; if (!p) throw new Error('no headline picture named ' + name + ': add it to tools/headlines.py'); return '<img src="/assets/home/h/' + name + '.svg?v=' + p[1] + '" width="' + p[0] + '" height="100" alt=""' + more + '>'; };
// A headline picture gets its words as see-through letters under it, each as wide as the letter it sits under, so the headline highlights letter
// by letter like any text (Owen 12-22: "why does it highlight an entire word at a time").
// The store's theme hides product data in its pages (schema.org tags): a made-up five-star review, "in stock", free 30-day returns, free 1 to 3 day shipping.
// None of it is true for this lens, and Google reads it. It is taken out of every page; this site's own, true data is in FACTS below.
const honest = html => { html = html.replace(/<(?:meta|link)\b[^>]*\bitemprop=[^>]*>\s*/gi, '').replace(/(<[a-z][^>]*?)\s+itemscope(?:="[^"]*")?(?=[\s>])/gi, '$1').replace(/(<[a-z][^>]*?)\s+itemtype="[^"]*"/gi, '$1');
  if (/itemscope|itemtype=|aggregateRating"[^>]*content|Verified Buyer|seamless instant/i.test(html)) throw new Error('the store\'s hidden product data is still in a page'); return html; };
const pickable = html => honest(html).replace(/<img src="\/assets\/home\/h\/([\w-]+)\.svg[^>]*>/g, (img, n) => !PICS[n] || !PICS[n][2] ? img
  : '<span class="dvh-pic">' + img + '<span class="dvh-pick" aria-hidden="true">' + PICS[n][2].map(([ch, ls]) => '<i style="letter-spacing:' + ls + 'em">' + ch + '</i>').join('') + '</span></span>');
const appBtn = () => APP ? '<a class="dvh-btn" href="' + APP + '"><span class="dvh-vh">DispoVision in the App Store</span>' + pic('btn-app-store') + '</a>'
  : '<a class="dvh-btn is-soon"><span class="dvh-vh">Coming soon to the App Store</span>' + pic('app-soon') + '</a>';
const pics = s => s.replace(/\{\{pic:([\w-]+)\}\}/g, (all, n) => pic(n));
// The bar at the top of every page (12-20: "WHY IS COLOR PRECISION TEXT STILL ON THE TOP RIGHT??" on the lens page). at: which page it is on.
const BAR = fs.readFileSync(HERE + 'src/bar.html', 'utf8').replace(/<!--[\s\S]*?-->\s*/, '');
const bar = at => pics(BAR.replace('{{top}}', at === 'home' ? '#top' : '/').replace('{{aboutNow}}', at === 'about' ? ' aria-current="page"' : '').replace('{{contactNow}}', at === 'contact' ? ' aria-current="page"' : '')
  .replace('{{pre}}', (at === 'home' ? '<a class="dvh-btn dvh-btn--s dvh-ln__soft" href="/software/' + (solo && !soft ? '#editor"><span class="dvh-vh">Pre-order the DispoVision editor</span>' + pic('btn-pre-order') : '"><span class="dvh-vh">Get DispoVision software</span>' + pic('btn-software')) + '</a>' : '')
    + (at === 'lens' || at === 'software' ? '' : '<a class="dvh-btn dvh-btn--s dvh-ln__pre" href="/lens/"><span class="dvh-vh">Pre-order</span>' + pic('btn-pre-order') + '</a>')));   // always PRE-ORDER, never CART (Owen, 1-1)
// A mirrored page's own content: everything inside <main>'s first block, up to the footer. Returns [before, content, after].
const frame = (html, what) => { const open = '<div class="z-index-2">', m = html.indexOf('<main'), z = html.indexOf(open, m), fg = html.indexOf('<!-- BEGIN sections: footer-group -->'), end = html.lastIndexOf('</div>', fg);
  if (m < 0 || z < m || fg < z || end < z || html.slice(end, fg).trim() !== '</div>') throw new Error(what + ' changed shape'); return [html.slice(0, z + open.length), html.slice(z + open.length, end), html.slice(end)]; };
// A page written here, in the home page's look: the bar, then its sections.
const written = (html, at, body) => { const [a, , c] = frame(html, 'the ' + at + ' page'); return a + '\n<div class="dvh dvh-pg" id="top">\n' + bar(at) + body + '\n</div>\n' + c; };
// A page that keeps the store's working parts: the bar goes in above them.
const barred = (html, at) => { const [a, mid, c] = frame(html, 'the ' + at + ' page'); return a + '\n<div class="dvh dvh-bar">' + bar(at) + '</div>' + mid + c; };

// ---- for search engines and shared links: a description and a picture for every page, and the facts about the site and the lens as data ----
// Only facts that are on the pages. If the return policy or the mounts change, change them here too. sitemap.xml and robots.txt sit next to this file.
const SITE = 'https://dispovision.com/', HEADLINE = 'A disposable film camera lens, rehoused in a high-quality 3D print, giving your photos the nostalgic, lo-fi look of a disposable film camera.';
const SAYS = {
  home: HEADLINE,
  lens: '28mm, f/10, fixed focus, made from a real disposable camera lens. For Sony E, Canon RF, Nikon Z, Fujifilm X, L-Mount, Micro Four Thirds, and Fujifilm GFX.',
  software: 'The DispoVision app is a disposable camera for your phone. The DispoVision editor gives your photos a film look on desktop and tablet.',
  about: 'DispoVision is made by Color Precision, a small company based in Los Angeles dedicated to providing accessible filmic solutions for all kinds of photographers.',
  contact: 'Questions about your DispoVision Lens or your pre-order? Email us, or upload the photos you took with it.',
  returns: 'Send your DispoVision Lens back within 14 days of delivery for a refund. Pre-orders can be canceled for a full refund any time before they ship.',
  terms: 'The terms for buying the DispoVision Lens: pre-orders, the product, and returns.',
  privacy: 'How your personal information is collected, used, and shared when you visit or buy from DispoVision.',
  cart: HEADLINE,
  missing: HEADLINE,
};
const FACTS = {
  home: () => [
    {'@type': 'WebSite', '@id': SITE + '#site', name: 'DispoVision', alternateName: 'Dispo Vision', url: SITE, publisher: {'@id': SITE + '#brand'}},
    {'@type': 'Organization', '@id': SITE + '#brand', name: 'DispoVision', url: SITE, logo: SITE + 'assets/dv-touch-icon.png', email: 'dispo@colorprecision.com', description: HEADLINE,
      parentOrganization: {'@type': 'Organization', name: 'Color Precision', url: STORE + '/'},
      sameAs: ['https://www.instagram.com/dispovision/', 'https://www.facebook.com/profile.php?id=61597488853283']}],
  lens: () => [
    {'@type': 'Product', '@id': SITE + 'lens/#lens', name: 'DispoVision Lens', description: HEADLINE + ' ' + SAYS.lens, url: SITE + 'lens/', category: 'Camera Lenses',
      image: ['classic-burnt-orange', 'classic-black', 'eyeball-blue'].map(n => SITE + 'assets/home/row/' + n + '.webp'), brand: {'@type': 'Brand', name: 'DispoVision'},
      offers: {'@type': 'Offer', url: SITE + 'lens/', price: Number(price(d.lens).amount).toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/PreOrder', itemCondition: 'https://schema.org/NewCondition',
        seller: {'@type': 'Organization', name: 'Color Precision'},
        hasMerchantReturnPolicy: {'@type': 'MerchantReturnPolicy', applicableCountry: 'US', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 14, returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility'}}}],
};
function searchable(html, {title, at}) {
  const say = SAYS[at]; if (!say) throw new Error('no description for the ' + at + ' page');
  const q = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  html = html.replace(/<meta\b[^>]*\b(?:name=["'](?:description|twitter:[a-z:_]+)["']|property=["']og:(?:site_name|title|description|image[a-z:_]*)["'])[^>]*>\s*/gi, '');
  const meta = (k, n, v) => '<meta ' + k + '="' + n + '" content="' + q(v) + '">', pic = SITE + 'assets/share.jpg?v=1';
  const facts = FACTS[at] ? '<script type="application/ld+json">' + JSON.stringify({'@context': 'https://schema.org', '@graph': FACTS[at]()}).replace(/</g, '\\u003c') + '</script>' : '';
  return html.replace('</head>', () => [
    at === 'cart' || at === 'missing' ? '<meta name="robots" content="noindex">' : '',   // a visitor's own cart is nothing to search for, and neither is the page for a wrong address
    at === 'home' ? meta('name', 'google-site-verification', 'Nwphv9rJI86qctaLjA8roTlGI7qM8nqAIzuCv8yla9A') : '',   // proves to Google Search Console who owns the site: it must stay
    meta('name', 'description', say), meta('property', 'og:site_name', 'DispoVision'), meta('property', 'og:title', title), meta('property', 'og:description', say),
    meta('property', 'og:image', pic), meta('property', 'og:image:width', '1200'), meta('property', 'og:image:height', '630'), meta('property', 'og:image:alt', 'DispoVision lenses in a row: blue, white, red, yellow, black, and a white one with a green eye'),
    meta('name', 'twitter:card', 'summary_large_image'), meta('name', 'twitter:title', title), meta('name', 'twitter:description', say), meta('name', 'twitter:image', pic), facts].filter(Boolean).join('\n') + '\n</head>');
}
function mirror(html, {title, canonical, at}) {
  // 1. Shopify's own header block (tracking, wallets, apps): keep only the small "var Shopify" setup the theme reads, and its styles
  let [before, block, after] = cut(html, "<script>window.performance && window.performance.mark && window.performance.mark('shopify.content_for_header.start');</script>", '</script>', 'the start of Shopify\'s header block');
  { const end = after.indexOf('<script id="shopify-cfh-end">'); if (end < 0) throw new Error('the end of Shopify\'s header block was not found'); const close = after.indexOf('</script>', end) + 9; block = after.slice(0, end); after = after.slice(close); }
  const setup = block.match(/<script>var Shopify = Shopify \|\| \{\};[\s\S]*?<\/script>/);
  if (!setup) throw new Error('the Shopify setup script was not found');
  const keep = [setup[0], ...(block.match(/<style[\s\S]*?<\/style>/g) || []), ...(block.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [])];
  html = before + keep.join('\n') + after;
  // 2. tracking and app scripts outside that block
  const badSrc = /affliate-by-secomapp|perf-kit|sprout-affiliate|standard-actions|shopifycloud\/shop-js|load_feature|origin_trials|product_model_events|shopify_pay|preloads\.js|trekkie|web-pixels|shop\.app\//;
  // (exit-interstitial sends every click on a link that leaves the store through the store's own /url page: on this address that page
  //  doesn't exist, so Instagram and Facebook opened "not found", found 12-30. event_observer_reporter posts to /api/event/collect, which isn't here either.)
  const badText = /__TREKKIE_SHIM_QUEUE|wpmLoader|window\.ShopifyAnalytics|sprout_ref|SproutSignedIn|sf_private_access_tokens|webmcp|UpPromoteCoreSettings|sourceURL=exit-interstitial\.js|event_observer_reporter/;
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, body) => {
    const src = (attrs.match(/\bsrc="([^"]*)"/) || [])[1];
    if (src) return badSrc.test(src) ? '' : all;
    if (/id="core-uppromote|class="analytics"|data-source-attribution="shopify\.exit_interstitial"/.test(attrs) || badText.test(body)) return '';
    return all;
  });
  // 3. this site's own pages keep their short addresses; every other link, picture, form, and style goes to the store
  const mark = '\u0000DV';
  html = html.split('"' + LENS).join('"' + mark + '/lens/').split("'" + LENS).join("'" + mark + '/lens/')
             .replace(/href="\/pages\/dispovision"/g, 'href="' + mark + '/"').replace(/href="https:\/\/dispovision\.com\/?"/g, 'href="' + mark + '/"')
             .replace(/href="\/pages\/contact"/g, 'href="' + mark + '/contact/"').replace(/href="\/cart"/g, 'href="' + mark + '/cart/"').replace(/href="\/checkout"/g, 'href="' + mark + '/cart/"').replace(/cart_url: '\/cart'/, "cart_url: '" + mark + "/cart/'");
  html = html.replace(/(?<![:\w])\/\/(www\.colorprecision\.com|cdn\.shopify\.com)/g, 'https://$1')
             .replace(/\b(href|src|action|poster|data-src|data-href|data-url)=(["'])\/(?!\/)/g, '$1=$2' + STORE + '/')
             .replace(/url\((["']?)\/(?!\/)/g, 'url($1' + STORE + '/');
  html = html.split(mark).join('');
  // 3b. the store's top bar is not shown on any page (assets/home.css hides its whole block, which stays in the page for the theme's
  //     scripts): each page gets DispoVision's own bar, src/bar.html, from bar() above.
  // 3c. the address at the bottom of every page is DispoVision's own (Owen 12-19: dispo@colorprecision.com)
  html = html.replace(/(<div class="footer-bottom-email"[^>]*>)<a href="mailto:[^"]*">[^<]*<\/a>/, '$1<a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a>');
  // 3c2. the footer is DispoVision's own (Owen 12-19: "why does dispo vision footer items link to the color precision website/? They have different contact and return policy"):
  //      its lens, its contact page, its own return policy, terms, and privacy pages. The store's footer is written for digital downloads. Account stays the store's: orders live there.
  { const sub = (re, to, what) => { if (html.search(re) < 0) throw new Error('the footer changed shape: ' + what); html = html.replace(re, to); };
    sub(/(<ul class="site-footer__list site-footer-block">)<li class="site-footer__list-item"><a href="[^"]*\/pages\/emulations">Emulations<\/a><\/li>[\s\S]*?(<\/ul>)/, '$1<li class="site-footer__list-item"><a href="/lens/">DispoVision Lens</a></li><li class="site-footer__list-item"><a href="' + STORE + '/">Color Precision</a></li>$2', 'the first list');   // + the store that makes it (Owen 12-20: "there should be a color precision link in the footer")
    sub(/(<li class="site-footer__list-item"><a href=")[^"]*\/pages\/about(">About<\/a><\/li>)/, '$1/about/$2', 'About');   // this site's own About page
    sub(/<a href="[^"]*\/pages\/emulations" class="btn btn-theme">Shop Now<\/a>/, '<a href="/lens/" class="btn btn-theme"><span class="dvh-vh">Shop Now</span>' + pic('btn-shop-now') + '</a>', 'Shop Now');
    sub(/(<h4 class="[^"]*site-footer__section-title[^"]*"[^>]*>)\s*Info\s*(<\/h4>)/g, '$1<span class="dvh-vh">Info</span>' + pic('ft-info') + '$2', 'the Info title');   // the footer's words in this site's lettering
    sub(/href="[^"]*\/pages\/return-policy"/g, 'href="/returns/"', 'Return Policy');
    sub(/href="[^"]*\/pages\/terms"/g, 'href="/terms/"', 'Terms of Service');
    sub(/href="[^"]*\/policies\/privacy-policy"/g, 'href="/privacy/"', 'Privacy Policy');
    // the footer's logo and its two social icons are DispoVision's own: the DV mark, its Facebook Page, its Instagram (they were the store's C,
    // the store's Facebook group, which shows "not available" to anyone outside the group, and the store's Instagram)
    sub(/<div class="image-content__image-container logofooter mb-4"[^>]*>\s*<a class="image-content__image-wrapper_logo"[\s\S]*?<\/a>\s*<\/div>/, '<div class="logofooter dv-foot-logo mb-4"><a href="/" aria-label="DispoVision"><img src="/assets/dv-logo.svg?v=2" alt="DispoVision" width="75" height="56" loading="lazy"></a></div>', 'the footer logo');
    sub(/<a href="https:\/\/www\.facebook\.com\/[^"]*" title="Color Precision on Facebook"/, '<a href="https://www.facebook.com/profile.php?id=61597488853283" title="DispoVision on Facebook"', 'Facebook');
    sub(/<a href="https:\/\/www\.instagram\.com\/[^"]*" title="Color Precision on Instagram"/, '<a href="https://www.instagram.com/dispovision/" title="DispoVision on Instagram"', 'Instagram'); }
  // 3c3. the camera viewer shows each camera straight on the page, with no backdrop box: the store's pictures have a light
  //       backdrop baked in, so this site has its own copies of the same renders with a see-through background (assets/dvv, made by tools/viewer_cutout.sh,
  //       in widths 480, 800, 1280). The viewer's script is pointed at them here; the store's own viewer is not touched.
  if (html.includes('id="dvv-img"')) {
    const DVV = '5';   // bump when the pictures in assets/dvv change: they are shown from the store's Files under the same names (238, without the -480 and -800 ones; replace them there first)
    const swap = (from, to, what) => { if (!html.includes(from)) throw new Error('the camera viewer changed shape: ' + what); html = html.split(from).join(to); };
    swap("var BASE = root.dataset.base, Q = '?v=' + root.dataset.v + '&width=';", "var BASE = '" + STORE + "/cdn/shop/files/';", 'BASE');
    swap("+ l.key + '.jpg'; }", "+ l.key; }", 'file()');
    swap("function srcset(u) { return u + Q + '800 800w, ' + u + Q + '1200 1200w, ' + u + Q + '1600 1600w'; }", "function srcset(u) { return u + '.webp?v=" + DVV + "&width=800 800w, ' + u + '.webp?v=" + DVV + " 1280w'; }", 'srcset()');
    swap("u + Q + '480 480w'", "u + '-480.webp?v=" + DVV + " 480w'", 'stand-in srcset');
    swap("u + Q + '480'", "u + '-480.webp?v=" + DVV + "'", 'stand-in');
    swap("open = true; preload();", "open = true; new IntersectionObserver(function (e, io) { if (e[e.length - 1].isIntersecting) { io.disconnect(); here = true; preload(); } }, { rootMargin: '30% 0px' }).observe(img.parentElement);", 'start()');   // its pictures came with the first screen, screens above it, and held up what is shown there: they are asked for once it is near
    swap("u + Q + '1600'", "u + '.webp?v=" + DVV + "'", 'sharp');
    // Only sharp pictures, never a small one as a stand-in (Owen, 1-1: "a very low res image, which should never happen"). The picked one comes before everything else, and the old one steps back until it is there.
    swap("if (n !== want || (cur.u === u && (low || !cur.low))) return;", "if (n !== want) return; img.classList.remove('is-waiting'); if (cur.u === u) return;", 'put()');
    swap("load(c, l, function () { put(false); }, undefined, false, true);", "if (cur.u !== u && ready[u] !== true) { img.classList.add('is-waiting'); document.dispatchEvent(new CustomEvent('dv-first', { detail: new Promise(function (ok) { load(c, l, ok, undefined, false, true); }) })); }\n    if (cur.u === u) return img.classList.remove('is-waiting');\n    load(c, l, function () { put(false); }, undefined, false, true);", 'show()');
    swap("    if (ready[u] !== true) load(c, l, function () { if (ready[u] !== true) put(true); }, undefined, true, true);\n", "", 'the stand-in on a click');
    swap("load(cam, l, null, undefined, true, true); load(cam, l, null, undefined, false, true);", "load(cam, l, null, undefined, false, true);", 'pointing at a color');
    swap("queue = near.map(function (p) { return [p[0], p[1], p[2], true]; }).concat(near.map(function (p) { return [p[0], p[1], p[2], false]; }));", "queue = near.map(function (p) { return [p[0], p[1], p[2], false]; });", 'the queue');
    swap("function pump() { while (queue.length && busy[queue[0][3] ? 0 : 1] < 6) pull(queue.shift()); }", "function pump() { if (!here || !queue.length) return; asked = { cv: img, need: 0, instead: asked, todo: queue.splice(0), put: function () {}, get: function (p, signal) { return new Promise(function (ok) { var u = file(p[0], p[1], p[2]), im = new Image(), done = function () { if (!ready[u]) ready[u] = true; kept.push(im); ok(1); }; if (ready[u] === true) return ok(1); signal.addEventListener('abort', function () { im.onload = im.onerror = null; im.removeAttribute('srcset'); im.removeAttribute('src'); ok(null); }); im.onload = function () { im.decode ? im.decode().then(done, done) : done(); }; im.onerror = function () { ok(null); }; im.sizes = img.sizes; im.srcset = srcset(u); im.src = u + '.webp?v=" + DVV + "'; }); } }; (window.DVask = window.DVask || []).push(asked); }", 'how many at once');   // in home.js's line: what is on the screen first
    swap("var queue = [], ", "var here = false, asked = null, queue = [], ", 'the queue starts');
    if (/\bQ \+ '/.test(html.slice(html.indexOf("var BASE = '" + STORE)).split('</script>')[0])) throw new Error('the camera viewer changed shape: a picture address is left');
    let imgs = 0;
    html = html.replace(/(<img class="dvv__img" id="dvv-img"[^>]*?)\s+src="[^"]*\/(dvv-[a-z0-9-]+)\.jpg[^"]*"\s+srcset="[^"]*"/, (all, head, name) => { imgs++; const u = STORE + '/cdn/shop/files/' + name + '.webp?v=' + DVV; return head + ' data-src="' + u + '" data-srcset="' + u + '&amp;width=800 800w, ' + u + ' 1280w"'; });
    if (imgs !== 1) throw new Error('the camera viewer changed shape: its first picture'); }
  // 3d. black theme (Owen 12-19: "Make dispovision black theme"): assets/dark.css, loaded last in the head, and a black version of the swatch banner
  //     (assets/hero-bg-black.jpg: Owen's own black banner from the Black Friday theme, same 1722 x 1152 grid as hero-bg-white.jpg; never make one). The store's own pages stay white.
  html = html.replace(/url\((['"]?)[^'")]*\/assets\/hero-bg-white\.jpg[^'")]*\1\)/g, "url('/assets/hero-bg-black.jpg?v=1')");
  if (!html.includes('</head>')) throw new Error('no </head>');
  html = html.replace('</head>', '<meta name="color-scheme" content="dark"><meta name="theme-color" content="#0f0f0f"><link rel="stylesheet" href="/assets/dark.css?v=' + STAMP + '"><link rel="stylesheet" href="/assets/home.css?v=' + STAMP + '">'
    + (at === 'home' ? '' : '<link rel="stylesheet" href="/assets/pages.css?v=' + STAMP + '">') + '\n</head>');   // home.css: the bar, the lettering, the buttons (and the home page's sections); pages.css: the other pages
  // 3e. the browser tab icon is this site's own mark (black on a white circle, tools/tab_icon.py), in place of the store's C. Safari's dark tabs put a light square behind a black icon
  if (!/<link rel="shortcut icon"[^>]*>/.test(html)) throw new Error('no tab icon link');
  html = html.replace(/<link rel="shortcut icon"[^>]*>/, '<link rel="icon" type="image/png" sizes="32x32" href="/assets/dv-icon-32.png?v=6"><link rel="icon" type="image/png" sizes="192x192" href="/assets/dv-icon-192.png?v=6"><link rel="apple-touch-icon" href="/assets/dv-touch-icon.png?v=2">');
  // 4. this page's own name and address
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>')
             .replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="' + canonical + '">')
             .replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + canonical + '">');
  // 4a. the store's yellow accent (hovers, outlines) is the app's red here, as --red in assets/home.css. Lens and cap colors are other yellows and stay.
  html = html.replace(/#(?:fac31e|f6c400|fec421)\b/gi, '#ff3b30');
  // 4b. the store keeps the lens out of its own search and out of Google (the lens is sold here only), which marks its pages "noindex".
  //     That mark must never reach this site, or this site would leave Google too.
  html = html.replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi, '');
  if (/noindex/i.test(html)) throw new Error('a "noindex" mark is still in the ' + at + ' page');
  // 4c. what search engines and shared links read. The store's own words here are about its presets, so every page gets its own.
  html = searchable(html, {title, at});
  // 5. this site's script, first in the page; and the theme's "outside links open a new tab" rule must not catch the store's own links
  const head = html.match(/<head[^>]*>/); if (!head) throw new Error('no <head>');
  // The store's logo in the store's own header is 900 KB and this site never shows it: asked for only if it were ever on the screen.
  html = html.replace(/<a [^>]*site-header__logo-link[^>]*>[\s\S]*?<\/a>/g, a => a.replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" '));
  // Deferred scripts run in the order of the page. Ours come before the store's, or they'd wait for those: on a slow line the lens stood still for 15 seconds with its own script long there.
  const BAR = '<script defer fetchpriority="high" src="/assets/bar.js?v=' + STAMP + '"></script>';
  html = html.replace(head[0], head[0] + '\n<script src="/assets/data.js?v=' + STAMP + '"></script><script src="/assets/site.js?v=' + STAMP + '"></script>' + BAR + '\n<style>html { background: #161616; } html.dv-wait .product-single__price, html.dv-wait .dv-cap__price { visibility: hidden; } html.dv-pick [class*="product__photo-container-"] img { visibility: hidden; } /* the store top bar is never shown (home.css says so too; this holds before that file arrives) */ .shopify-section-group-header-group { display: none !important; }</style>');
  const theme = html.match(/<script[^>]+src="[^"]*\/assets\/theme\.js[^"]*"[^>]*><\/script>/); if (!theme) throw new Error('the theme script was not found');
  html = html.replace(theme[0], '<script>DVsite.before()</script>' + theme[0] + '<script>DVsite.after()</script>');
  return html;
}

let lensPage = mirror(await page(LENS), {title: 'DispoVision Lens for Sony E, Canon RF, Nikon Z, Fujifilm X', canonical: 'https://dispovision.com/lens/', at: 'lens'});
// Not only for iPhone (Owen, 1-1); the store's own page still has the old words.
lensPage = lensPage.replace('add-on for iPhone', 'add-on for phone');
// The editor's line has the price the license has with a lens, whatever the store's own page says.
if (lic) lensPage = lensPage.replace(/\$\d+\.\d\d(?= add-on for desktop and tablet)/, '$$' + Number(lic.price.amount).toFixed(2));
let homePage = mirror(await page(HOME), {title: 'DispoVision | Disposable Camera Lens for Mirrorless Cameras', canonical: 'https://dispovision.com/', at: 'home'});
// ---- the home page (Owen 12-19: "make the dispo home page look like this https://www.apple.com/ipad-pro/ ... make some animations then
//      with the 3d renders"): src/home.html inside the store's frame (top bar, footer, theme), with the store's own camera viewer section
//      kept in the middle. Every fact on it is read from the store's two pages here, so it follows the store: the looks and their
//      pictures and links, the price, the shipping line, the mounts, the cap colors and pictures. The words that cannot be read
//      (lens specs, editor) are checked against the lens page, and the build stops if the store changed them.
{
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), un = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const need = (ok, what) => { if (!ok) throw new Error('home page: ' + what); };
  // the looks: each card of the store's two rows
  const SW = {'Classic Black': '#1f1f1f', 'Classic Pink': '#fec4dd', 'Classic Blue': '#0f5ea0', 'Classic Teal': '#5fccb7', 'Classic Green': '#04af47', 'Classic Army Green': '#6a7241', 'Classic Yellow': '#f0c940', 'Classic Burnt Orange': '#b7561f', 'Classic Red': '#ac0300', 'Classic Brown': '#5a3322', 'Classic White': '#f3f3f1',
    'Eyeball Brown': '#5a3322', 'Eyeball Green': '#04af47', 'Eyeball Army Green': '#6a7241', 'Eyeball Blue': '#0f5ea0', 'Eyeball Teal': '#5fccb7'};   // the filament colors the pictures were rendered with
  const looks = []; let priceText = '';
  for (const row of homePage.split('<div class="em-row"').slice(1)) {
    const kind = ((row.match(/<span class="em-row__text">\s*DispoVision ([^<]+?)\s*<\/span>/) || [])[1] || '').trim();
    for (const m of row.matchAll(/<a href="(\/lens\/\?variant=\d+)"\s+class="em-card"[\s\S]*?<img src="([^"]+?)(?:&amp;|&)width=\d+" alt="([^"]*)"[\s\S]*?class="em-card__pre">[^<]*<\/span>\s*([^<]+?)\s*<\/p>/g)) {
      const title = un(m[3]).trim(), name = /^The /.test(title) ? title : (kind + ' ' + title).trim();
      const c = SW[name] || '#888', bg = name === 'The Dark Lord' ? 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Cpath d=\'M50 8Q76 50 50 92Q24 50 50 8Z\' fill=\'%23141414\'/%3E%3C/svg%3E") center / 100% 100% no-repeat, #b7561f' : kind === 'Eyeball' ? 'radial-gradient(circle, #141414 0 16%, ' + c + ' 18% 44%, #f3f3f1 47%)' : c;
      looks.push({name, href: m[1], img: un(m[2]), bg, kind, dim: name === 'Classic White' || (kind === 'Eyeball' && name !== 'The Dark Lord')}); priceText = m[4];   // dim: a white body glares on a black page at the store photos' exposure (Owen 12-19: "Looks too bright"), so home.css takes those pictures down a little
    }
  }
  need(looks.length >= 10 && priceText === usd(d.lens), 'the lens rows changed shape (' + looks.length + ' looks, price "' + priceText + '")');
  const sw = (list, pressed) => list.map((o, i) => (i && o.kind !== list[i - 1].kind ? '<span class="dvh-sw__gap" aria-hidden="true"></span>' : '') + '<button type="button" aria-label="' + esc(o.name) + '" aria-pressed="' + (o === pressed) + '" style="--c:' + esc(o.bg) + '" data-img="' + esc(o.img) + '"' + (o.href ? ' data-href="' + o.href + '"' : '') + ' data-alt="' + esc(o.alt) + '"' + (o.dim ? ' data-dim' : '') + '></button>').join('');
  for (const o of looks) o.alt = 'DispoVision ' + o.name;
  // the lens page: shipping line, mounts, caps, and the words this page repeats
  const ships = ((lensPage.match(/<p\s+class="product-block product__text"\s*>\s*(Ships[^<]*?)\s*</) || [])[1] || '').trim();
  const mounts = [...new Set([...lensPage.matchAll(/<option[^>]*>\s*[^<\/]+ \/ ([^<]+?) - \$[\d.]+ USD\s*<\/option>/g)].map(m => un(m[1]).trim()))];
  need(mounts.length >= 5, 'the mounts were not found (' + mounts.length + ')');
  const flat = lensPage.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const words of ['28mm - f/10 - Fixed focus', 'add-on for desktop and tablet - Coming soon', 'DispoVision App $0.99 add-on for phone - Coming soon'])
    need(flat.includes(words), 'the lens page no longer says "' + words + '": update src/home.html to match it');
  const capimg = lensPage.match(/data-capimg="([^"]*)"/); need(capimg, 'the cap pictures were not found');
  const pics = JSON.parse(un(capimg[1]));
  const caps = [...lensPage.matchAll(/class="dv-capc__dot" data-c="([^"]+)"[^>]*style="--c:(#[0-9A-Fa-f]{3,8})"/g)].map(m => ({name: un(m[1]), bg: m[2], kind: '', dim: un(m[1]) === 'White', alt: un(m[1]) + ' front and rear caps', img: ((pics[mounts[0] + ' / ' + un(m[1])] || '').replace(/^\/\//, 'https://'))})).filter(o => o.img);
  need(caps.length >= 3, 'the cap colors were not found (' + caps.length + ')');
  const cap0 = caps.find(o => o.name === 'Red') || caps[0];
  const count = n => ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || String(n);
  // the store's viewer section, as it is
  const main = homePage.indexOf('<main'), top = homePage.indexOf('<section id="shopify-section-template--', main), vAt = homePage.indexOf('__dispovision_viewer" class="shopify-section"'), v0 = homePage.lastIndexOf('<div id="shopify-section-', vAt), fg = homePage.indexOf('<!-- BEGIN sections: footer-group -->');
  need(main > 0 && top > main && v0 > top && fg > v0 && homePage.slice(v0, fg).trimEnd().endsWith('</div>\n</div>') , 'the store page changed shape');
  const viewer = homePage.slice(v0, homePage.lastIndexOf('</div>', fg));
  // the row of lenses that drifts across the home page: every look once (twice over, so the loop has no seam), in the store's own color order
  // (the order of the swatches). Pictures: assets/home/row/<key>.webp, cut from the product photos. A new look on the store needs its picture added there.
  const ROW = looks.map(l => l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  for (const k of ROW) if (!fs.existsSync('assets/home/row/' + k + '.webp')) throw new Error('the lens row has no picture for ' + k + ' (assets/home/row/' + k + '.webp)');
  const rowHtml = [0, 1].map(copy => ROW.map(k => '<img data-src="/assets/home/row/' + k + '.webp?v=3" width="582" height="600" alt="" decoding="async">').join('')).join('');
  const fill = {bar: bar('home'), editorBtn: '<a class="dvh-btn" href="/software/#editor"><span class="dvh-vh">' + (solo && !soft ? 'Pre-order the DispoVision editor</span>' + pic('btn-pre-order') : 'Get DispoVision editor</span>' + pic('btn-editor')) + '</a>', numLooks: String(looks.length), numMounts: String(mounts.length), numCaps: String(caps.length), shipsLine: ships ? '<p class="dvh-end__price">' + esc(ships) + '.</p>' : '', nLooks: String(looks.length), nMounts: count(mounts.length), nCaps: count(caps.length).toLowerCase(), look0href: looks[0].href, look0img: esc(looks[0].img) + '&amp;width=1200', look0name: esc(looks[0].name),
    row: rowHtml,
    looks: sw(looks, looks[0]), mounts: mounts.map(m => '<li>' + esc(m) + '</li>').join(''), capDots: sw(caps, cap0), cap0img: esc(cap0.img) + '&amp;width=1000', cap0name: esc(cap0.name), viewer};
  const body = fs.readFileSync(HERE + 'src/home.html', 'utf8').replace(/<!--[\s\S]*?-->\s*/, '').replace(/\{\{appstore\}\}/g, () => appBtn()).replace(/\{\{(\w+)\}\}/g, (all, k) => { need(k in fill, 'src/home.html asks for {{' + k + '}}'); return fill[k]; }).replace(/\{\{pic:([\w-]+)\}\}/g, (all, n) => pic(n));
  homePage = homePage.slice(0, top) + body + '\n</div>' + homePage.slice(fg);
  // A short code for what the home page looks like now. home.js compares it with the copy on the server, so a tab left open (or a copy the browser kept) never goes on showing an older page.
  const homeVer = crypto.createHash('sha1').update(body).update(fs.readFileSync(HERE + 'assets/home.css')).update(fs.readFileSync(HERE + 'assets/home.js')).update(fs.readFileSync(HERE + 'assets/bar.js')).digest('hex').slice(0, 12);
  fs.writeFileSync(HERE + 'assets/home.ver', homeVer);
  // A second connection to the store, for the bundles, is opened at the very top. The open lens is asked for at the end of the head: at the top it crowded out the styles, and the page came up half a second later.
  const SOON = '<link rel="preconnect" href="' + STORE + '" crossorigin>', LENS1 = ['-l/18.webp" media="(min-width: 700px)', '-s/18.webp" media="(max-width: 699px)'].map(f => '<link rel="preload" as="image" fetchpriority="high" href="/assets/home/hero5' + f + '">').join('');
  // (fetchpriority: a browser asks for a deferred script last, so on a slow line the pictures came first and nothing moved for a long time)
  homePage = homePage.replace('</head>', '<meta name="dv-home-ver" content="' + homeVer + '">\n' + LENS1 + '\n</head>').replace(/<script defer fetchpriority="high" src="\/assets\/bar\.js[^>]*><\/script>/, bar => SOON + bar + '<script>window.DVpacks = ' + fs.readFileSync(HERE + 'assets/home/packs.json', 'utf8') + '</script><script defer fetchpriority="high" src="/assets/home.js?v=' + STAMP + '"></script>');   // (where each moving picture lies: tools/pack_pictures.py)
  homePage = lean(homePage);   // without the store's scripts, which the home page never used and waited for
  if (!homePage.includes('/assets/home.js?v=')) throw new Error('the home page has no home.js');
}
// ---- the pages written here (12-20, on the About and Contact pages: "This looks like the color precision about page...", "THESE ARE
//      DIFFERENT WEBSITES. THEY SHOULD LOOK DIFFERENT"): the store's page supplies only the frame (head, theme, footer); the content is
//      DispoVision's, in the home page's look: a headline in the logo's lettering, plain sentences, the white button. ----
const MAILTO = '<a class="dvh-mail" href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a>';
const head1 = (words, name) => '<h1 class="dvh-h"><span class="dvh-vh">' + words + '</span>' + pic(name) + '</h1>';
const section = inner => '\n  <section class="dvh-pg__sec">\n    <div class="dvh-wrap dvh-mid">\n' + inner + '\n    </div>\n  </section>';
// Contact (Owen 12-19: "a contact page that's a bit different"): DispoVision's own words and address, and Owen's own Upload button
// ("I ALREADY HAVE AN UPLOAD BUTTON ON THE NORMAL STORE"): the store's About page button and its WeTransfer request link. Never build
// another upload system; if the About page's link changes, this follows it.
const storeAbout = await page('/pages/about'), upload = storeAbout.match(/<a href="(https:\/\/we\.tl\/[^"]+)" class="btn btn-theme">\s*Upload\s*<\/a>/);
if (!upload) throw new Error('the Upload button was not found on the store\'s About page');
// The form (Owen, 1-1). Its script sends it; without one it stays away, and the address above does the work. `website` is a box nobody sees: only a program fills it in.
const FORM = `<form class="dvh-form" data-to="https://cloud.dispovision.com/v1/contact" method="post" novalidate hidden>
        <label>Name<input type="text" name="name" autocomplete="name" maxlength="80" required></label>
        <label>Email<input type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required></label>
        <label class="dvh-form__all">Message<textarea name="message" rows="6" maxlength="5000" required></textarea></label>
        <label class="dvh-form__not" aria-hidden="true">Website<input type="text" name="website" autocomplete="off" tabindex="-1"></label>
        <button class="dvh-btn" type="submit"><span class="dvh-vh">Send</span>${pic('btn-send')}</button>
        <p class="dvh-form__line" role="status"></p>
      </form><script>document.querySelector('.dvh-form').hidden = false;</script><script defer src="/assets/contact.js?v=${STAMP}"></script>`;
const contactPage = written(mirror(await page('/pages/contact'), {title: 'Contact DispoVision', canonical: 'https://dispovision.com/contact/', at: 'contact'}), 'contact', section(`      ${head1('Contact us.', 'pg-contact')}
      <p class="dvh-big">For questions about your DispoVision Lens or your pre-order, please contact us via the email below.</p>
      ${MAILTO}
      ${FORM}
      <p class="dvh-say">Also, if you take photos with your DispoVision Lens and would like to be featured, please reach out to us. We love seeing what the photography community makes with it.</p>
      <p class="dvh-say">You can upload your work below! Follow the instructions on the upload page and email us if you have any questions. Please note that by uploading you are also consenting to us using your images for social media use.</p>
      <a class="dvh-btn" href="${upload[1]}" target="_blank" rel="noopener"><span class="dvh-vh">Upload</span>${pic('btn-upload')}</a>`));
// About (12-20: "Need about and contact here", on the bar): the home page's own sentence and who makes it, in the store's own words
// about itself. No row of lenses here (Owen crossed it out: "Not this").
const aboutPage = written(mirror(storeAbout, {title: 'About DispoVision', canonical: 'https://dispovision.com/about/', at: 'about'}), 'about', section(`      ${head1('About DispoVision.', 'pg-about')}
      <p class="dvh-big">DispoVision is made by <a href="${STORE}/">Color Precision</a>, a small company based in Los Angeles dedicated to providing accessible filmic solutions for all kinds of photographers.</p>
      <p class="dvh-say">Community feedback and support is very important to us, so please reach out to us with any inquiry you might have.</p>
      ${MAILTO}`));
// The software: the iPhone app or the editor, each with its picture and its own button. No lens needed. NO PRICES HERE OR ON THE HOME PAGE (Owen, 12-30).
const softwarePage = written(mirror(storeAbout, {title: 'DispoVision Software', canonical: 'https://dispovision.com/software/', at: 'software'}), 'software', `
  <section class="dvh-soft">
    <h1 class="dvh-vh">DispoVision software</h1>
    <div class="dvh-soft__one" id="app">
      <div class="dvh-soft__art"><span class="dvh-cloud__phone"><img class="dvh-cloud__body" src="/assets/home/phone-burgundy.webp?v=3" width="1800" height="1800" alt=""><img class="dvh-cloud__screen" src="/assets/home/app/camera.webp?v=7" width="1206" height="2622" alt="The DispoVision camera on an iPhone"></span></div>
      <h2 class="dvh-h"><span class="dvh-vh">Mobile app</span>${pic('pg-app')}</h2>
      <p class="dvh-say">A disposable camera for your phone.</p>
      ${appBtn()}
    </div>
    <div class="dvh-soft__one" id="editor">
      <div class="dvh-soft__art"><img class="dvh-win" src="/assets/home/editor/mac-2.webp?v=2" width="2400" height="1500" alt="Six photos in the DispoVision editor, one with a warm film look"></div>
      <h2 class="dvh-h"><span class="dvh-vh">Desktop editor</span>${pic('pg-editor')}</h2>
      <p class="dvh-say">A film look for your photos, on desktop and tablet.</p>
      ${now ? '<button type="button" class="dvh-btn" data-add="' + now.id + '"><span class="dvh-vh">' + (soft ? 'Add' : 'Pre-order the editor license') + '</span>' + pic(buy) + '</button>\n      <p class="dvh-soft__err" role="alert" hidden>That did not work. Please try again.</p>' : '<a class="dvh-btn is-soon"><span class="dvh-vh">Coming soon</span>' + pic('app-soon') + '</a>'}
    </div>
  </section>`);
// A wrong address (found 12-30: GitHub showed its own "Page not found · GitHub Pages"). GitHub Pages serves /404.html for every address the
// site does not have, at any depth: every link in it starts at the root. The button is the empty cart's. Not in sitemap.xml, marked "noindex",
// and without a canonical address (it stands for no address of its own).
const missingPage = written(mirror(storeAbout, {title: 'Page Not Found | DispoVision', canonical: 'https://dispovision.com/', at: 'missing'}), 'missing', section(`      ${head1('Page not found.', 'pg-missing')}
      <a class="dvh-btn" href="/"><span class="dvh-vh">Continue Shopping</span>${pic('btn-continue')}</a>`)).replace(/<link rel="canonical"[^>]*>\s*/, '').replace(/<meta property="og:url"[^>]*>\s*/, '');
// DispoVision's own return policy, terms, and privacy pages (Owen 12-19): words for a physical lens.
// Return terms: 14 days unused (the EU's legal minimum for things bought online), faulty or damaged within 30 days, pre-orders canceled any time before shipping.
const returnsPage = written(mirror(await page('/pages/return-policy'), {title: 'DispoVision Return Policy', canonical: 'https://dispovision.com/returns/', at: 'returns'}), 'returns', section(`      ${head1('Return policy.', 'pg-returns')}
      <p class="dvh-big">Changed your mind? Send your DispoVision Lens back within 14 days of delivery for a refund.</p>
      <p class="dvh-say">It must be unused and in its original condition. The buyer pays for return shipping.</p>
      <p class="dvh-say">If your lens arrives damaged or faulty, email us within 30 days of delivery. We will replace it or refund you at no cost.</p>
      <p class="dvh-say">Pre-orders can be canceled for a full refund any time before they ship.</p>
      <p class="dvh-say">To start a return, email us with your order number.</p>
      ${MAILTO}`));
const termsPage = written(mirror(await page('/pages/terms'), {title: 'DispoVision Terms of Use', canonical: 'https://dispovision.com/terms/', at: 'terms'}), 'terms', section(`      ${head1('Terms of use.', 'pg-terms')}
      <div class="dvh-prose">
<p><strong>DispoVision is operated by O10 Media LLC. These Terms of Use are an agreement between you and O10 Media LLC, the company that operates DispoVision and Color Precision.</strong></p>
<p><em>Last updated: December 31, 2026</em></p>
<h2>Overview</h2>
<p>These terms cover DispoVision lenses${lic ? ', lens caps, and editor licenses' : ' and lens caps'} sold on dispovision.com, and DispoVision Cloud. Lens orders are placed through the Color Precision store checkout. By purchasing our products or using DispoVision Cloud, you agree to these terms. These terms, Fair use included, also cover the DispoVision apps and shared albums.</p>
<h2>Pre-orders</h2>
<p>The expected shipping time is shown on the product page. You can cancel a pre-order for a full refund any time before it ships.${lic ? ' An editor license key is sent by email when the editor is released. You can cancel the license for a full refund any time before the key is sent.' : ''}</p>
<h2>The Product</h2>
<p>Each lens is 3D printed, so small variations in surface finish are normal. Please choose the mount that matches your camera.</p>
<h2>Returns</h2>
<p>Lens returns and refunds follow our <a href="/returns/">Return Policy</a>.</p>
<h2>DispoVision Cloud</h2>
<p>DispoVision Cloud stores the photos in your DispoVision apps, with their edits, hearts, and albums, so they are on every device you sign in on. You sign in with your email address and a password. We email you a code to confirm your address, and a link if you forget your password. Keep your password and your inbox safe.</p>
<p><strong>Plans.</strong> A plan is 64 GB, 128 GB, 256 GB, 512 GB, or 1 TB, paid by the month or by the year. You see the price before you pay. A plan renews until you cancel it. After you cancel, it works until the end of the time you paid for. In its last two weeks, Cloud Only turns off and your photos download to your devices. If a price goes up, we email you at least 30 days before you would pay it.</p>
<p><strong>Billing.</strong> If you buy a plan in the iPhone or iPad app, Apple bills you, and you cancel or ask for a refund in your Apple account. If you buy it on our website, we bill you. We don't refund the time left on a plan, except where the law where you live says we must.</p>
<p><strong>When a plan ends.</strong> You can still download your photos for 30 days. After that they are deleted from the cloud and can't be brought back. Photos saved on your own devices stay there. If you offloaded photos, download them before the 30 days are over. If Cloud Only was on, download your photos before the 30 days are over.</p>
<p><strong>When your photos don't fit.</strong> If you change to a plan that is smaller than what you have stored, new photos can't be uploaded, and we email you. After 30 days the newest photos that don't fit are deleted from the cloud. To keep them, change to a bigger plan or download them.</p>
<p><strong>What is stored.</strong> RAW files are stored too. If you delete a photo in one app, it is deleted from the cloud and from every device you are signed in on.</p>
<p><strong>Your photos.</strong> They are yours. You let us store, copy, and send them only to run DispoVision Cloud for you. Keep your own copy of any photo that matters to you, because no storage service can promise that nothing is ever lost.</p>
<p><strong>Fair use.</strong> Don't use DispoVision Cloud for anything illegal, for photos you have no right to keep, or to resell storage. We may close an account that does. If an account downloads its whole library many times in a month, we may slow its downloads.</p>
<p><strong>Age.</strong> You must be at least 13 to have an account, or older if your country requires it.</p>
<p>Our <a href="/privacy/">Privacy Policy</a> says what we store and how to delete your account.</p>
<h2>Disclaimer</h2>
<p>Our products are provided "as is". To the maximum extent permitted by law, DispoVision is not liable for indirect or consequential damages arising from their use. Nothing in these terms limits rights you have under the consumer law of your place of residence.</p>
<h2>Contact</h2>
<p><a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a></p>
<p style="margin-top:48px!important;font-size:13px;opacity:.6"><a href="https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4" rel="noopener">MacBook Pro model</a> by jackbaeten and <a href="https://sketchfab.com/3d-models/apple-pencil-ipad-pro-405089fc7b7d4509a6e1d35b185db384" rel="noopener">iPad Pro model</a> by eltayerkebulan, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC Attribution</a>, edited.</p>
      </div>`));
// (The last line is what the license of the two models in the home page's SOFTWARE picture asks for: tools/editor-shots.md. Owen 12-31: at the bottom of Terms.)
// Privacy: the app's part (Apple asks for it), DispoVision Cloud's (Owen 12-25: "Why wouldn't it mention the cloud?"), then the store's own policy
// text (orders and checkout are the store's), under this site's headline. What they say is what the app, dispovision-cloud, and
// dispovision-albums do: change both together.
const appPrivacy = `
<h2>DispoVision app</h2>
<p><em>Last updated: January 1, 2027</em></p>
<p>This part is about the DispoVision app for iPhone, made by O10 Media LLC. DispoVision Cloud and our store have their own parts after it.</p>
<p><strong>Your photos.</strong> Photos stay on your phone, in your camera roll or in the app, unless you use DispoVision Cloud or a shared album, or share a photo yourself.</p>
<p><strong>Shared albums.</strong> When you start or join a shared album, your phone sends the photos you take or add for the album to our server, so everyone in the album can see them. Your phone encrypts each photo first, with a key that is only in the album's link and code, so we can't open the photos. The album's key is also in your iCloud Keychain, if iCloud Keychain is on. The copies have no location and no camera details. We do store the album's name and dates, the names people type, and the time, size, and sender of each photo. An anonymous album asks for no names. We store the notification address that Apple gives your phone until your phone was told that the album ended, at most a day after its end. Backblaze stores the photos, and Cloudflare stores the names, dates, and other details, on servers in the eastern United States. An album is deleted 30 days after it ends, or when the host deletes it. A code made from the host's phone, with no name and no photo in it, stays after that, so the one free live album is counted once. If the host has a DispoVision Cloud plan with enough space, the album stays for as long as the plan does.</p>
<p><strong>Location.</strong> If you allow it, the app saves where a photo was taken in the photo itself. We receive the location only if you store the photo in DispoVision Cloud.</p>
<p><strong>Messages to us.</strong> If you write to us in the app, we receive your message, your email address if you add it, your iPhone model, your iOS version, and the app version. If you write to us on our website, we receive your name, your email address, and your message. We use these only to answer you and to fix problems. Amazon delivers the message to our inbox. To have a message deleted, email <a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a>.</p>
<p><strong>Ads.</strong> The app shows no ads and does not track you. When you first open the app, it asks Apple if the download came from one of our App Store ads. Apple's answer says which ad, and never who you are. The answer stays on your phone.</p>
<p>The app needs an account only for DispoVision Cloud. We do not sell any information from the app.</p>
<p><strong>DispoVision for Mac:</strong> When you enter your license key, the app sends us the key, your computer's name, and a code made from its hardware number. We store your computer's name, that code, and the date with your key, email address, and order number, so one key works on up to 3 computers. When you deactivate the key on a computer, we delete that computer's name, code, and date.</p>`;
const cloudPrivacy = `
<h2>DispoVision Cloud</h2>
<p><em>Last updated: December 31, 2026</em></p>
<p>This part is about DispoVision Cloud, our photo storage plan. It is run by O10 Media LLC.</p>
<p><strong>What we store</strong></p>
<ul>
<li>Your email address, and a scrambled form of your password that we can't read.</li>
<li>Your photos, including RAW files, with the details saved in each file: the date, the camera and its settings, and the location if your camera or phone added it.</li>
<li>Your edits, hearts, albums, folders, and rolls. For photos from the iPhone app, this includes the frame number, film look, filter, white balance, and size.</li>
<li>Your plan, its payments, how much of it you use, and when each of your devices last connected.</li>
<li>Records of requests to our server, which can include your IP address, for up to 7 days.</li>
</ul>
<p><strong>How we use it</strong></p>
<p>Only to run DispoVision Cloud: to sign you in, store your photos, show them on your devices, and answer you when you write to us. We don't sell it, use it for ads, or train AI with it. We don't look at your photos unless you ask us for help with one or the law requires it.</p>
<p><strong>Companies we use</strong></p>
<p>Backblaze stores the photos, in the United States. Cloudflare runs our server and stores account details, edits, and albums. Amazon sends our emails, such as the code that confirms your address. Apple or our website's payment provider takes the payments, and we never see your full card number.</p>
<p><strong>How long we store it</strong></p>
<ul>
<li>When you delete a photo, its file is deleted within a day. A record that it was deleted stays for up to a year, so your other devices know.</li>
<li>When a plan ends, your photos, edits, and albums are deleted 30 days later, or a little later if we couldn't email you first. Your email address stays until you delete your account.</li>
<li>When you delete your account, your photos, edits, albums, and email address are deleted within 2 days. A record of what was paid stays in our books. A scrambled code for each of your devices stays for up to a year, so we can tell that device the account was deleted.</li>
<li>Backups of account details, edits, and albums last up to 30 days.</li>
</ul>
<p><strong>Your choices</strong></p>
<p>You can download or delete your photos in the apps at any time. You can delete your account in the app, on the DispoVision Cloud page. For a copy of everything we have about you, email <a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a> from the address you sign in with. We do it within 30 days.</p>
<p>In the EU and the UK, we handle this information because we need it to give you the plan you signed up for. You can also complain to your country's data protection authority.</p>
<h2>Our store and website</h2>`;
let privacyPage = mirror(await page('/policies/privacy-policy'), {title: 'DispoVision Privacy Policy', canonical: 'https://dispovision.com/privacy/', at: 'privacy'});
{ const [, mid] = frame(privacyPage, 'the privacy page'), open = '<div class="shopify-policy__body">', a = mid.indexOf(open), b = mid.lastIndexOf('</div>', mid.lastIndexOf('</div>'));
  if (a < 0 || b < a || mid.slice(a, b).length < 2000) throw new Error('the privacy page changed shape');
  privacyPage = written(privacyPage, 'privacy', section('      ' + head1('Privacy policy.', 'pg-privacy') + '\n      <div class="dvh-prose">' + appPrivacy + cloudPrivacy + mid.slice(a + open.length, b) + '</div>')); }
let cartPage = mirror(await page('/cart'), {title: 'Your Cart', canonical: 'https://dispovision.com/cart/', at: 'cart'});
// The lens page (12-20, its whole right column circled: "ALL this text is not on theme"): the title is a picture in the logo's lettering, and so
// is the Pre-order button's word (assets/pages.css shows it while the button can be pressed; the theme's "Sold Out" and "Unavailable" stay text).
{ const h1 = /(<h1 itemprop="name" class="product-single__title)(">)\s*DispoVision Lens\s*(<\/h1>)/, word = /(<span id="AddToCartText-[^"]*")(>)\s*Pre-order\s*(<\/span>)/;
  if (!h1.test(lensPage) || !word.test(lensPage)) throw new Error('the lens page changed shape: its title or its Pre-order button');
  // Owen 12-20: 'Don't need "color:"': the swatch label shows only the chosen name; the word stays for screen readers
  { const col = /(<label[^>]*for="SingleOptionSelector-[^"]*-0"[^>]*>)\s*Color\s*:\s*(<span class="js-swatch-display--1)/;
    if (!col.test(lensPage)) throw new Error('the lens page changed shape: its Color label');
    lensPage = lensPage.replace(col, '$1<span class="dvh-vh">Color: </span>$2'); }
  if (lic) {   // under the caps, made like their box
    const end = '<p class="dv-cap__err"'; if (lensPage.split(end).length !== 2) throw new Error('the lens page changed shape: the end of its caps box');
    lensPage = lensPage.replace(end, '<label class="dv-cap"><input type="checkbox" class="dv-cap__in dv-lic__in" value="' + lic.id.split('/').pop() + '" aria-describedby="dv-lic-note"><span class="dv-cap__box" aria-hidden="true"></span><span>Add editor license</span><span class="dv-cap__price">'
      + formats.USD.replace(/\{\{\s*\w+\s*\}\}/, Number(lic.price.amount).toFixed(2)) + '</span></label><p class="dv-lic__note" id="dv-lic-note">For Mac (macOS 14 or later), iPad (iPadOS 17 or later), and Windows. License key by email when the editor is released.</p>' + end); }
  lensPage = barred(lensPage.replace(h1, '$1 dv-h1$2<span class="dvh-vh">DispoVision Lens</span>' + pic('pg-lens') + '$3').replace(word, '$1 class="dv-word" data-word="Pre-order"$2 Pre-order $3'), 'lens'); }
for (const [what, t, need] of [['home', homePage, 'id="dvv"'], ['lens', lensPage, 'class="dv-cap__in"'], ['lens', lensPage, 'data-caps='], ['cart', cartPage, 'class="page-empty'], ['home', homePage, '/lens/?variant=']])
  if (!t.includes(need)) throw new Error('the ' + what + ' page is missing ' + need);

// the cart page: the store's empty-cart page is the frame; assets/cart.js shows either its "No products" block or the filled cart
{
  const a = cartPage.indexOf('<div data-section-id="'), tag = cartPage.slice(a, cartPage.indexOf('>', a) + 1);
  if (a < 0 || !tag.includes('data-section-type="cart"')) throw new Error('the cart section was not found');
  const inner = cartPage.indexOf('<div class="container">', a), end = cartPage.indexOf('<script id="CartProductTemplate"', a);
  if (inner < 0 || end < 0) throw new Error('the cart section changed shape');
  const empty = cartPage.slice(inner, end).replace(/href="[^"]*"(\s+class="btn btn-theme button mt-4")>\s*Continue Shopping\s*</, 'href="/"$1><span class="dvh-vh">Continue Shopping</span>' + pic('btn-continue') + '<').replace(/<p class="cart--cookie-message">[\s\S]*?<\/p>/, '')
    .replace(/<h1 class="h3">\s*Your Cart\s*<\/h1>/, '<h1 class="dv-h1"><span class="dvh-vh">Your Cart</span>' + pic('pg-cart') + '</h1>');
  if (!empty.includes('class="dv-h1"') || !empty.includes('btn-continue.svg')) throw new Error('the empty cart changed shape: its title or its button');
  cartPage = cartPage.slice(0, a) + '<div data-section-id="dv-cart">\n<div id="dv-cart-empty" hidden>' + empty + '</div>\n' + pics(fs.readFileSync(HERE + 'src/cart.html', 'utf8')) + '\n<script src="/assets/cart.js?v=' + STAMP + '"></script>\n' + cartPage.slice(end);
}
cartPage = barred(cartPage, 'cart');

const DV = {store: STORE, api: API, formats, usd: {lens: price(d.lens).amount, caps: price(d.caps).amount, ...(soft && {soft: price(d.soft).amount}), ...(lic && {lic: lic.price.amount})}, ...(lic && {licId: lic.id}), ...(solo && {soloId: solo.id})};
fs.writeFileSync(HERE + 'assets/data.js', '/* made by build.mjs from the live Color Precision store: do not edit */\nwindow.DV = ' + JSON.stringify(DV) + ';\n');
// THE LENS PAGE HAS BOTH SCRIPTS INSIDE IT. When one of the two files didn't load, Pre-order sent the form it is made of to the Color Precision store: its cart came up, with no caps and no license.
{ const tags = '<script src="/assets/data.js?v=' + STAMP + '"></script><script src="/assets/site.js?v=' + STAMP + '"></script>', own = ['data', 'site'].map(n => fs.readFileSync(HERE + 'assets/' + n + '.js', 'utf8'));
  if (lensPage.split(tags).length !== 2 || own.some(s => /<\/script|<!--/i.test(s))) throw new Error('the lens page: its two scripts could not be put inside it');
  lensPage = lensPage.replace(tags, () => own.map(s => '<script>' + s + '</script>').join('')); }
for (const dir of ['lens', 'software', 'cart', 'contact', 'about', 'returns', 'terms', 'privacy']) fs.mkdirSync(HERE + dir, {recursive: true});
fs.writeFileSync(HERE + 'index.html', hosted(pickable(homePage)));
fs.writeFileSync(HERE + 'lens/index.html', hosted(pickable(lensPage)));
fs.writeFileSync(HERE + 'software/index.html', hosted(pickable(softwarePage)));
fs.writeFileSync(HERE + 'cart/index.html', pickable(cartPage));
fs.writeFileSync(HERE + 'contact/index.html', pickable(contactPage));
fs.writeFileSync(HERE + 'about/index.html', pickable(aboutPage));
fs.writeFileSync(HERE + 'returns/index.html', pickable(returnsPage));
fs.writeFileSync(HERE + 'terms/index.html', pickable(termsPage));
fs.writeFileSync(HERE + 'privacy/index.html', pickable(privacyPage));
fs.writeFileSync(HERE + '404.html', pickable(missingPage));
// the theme asks "/cart.js" for the store's cookie cart when a page opens; that cart does not exist on this address
fs.writeFileSync(HERE + 'cart.js', JSON.stringify({token: '', note: null, attributes: {}, original_total_price: 0, total_price: 0, total_discount: 0, total_weight: 0, item_count: 0, items: [], requires_shipping: false, currency: 'USD', items_subtotal_price: 0, cart_level_discount_applications: []}));
console.log('built: home', homePage.length, '| lens', lensPage.length, '| cart', cartPage.length, '| currencies', Object.keys(formats).length, '| US prices', DV.usd.lens, DV.usd.caps);
