/* dispovision.com home: the two animations made from the 3D renders (frame pictures drawn on a canvas) and the two color
   pickers. Nothing here is needed to read the page or to buy: with scripts off, every picture and link is still there. */
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var load = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(function () { ok(i); }, function () { ok(i); }); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  // ---------- never an old copy ----------
  // A tab left open, or a copy the browser kept, can show yesterday's page. This asks the server which version is live and loads it once if this one is older.
  var ver = ($('meta[name="dv-home-ver"]') || {}).content, asked = 0;
  var fresh = function () {
    if (!ver || !window.fetch || Date.now() - asked < 60000) return; asked = Date.now();
    fetch('/assets/home.ver?t=' + asked, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (live) {
      live = live.trim(); if (!/^[0-9a-f]{12}$/.test(live) || live === ver) return;
      try { if (sessionStorage.getItem('dv-home-tried') === live) return; sessionStorage.setItem('dv-home-tried', live); } catch (e) { return; }
      location.reload();
    }).catch(function () {});
  };
  fresh(); window.addEventListener('pageshow', function (e) { if (e.persisted) { asked = 0; fresh(); } }); document.addEventListener('visibilitychange', function () { if (!document.hidden) fresh(); });

  // ---------- the Color Precision logo under the DispoVision logo ----------
  // It drops down on hover (home.css). A finger cannot hover: the first tap on the DispoVision logo drops it down, the next tap goes to the top
  // of the page as before, and a tap anywhere else puts it away. This listener is added before the jump links' one, which stops the click.
  var logos = $('.dvh-ln__logos'), touch = false;
  if (logos) {
    document.addEventListener('pointerdown', function (e) { touch = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
    document.addEventListener('click', function (e) {
      var onDv = e.target.closest && e.target.closest('.dvh-ln__logo');
      if (onDv && touch && !logos.classList.contains('is-open')) { e.preventDefault(); e.stopImmediatePropagation(); logos.classList.add('is-open'); }
      else if (!(e.target.closest && e.target.closest('.dvh-ln__cp'))) logos.classList.remove('is-open');
    }, true);
  }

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
    var x = cv.getContext('2d'), n = +cv.getAttribute('data-n'), dir = cv.getAttribute('data-dir'), ext = cv.getAttribute('data-ext') || 'webp', frames = [], self = this;
    // Phones, and anyone who asked their browser to save data, get the lighter set: fewer and smaller pictures.
    var net = navigator.connection, light = cv.getAttribute('data-dir-s') && (window.innerWidth < 700 || (window.matchMedia('(pointer: coarse)').matches && window.innerHeight < 500) || (net && net.saveData));
    if (light) { dir = cv.getAttribute('data-dir-s'); n = +cv.getAttribute('data-n-s') || n; }
    // Big screens with fine pixels (tablets, Retina laptops) get the sharp set (data-dir-x): each picture is as large as it is shown there.
    else if (cv.getAttribute('data-dir-x') && (window.devicePixelRatio || 1) >= 1.5) dir = cv.getAttribute('data-dir-x');
    this.light = !!light;
    // The canvas holds as many pixels as the picture is shown at on a sharp screen (data-px; the lighter set has its own, data-px-s).
    var px = +cv.getAttribute(light ? 'data-px-s' : 'data-px'); if (px) cv.width = cv.height = px;
    this.n = n; this.ready = false;
    this.draw = function (img) { if (!img) return; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height); cv.classList.add('is-on'); };
    // While the pictures are still arriving, the nearest one that has arrived stands in.
    this.frame = function (i) { i = Math.max(0, Math.min(n - 1, i)); for (var d = 0, f; d < n; d++) { f = frames[i - d] || frames[i + d]; if (f) { self.draw(f); return true; } } return false; };
    this.still = function (attr) { return load(cv.getAttribute(attr)).then(function (img) { self.draw(img); return img; }); };
    this.fetch = function () {
      if (self.loading) return self.loading;
      // Every 16th picture first, then the ones between, so the movement plays from the start and gets finer as more arrive. A few at a time, and a picture that fails is asked for once more.
      var order = [], seen = {}, next = 0, done = 0, good = 0; frames = new Array(n);
      for (var step = 16; step >= 1; step >>= 1) for (var i = 0; i < n; i += step) if (!seen[i]) { seen[i] = 1; order.push(i); }
      var one = function (i, again) { return load(dir + '/' + pad(i) + '.' + ext).then(function (img) { if (!img && !again) return one(i, true); frames[i] = img; if (img) good++; }); };
      return (self.loading = new Promise(function (ok) {
        var run = function () {
          if (next >= order.length) return;
          one(order[next++]).then(function () { done++; if (self.onframe) self.onframe(); if (done === n) { self.ready = good === n; ok(self.ready); } else run(); });
        };
        for (var k = 0; k < 10; k++) run();
      }));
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
      var wait = setTimeout(function () { gaveUp = true; rest.then(hero.draw); }, 6500);   // a slow line: show the lens instead of nothing
      hero.fetch().then(function (ok) {
        clearTimeout(wait);
        if (!ok || gaveUp || heroCv.getBoundingClientRect().bottom < 0) return rest.then(hero.draw);
        var t0 = null, fps = +heroCv.getAttribute(hero.light ? 'data-fps-s' : 'data-fps') || 30;
        (function tick(now) {
          if (t0 === null) t0 = now;
          var i = Math.floor((now - t0) / 1000 * fps);
          if (i < hero.n - 1) { hero.frame(i); requestAnimationFrame(tick); }
          else rest.then(function (img) { if (img) hero.draw(img); else hero.frame(hero.n - 1); hero.drop(); });
        })(performance.now());
      });
    }
  }

  // ---------- inside: the lens starts in pieces and comes together as the page scrolls ("don't change the animation just extend and
  //            reverse it"). The frames are numbered whole lens first, so the scroll runs through them from the last to the first. ----------
  var inCv = $('#dvh-in-seq'), inSec = $('.dvh-in');
  if (inCv && inSec) {
    var parts = new Seq(inCv), first = null, last = null, shown = -1;
    if (still) { parts.still('data-rest'); inSec.classList.add('is-apart'); }
    else {
      load(inCv.getAttribute('data-first')).then(function (img) { first = img; if (shown <= 0) { shown = -1; show(Math.round(at < 0 ? 0 : at)); } });
      load(inCv.getAttribute('data-rest')).then(function (img) { last = img; if (shown === parts.n - 1) { shown = -1; show(parts.n - 1); } paint(); });
      var pin = $('.dvh-in__pin', inSec), art = $('.dvh-in__art', inSec), head = $('.dvh-in__head', inSec), geo = null;
      // As the lens comes together it grows to fill the screen and pushes the headline out at the top ("As this grows, the text should be pushed out").
      var grow = function (e) {
        if (!geo) {
          art.style.transform = head.style.transform = '';
          var H = pin.offsetHeight, ln = parseFloat(getComputedStyle(pin).top) || 0, A = art.offsetWidth, t0 = art.offsetTop;
          // grown size: 900 px was "a little too big" (12-20)
          geo = { s: Math.max(A, Math.min(pin.clientWidth * .96, (H + ln) * .85, 760)) / A, dy: (H - ln) / 2 - (t0 + A / 2), up: t0 + ln + 12 };
        }
        e = e * e * (3 - 2 * e);
        art.style.transform = 'translateY(' + (geo.dy * e).toFixed(1) + 'px) scale(' + (1 + (geo.s - 1) * e).toFixed(4) + ')';
        head.style.transform = 'translateY(' + (-geo.up * e).toFixed(1) + 'px)';
      };
      var where = function () { var r = inSec.getBoundingClientRect(), room = r.height - pin.offsetHeight, top = parseFloat(getComputedStyle(pin).top) || 0; return room > 0 ? Math.max(0, Math.min(1, (top - r.top) / room)) : 0; };
      // The picture glides to where the scroll is: a wheel that jumps a long way still plays every frame in between.
      var at = -1, goal = 0, running = false;
      var show = function (i) {
        if (i === shown) return;
        var j = parts.n - 1 - i;   // i counts along the scroll, j is the frame's number
        if (j === 0 && first) parts.draw(first); else if (j === parts.n - 1 && last) parts.draw(last); else if (!parts.frame(j)) { if (last && shown < 0) parts.draw(last); return; }
        shown = i;
      };
      var paint = function () {
        var k = Math.max(0, Math.min(1, (where() - .12) / .8));   // the first stretch of the scroll holds the open view, the last the whole lens
        inSec.classList.toggle('is-apart', k < .05 && !!last);   // the part names show with the open view, once its picture is there
        goal = k * (parts.n - 1);
        if (at < 0) { at = goal; show(Math.round(at)); grow(at / (parts.n - 1)); return; }
        if (running) return; running = true;
        requestAnimationFrame(function step() {
          var d = goal - at; at = Math.abs(d) < .4 ? goal : at + d * .22; show(Math.round(at)); grow(at / (parts.n - 1));
          if (at !== goal) requestAnimationFrame(step); else running = false;
        });
      };
      var tick = paint;
      document.addEventListener('scroll', tick, { passive: true, capture: true }); window.addEventListener('resize', function () { geo = null; tick(); if (at >= 0) grow(at / (parts.n - 1)); });   // the theme scrolls the body, so the scroll is caught on its way down
      parts.onframe = function () { if (!running) { shown = -1; show(Math.round(at < 0 ? 0 : at)); } };
      new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); parts.fetch().then(function () { shown = -1; show(Math.round(at < 0 ? 0 : at)); }); } }, { rootMargin: '150% 0px' }).observe(inSec);
      paint();
    }
  }

  // ---------- the bar slides away on the way down the page and comes back on the way up ("Nav bar should hide on scroll down") ----------
  var bar = $('.dvh-ln');
  if (bar) {
    var lastY = 0;
    var onBar = function () {
      var y = Math.max(document.body.scrollTop, window.scrollY || 0), d = y - lastY;
      if (y < 80) bar.classList.remove('is-away'); else if (d > 6) bar.classList.add('is-away'); else if (d < -6) bar.classList.remove('is-away'); else return;
      lastY = y;
    };
    document.addEventListener('scroll', onBar, { passive: true, capture: true });   // the theme scrolls the body
    bar.addEventListener('focusin', function () { bar.classList.remove('is-away'); });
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
