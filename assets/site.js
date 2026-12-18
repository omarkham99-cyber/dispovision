/* dispovision.com: prices in the visitor's currency, from the Color Precision store's public storefront interface (no key). */
window.DVsite = (function () {
  var D = window.DV, job = null;
  // The store prices by country. The store itself is not on this page to tell us the visitor's country, so ask Cloudflare's
  // plain "where am I" text file; any trouble and the store's own default (US dollars) is shown.
  function country() {
    try { var c = sessionStorage.getItem('dv-country'); if (c) return Promise.resolve(c); } catch (e) {}
    return fetch('https://www.cloudflare.com/cdn-cgi/trace').then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/^loc=([A-Z]{2})$/m), c = m ? m[1] : 'US';
      try { sessionStorage.setItem('dv-country', c); } catch (e) {}
      return c;
    }).catch(function () { return 'US'; });
  }
  function ask(query, variables) {
    return fetch(D.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: query, variables: variables }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (j.errors || !j.data) throw new Error('store'); return j.data; });
  }
  var Q = 'query($c: CountryCode!) @inContext(country: $c) { lens: product(handle: "dispovision-lens") { variants(first: 250) { nodes { id availableForSale price { amount currencyCode } } } } caps: product(handle: "dispovision-cap-set") { variants(first: 250) { nodes { id availableForSale price { amount currencyCode } } } } }';
  function index(p) { var o = {}; p.variants.nodes.forEach(function (v) { o[v.id.split('/').pop()] = { ok: v.availableForSale, amount: v.price.amount, currency: v.price.currencyCode }; }); return o; }
  // resolves to { country, lens: {variant id: {ok, amount, currency}}, caps: {...} } or null when the store could not be reached
  function live() {
    if (!job) job = country().then(function (c) {
      return ask(Q, { c: c }).catch(function () { c = 'US'; return ask(Q, { c: c }); }).then(function (d) { return { country: c, lens: index(d.lens), caps: index(d.caps) }; });
    }).catch(function () { return null; });
    return job;
  }
  function money(p) {
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency }).format(+p.amount); } catch (e) { return p.amount + ' ' + p.currency; }
  }
  function img(url, w) { return url + (url.indexOf('?') < 0 ? '?' : '&') + 'width=' + w; }
  return { live: live, money: money, img: img, ask: ask };
})();
