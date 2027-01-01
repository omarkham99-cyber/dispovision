/* dispovision.com: the bar at the top of every page (src/bar.html). */
(function () {
  var $ = function (s) { return document.querySelector(s); };

  // ---------- the Color Precision logo under the DispoVision logo ----------
  // It drops down on hover (home.css). A finger cannot hover: the first tap on the DispoVision logo drops it down, the next tap goes to the top
  // of the home page, and a tap anywhere else puts it away. This file loads before home.js, so this listener is added before the home page's jump links' one, which stops the click.
  var logos = $('.dvh-ln__logos'), touch = false;
  if (logos) {
    document.addEventListener('pointerdown', function (e) { touch = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
    document.addEventListener('click', function (e) {
      var onDv = e.target.closest && e.target.closest('.dvh-ln__logo');
      if (onDv && touch && !logos.classList.contains('is-open')) { e.preventDefault(); e.stopImmediatePropagation(); logos.classList.add('is-open'); }
      else if (!(e.target.closest && e.target.closest('.dvh-ln__cp'))) logos.classList.remove('is-open');
    }, true);
  }

  // ---------- the bar is fixed to the screen (home.css); on a computer that always shows scroll bars it stops where the page's own begins ----------
  var edge = function () { document.documentElement.style.setProperty('--sb', Math.max(0, window.innerWidth - document.body.clientWidth) + 'px'); };
  edge(); window.addEventListener('resize', edge); window.addEventListener('load', edge);

  // ---------- Safari on a Mac shows the page through its toolbar and tabs, as long as the bar is pinned only once the page has moved (home.css) ----------
  var ln = $('.dvh-ln'), pin = function () { ln.classList.toggle('is-pinned', window.scrollY > 0); };
  if (ln) { window.addEventListener('scroll', pin, { passive: true }); pin(); }

  // ---------- the footer waits until the page is nearly over ----------
  // It is pinned behind the whole page and uncovered at the end. During a fast scroll a browser can be a moment late painting the page, and the
  // footer showed through the gap in the middle of the page, so it is not drawn at all until the end is about a screen away.
  var foot = $('.shopify-section-group-footer-group');
  if (foot) {
    var onFoot = function () {
      var b = document.body, e = document.documentElement, left = Math.max(b.scrollHeight - b.clientHeight - b.scrollTop, e.scrollHeight - window.innerHeight - (window.scrollY || 0));
      foot.classList.toggle('is-waiting', left > foot.offsetHeight + window.innerHeight);
    };
    document.addEventListener('scroll', onFoot, { passive: true, capture: true }); window.addEventListener('resize', onFoot); window.addEventListener('load', onFoot); onFoot();
  }
})();
