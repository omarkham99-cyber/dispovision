/* dispovision.com home: the two animations made from the 3D renders (frame pictures drawn on a canvas), the highlights row,
   and the two color pickers. Nothing here is needed to read the page or to buy: with scripts off, every picture and link is still there. */
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var load = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(function () { ok(i); }, function () { ok(i); }); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  // ---------- the bar's jump links ----------
  // The theme scrolls the body and has its own handler for "#" links, which lands in the wrong place on this page; these go straight to their section.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.dvh a[href^="#"]'), t = a && document.querySelector(a.getAttribute('href')); if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var how = still ? 'auto' : 'smooth';
    if (t.id === 'top') { document.body.scrollTo({ top: 0, behavior: how }); window.scrollTo({ top: 0, behavior: how }); } else t.scrollIntoView({ behavior: how, block: 'start' });
  }, true);

  // ---------- a frame sequence on a canvas ----------
  function Seq(cv) {
    var x = cv.getContext('2d'), n = +cv.getAttribute('data-n'), dir = cv.getAttribute('data-dir'), frames = [], self = this;
    this.n = n; this.ready = false;
    this.draw = function (img) { if (!img) return; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height); cv.classList.add('is-on'); };
    this.frame = function (i) { var f = frames[Math.max(0, Math.min(n - 1, i))]; if (f) self.draw(f); return !!f; };
    this.still = function (attr) { return load(cv.getAttribute(attr)).then(function (img) { self.draw(img); return img; }); };
    this.fetch = function () {
      if (self.loading) return self.loading;
      var all = []; for (var i = 0; i < n; i++) all.push(load(dir + '/' + pad(i) + '.webp'));
      return (self.loading = Promise.all(all).then(function (list) { frames = list; self.ready = list.every(Boolean); return self.ready; }));
    };
    this.drop = function () { frames = []; self.ready = false; };
  }

  // ---------- hero: the lens turns to face the camera, once ----------
  var heroCv = $('#dvh-hero-seq');
  if (heroCv) {
    var hero = new Seq(heroCv);
    if (still) hero.still('data-rest');
    else {
      var rest = load(heroCv.getAttribute('data-rest')), gaveUp = false;
      var wait = setTimeout(function () { gaveUp = true; rest.then(hero.draw); }, 4000);   // a slow line: show the lens instead of nothing
      hero.fetch().then(function (ok) {
        clearTimeout(wait);
        if (!ok || gaveUp || heroCv.getBoundingClientRect().bottom < 0) return rest.then(hero.draw);
        var t0 = null;
        (function tick(now) {
          if (t0 === null) t0 = now;
          var i = Math.floor((now - t0) / 1000 * 30);
          if (i < hero.n - 1) { hero.frame(i); requestAnimationFrame(tick); }
          else rest.then(function (img) { if (img) hero.draw(img); else hero.frame(hero.n - 1); hero.drop(); });
        })(performance.now());
      });
    }
  }

  // ---------- inside: the lens comes apart as the page scrolls ----------
  var inCv = $('#dvh-in-seq'), inSec = $('.dvh-in');
  if (inCv && inSec) {
    var parts = new Seq(inCv), first = null, last = null, shown = -1;
    if (still) { parts.still('data-rest'); inSec.classList.add('is-apart'); }
    else {
      load(inCv.getAttribute('data-first')).then(function (img) { first = img; if (shown < 0) paint(); });
      load(inCv.getAttribute('data-rest')).then(function (img) { last = img; shown = -1; paint(); });
      var pin = $('.dvh-in__pin', inSec);
      var where = function () { var r = inSec.getBoundingClientRect(), room = r.height - pin.offsetHeight, top = parseFloat(getComputedStyle(pin).top) || 0; return room > 0 ? Math.max(0, Math.min(1, (top - r.top) / room)) : 0; };
      var paint = function () {
        var p = where(), k = Math.min(1, p / .86), i = Math.round(k * (parts.n - 1));   // the last stretch of the scroll holds the open view
        inSec.classList.toggle('is-apart', k > .93);
        if (i === shown) return;
        if (i === 0 && first) parts.draw(first); else if (i === parts.n - 1 && last) parts.draw(last); else if (!parts.frame(i)) { if (first && shown < 0) parts.draw(first); return; }
        shown = i;
      };
      var due = false, tick = function () { if (due) return; due = true; requestAnimationFrame(function () { due = false; paint(); }); };
      document.addEventListener('scroll', tick, { passive: true, capture: true }); window.addEventListener('resize', tick);   // the theme scrolls the body, so the scroll is caught on its way down
      new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); parts.fetch().then(function () { shown = -1; paint(); }); } }, { rootMargin: '150% 0px' }).observe(inSec);
      paint();
    }
  }

  // ---------- highlights: one card at a time, moving on by itself until someone takes over ----------
  var car = $('#dvh-car');
  if (car) {
    var track = $('.dvh-car__track', car), cards = $$('.dvh-card', car), dots = $('.dvh-car__dots', car), play = $('.dvh-car__play', car), at = 0, playing = !still, seen = false, timer = null;
    var go = function (i, smooth) { var c = cards[i]; track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2, behavior: smooth && !still ? 'smooth' : 'auto' }); };
    cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', (i + 1) + ' of ' + cards.length); b.setAttribute('aria-selected', i ? 'false' : 'true');
      b.addEventListener('click', function () { stop(); go(i, true); }); dots.appendChild(b);
    });
    var mark = function (i) { at = i; $$('button', dots).forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); }); };
    var settle = null;
    track.addEventListener('scroll', function () {
      clearTimeout(settle); settle = setTimeout(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, best = 0, d = Infinity;
        cards.forEach(function (c, i) { var m = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (m < d) { d = m; best = i; } });
        mark(best);
      }, 60);
    }, { passive: true });
    var run = function () { clearInterval(timer); timer = null; if (playing && seen) timer = setInterval(function () { go((at + 1) % cards.length, true); }, 4500); };
    var stop = function () { playing = false; play.classList.add('is-paused'); play.setAttribute('aria-label', 'Play'); run(); };
    play.addEventListener('click', function () { if (playing) return stop(); playing = true; play.classList.remove('is-paused'); play.setAttribute('aria-label', 'Pause'); run(); });
    ['pointerdown', 'wheel', 'keydown'].forEach(function (ev) { track.addEventListener(ev, function () { if (playing) stop(); }, { passive: true }); });
    if (still) { play.hidden = true; }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }, { threshold: .5 }).observe(track);
  }

  // ---------- color pickers: the picture changes at once (every picture is fetched ahead, as the section comes near) ----------
  $$('.dvh-stage').forEach(function (stage) {
    var img = $('.dvh-stage__img', stage), label = $('.dvh-stage__label', stage), links = $$('a', stage), buttons = $$('.dvh-sw button', stage), kept = {};
    var w = Math.min(+stage.getAttribute('data-w'), window.innerWidth < 700 ? 900 : 1400), src = function (b) { return b.getAttribute('data-img') + '&width=' + w; };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        img.removeAttribute('srcset'); img.src = src(b); img.classList.toggle('is-dim', b.hasAttribute('data-dim')); img.alt = b.getAttribute('data-alt') || img.alt; label.textContent = b.getAttribute('aria-label');
        var h = b.getAttribute('data-href'); if (h) links.forEach(function (a) { a.setAttribute('href', h); });
      });
    });
    new IntersectionObserver(function (e, io) {
      if (!e[0].isIntersecting) return; io.disconnect();
      buttons.reduce(function (p, b) { return p.then(function () { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = src(b); kept[src(b)] = i; }); }); }, Promise.resolve());
    }, { rootMargin: '100% 0px' }).observe(stage);
  });
})();
