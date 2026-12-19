// dispovision.com: the DispoVision pages of the Color Precision Shopify store, shown on DispoVision's own address.
// Owen 12-18: "Can I just do a buy button from color precision on a new website?" "Yes build the site", then 12-19:
// "it should look just like how it looked like on color precision" and "when you click pre order, it needs to add to cart,
// then you can click checkout".
//
// So this script COPIES the store's own rendered pages (header, styles, layout, theme scripts), and changes only what has to change
// on another address:
//   /        the store's /pages/dispovision
//   /lens/   the store's /products/dispovision-lens
//   /cart/   the store's cart page, filled in by assets/cart.js from a cart kept through the store's public Storefront API
// Shopify's own tracking, wallet, and app scripts are left out (they only work on the store's address). Prices are shown in the
// visitor's currency by assets/site.js. Checkout is the store's checkout.
// Run: node build.mjs     (no keys needed)
import fs from 'fs'; import { fileURLToPath } from 'url';
const STORE = 'https://www.colorprecision.com', API = STORE + '/api/2026-10/graphql.json', HERE = fileURLToPath(new URL('.', import.meta.url));
const LENS = '/products/dispovision-lens', HOME = '/pages/dispovision';

const gql = async q => { const r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({query: q})}); const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors)); return j.data; };
// every page is fetched as a US visitor, so the copy does not depend on where this script runs; site.js then shows local prices
const page = async (path, country = 'US') => { const r = await fetch(STORE + path + (path.includes('?') ? '&' : '?') + 'country=' + country); if (!r.ok) throw new Error(path + ' answered ' + r.status); return r.text(); };

