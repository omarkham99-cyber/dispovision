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

  // ---------- the bar slides away on the way down the page and comes back on the way up ("Nav bar should hide on scroll down") ----------
  var bar = $('.dvh-ln');
  if (bar) {
    var lastY = 0, lid = null, box = bar.closest('.dvh-bar') || bar;
    // iPhone and iPad: the page's color behind the clock while the bar shows (.dvh-lid in home.css says why)
    if (window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none')) { lid = document.createElement('span'); lid.className = 'dvh-lid'; box.parentNode.insertBefore(lid, box); }
    var away = function (on) { bar.classList.toggle('is-away', on); if (lid) lid.classList.toggle('is-away', on); };
    var onBar = function () {
      var y = Math.max(document.body.scrollTop, window.scrollY || 0), d = y - lastY;
      if (document.documentElement.classList.contains('dvh-held')) { lastY = y; return; }   // the phone is playing: home.js holds the page
      // iPhone and iPad: at the end of the page the bar has left with the page above the footer, so the color behind the clock stays away too, or it would cut the footer's logo in a line
      if (lid && box.parentNode.getBoundingClientRect().bottom < bar.offsetHeight) { away(true); lastY = y; return; }
      if (y < 80) away(false); else if (d > 6) away(true); else if (d < -6) away(false); else return;
      lastY = y;
    };
    document.addEventListener('scroll', onBar, { passive: true, capture: true });   // the theme scrolls the body
    bar.addEventListener('focusin', function () { away(false); });
  }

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
