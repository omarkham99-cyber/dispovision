/* dispovision.com cart page. The page around it is the store's cart page (see build.mjs); the cart itself is kept by the
   store through its public Storefront API and found again by its id (assets/site.js). Check Out opens the store's checkout. */
(function () {
  var S = window.DVsite, D = window.DV, $ = function (id) { return document.getElementById(id); };
  var full = $('dv-cart-full'), empty = $('dv-cart-empty'), body = $('CartProducts'), note = $('CartSpecialInstructions'), err = $('dv-cart-err');
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var QTY = document.getElementById('QuantityTemplate');   // the theme's own − 1 + box
  function qtyBox(line, n) {
    var t = QTY ? QTY.innerHTML : '<div class="js-qty"><input type="text" value="{{ value }}" class="js-qty__input"><button type="button" class="js-qty__adjust js-qty__adjust--minus" aria-label="One fewer">−</button><button type="button" class="js-qty__adjust js-qty__adjust--plus" aria-label="One more">+</button></div>';
    // (The box itself has no name in the theme: a screen reader read a bare number.)
    return t.replace('<input ', '<input aria-label="Quantity" ').replace('{{ value }}', n).replace('{{ key }}', 'Updates_' + esc(line)).replace('{{ name }}', 'updates[]').replace('{{ line }}', esc(line));
  }
  var ofLens = function (l) { return l.merchandise.product.handle === 'dispovision-lens'; }, ofLic = function (l) { return l.merchandise.product.handle === 'dispovision-editor-license'; }, ofSolo = function (l) { return l.merchandise.product.handle === 'dispovision-editor-license-pre-order'; };
  // THE LICENSE AT ITS PRICE WITH A LENS NEEDS A LENS: never more of them than lenses. Once the last lens is gone it is the license on its own again, at that price, or gone if that isn't sold.
  // And one that was added on its own gets that price as soon as there is a lens for it.
  function fair(c) {
    if (!c) return c; var of = function (kind) { return c.lines.nodes.filter(kind); }, count = function (ls) { return ls.reduce(function (n, l) { return n + l.quantity; }, 0); };
    var lic = of(ofLic)[0], solo = of(ofSolo)[0], lenses = count(of(ofLens)), have = count(of(ofLic));
    if (lic && !lenses && D.soloId) return S.cart.become(lic.id, D.soloId, lic.quantity);
    if (lic && have > lenses) return S.cart.setQty(lic.id, Math.max(0, lic.quantity - (have - lenses)));
    return solo && D.licId && solo.quantity <= lenses - have ? S.cart.become(solo.id, D.licId, solo.quantity).catch(function () { return c; }) : c;
  }
  var ofCloud = function (l) { return l.merchandise.product.handle === 'dispovision-cloud'; };
  // A DispoVision Cloud plan: one of it, for one account, and there is no page of it to open.
  function planRow(l) {
    var v = l.merchandise, o = {}, money = S.fmt(l.cost.totalAmount.amount, l.cost.totalAmount.currencyCode); v.selectedOptions.forEach(function (x) { o[x.name] = x.value; });
    var mail = (l.attributes.filter(function (a) { return a.key === '_dispovision_email'; })[0] || {}).value || '', every = o.Billed === 'Yearly' ? 'year' : 'month';
    var img = '<span class="cart__image dv-cloud__logo"><img src="/assets/dv-logo.svg" alt="" width="" height=""></span>', name = '<span class="h6 text-body">' + esc(v.product.title) + '</span>';
    var kind = '<p>' + esc(o.Storage) + ', ' + (every === 'year' ? 'yearly' : 'monthly') + '<br><span class="dv-cloud__mail">' + esc(mail) + '</span></p>', renews = '<p class="dv-cloud__dim">Renews every ' + every + ' until you cancel</p>';
    var remove = '<p><a class="small disabled-anchor" href="#" data-remove>Remove</a></p>';
    return '<tr class="cart__row responsive-table__row" data-line="' + esc(l.id) + '">' +
      '<td class="cart__cell--image"><div class="d-flex">' + img +
      '<div class="d-flex d-lg-none pl-4 flex-column text-left">' + name + kind + '<div><span class="cart__item-total text-body">' + money + '</span></div>' + renews + remove + '</div></div></td>' +
      '<td class="d-none d-lg-table-cell">' + name + kind + renews + remove + '</td>' +
      '<td class="cart__cell--quantity d-none d-lg-table-cell"></td>' +
      '<td class="cart__cell--total d-none d-lg-table-cell"><span class="cart__item-total text-body">' + money + '</span></td></tr>';
  }
  function row(l) {
    if (ofCloud(l)) return planRow(l);
    var v = l.merchandise, id = v.id.split('/').pop(), money = S.fmt(l.cost.totalAmount.amount, l.cost.totalAmount.currencyCode);
    var url = ofLens(l) ? '/lens/?variant=' + id : ofLic(l) ? '/lens/' : ofSolo(l) ? '/software/#editor' : v.product.handle === 'dispovision-desktop-app' ? '/software/' : D.store + '/products/' + v.product.handle + '?variant=' + id;
    var img = v.image ? v.image.url + (v.image.url.indexOf('?') < 0 ? '?' : '&') + 'width=240' : '';
    var name = esc(v.product.title), kind = ofLic(l) || ofSolo(l) ? '<p class="dv-lic__note">For Mac (macOS 14 or later), iPad (iPadOS 17 or later), and Windows. License key by email when the editor is released.</p>' : v.title === 'Default Title' ? '' : '<p>' + esc(v.title) + '</p>', q = qtyBox(l.id, l.quantity);
    var remove = '<p><a class="small disabled-anchor" href="#" data-remove>Remove</a></p>';
    return '<tr class="cart__row responsive-table__row" data-line="' + esc(l.id) + '">' +
      '<td class="cart__cell--image"><div class="d-flex"><a href="' + url + '" class="cart__image "><img src="' + esc(img) + '" alt="' + name + (v.title === 'Default Title' ? '' : ' - ' + esc(v.title)) + '" loading="lazy" width="" height=""></a>' +
      '<div class="d-flex d-lg-none pl-4 flex-column text-left"><a href="' + url + '" class="h6 text-body">' + name + '</a>' + kind + '<div><span class="cart__item-total text-body">' + money + '</span></div><div class="qty-mobile">' + q + '</div>' + remove + '</div></div></td>' +
      '<td class="d-none d-lg-table-cell"><a href="' + url + '" class="h6 text-body">' + name + '</a>' + kind + remove + '</td>' +
      '<td class="cart__cell--quantity d-none d-lg-table-cell">' + q + '</td>' +
      '<td class="cart__cell--total d-none d-lg-table-cell"><span class="cart__item-total text-body">' + money + '</span></td></tr>';
  }
  var cart = null, noted = '';
  function show(c) {
    cart = c && c.lines.nodes.length ? c : null;
    full.hidden = !cart; empty.hidden = !!cart;
    if (!cart) return;
    body.innerHTML = cart.lines.nodes.map(row).join('');
    $('CartSubtotal').textContent = S.fmt(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode);
    if (note.value === noted) note.value = noted = cart.note || '';   // what was typed and not saved yet stays
    offer();
  }

  // ---------- DispoVision Cloud with the lens: a size, monthly or yearly, and the address of the account ----------
  var cloud = $('dv-cloud'), on = $('dv-cloud-on'), more = $('dv-cloud-more'), size = $('dv-cloud-size'), every = $('dv-cloud-every'), mail = $('dv-cloud-mail'), oops = $('dv-cloud-err'), plans = null;
  var chosen = function () { return plans.filter(function (p) { return p.size === size.value && p.every === every.value; })[0]; };
  function offer() { cloud.hidden = !plans || !cart || cart.lines.nodes.some(ofCloud); more.hidden = !on.checked; }
  function prices() {   // the sizes with what each costs, and what is agreed to
    var was = size.value, word = every.value === 'Yearly' ? 'year' : 'month', these = plans.filter(function (p) { return p.every === every.value; });
    size.innerHTML = these.map(function (p) { return '<option value="' + esc(p.size) + '">' + esc(p.size) + ', ' + esc(p.price) + ' a ' + word + '</option>'; }).join('');
    if (these.some(function (p) { return p.size === was; })) size.value = was;
    $('dv-cloud-terms').textContent = 'Starts today. Renews every ' + word + ' for ' + chosen().price + ' until you cancel. Cancel anytime in DispoVision Cloud in the app.';
  }
  // The same rule as the cloud's server has: one plain address.
  var address = function () { var e = mail.value.trim().toLowerCase(); return e.length <= 254 && /^[^\s@<>,;:"()[\]\\]{1,64}@[a-z0-9\u0080-\uffff](?:[a-z0-9.\-\u0080-\uffff]*[a-z0-9\u0080-\uffff])?\.[a-z0-9\-\u0080-\uffff]{2,}$/.test(e) && e.indexOf('..') < 0 ? e : null; };
  function wrong(words) { oops.textContent = words || ''; oops.hidden = !words; mail.setAttribute('aria-invalid', words ? 'true' : 'false'); }
  function addPlan() {   // null: the address isn't one
    var e = address(); if (!e) { wrong(mail.value.trim() ? 'Check the email address.' : 'Enter your email address.'); mail.focus(); return null; }
    wrong(); return S.cart.plan(chosen(), e).then(function (c) { on.checked = false; return c; });
  }
  on.addEventListener('change', offer);
  size.addEventListener('change', prices); every.addEventListener('change', prices);
  mail.addEventListener('input', function () { wrong(); });
  mail.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('dv-cloud-add').click(); } });   // not Check Out
  $('dv-cloud-add').addEventListener('click', function () { if (!cart || working) return; var job = addPlan(); if (job) run(function () { return job; }).then(function () {
    var row = body.lastElementChild; if (cloud.hidden && row) row.scrollIntoView({ block: 'center' });   // the page got shorter: its row comes into sight
  }); });
  S.plans().then(function (all) { if (!all) return; plans = all; $('dv-cloud-from').textContent = 'From ' + all[0].price + ' a month'; prices(); offer(); }).catch(function () {});
  var working = false;
  function run(job) {
    if (working) return Promise.resolve(); working = true; err.hidden = true; full.style.opacity = '.6';
    return job().then(fair).then(show, function () { err.hidden = false; }).then(function () { working = false; full.style.opacity = ''; });
  }
  var lineOf = function (el) { var r = el.closest('tr[data-line]'); return r && cart.lines.nodes.filter(function (l) { return l.id === r.getAttribute('data-line'); })[0]; };
  full.addEventListener('click', function (e) {
    var b = e.target.closest('.js-qty__adjust, [data-remove]'); if (!b || !cart) return;
    e.preventDefault(); var l = lineOf(b); if (!l) return;
    if (b.hasAttribute('data-remove')) return run(function () { return S.cart.remove(l.id); });
    run(function () { return S.cart.setQty(l.id, l.quantity + (b.classList.contains('js-qty__adjust--minus') ? -1 : 1)); });
  });
  full.addEventListener('change', function (e) {
    if (!e.target.classList.contains('js-qty__input') || !cart) return;
    var l = lineOf(e.target), n = parseInt(e.target.value, 10); if (!l) return;
    if (isNaN(n) || n < 0) { e.target.value = l.quantity; return; }
    run(function () { return S.cart.setQty(l.id, Math.min(n, 99)); });
  });
  $('dv-cart-form').addEventListener('submit', function (e) {
    e.preventDefault(); if (!cart || working) return;
    var job = null; if (!cloud.hidden && on.checked && !(job = addPlan())) return;   // the plan was chosen and not added yet: it comes along
    err.hidden = true;
    var go = function () { location.href = cart.checkoutUrl; }, b = this.querySelector('[name="checkout"]');
    b.classList.add('is-loading'); working = true;
    var out = function () { if ((note.value || '') === (cart.note || '')) return go(); S.cart.note(note.value).then(go, go); };   // the note is saved on the way out
    if (!job) return out();
    job.then(function (c) { show(c); out(); }, function () { working = false; b.classList.remove('is-loading'); err.hidden = false; });
  });
  window.addEventListener('pageshow', function () { working = false; var b = document.querySelector('[name="checkout"].is-loading'); if (b) b.classList.remove('is-loading'); });
  // THE STORE DIDN'T ANSWER: "No products in the cart." stood here with a lens in the cart. It is asked again by itself until it does, and that is said.
  var words = empty.querySelector('.cart--empty-message'), none = words.textContent, tries = 0;
  (function load() {
    S.cart.get().then(fair).then(function (c) { words.textContent = none; empty.classList.remove('is-lost'); show(c); }, function () {
      if (++tries > 1) { words.textContent = "Your cart couldn't be loaded. Trying again."; empty.classList.add('is-lost'); empty.hidden = false; }
      setTimeout(load, tries < 2 ? 800 : 5000);
    });
  })();
})();