// ---- what site.js needs: the US prices as the pages print them, and how the store writes money in each currency ----
const d = await gql(`{ lens: product(handle:"dispovision-lens"){ variants(first:1){nodes{price{amount currencyCode}}} } caps: product(handle:"dispovision-cap-set"){ variants(first:1){nodes{price{amount currencyCode}}} }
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
if (price(d.lens).currencyCode !== 'USD') throw new Error('the store did not answer in US dollars');

// ---- the copy ----
const STAMP = String(Date.now()).slice(0, -3);
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = i < 0 ? -1 : s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + what); return [s.slice(0, i), s.slice(i, j + b.length), s.slice(j + b.length)]; };
function mirror(html, {title, canonical}) {
  // 1. Shopify's own header block (tracking, wallets, apps): keep only the small "var Shopify" setup the theme reads, and its styles
  let [before, block, after] = cut(html, "<script>window.performance && window.performance.mark && window.performance.mark('shopify.content_for_header.start');</script>", '</script>', 'the start of Shopify\'s header block');
  { const end = after.indexOf('<script id="shopify-cfh-end">'); if (end < 0) throw new Error('the end of Shopify\'s header block was not found'); const close = after.indexOf('</script>', end) + 9; block = after.slice(0, end); after = after.slice(close); }
  const setup = block.match(/<script>var Shopify = Shopify \|\| \{\};[\s\S]*?<\/script>/);
  if (!setup) throw new Error('the Shopify setup script was not found');
  const keep = [setup[0], ...(block.match(/<style[\s\S]*?<\/style>/g) || []), ...(block.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [])];
  html = before + keep.join('\n') + after;
  // 2. tracking and app scripts outside that block
  const badSrc = /affliate-by-secomapp|perf-kit|sprout-affiliate|standard-actions|shopifycloud\/shop-js|load_feature|origin_trials|product_model_events|shopify_pay|preloads\.js|trekkie|web-pixels|shop\.app\//;
  const badText = /__TREKKIE_SHIM_QUEUE|wpmLoader|window\.ShopifyAnalytics|sprout_ref|SproutSignedIn|sf_private_access_tokens|webmcp|UpPromoteCoreSettings/;
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, body) => {
    const src = (attrs.match(/\bsrc="([^"]*)"/) || [])[1];
    if (src) return badSrc.test(src) ? '' : all;
    if (/id="core-uppromote|class="analytics"/.test(attrs) || badText.test(body)) return '';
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
  // 3b. the top bar (Owen 12-19, sketch): "DispoVision" at the far left, the C in the middle, and one menu option, Color Precision, at the far right,
  //     which goes back to the store's main page. The phone's drawer menu has the same single option.
  { let bars = 0, drawer = 0;
    // the site's logo (Owen 12-19: "make that the new logo for the dispovision website"): the two-line DISPO / VISION mark he picked for the Instagram icon, white, no background
    const LOGO = '<a href="/" aria-label="DispoVision"><img src="/assets/dv-logo.svg?v=1" alt="DispoVision" width="62" height="46"></a>';
    const brand = '<li class="site-nav__item dv-brand dv-logo">' + LOGO + '</li>';
    const cp = '<li class="site-nav__item dv-brand"><a href="' + STORE + '/">Color Precision</a></li>'; // the same lettering as DispoVision (Owen 12-19: "Why are they different fonts and sizes")
    html = html.replace(/<ul class="site-nav">[\s\S]*?<\/ul>(\s*<\/nav>)/g, (all, close) => '<ul class="site-nav">' + (bars++ ? cp : brand) + '</ul>' + close);
    html = html.replace(/(<ul class="drawer__nav menu-mobile-footer-content">)[\s\S]*?(<\/ul>\s*<ul class="menu-mobile-footer drawer__nav">)/, (all, open, close) => { drawer++; return open + '<li class="drawer__nav-item"><a href="' + STORE + '/" class="drawer__nav-link drawer__nav-link--top-level">Color Precision</a></li>' + close; });
    if (bars !== 2 || drawer !== 1) throw new Error('the menu changed shape: ' + bars + ' bars, ' + drawer + ' drawer');
    // phones: the bar's left corner says DispoVision too; the Color Precision C is not this site's logo (Owen 12-19: "Why is the color precision logo on the dispo vision page...").
    // The first logo block is the phone bar's, the second the desktop bar's middle (Owen's own sketch keeps the C there).
    let logos = 0;
    html = html.replace(/<div class="site-header__logo h1"[^>]*>\s*<a [^>]*class="site-header__logo-link">[\s\S]*?<\/a>\s*<\/div>/g, all => logos++ ? all : '<div class="dv-brand dv-logo">' + LOGO + '</div>');
    if (logos !== 2) throw new Error('the header logos changed shape: ' + logos);
    // The store spreads its six menu words evenly inside .hd-split (Owen 12-19: "Spacing uneven"). This bar has one name at each end, so that layout is switched off here.
    html = html.replace(/class="hd-split"/g, 'class="hd-split-off"'); }
  // 3c. the address at the bottom of every page is DispoVision's own (Owen 12-19: dispo@colorprecision.com)
  html = html.replace(/(<div class="footer-bottom-email"[^>]*>)<a href="mailto:[^"]*">[^<]*<\/a>/, '$1<a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a>');
  // 3c2. the footer is DispoVision's own (Owen 12-19: "why does dispo vision footer items link to the color precision website/? They have different contact and return policy"):
  //      its lens, its contact page, its own return policy, terms, and privacy pages. The store's footer is written for digital downloads. Account stays the store's: orders live there.
  { const sub = (re, to, what) => { if (html.search(re) < 0) throw new Error('the footer changed shape: ' + what); html = html.replace(re, to); };
    sub(/(<ul class="site-footer__list site-footer-block">)<li class="site-footer__list-item"><a href="[^"]*\/pages\/emulations">Emulations<\/a><\/li>[\s\S]*?(<\/ul>)/, '$1<li class="site-footer__list-item"><a href="/lens/">DispoVision Lens</a></li>$2', 'the first list');
    sub(/<li class="site-footer__list-item"><a href="[^"]*\/pages\/about">About<\/a><\/li>/, '', 'About');
    sub(/<a href="[^"]*\/pages\/emulations" class="btn btn-theme">Shop Now<\/a>/, '<a href="/lens/" class="btn btn-theme">Shop Now</a>', 'Shop Now');
    sub(/href="[^"]*\/pages\/return-policy"/g, 'href="/returns/"', 'Return Policy');
    sub(/href="[^"]*\/pages\/terms"/g, 'href="/terms/"', 'Terms of Service');
    sub(/href="[^"]*\/policies\/privacy-policy"/g, 'href="/privacy/"', 'Privacy Policy'); }
  // 3d. black theme (Owen 12-19: "Make dispovision black theme"): assets/dark.css, loaded last in the head, and a black version of the swatch banner
  //     (assets/hero-bg-black.jpg: Owen's own black banner from the Black Friday theme, same 1722 x 1152 grid as hero-bg-white.jpg; never make one). The store's own pages stay white.
  html = html.replace(/url\((['"]?)[^'")]*\/assets\/hero-bg-white\.jpg[^'")]*\1\)/g, "url('/assets/hero-bg-black.jpg?v=1')");
  if (!html.includes('</head>')) throw new Error('no </head>');
  html = html.replace('</head>', '<meta name="color-scheme" content="dark"><meta name="theme-color" content="#000000"><link rel="stylesheet" href="/assets/dark.css?v=' + STAMP + '">\n</head>');
  // 3e. the browser tab icon is this site's own mark (white on black), in place of the store's C
  if (!/<link rel="shortcut icon"[^>]*>/.test(html)) throw new Error('no tab icon link');
  html = html.replace(/<link rel="shortcut icon"[^>]*>/, '<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=1"><link rel="icon" type="image/png" sizes="192x192" href="/assets/favicon-192.png?v=1"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png?v=1">');
  // 4. this page's own name and address
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>')
             .replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="' + canonical + '">')
             .replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + canonical + '">');
  // 5. this site's script, first in the page; and the theme's "outside links open a new tab" rule must not catch the store's own links
  const head = html.match(/<head[^>]*>/); if (!head) throw new Error('no <head>');
  html = html.replace(head[0], head[0] + '\n<script src="/assets/data.js?v=' + STAMP + '"></script><script src="/assets/site.js?v=' + STAMP + '"></script>\n<style>html { background: #000; } html.dv-wait .product-single__price, html.dv-wait .dv-cap__price { visibility: hidden; } html.dv-pick [class*="product__photo-container-"] img { visibility: hidden; } /* the top bar scrolls away with the page and never comes back over the content (Owen 12-19: "Why is there a white bar blocking things") */ .shopify-section-group-header-group { position: relative !important; top: auto !important; transform: none !important; } @media (min-width: 992px) { html body .logo-center-navigation-split .menudesk-left .nav-bar { justify-content: flex-start !important; } html body .logo-center-navigation-split .menudesk-right .nav-bar { justify-content: flex-end !important; } html body .logo-center-navigation-split .menudesk-left .site-nav { margin: 0 0 0 25px !important; } html body .logo-center-navigation-split .menudesk-right .site-nav { margin: 0 10px 0 0 !important; } html body .logo-center-navigation-split .menudesk-right .site-nav__link { padding-right: 0 !important; } /* the bar keeps the 73 px height of the store bar, so the names and the C sit at the same height as on the store (the names alone made it 29 px and the C stuck out above the page) */ html body .logo-center-navigation-split .nav-bar .dv-brand { display: block; } html body .logo-center-navigation-split .nav-bar .dv-brand a { display: block; line-height: 69px; } } .hd-split-off { display: contents; } .dv-logo img { display: inline-block; width: auto; height: 46px; vertical-align: middle; } .mobile-header-responsive .dv-logo img { height: 42px; } .mobile-header-responsive .dv-logo a { display: block; line-height: 0; } .dv-brand a { font: 500 22px/1 Montserrat, sans-serif; letter-spacing: .1em; color: #000; text-decoration: none; text-transform: none; white-space: nowrap; } @media (max-width: 479px) { .shopify-section-group-header-group .site-header { position: absolute !important; top: 0 !important; left: 0 !important; right: 0 !important; } }</style>');
  const theme = html.match(/<script[^>]+src="[^"]*\/assets\/theme\.js[^"]*"[^>]*><\/script>/); if (!theme) throw new Error('the theme script was not found');
  html = html.replace(theme[0], '<script>DVsite.before()</script>' + theme[0] + '<script>DVsite.after()</script>');
  return html;
}

const lensPage = mirror(await page(LENS), {title: 'DispoVision Lens', canonical: 'https://dispovision.com/lens/'});
const homePage = mirror(await page(HOME), {title: 'DispoVision', canonical: 'https://dispovision.com/'});
// the contact page (Owen 12-19: "a contact page that's a bit different"): the store's page with DispoVision's own words and address
let contactPage = mirror(await page('/pages/contact'), {title: 'Contact DispoVision', canonical: 'https://dispovision.com/contact/'});
{
  const open = '<div class="m-0 parallax-banner__sub rte mb-3 txt-body">', a = contactPage.indexOf(open), b = contactPage.indexOf('</div>', a);
  if (a < 0 || b < 0 || !contactPage.slice(a, b).includes('support@colorprecision.com')) throw new Error('the contact page changed shape');
  contactPage = contactPage.slice(0, a + open.length) + `
                  <p>For questions about your DispoVision Lens or your pre-order, please contact us via the email below.</p>
<br><br>
<a href="mailto:dispo@colorprecision.com" style="font-size:18px; font-weight:bold; color:inherit; text-decoration:none;">dispo@colorprecision.com</a>
<br><br>
<p>Also, if you take photos with your DispoVision Lens and would like to be featured, please reach out to us. We love seeing what the photography community makes with it.</p>
<br>
<p>You can upload your work below! Follow the instructions on the upload page and email us if you have any questions. Please note that by uploading you are also consenting to us using your images for social media use.</p>
                ` + contactPage.slice(b);
  // Owen's own Upload button (12-19: "I ALREADY HAVE AN UPLOAD BUTTON ON THE NORMAL STORE"): the store's About page button and its
  // WeTransfer request link, with his words above. Never build another upload system; if the About page's link changes, this follows it.
  const about = await page('/pages/about'), btn = about.match(/<a href="(https:\/\/we\.tl\/[^"]+)" class="btn btn-theme">\s*Upload\s*<\/a>/);
  const slot = '<div class="d-flex justify-content-center align-items-center"></div>', at = contactPage.indexOf(slot, a);
  if (!btn || at < 0) throw new Error('the Upload button was not found on the About page, or the contact page changed shape');
  contactPage = contactPage.slice(0, at) + '<div class="d-flex justify-content-center align-items-center"><div class="mt-3 mb-1"><a href="' + btn[1] + '" class="btn btn-theme" target="_blank" rel="noopener">Upload</a></div></div>' + contactPage.slice(at + slot.length);
}
// DispoVision's own return policy, terms, and privacy pages (Owen 12-19): the store's pages in shape, with words for a physical lens.
// Return terms: 14 days unused (the EU's legal minimum for things bought online), faulty or damaged within 30 days, pre-orders canceled any time before shipping.
const swap = (html, open, close, inner, what, must) => { const a = html.indexOf(open), b = html.indexOf(close, a + open.length); if (a < 0 || b < 0 || (must && !html.slice(a, b).includes(must))) throw new Error(what + ' changed shape'); return html.slice(0, a + open.length) + inner + html.slice(b); };
const MAIL = '<a href="mailto:dispo@colorprecision.com">dispo@colorprecision.com</a>';
let returnsPage = mirror(await page('/pages/return-policy'), {title: 'DispoVision Return Policy', canonical: 'https://dispovision.com/returns/'});
returnsPage = swap(returnsPage, '<div class="rte text-center txt-body-70">', '</div>', `
          <p>Changed your mind? Send your DispoVision Lens back within 14 days of delivery for a refund. It must be unused and in its original condition. The buyer pays for return shipping.<br/><br/>If your lens arrives damaged or faulty, email us within 30 days of delivery. We will replace it or refund you at no cost.<br/><br/>Pre-orders can be canceled for a full refund any time before they ship.<br/><br/>To start a return, email us with your order number.<br/><br/><a href="mailto:dispo@colorprecision.com" style="font-size:18px; font-weight:bold; color:inherit; text-decoration:none;">dispo@colorprecision.com</a></p>
        `, 'the return policy page', 'support@colorprecision.com');
{ const h = /(<h1 blocks-non-deletable="true"[^>]*>\s*)Color Precision(\s*<\/h1>)/; if (!h.test(returnsPage)) throw new Error('the return policy heading changed shape'); returnsPage = returnsPage.replace(h, '$1DispoVision$2'); }
let termsPage = mirror((await page('/pages/terms')).replace(/\r\n/g, '\n'), {title: 'DispoVision Terms of Use', canonical: 'https://dispovision.com/terms/'});
termsPage = swap(termsPage, '<div class="content-block--page  py-5 ">', '</div>\n</div>\n<style>', `
    <p><strong>DispoVision is operated by O10 Media LLC. These Terms of Use are an agreement between you and O10 Media LLC, the company that operates DispoVision and Color Precision.</strong></p>
<p><em>Last updated: December 19, 2026</em></p>
<h2>Overview</h2>
<p>These terms cover DispoVision lenses and lens caps sold on dispovision.com. Orders are placed through the Color Precision store checkout. By purchasing our products you agree to these terms.</p>
<h2>Pre-orders</h2>
<p>The expected shipping time is shown on the product page. You can cancel a pre-order for a full refund any time before it ships.</p>
<h2>The Product</h2>
<p>Each lens is 3D printed, so small variations in surface finish are normal. Please choose the mount that matches your camera.</p>
<h2>Returns</h2>
<p>Returns and refunds follow our <a href="/returns/">Return Policy</a>.</p>
<h2>Disclaimer</h2>
<p>Our products are provided "as is". To the maximum extent permitted by law, DispoVision is not liable for indirect or consequential damages arising from their use. Nothing in these terms limits rights you have under the consumer law of your place of residence.</p>
<h2>Contact</h2>
<p>${MAIL}</p>
  `, 'the terms page', 'O10 Media LLC');
const privacyPage = mirror(await page('/policies/privacy-policy'), {title: 'Privacy Policy', canonical: 'https://dispovision.com/privacy/'});
let cartPage = mirror(await page('/cart'), {title: 'Your Cart', canonical: 'https://dispovision.com/cart/'});
for (const [what, t, need] of [['home', homePage, 'id="dvv"'], ['lens', lensPage, 'class="dv-cap__in"'], ['lens', lensPage, 'data-caps='], ['cart', cartPage, 'class="page-empty'], ['home', homePage, '/lens/?variant=']])
  if (!t.includes(need)) throw new Error('the ' + what + ' page is missing ' + need);

// the cart page: the store's empty-cart page is the frame; assets/cart.js shows either its "No products" block or the filled cart
{
  const a = cartPage.indexOf('<div data-section-id="'), tag = cartPage.slice(a, cartPage.indexOf('>', a) + 1);
  if (a < 0 || !tag.includes('data-section-type="cart"')) throw new Error('the cart section was not found');
  const inner = cartPage.indexOf('<div class="container">', a), end = cartPage.indexOf('<script id="CartProductTemplate"', a);
  if (inner < 0 || end < 0) throw new Error('the cart section changed shape');
  const empty = cartPage.slice(inner, end).replace(/href="[^"]*"(\s+class="btn btn-theme button mt-4")/, 'href="/"$1').replace(/<p class="cart--cookie-message">[\s\S]*?<\/p>/, '');
  cartPage = cartPage.slice(0, a) + '<div data-section-id="dv-cart">\n<div id="dv-cart-empty" hidden>' + empty + '</div>\n' + fs.readFileSync(HERE + 'src/cart.html', 'utf8') + '\n<script src="/assets/cart.js?v=' + STAMP + '"></script>\n' + cartPage.slice(end);
}

const DV = {store: STORE, api: API, formats, usd: {lens: price(d.lens).amount, caps: price(d.caps).amount}};
fs.writeFileSync(HERE + 'assets/data.js', '/* made by build.mjs from the live Color Precision store: do not edit */\nwindow.DV = ' + JSON.stringify(DV) + ';\n');
for (const dir of ['lens', 'cart', 'contact', 'returns', 'terms', 'privacy']) fs.mkdirSync(HERE + dir, {recursive: true});
fs.writeFileSync(HERE + 'index.html', homePage);
fs.writeFileSync(HERE + 'lens/index.html', lensPage);
fs.writeFileSync(HERE + 'cart/index.html', cartPage);
fs.writeFileSync(HERE + 'contact/index.html', contactPage);
fs.writeFileSync(HERE + 'returns/index.html', returnsPage);
fs.writeFileSync(HERE + 'terms/index.html', termsPage);
fs.writeFileSync(HERE + 'privacy/index.html', privacyPage);
// the theme asks "/cart.js" for the store's cookie cart when a page opens; that cart does not exist on this address
fs.writeFileSync(HERE + 'cart.js', JSON.stringify({token: '', note: null, attributes: {}, original_total_price: 0, total_price: 0, total_discount: 0, total_weight: 0, item_count: 0, items: [], requires_shipping: false, currency: 'USD', items_subtotal_price: 0, cart_level_discount_applications: []}));
console.log('built: home', homePage.length, '| lens', lensPage.length, '| cart', cartPage.length, '| currencies', Object.keys(formats).length, '| US prices', DV.usd.lens, DV.usd.caps);
