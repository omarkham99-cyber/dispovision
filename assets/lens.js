/* dispovision.com lens page: color, mount, the caps add-on, and Pre-order. The cart and checkout belong to the Color Precision store. */
(function () {
  var D = window.DV, S = window.DVsite, $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  var colorNames = D.colors.map(function (c) { return c.name; });
  var st = { color: colorNames.indexOf(q.get('color')) >= 0 ? q.get('color') : colorNames[0], mount: D.mounts.indexOf(q.get('mount')) >= 0 ? q.get('mount') : '', caps: false, capColor: D.capColors[0].name, byHand: false, qty: 1, live: null };
  if (q.get('variant')) { var qv = D.lens.filter(function (v) { return v.id === q.get('variant'); })[0]; if (qv) st.color = qv.c; }
  var lensV = function (c, m) { return D.lens.filter(function (v) { return v.c === c && v.m === m; })[0]; };
  var capV = function (m, c) { return D.caps.filter(function (v) { return v.m === m && v.c === c; })[0]; };
  var shownMount = function () { return st.mount || D.mounts[0]; };   // before a mount is picked the photo shows the first one, as the store does

  // ---- controls ----
  D.colors.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.title = c.name; b.setAttribute('aria-label', c.name); b.dataset.c = c.name;
    if (c.kind === 'classic' || c.slit) b.style.setProperty('--bg', c.hex); else { b.style.setProperty('--bg', '#f3f3f1'); b.style.setProperty('--iris', c.hex); b.appendChild(document.createElement('i')); }
    if (c.slit) b.appendChild(document.createElement('b'));
    b.addEventListener('click', function () { st.color = c.name; auto(); paint(); });
    $(c.kind).appendChild(b);
  });
  D.mounts.forEach(function (m) { var o = document.createElement('option'); o.value = o.textContent = m; $('mount').appendChild(o); });
  $('mount').value = st.mount;
  $('mount').addEventListener('change', function () { st.mount = this.value; mountErr(false); paint(); });
  $('cap-row').style.setProperty('--n', D.capColors.length);
  D.capColors.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'capc__dot'; b.title = c.name; b.setAttribute('aria-label', c.name); b.dataset.c = c.name; b.style.setProperty('--c', c.hex);
    b.addEventListener('click', function () { st.capColor = c.name; st.byHand = true; paint(); });
    $('cap-row').appendChild(b);
  });
  // ticking the box starts the cap color on the one nearest the lens color; it follows the lens color until a cap color is clicked
  function auto() { if (!st.caps || st.byHand) return; var n = D.NEAR[st.color] || (st.color.indexOf('Eyeball') === 0 ? 'White' : ''); if (n && D.capColors.some(function (c) { return c.name === n; })) st.capColor = n; }
  $('cap').addEventListener('change', function () { st.caps = this.checked; auto(); paint(); });
  $('less').addEventListener('click', function () { st.qty = Math.max(1, st.qty - 1); $('qty').textContent = st.qty; });
  $('more').addEventListener('click', function () { st.qty = Math.min(20, st.qty + 1); $('qty').textContent = st.qty; });
  function mountErr(on) { $('mount-err').hidden = !on; $('mount-wrap').classList.toggle('sel--err', on); }

  // ---- photo: a picture is decoded before it is shown, so a change never flashes; lens and caps change together ----
  var cache = {}, want = 0;
  function ready(src) { if (!cache[src]) cache[src] = new Promise(function (res) { var im = new Image(); im.src = src; var done = function () { res(src); }; if (im.decode) im.decode().then(done, done); else { im.onload = im.onerror = done; } setTimeout(done, 4000); }); return cache[src]; }
  var W = function () { return $('ph').clientWidth * (window.devicePixelRatio || 1) > 900 ? 1600 : 1000; };
  function photo() {
    var n = ++want, m = shownMount(), lv = lensV(st.color, m), jobs = [ready(S.img(lv.img, W()))], lay = D.LAY[m], cv = st.caps && lay ? capV(m, st.capColor) : null;
    if (cv) jobs.push(ready(S.img(cv.img, W() > 1000 ? 1350 : 900)));
    Promise.all(jobs).then(function (src) {
      if (n !== want) return;
      var ph = $('ph'), L = $('ph-lens'), C = $('ph-caps'), pct = function (x) { return (x * 100).toFixed(2) + '%'; };
      L.src = src[0]; L.alt = 'DispoVision ' + st.color + ', ' + m;
      if (cv) { ph.style.setProperty('--ls', lay[0]); ph.style.setProperty('--lx', pct(lay[1])); ph.style.setProperty('--ly', pct(lay[2])); ph.style.setProperty('--cw', lay[3]); ph.style.setProperty('--cx', pct(lay[4])); ph.style.setProperty('--cy', pct(lay[5])); C.src = src[1]; C.alt = 'Front and rear caps, ' + st.capColor; }
      ph.classList.toggle('ph--caps', !!cv);
    });
  }
  // the nine cap colors of the mount in view load ahead once the box is ticked, and the next lens colors too
  function warm() { if (st.caps) D.capColors.forEach(function (c) { var v = capV(shownMount(), c.name); if (v) ready(S.img(v.img, W() > 1000 ? 1350 : 900)); }); }

  // ---- prices and the button ----
  function price(kind, v) { var p = st.live && st.live[kind][v.id]; return p || { ok: true, amount: D[kind + 'Price'].amount, currency: D[kind + 'Price'].currency }; }
  function paint() {
    $('color-name').textContent = st.color; $('cap-name').textContent = st.capColor; $('capc').hidden = !st.caps;
    document.querySelectorAll('.sw').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.c === st.color ? 'true' : 'false'); });
    document.querySelectorAll('.capc__dot').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.c === st.capColor ? 'true' : 'false'); });
    var lv = lensV(st.color, shownMount()), lp = price('lens', lv), cp = price('caps', capV(shownMount(), st.capColor));
    $('amt').textContent = S.money(lp); $('cap-price').textContent = S.money(cp);
    var out = st.mount && (!lp.ok || (st.caps && !cp.ok)), b = $('buy');
    b.disabled = !!out || b.dataset.busy === '1'; b.textContent = out ? 'Sold out' : 'Pre-order';
    photo(); warm();
  }
  $('buy').addEventListener('click', function () {
    if (!st.mount) { mountErr(true); $('mount').focus(); return; }
    var b = this, lines = [{ id: lensV(st.color, st.mount).id, n: st.qty }];
    if (st.caps) lines.push({ id: capV(st.mount, st.capColor).id, n: st.qty });
    // if the store's cart cannot be made here, its plain cart link does the same job
    var link = D.store + '/cart/' + lines.map(function (l) { return l.id + ':' + l.n; }).join(',');
    b.dataset.busy = '1'; b.disabled = true; $('buy-err').hidden = true;
    var input = { lines: lines.map(function (l) { return { merchandiseId: 'gid://shopify/ProductVariant/' + l.id, quantity: l.n }; }) };
    if (st.live) input.buyerIdentity = { countryCode: st.live.country };
    S.ask('mutation($i: CartInput!) { cartCreate(input: $i) { cart { checkoutUrl } userErrors { message } } }', { i: input })
      .then(function (d) { var c = d.cartCreate.cart; location.href = c && c.checkoutUrl ? c.checkoutUrl : link; })
      .catch(function () { location.href = link; });
  });
  // coming back with the Back button: the button works again
  window.addEventListener('pageshow', function () { var b = $('buy'); b.dataset.busy = ''; paint(); });

  $('ships').textContent = D.ships;
  D.boxes.forEach(function (x) { var d = document.createElement('div'); d.className = 'box'; d.innerHTML = '<div class="box__icon">' + x.icon + '</div><h2 class="box__h"></h2><div class="box__b"></div>'; d.querySelector('.box__h').textContent = x.title; d.querySelector('.box__b').innerHTML = x.body; $('boxes').appendChild(d); });
  paint();
  S.live().then(function (L) { st.live = L; paint(); });
})();
