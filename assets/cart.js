/* dispovision.com cart page. The page around it is the store's cart page (see build.mjs); the cart itself is kept by the
   store through its public Storefront API and found again by its id (assets/site.js). Check Out opens the store's checkout. */
(function () {
  var S = window.DVsite, D = window.DV, $ = function (id) { return document.getElementById(id); };
  var full = $('dv-cart-full'), empty = $('dv-cart-empty'), body = $('CartProducts'), note = $('CartSpecialInstructions'), err = $('dv-cart-err');
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var QTY = document.getElementById('QuantityTemplate');   // the theme's own − 1 + box
  function qtyBox(line, n) {
    var t = QTY ? QTY.innerHTML : '<div class="js-qty"><input type="text" value="{{ value }}" class="js-qty__input"><button type="button" class="js-qty__adjust js-qty__adjust--minus">−</button><button type="button" class="js-qty__adjust js-qty__adjust--plus">+</button></div>';
    return t.replace('{{ value }}', n).replace('{{ key }}', 'Updates_' + esc(line)).replace('{{ name }}', 'updates[]').replace('{{ line }}', esc(line));
  }
  function row(l) {
    var v = l.merchandise, id = v.id.split('/').pop(), money = S.fmt(l.cost.totalAmount.amount, l.cost.totalAmount.currencyCode);
    var url = v.product.handle === 'dispovision-lens' ? '/lens/?variant=' + id : D.store + '/products/' + v.product.handle + '?variant=' + id;
    var img = v.image ? v.image.url + (v.image.url.indexOf('?') < 0 ? '?' : '&') + 'width=240' : '';
    var name = esc(v.product.title), kind = v.title === 'Default Title' ? '' : '<p>' + esc(v.title) + '</p>', q = qtyBox(l.id, l.quantity);
    var remove = '<p><a class="small disabled-anchor" href="#" data-remove>Remove</a></p>';
    return '<tr class="cart__row responsive-table__row" data-line="' + esc(l.id) + '">' +
      '<td class="cart__cell--image"><div class="d-flex"><a href="' + url + '" class="cart__image "><img src="' + esc(img) + '" alt="' + name + ' - ' + esc(v.title) + '" loading="lazy" width="" height=""></a>' +
      '<div class="d-flex d-lg-none pl-4 flex-column text-left"><a href="' + url + '" class="h6 text-body">' + name + '</a>' + kind + '<div><span class="cart__item-total text-body">' + money + '</span></div><div class="qty-mobile">' + q + '</div>' + remove + '</div></div></td>' +
      '<td class="d-none d-lg-table-cell"><a href="' + url + '" class="h6 text-body">' + name + '</a>' + kind + remove + '</td>' +
      '<td class="cart__cell--quantity d-none d-lg-table-cell">' + q + '</td>' +
      '<td class="cart__cell--total d-none d-lg-table-cell"><span class="cart__item-total text-body">' + money + '</span></td></tr>';
  }
  var cart = null;
  function show(c) {
    cart = c && c.lines.nodes.length ? c : null;
    full.hidden = !cart; empty.hidden = !!cart;
    if (!cart) return;
    body.innerHTML = cart.lines.nodes.map(row).join('');
    $('CartSubtotal').textContent = S.fmt(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode);
    if (document.activeElement !== note) note.value = cart.note || '';
  }
  var working = false;
  function run(job) {
    if (working) return; working = true; err.hidden = true; full.style.opacity = '.6';
    job().then(show, function () { err.hidden = false; }).then(function () { working = false; full.style.opacity = ''; });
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
    var go = function () { location.href = cart.checkoutUrl; }, b = this.querySelector('[name="checkout"]');
    b.classList.add('is-loading'); working = true;
    if ((note.value || '') === (cart.note || '')) return go();
    S.cart.note(note.value).then(go, go);   // the note is saved on the way out
  });
  window.addEventListener('pageshow', function () { working = false; var b = document.querySelector('[name="checkout"].is-loading'); if (b) b.classList.remove('is-loading'); });
  S.cart.get().then(show, function () { show(null); });
})();
