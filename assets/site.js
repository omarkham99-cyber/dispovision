/* dispovision.com: the pages are copies of the Color Precision store's pages (see build.mjs). This script does the three things
   a copy on another address cannot get from the store's own scripts:
   1. prices in the visitor's currency (the copy is printed in US dollars),
   2. Pre-order puts the lens (and caps) in a cart kept through the store's public Storefront API, then opens this site's cart page,
   3. links to the store open in the same tab, as they do on the store. */
window.DVsite = (function () {
  var D = window.DV, root = document.documentElement;

  // ---------- money, written the way the store writes it in each currency ----------
  function fmt(amount, currency) {
    var f = D.formats[currency] || ('{{amount}} ' + currency), n = Number(amount);
    var group = function (s, sep) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep); };
    var write = function (decimals, thousands, point) {
      var p = n.toFixed(decimals).split('.');
      return group(p[0], thousands) + (p[1] ? point + p[1] : '');
    };
    return f.replace(/\{\{\s*(\w+)\s*\}\}/, function (all, k) {
      switch (k) {
        case 'amount': return write(2, ',', '.');
        case 'amount_no_decimals': return write(0, ',', '.');
        case 'amount_with_comma_separator': return write(2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return write(0, '.', ',');
        case 'amount_with_apostrophe_separator': return write(2, "'", '.');
        case 'amount_no_decimals_with_space_separator': return write(0, ' ', ',');
        case 'amount_with_space_separator': return write(2, ' ', ',');
        case 'amount_with_period_and_space_separator': return write(2, ' ', '.');
        default: return write(2, ',', '.');
      }
    });
  }

  // An answer that doesn't come is waited for so long and no longer. (Without an end, a store that hung left the button turning for good.)
  function soon(url, options, ms) {
    var stop = window.AbortController && new AbortController();
    if (stop) { options.signal = stop.signal; setTimeout(function () { stop.abort(); }, ms); }
    return fetch(url, options);
  }
  function ask(query, variables) {
    return soon(D.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: query, variables: variables }) }, 15000)
      .then(function (r) { return r.json(); }).then(function (j) { if (j.errors || !j.data) throw new Error('store'); return j.data; });
  }

  // ---------- the visitor's country and the prices there ----------
  // The store prices by country. It is not on this page to tell us the visitor's country, so ask Cloudflare's plain
  // "where am I" text file. Ad blockers stop that one, and every visitor who has one was shown US dollars and given a US cart: then it is the
  // country of the computer's own time zone (assets/zones.json, made by tools/zones.mjs). Any other trouble and US dollars are shown, as printed.
  var store = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  function country() {
    var c = store('dv-country');
    if (c && c.at > Date.now() - 864e5) return Promise.resolve(c.code);
    var keep = function (code) { if (!code) throw new Error('country'); store('dv-country', { code: code, at: Date.now() }); return code; };
    return soon('https://www.cloudflare.com/cdn-cgi/trace', {}, 2500).then(function (r) { return r.text(); }).then(function (t) { return keep((t.match(/^loc=([A-Z]{2})$/m) || [])[1]); })
      .catch(function () { return soon('/assets/zones.json?v=1', {}, 5000).then(function (r) { return r.json(); }).then(function (z) { return keep(z[Intl.DateTimeFormat().resolvedOptions().timeZone]); }); })
      .catch(function () { return 'US'; });
  }
  var usd = { lens: fmt(D.usd.lens, 'USD'), caps: fmt(D.usd.caps, 'USD'), soft: D.usd.soft && fmt(D.usd.soft, 'USD'), lic: D.usd.lic && fmt(D.usd.lic, 'USD'), app: fmt('0.99', 'USD') };   // (soft: the editor's license, once the store sells it; lic: the same with a lens)
  // The iPhone app's price is Apple's, not the store's: what the App Store asks in each of the store's currencies (read from App Store Connect, 2027-01-01; read it again if the app's price changes)
  var APP = { USD: .99, EUR: .99, GBP: .99, CAD: .99, AUD: 1.99, NZD: 1.99, JPY: 150, CHF: 1, AED: 2.99, CZK: 29, HKD: 8, ILS: 2.9, DKK: 9, SEK: 9, SGD: .98, KRW: 1100, PLN: 4.99, MYR: 4.9 };
  var local = store('dv-prices');   // { country, currency, lens, caps, at }: what the last visit showed, so this page starts right
  if (local && !(local.at > Date.now() - 36e5)) local = null;
  function swap(node) {
    if (!local || local.lens === usd.lens && local.caps === usd.caps) return;   // (in dollars too: the price may have changed since this copy was made)
    var v = node.nodeValue; if (!v || v.indexOf('$') < 0) return;
    var p = node.parentNode; if (!p || /^(SCRIPT|STYLE|OPTION|TEXTAREA)$/.test(p.nodeName)) return;
    var w = v.split(usd.lens).join(local.lens).split(usd.caps).join(local.caps); if (usd.soft && local.soft) w = w.split(usd.soft).join(local.soft); if (usd.lic && local.lic) w = w.split(usd.lic).join(local.lic); if (APP[local.currency]) w = w.split(usd.app).join(fmt(APP[local.currency], local.currency));
    if (w !== v) node.nodeValue = w;
  }
  function sweep(el) {
    if (el.nodeType === 3) return swap(el);
    if (el.nodeType !== 1) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) swap(n);
  }
  // the theme reprints the price whenever a color or mount is picked: every new or changed text is checked
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) { var m = list[i]; if (m.type === 'characterData') swap(m.target); else for (var j = 0; j < m.addedNodes.length; j++) sweep(m.addedNodes[j]); }
  }).observe(root, { childList: true, subtree: true, characterData: true });
  if (!local) root.classList.add('dv-wait');   // first visit: the price stays blank for a moment instead of showing dollars and then changing
  var shown = function () { root.classList.remove('dv-wait'); };
  setTimeout(shown, 2500);
  var Q = 'query($c: CountryCode!) @inContext(country: $c) { lens: product(handle: "dispovision-lens") { variants(first: 1) { nodes { price { amount currencyCode } } } } caps: product(handle: "dispovision-cap-set") { variants(first: 1) { nodes { price { amount currencyCode } } } } soft: product(handle: "dispovision-desktop-app") { variants(first: 1) { nodes { price { amount currencyCode } } } } lic: product(handle: "dispovision-editor-license") { variants(first: 1) { nodes { price { amount currencyCode } } } } }';
  var where = country().then(function (c) {
    if (local && local.country === c) return c;
    return ask(Q, { c: c }).then(function (d) {
      var l = d.lens.variants.nodes[0].price, k = d.caps.variants.nodes[0].price, s = d.soft && d.soft.variants.nodes[0].price, e = d.lic && d.lic.variants.nodes[0].price;
      local = { country: c, currency: l.currencyCode, lens: fmt(l.amount, l.currencyCode), caps: fmt(k.amount, k.currencyCode), soft: s && fmt(s.amount, s.currencyCode), lic: e && fmt(e.amount, e.currencyCode), at: Date.now() };
      store('dv-prices', local);
      if (document.body) sweep(document.body);
      return c;
    }).catch(function (e) { return e.message === 'store' ? 'US' : c; });   // no prices from there now: the cart is still for that country, unless the store doesn't know it
  }).catch(function () { return 'US'; });
  where.then(shown);

  // ---------- the cart (kept by the store, found again by its id) ----------
  var CART = 'id checkoutUrl note totalQuantity buyerIdentity { countryCode } cost { subtotalAmount { amount currencyCode } } lines(first: 100) { nodes { id quantity attributes { key value } cost { totalAmount { amount currencyCode } } merchandise { ... on ProductVariant { id title image { url } selectedOptions { name value } product { title handle } } } } }';
  var cartId = function () { try { return localStorage.getItem('dv-cart'); } catch (e) { return null; } };
  // (and how many things are in it: see `add`)
  var remember = function (cart) { try { if (cart) localStorage.setItem('dv-cart', cart.id); else localStorage.removeItem('dv-cart'); } catch (e) {} store('dv-cart-n', cart ? cart.totalQuantity : 0); full(); return cart; };
  // Something is in it: the bar's button leads back to it (home.css). Known before the page is drawn, and again when the browser's Back brings a page up as it was.
  var full = function () { root.classList.toggle('dv-has-cart', store('dv-cart-n') > 0); };
  full(); window.addEventListener('pageshow', full);
  // A PAGE OPENED AT A PART OF IT (/software/#editor): Safari works out where that is while the page is still coming in. With no footer yet there was not enough page to scroll, so it stopped 250 px
  // short, and glided back there when it was put right. So nothing glides until the page is in (dv-in: home.css), and then it is taken there again, after Safari. (The home page does its own: home.js.)
  window.addEventListener('load', function () {
    var nav = performance.getEntriesByType('navigation')[0], part = location.pathname !== '/' && location.hash.length > 1 && nav && nav.type === 'navigate' && document.getElementById(location.hash.slice(1));
    var go = function () { if (part) part.scrollIntoView({ block: 'start', behavior: 'instant' }); }; go();
    requestAnimationFrame(function () { requestAnimationFrame(function () { go(); root.classList.add('dv-in'); }); });
  });
  function create(lines) {
    return where.then(function (c) {
      return ask('mutation($i: CartInput!) { cartCreate(input: $i) { cart { ' + CART + ' } userErrors { message } } }', { i: { lines: lines, buyerIdentity: { countryCode: c } } });
    }).then(function (d) { if (!d.cartCreate.cart) throw new Error('cart'); return whole(remember(d.cartCreate.cart), lines); });
  }
  // THE CART IS FOR THE COUNTRY THE VISITOR IS IN. Asked to add to a cart that is gone (paid for, or expired), the store answers with a new one of its own
  // making, for the United States: the second order from abroad was in dollars, with US shipping.
  function here(c) {
    return where.then(function (code) {
      return !c || c.buyerIdentity.countryCode === code ? c : change('cartBuyerIdentityUpdate(cartId: $id, buyerIdentity: $b)', '$id: ID!, $b: CartBuyerIdentityInput!', { id: c.id, b: { countryCode: code } }).catch(function () { return c; });
    });
  }
  // WHAT IS SOLD OUT IS LEFT OUT BY THE STORE, and its answer is a cart like any other: the cart page came up without the lens, or with nothing in it. It is a
  // failure like any other, and what did go in with it (the lens, when its caps were gone) comes out again, so the next try doesn't make two of it.
  function whole(c, lines) {
    var at = function (l) { return c.lines.nodes.filter(function (x) { return x.merchandise.id === l.merchandiseId; })[0]; };
    if (lines.every(at)) return c;
    return lines.filter(at).reduce(function (p, l) { return p.then(function () { return cart.setQty(at(l).id, at(l).quantity - l.quantity); }); }, Promise.resolve())
      .then(function () { throw new Error('missing'); });
  }
  // The cart page finds the cart by the id that was written down. A browser that lets no site write anything down opened it empty, with a lens just added: there
  // it goes on to the checkout itself, which the store gave its address of.
  function open(c) { location.href = cartId() === c.id ? '/cart/' : c.checkoutUrl; }
  // lines: [{ merchandiseId: 'gid://shopify/ProductVariant/…', quantity }]
  function add(lines) {
    var id = cartId(); if (!id) return create(lines);
    var n = lines.reduce(function (a, l) { return a + l.quantity; }, store('dv-cart-n') || 0);
    return ask('mutation($id: ID!, $l: [CartLineInput!]!) { cartLinesAdd(cartId: $id, lines: $l) { cart { ' + CART + ' } userErrors { message } } }', { id: id, l: lines })
      .then(function (d) { if (!d.cartLinesAdd.cart) throw new Error('gone'); return whole(remember(d.cartLinesAdd.cart), lines); }).then(here)
      // ONE FAILED ANSWER IS NO REASON FOR A NEW CART: the lens that was in the old one was gone. The store is asked if it still has it, and what went in, with
      // only the answer lost, isn't put in twice.
      .catch(function (e) { if (e.message === 'missing') throw e; return cart.get().then(function (c) { if (!c) return create(lines); if (c.totalQuantity >= n) return c; throw e; }); });
  }
  function change(name, args, vars) {
    return ask('mutation(' + args + ') { ' + name + ' { cart { ' + CART + ' } userErrors { message } } }', vars)
      .then(function (d) { var k = Object.keys(d)[0]; if (!d[k].cart) throw new Error('cart'); return remember(d[k].cart); });
  }
  var cart = {
    get: function () { var id = cartId(); if (!id) return Promise.resolve(null); return ask('query($id: ID!) { cart(id: $id) { ' + CART + ' } }', { id: id }).then(function (d) { return here(remember(d.cart)); }); },
    setQty: function (line, n) { return n > 0 ? change('cartLinesUpdate(cartId: $id, lines: $l)', '$id: ID!, $l: [CartLineUpdateInput!]!', { id: cartId(), l: [{ id: line, quantity: n }] }) : cart.remove(line); },
    become: function (line, id, n) { return change('cartLinesUpdate(cartId: $id, lines: $l)', '$id: ID!, $l: [CartLineUpdateInput!]!', { id: cartId(), l: [{ id: line, merchandiseId: id, quantity: n }] }); },   // another product in the same line
    remove: function (line) { return change('cartLinesRemove(cartId: $id, lineIds: $l)', '$id: ID!, $l: [ID!]!', { id: cartId(), l: [line] }); },
    note: function (text) { return change('cartNoteUpdate(cartId: $id, note: $n)', '$id: ID!, $n: String!', { id: cartId(), n: text }); },
    // A DispoVision Cloud plan. The account it is for goes with its line (the cloud's server reads it there), and the checkout starts with the same address.
    plan: function (p, email) {
      return where.then(function (c) { return change('cartBuyerIdentityUpdate(cartId: $id, buyerIdentity: $b)', '$id: ID!, $b: CartBuyerIdentityInput!', { id: cartId(), b: { email: email, countryCode: c } }); })
        .then(function () { return change('cartLinesAdd(cartId: $id, lines: $l)', '$id: ID!, $l: [CartLineInput!]!', { id: cartId(), l: [{ merchandiseId: p.id, sellingPlanId: p.plan, quantity: 1, attributes: [{ key: '_dispovision_email', value: email }] }] }); })
        .then(function (cart) { if (!cart.lines.nodes.some(function (l) { return l.merchandise.id === p.id; })) throw new Error('plan'); return cart; });
    }
  };

  // A cart that was paid for is gone, and only the store knows. (The cart page asks by itself.)
  if (cartId() && location.pathname !== '/cart/') cart.get().catch(function () {});

  // ---------- DispoVision Cloud: what the store sells of it, with the prices in the visitor's country. Null until its plans are on sale. ----------
  function plans() {
    return where.then(function (c) {
      return ask('query($c: CountryCode!) @inContext(country: $c) { product(handle: "dispovision-cloud") { variants(first: 20) { nodes { id availableForSale selectedOptions { name value } sellingPlanAllocations(first: 1) { nodes { sellingPlan { id } priceAdjustments { price { amount currencyCode } } } } } } } }', { c: c });
    }).then(function (d) {
      var all = (d.product ? d.product.variants.nodes : []).filter(function (v) { return v.availableForSale && v.sellingPlanAllocations.nodes.length; }).map(function (v) {
        var a = v.sellingPlanAllocations.nodes[0], o = {}; v.selectedOptions.forEach(function (x) { o[x.name] = x.value; });
        return { id: v.id, plan: a.sellingPlan.id, size: o.Storage, every: o.Billed, price: fmt(a.priceAdjustments[0].price.amount, a.priceAdjustments[0].price.currencyCode) };
      });
      return all.length ? all : null;
    });
  }

  // ---------- Pre-order: into the cart, then the cart page (the store does the same) ----------
  var busy = false;
  function preorder(e) {
    var form = document.querySelector('form.product-form[action*="/cart/add"]'); if (!form) return;
    if (e.type === 'submit' ? e.target !== form : !(e.target.closest && e.target.closest('button[name="add"]') && form.contains(e.target))) return;
    var sel = form.querySelector('select.dv-mount');
    if (sel && !sel.value) return;   // no mount yet: the page's own script points at the dropdown
    e.preventDefault(); e.stopImmediatePropagation();
    if (busy) return;
    var btn = form.querySelector('button[name="add"]'), err = form.querySelector('.dv-cap__err'), cap = form.querySelector('.dv-cap__in');
    var n = Math.max(1, parseInt((form.querySelector('[name="quantity"]') || {}).value, 10) || 1);
    var gid = function (id) { return 'gid://shopify/ProductVariant/' + id; };
    // THE LENS THAT IS PICKED ON THE PAGE, by its color and its mount. The form's own number is kept by the theme's script: while that one was late or missing, a
    // red lens for Nikon Z went into the cart as the first of them all, a black one for Sony E.
    var picked = null;
    try {
      var color = form.querySelector('input[name="color"]:checked').value, all = JSON.parse(document.querySelector('script[id^="ProductJson-"]').textContent).variants;
      picked = all.filter(function (v) { return v.option1 === color && v.option2 === sel.value; })[0];
    } catch (x) {}
    var lines = [{ merchandiseId: gid(picked ? picked.id : form.querySelector('[name="id"]').value), quantity: n }];
    var fail = function () { busy = false; if (btn) btn.classList.remove('is-loading'); if (err) err.hidden = false; };
    if (cap && cap.checked) {
      var dot = form.querySelector('.dv-capc__dot[aria-pressed="true"]'), caps = JSON.parse(cap.getAttribute('data-caps') || '{}');
      var capId = caps[sel.value + ' / ' + (dot ? dot.getAttribute('data-c') : '')] || caps[sel.value];
      if (!capId) return fail();
      lines.unshift({ merchandiseId: gid(capId), quantity: n });
    }
    // The editor's license: one, however many lenses (a key is for three computers).
    var lic = form.querySelector('.dv-lic__in');
    if (lic && lic.checked) lines.unshift({ merchandiseId: gid(lic.value), quantity: 1 });
    busy = true; if (err) err.hidden = true; if (btn) btn.classList.add('is-loading');
    add(lines).then(open).catch(fail);
  }
  // The editor's own page: its button puts the editor in the cart, with no lens.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-add]'); if (!b || busy) return;
    var err = b.parentNode.querySelector('.dvh-soft__err'); busy = true; err.hidden = true; b.classList.add('is-loading');
    add([{ merchandiseId: b.getAttribute('data-add'), quantity: 1 }]).then(open).catch(function () { busy = false; b.classList.remove('is-loading'); err.hidden = false; });
  });
  document.addEventListener('click', preorder, true);
  document.addEventListener('submit', preorder, true);
  window.addEventListener('pageshow', function () { busy = false; var b = document.querySelector('button[name="add"].is-loading, button[data-add].is-loading'); if (b) b.classList.remove('is-loading'); });

  // ---------- "/lens/?variant=…" (a card, the camera viewer, a cart row): open on that lens color ----------
  // The store prints the page for that variant itself. This copy is printed for the first one, so the page's own color button is pressed.
  var want = new URLSearchParams(location.search).get('variant');
  if (want) document.addEventListener('DOMContentLoaded', function () {
    try {
      var p = JSON.parse(document.querySelector('script[id^="ProductJson-"]').textContent), v = p.variants.filter(function (x) { return String(x.id) === want; })[0];
      var r = v && Array.prototype.filter.call(document.querySelectorAll('.product-button-variant input[type=radio][name="color"]'), function (x) { return x.value === v.option1; })[0];
      if (!r || r.checked) return;
      var img = document.querySelector('[class*="product__photo-container-"] img'), was = img && img.currentSrc;
      root.classList.add('dv-pick');   // the first color's photo stays out of sight until the right one is in
      var done = function () { root.classList.remove('dv-pick'); };
      if (img) { var t = setInterval(function () { if (img.currentSrc !== was && img.complete) { clearInterval(t); done(); } }, 50); setTimeout(function () { clearInterval(t); done(); }, 2500); } else done();
      r.checked = true;
      setTimeout(function () { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, 0);   // after the theme's own start-up
    } catch (e) { root.classList.remove('dv-pick'); }
  });

  // ---------- links ----------
  // The theme makes every link that leaves the page's own address open a new tab. On the store, links to the store's pages
  // open in the same tab, so they do here too: each link keeps the "target" it was written with.
  var ours = function (a) { return a.hostname === location.hostname || /(^|\.)colorprecision\.com$/.test(a.hostname) || /(^|\.)dispovision\.com$/.test(a.hostname); };
  var kept = [];
  function before() { kept = Array.prototype.map.call(document.links, function (a) { return [a, a.getAttribute('target')]; }); }
  function after() { kept.forEach(function (k) { if (!ours(k[0])) return; if (k[1] === null) k[0].removeAttribute('target'); else k[0].setAttribute('target', k[1]); }); }
  document.addEventListener('DOMContentLoaded', after); window.addEventListener('load', after);   // the theme script may run late

  return { fmt: fmt, cart: cart, plans: plans, where: where, before: before, after: after };
})();
