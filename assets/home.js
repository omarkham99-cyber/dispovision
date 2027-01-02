/* dispovision.com home: the two animations made from the 3D renders (frame pictures drawn on a canvas) and the two color
   pickers. Nothing here is needed to read the page or to buy: with scripts off, every picture and link is still there. */
(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var load = function (src, soon) { return new Promise(function (ok) { var i = new Image(); if (soon) i.fetchPriority = 'high'; i.onload = function () { (i.decode ? i.decode() : Promise.resolve()).then(function () { ok(i); }, function () { ok(i); }); }; i.onerror = function () { ok(null); }; i.src = src; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  // The window's size as the page is laid out in it. Never window.innerWidth and innerHeight on their own: while someone zooms in with two fingers, Safari gives those of the part that is
  // looked at (1204 x 886 became 573 x 421), the scenes fell back to plain sections, and the page stood somewhere else (Owen, 1-2: "then zoom in with the trackpad, the website loads the every photo page"). And no scene moves while someone is zoomed in: panning is not scrolling.
  var zoomed = function () { return window.visualViewport && window.visualViewport.scale > 1.01; };
  var winW = function () { return zoomed() ? document.documentElement.clientWidth : window.innerWidth; }, winH = function () { return zoomed() ? document.documentElement.clientHeight : window.innerHeight; };

  // ---------- never an old copy ----------
  // A tab left open, or a copy the browser kept, can show yesterday's page. This asks the server which version is live and loads it once if this one is older.
  var ver = ($('meta[name="dv-home-ver"]') || {}).content, asked = 0;
  var fresh = function () {
    if (!ver || !window.fetch || Date.now() - asked < 60000) return; asked = Date.now();
    fetch('/assets/home.ver?t=' + asked, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (live) {
      live = live.trim(); if (!/^[0-9a-f]{12}$/.test(live) || live === ver) return;
      try { if (sessionStorage.getItem('dv-home-tried') === live) return; sessionStorage.setItem('dv-home-tried', live); history.replaceState(Object.assign({}, history.state, { keep: true }, spot()), ''); } catch (e) { return; }   // (keep: the visitor stays where they are)
      location.reload();
    }).catch(function () {});
  };
  var spot = function () { return { y: Math.round(window.scrollY || document.body.scrollTop), at: soft && soft.at() }; };   // where the visitor is
  fresh(); window.addEventListener('pageshow', function (e) { if (e.persisted) { asked = 0; fresh(); } }); document.addEventListener('visibilitychange', function () { if (!document.hidden) fresh(); });

  // the style that lays a flat picture, w by t pixels, on four corners (left top, right top, right bottom, left bottom): a page on a display that is turned
  var lay = function (c, w, t) {
    var x1 = c[1][0] - c[2][0], x2 = c[3][0] - c[2][0], sx = c[0][0] - c[1][0] + c[2][0] - c[3][0], y1 = c[1][1] - c[2][1], y2 = c[3][1] - c[2][1], sy = c[0][1] - c[1][1] + c[2][1] - c[3][1], det = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / det, k = (x1 * sy - sx * y1) / det;
    return 'matrix3d(' + [(c[1][0] - c[0][0] + g * c[1][0]) / w, (c[1][1] - c[0][1] + g * c[1][1]) / w, 0, g / w, (c[3][0] - c[0][0] + k * c[3][0]) / t, (c[3][1] - c[0][1] + k * c[3][1]) / t, 0, k / t, 0, 0, 1, 0, c[0][0], c[0][1], 0, 1].map(function (v) { return v.toFixed(9); }).join(',') + ')';
  };

  // the room between the bar and a title, in pixels (home.css: --air)
  var air = function () { return parseFloat(getComputedStyle($('.dvh-ln'), '::after').height) || 0; };

  // ---------- the scenes of a part, one screen each ----------
  // DOWN: every movement plays to its end before the next scene can come, however hard the swipe (Owen, 1-2: "make all the transitions need to play before going to the next section, so you can't accidentally
  // scroll too fast and skip them"). UP: no movement at all, a plain page ("if you are scrolling up, can you kill the transitions? just make it a basic page scroll").
  // So everything that has been reached stands in the page as a finished screen, one under the other. Only the scene that is on has something left to play: under it lies some empty room, and it stays where it is
  // (sticky) while the page scrolls into that. The first bit of that scroll is the signal: the page is held, the movement plays by the clock, and the page is let go once it is over and the swipe has run out.
  // One swipe, one movement. What comes after is not in the page yet (.is-parked). A scene that has left at the bottom of the window starts anew. home.css: .dvh-sc.
  // A scene: { cell, pin, steps: [function (over)], enter: function (over, no), arm, first, last, seen, busy, load, size, plain, over }. steps: its own movements, one a swipe. enter: the movement that brings it in place of the one before (without it, it
  // simply comes up as the page scrolls). first, last: how it looks before and after all of them. seen: it has come on the screen (what plays by itself starts). busy: that is still playing. over: what comes after the scenes may come.
  var play = function (ms, draw, over) {   // draw(how many milliseconds have played), once per refresh. Returns what stops it
    var t = 0, then = performance.now(), off = false, end = function () { if (!off) { off = true; moving--; more(); } }; moving++;
    requestAnimationFrame(function step(now) {
      if (off) return; var d = Math.max(0, Math.min(50, now - then)); then = now; if (d > 12) d = Math.round(d * .06) / .06;   // whole refreshes: the browser's clock is a little uneven, and that would show a picture twice
      t = Math.min(ms, t + d); draw(t, now); if (t < ms) return requestAnimationFrame(step); end(); if (over) over();
    });
    return end;
  };
  // Pictures are unpacked, and handed to the graphics chip, while no movement plays, and three at a time: the 36 of the last lens came in just as the lens in pieces began to move, and Safari dropped its first frames for them.
  var moving = 0, packed = [], hands = 0;
  var unpack = function (f) { return new Promise(function (ok, no) { packed.push([f, ok, no]); more(); }); };
  var more = function () { while (!moving && hands < 3 && packed.length) (function (p) { hands++; p[0]().then(p[1], p[2]).then(function () { hands--; more(); }); })(packed.shift()); };
  var until = function (there, most, yes, no) { var from = performance.now(); (function look() { if (there()) return yes(); if (performance.now() - from > most) return (no || yes)(); setTimeout(look, 60); })(); };
  var stacks = [], touchy = window.matchMedia('(pointer: coarse)').matches, KEYS = { ' ': 1, PageDown: 1, PageUp: 1, ArrowDown: 1, ArrowUp: 1, Home: 1, End: 1 };
  // What a swipe is: from the first finger on the trackpad to the end of its momentum, one turn of a wheel, one touch, one key. A new one starts after a pause, the other way, or where the momentum had died down and grows again.
  var swipe = { last: -1e4, touch: 0, up: false, y: 0 };
  if (!still) (function () {
    var peak = 0, low = 0, from = 0, begin = function (up) { from = performance.now(); peak = low = 0; swipe.up = up; stacks.forEach(function (s) { s.mark(); }); }, tell = function (up) { stacks.forEach(function (s) { s.input(up); }); };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || !e.deltaY) return;   // (two fingers apart is zooming)
      var now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode ? 800 : 1), up = e.deltaY < 0;
      if (now - swipe.last > 150 || up !== swipe.up || (low < peak * .5 && d > low * 2 + 12 && now - from > 150)) begin(up);
      if (d > peak) peak = low = d; else low = Math.min(low, d);
      swipe.last = now; tell(up);
    }, { passive: true, capture: true });
    window.addEventListener('touchstart', function (e) { swipe.touch = e.touches.length; if (e.touches.length === 1) { swipe.y = e.touches[0].clientY; begin(false); } }, { passive: true, capture: true });
    window.addEventListener('touchmove', function (e) { var d = e.touches[0].clientY - swipe.y; if (Math.abs(d) > 12) tell(swipe.up = d > 0); }, { passive: true, capture: true });
    ['touchend', 'touchcancel'].forEach(function (t) { window.addEventListener(t, function (e) { swipe.touch = e.touches.length; swipe.last = performance.now(); }, { passive: true, capture: true }); });
    window.addEventListener('keydown', function (e) { if (!KEYS[e.key]) return; var up = e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'Home' || (e.key === ' ' && e.shiftKey); if (!e.repeat) begin(up); swipe.last = performance.now(); tell(up); }, true);
  })();
  // tail: the page goes on below these scenes (the lens part). Without it they are the end of the page, and the footer waits for the last one.
  function Stack(part, S, tail) {
    var cur = 0, n = 0, live = false, held = null, was = '', LN = 58, H = 0, ROOM = 0, fresh = '', rest = false, loose = -1, html = document.documentElement, self = this;
    var topOf = function (k) { return S[k].cell.getBoundingClientRect().top; }, stick = function (k) { return Math.min(LN, LN + H - S[k].pin.offsetHeight); };   // one higher than the screen stays with its end in view
    var moves = function (k) { return !!S[k] && !!S[k].enter && loose !== k; }, full = function () { return n >= S[cur].steps.length; }, open = function () { return full() && !!S[cur + 1] && !moves(cur + 1); };   // open: the next one is already in the page below
    var roomy = function (k) { return (k === cur ? n : 0) < S[k].steps.length || moves(k + 1); }, mid = function () { return roomy(cur) ? Math.round(ROOM * .45) : 0; }, key = function () { return cur + ' ' + n; };
    var dress = function () {
      var arms = [];
      S.forEach(function (s, k) {
        var on = k === cur || (k === cur + 1 && open()), room = on && roomy(k), as = k < cur || (on && !room) ? 'is-past' : on ? 'is-now' : moves(k) && (k === cur + 1 || (k === cur + 2 && S[k].along)) ? 'is-over' : 'is-parked';   // (without room it is not sticky: Safari on an iPhone cuts anything sticky off at the clock)
        if (s.as !== as) { s.cell.classList.remove(s.as || 'is-on', 'is-on'); s.cell.classList.add(as); s.as = as; s.armed = false; }
        if (as === 'is-over' && !s.armed) { s.armed = true; arms.push(s); }
        var h = room ? s.pin.offsetHeight + ROOM + 'px' : ''; if (s.cell.style.height !== h) s.cell.style.height = h; if (room) { h = stick(k) + 'px'; if (s.pin.style.top !== h) s.pin.style.top = h; } else if (s.pin.style.top) s.pin.style.top = '';
      });
      arms.forEach(function (s) { s.arm(); }); foot();
    };
    var foot = function () { if (!tail) html.classList.toggle('dvh-wait', live && !!part.offsetWidth && !(cur === S.length - 1 && S[cur].over())); };   // THE FOOTER NEVER COMES UP BEFORE THE MOVEMENT ABOVE IT IS OVER (Owen, 1-1)
    this.foot = foot;
    var to = function (y) { window.scrollTo({ top: y, behavior: 'instant' }); }, settle = function (y) { dress(); to(Math.round(window.scrollY + topOf(cur) - stick(cur) + y)); }, over = function () { return stick(cur) - LN; };   // the scene that is on, in its place, y into its room. over: with its top at the bar, if it is higher than the screen
    // While the page is held nothing scrolls. What a browser still pushes through (Safari, the end of a swipe) moves the page inside the room, where nothing shows it, and it is put back.
    // (A scroll bar that takes up width stays: the page would jump to the side.)
    var quiet = function (e) { if (e.type === 'wheel' ? !e.ctrlKey : KEYS[e.key]) { if (e.cancelable) e.preventDefault(); } };
    var freeze = function () {
      held = { y: 0, as: '' }; html.classList.add('dvh-held'); if (touchy || window.innerWidth === html.clientWidth) html.style.setProperty('overflow-y', 'hidden', 'important');
      ['wheel', 'keydown'].forEach(function (t) { window.addEventListener(t, quiet, { capture: true, passive: false }); }); settle(mid()); held.y = window.scrollY;
    };
    var free = function () {
      if (!held) return; settle(held.came ? over() : 0); held = null; html.classList.remove('dvh-held'); html.style.removeProperty('overflow-y');
      ['wheel', 'keydown'].forEach(function (t) { window.removeEventListener(t, quiet, { capture: true }); }); rest = true; look();
    };
    var wait = function () { var me = held; me.as = 'wait'; (function see() { if (held !== me || me.as !== 'wait') return; if (!swipe.touch && performance.now() - swipe.last > 130) free(); else requestAnimationFrame(see); })(); };   // until the swipe has run out
    var go = function () {
      var me = held, s = S[cur], k = cur; fresh = '';
      if (s.busy && s.busy()) { me.as = 'busy'; setTimeout(function () { if (held === me && me.as === 'busy') go(); }, 40); return; }   // what plays by itself comes to its end first
      me.as = 'play'; var over = function (f) { return function () { if (held !== me || cur !== k) return; f(); me.y = window.scrollY; wait(); }; };
      if (!full()) s.steps[n](over(function () { n++; }));
      else S[k + 1].enter(over(function () { cur++; n = 0; loose = -1; me.came = true; settle(over() || mid()); s.last(); S[cur].first(); see(cur); }), over(function () { loose = k + 1; S[k + 1].first(); }));   // (its pictures don't come: it is simply the next screen of the page)
    };
    var see = function (k) { if (S[k].here) return; S[k].here = true; if (S[k].seen) S[k].seen(); };
    var anew = function (k) { S[k].here = S[k].armed = false; S[k].first(); };
    var bring = function () { if (S[0].cell.getBoundingClientRect().top < winH() * 2.5) for (var k = 0; k <= Math.min(S.length - 1, cur + 3); k++) if (S[k].load) S[k].load(); };
    var look = function () {
      if (!live || !part.offsetWidth) return foot(); if (held) { if (Math.abs(window.scrollY - held.y) > 60) to(held.y); return; } if (zoomed()) return;
      var h = winH(), b;
      while (cur && topOf(cur) >= h - 3) { anew(cur); cur--; n = S[cur].steps.length; loose = -1; dress(); }   // gone at the bottom of the window: it starts anew
      if (!cur && S[0].here && topOf(0) >= h - 3) { n = 0; anew(0); dress(); }
      if (open() && topOf(cur + 1) <= LN + 1) { cur++; n = 0; loose = -1; dress(); }
      if (topOf(cur) < LN + H * .35) see(cur); if (open() && topOf(cur + 1) < LN + H * .35) see(cur + 1);
      bring(); b = stick(cur) - topOf(cur); rest = topOf(cur) <= LN + 3;
      if (roomy(cur) && b > 1) { if (b > ROOM + H) { S[cur].last(); n = S[cur].steps.length; b = ROOM; dress(); to(window.scrollY - b); } else { freeze(); if (fresh === key()) go(); else wait(); } }   // (far past it in one jump: it has played)
      foot();
    };
    this.mark = function () { fresh = live && (held ? held.as === 'wait' : rest) ? key() : ''; };   // a swipe that starts while the scene stands still is meant for it
    this.input = function (up) { if (!held || held.as === 'play') return; if (up) free(); else if (held.as === 'wait' && fresh && fresh === key()) go(); };
    // how many scenes away something is that has no place in the page yet (see `line`)
    this.away = function (e) { if (!live || !part.offsetWidth || !part.contains(e)) return -1; for (var k = 0; k < S.length; k++) if (S[k].cell.contains(e)) return S[k].as === 'is-parked' || S[k].as === 'is-over' ? k - cur - .6 + Math.max(0, topOf(cur) - winH()) / winH() : -1; return -1; };
    // straight to one scene (a link, a reload); all: with its own movements over
    this.show = function (e, all) {
      size(); if (!live) return false; for (var k = S.length - 1; k >= 0 && S[k].cell !== e; k--); if (k < 0) return false; if (held) free();
      S.forEach(function (s, i) { if (i < k || (i === k && all)) s.last(); else anew(i); }); cur = k; n = all ? S[k].steps.length : 0; loose = -1; fresh = ''; settle(over()); rest = true; if (all) S[k].here = true; look(); return true;
    };
    // from its first scene, with nothing played (the part has just been opened)
    this.reset = function () { if (held) free(); live = false; was = 'new'; rest = false; };
    this.at = function () { return live && part.offsetWidth ? { k: cur, all: n > 0 && full() } : null; }; this.scene = function (k) { return S[k] && S[k].cell; };
    var size = function () {
      if (!part.offsetWidth) return foot(); var can = winH() >= 480, now = part.offsetWidth + ' ' + S[0].pin.offsetHeight + ' ' + can + ' ' + S.map(function (s) { return s.cell.className.indexOf('is-plain') + 1; }); if (now === was) return; var anewAll = was === 'new'; was = now;   // (a phone on its side: plain sections)
      LN = parseFloat(getComputedStyle(part).getPropertyValue('--ln')) || 58; H = S[0].pin.offsetHeight; ROOM = Math.round(H * .9);
      if (!can) { if (held) free(); live = false; S.forEach(function (s) { s.cell.classList.remove(s.as || 'is-on', 'is-on'); s.as = s.cell.style.height = s.pin.style.top = ''; if (s.plain) s.plain(); }); return foot(); }
      var k = 0, go = false;
      if (!live) { if (!anewAll) S.forEach(function (s, i) { if (i && topOf(i) < LN + H / 2) k = i; }); go = topOf(k) < LN + H / 2 && topOf(k) > -H; live = true; cur = k; n = 0; S.forEach(function (s, i) { if (s.size) s.size(); if (i < k) s.last(); else anew(i); }); }
      else S.forEach(function (s) { if (s.size) s.size(); });
      if (held) { settle(held.came && over() || mid()); held.y = window.scrollY; } else if (rest || go) { dress(); settle(over()); } else dress();
    };
    this.size = function () { size(); look(); };
    document.addEventListener('scroll', look, { passive: true, capture: true }); window.addEventListener('resize', this.size);
    part.addEventListener('focusin', function (e) { if (live && self.away(e.target) >= 0) S.forEach(function (s) { if (s.cell.contains(e.target)) self.show(s.cell); }); });   // the Tab key has gone on into a scene that is not in the page yet
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { was = ''; self.size(); });
    stacks.push(this);
  }
  var soft = null, lens = null, shot = {};   // shot: the scenes, each written further down

  // ---------- the film lock: the app's own drawing of a roll going in plays on its iPhone's display, 15 drawings a second as in the app (it ran twice as fast, and Owen, 1-2: "why does the film lock animation play so fast?") ----------
  // blank: the display is black, as it is when the iPhone lands there. After a slow line's five seconds the finished picture simply stands there.
  var film = $('.dvh-lock__film'), lockArt = $('.dvh-lock__art'), roll = (function () {
    var run = null, want = null, stop = null, late = 0, done = false, MS = 6800; if (!film) return null;
    var flat = function () { var w = lockArt.offsetWidth, c = film.getAttribute('data-quad').split(',').map(function (v) { return v * w; }); if (w) film.style.transform = lay([[c[0], c[1]], [c[2], c[3]], [c[4], c[5]], [c[6], c[7]]], film.offsetWidth, film.offsetHeight); };   // the drawing lies on the display, which is turned
    if (window.ResizeObserver) new ResizeObserver(flat).observe(lockArt); flat();
    var end = function () { var f = want; done = true; want = null; clearTimeout(late); if (stop) stop(); stop = null; lockArt.classList.remove('is-turning'); if (run) run.drop(); run = null; if (f) f(); };
    var go = function () { if (!want || stop || !run || !run.ready) return; clearTimeout(late); var me = run; stop = play(MS, function (t) { me.frame(Math.round(t / MS * (me.n - 1))); }, end); };
    var load = function () { if (run || done) return; var me = run = new Seq(film); me.fetch().then(function (ok) { if (run !== me) return; if (ok) go(); else if (want) end(); }); };
    return {
      load: load, isOver: function () { return done; },
      blank: function () { done = false; want = null; clearTimeout(late); if (stop) stop(); stop = null; lockArt.classList.add('is-turning'); film.getContext('2d').clearRect(0, 0, film.width, film.height); },
      play: function (over) { if (done || want) return; want = over; load(); late = setTimeout(end, 5000); go(); },
      finish: function () { want = null; if (!done) end(); }
    };
  })();

  // ---------- one iPhone through four scenes: the app's moves to its place in the Cloud while the computer and the tablet fly out from behind it; it zooms in, and the live album's two phones fly out;
  // they fold back in behind it, and it turns and moves over to become the film lock's ----------
  // (Owen, 1-1: "Why are these two separate section? I told you the iPhone from the first should become one of the iPhones in the second"; 1-2: "the phone should transition again, not two phones at once".)
  // One iPhone (`hero`, in the live album's place) makes all three moves. At rest every scene shows its own, so they can stand in the page one under the other.
  var duo = $('.dvh-duo');
  if (duo && roll && !still) (function () {
    var cells = ['#cloud', '#live-album', '#film-lock'].map(function (s) { return $(s); }), A = $('.dvh-cloud', cells[0]), B = $('.dvh-live', cells[1]), C = $('.dvh-lock', cells[2]), wrap = [$('.dvh-wrap', A), $('.dvh-wrap', B)];
    var artA = $('.dvh-cloud__art', A), artB = $('.dvh-live__art', B), mac = $('.dvh-cloud__mac', A), tab = $('.dvh-cloud__pad', A), own = $('.dvh-cloud__phone', artA), side = $$('.dvh-live__side', artB);
    var app = $('.dvh-app'), stage = $('.dvh-app__pin', app), phone = $('.dvh-app__phone', app);
    // The iPhone of all of them: the app's page it comes with lies under the Cloud's page, which slides in over it as pages do in the app, and both lie under the
    // phone (its display is see-through). On the way to the Cloud it turns in toward the computer, on the way to the live album back to the front, and on the way to the film lock the other way:
    // Phone draws each turn and says where the corners of the display are; one still picture each stands at the first two ends.
    var hero = $('.dvh-duo__hero', artB), screen = $('.dvh-app__screen', hero), page = screen.lastElementChild, ends = $$('img.dvh-cloud__body', hero), seen = '';
    // `phone3`: its two turns, 0 in toward the computer, 1 toward the film lock's words; each ends like the still picture there (tools/devices.md)
    var body = $('.dvh-duo__turn', hero), slab = new Phone(body, function (v, k) { return { yaw: (k ? 27 : -27) * v, up: 12 * v, lean: 4.7 * v, roll: (k ? 8 : -8) * v, dist: 1 / (1 / 2.1 + (1 / 11 - 1 / 2.1) * v) }; }, [[0, 1, 2, 3], [0, 4, 5, 6]]);
    var fit = function (q, W) {   // lays the flat page on the display: the four corners, in a phone W wide
      return lay(q.map(function (c) { return [(c[0] * 2.5767 - .7883 - .02865) * W, (c[1] * 1.232 - .116 - .0098) * W / RATIO]; }), .9429 * W, .9779 * W / RATIO);
    };
    var face = function (v, k) {   // how far it is turned, 0 (front) to 1, and which way
      k = k || 0; var on = v > .0005, whole = v > .9995 && !k, key = v.toFixed(4) + ' ' + base + ' ' + k; if (key === seen) return; seen = key;
      if (on && !whole) slab.to(v, k);
      screen.style.transform = on ? fit(slab.corners(v, k), base) : ''; ends[0].style.opacity = on ? .001 : 1; ends[1].style.opacity = whole ? 1 : .001; body.style.opacity = on && !whole ? 1 : .001;   // what is not shown stays unpacked
    };
    var rest = function (w) { return [].filter.call(w.children, function (e) { return e !== artA && e !== artB; }); }, saysA = rest(wrap[0]), saysB = rest(wrap[1]), saysC = [].slice.call($('.dvh-lock__words', C).children), last = saysB[saysB.length - 1];
    // Milliseconds. To the Cloud: MOVE: the iPhone's way, OUT: when the computer and the tablet start, SPREAD: how long each takes. To the live album: ZOOM: the iPhone's way, WAIT: when the two fly out, FLY: how long they take.
    // To the film lock: FOLD: how long the two take back in, OFF: when the iPhone sets off, TURN: how long it takes. SIDE: the two phones' size next to the middle one's (the same; they were .88, and Owen, 1-1: "should be more similar size")
    var MOVE = 950, OUT = [240, 380], SPREAD = 850, IN = OUT[1] + SPREAD, ZOOM = 950, WAIT = 800, FLY = 800, END = WAIT + FLY, FOLD = 480, OFF = 300, TURN = 1100, LAND = OFF + TURN + 60, SIDE = 1, RATIO = .4781, geo = null, base = 0;
    var part = function (a, b, p) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }, soft = function (p) { return p * p * (3 - 2 * p); }, px = function (n) { return n.toFixed(2) + 'px'; };
    var glide = function (p) { return p < .5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2; }, spring = function (p) { return 1 + 2.1 * Math.pow(p - 1, 3) + 1.1 * Math.pow(p - 1, 2); };
    var box = function (e, top) { var x = 0, y = 0, w = e.offsetWidth, h = e.offsetHeight; for (var n = e; n && n !== top; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x: x + w / 2, y: y + h / 2, w: w, h: h }; };   // the middle and the size, as laid out: what moves it does not count
    var exact = function (e, top) { var r = e.getBoundingClientRect(), p = top.getBoundingClientRect(); return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, w: r.width, h: r.height }; };   // the same to a fraction of a pixel, for what nothing moves: where the iPhone lands it must not jump
    var bare = function (list) { list.forEach(function (e) { e.style.opacity = e.style.transform = e.style.visibility = ''; }); };
    var joined = function () { return !app.classList.contains('is-plain'); };
    // Where everything stands, in pixels from the corner of its own screen. All the screens lie at the same place under the bar while something moves.
    var size = function () {
      duo.classList.add('is-live'); artB.style.height = ''; artA.style.width = '1px'; var H = stage.offsetHeight; if (!joined()) H = $('.dvh-ed__pin').offsetHeight; artA.style.width = '';   // H: the screen under the bar
      var W = A.offsetWidth, shape = artA.offsetWidth / artA.offsetHeight, room = parseFloat(getComputedStyle(A, '::before').minHeight) || 0, high = Math.min(artA.offsetHeight, H - (wrap[0].offsetHeight - artA.offsetHeight) - 2 * room);   // room: free above the title, and as much under the button (home.css: --room)
      artA.style.width = px(Math.max(high, 150) * shape);
      // the middle phone: as high as the screen has room for. With no room for the button as well, that comes after it, and shows as the page goes on.
      var words = wrap[1].offsetHeight - artB.offsetHeight, foot = last.offsetHeight + parseFloat(getComputedStyle(artB).marginBottom), tall = H - words - 2 * room; if (tall < 320) tall = H - words + foot - room - 20;
      var c = Math.min(tall, 640) * RATIO, gap = Math.min(56, W * .035); if (c * (1 + 2 * SIDE) + 2 * gap > W - 24) c = Math.min(c, Math.max(W < 600 ? .355 * W : 0, (W - 24 - 2 * gap) / (1 + 2 * SIDE)));   // on a phone there is no room for three in a row: the two look out from behind the one in the middle
      c = Math.round(Math.max(c, 130)); var s = Math.round(c * SIDE);
      artB.style.height = px(c / RATIO); side.forEach(function (e) { e.style.width = px(s); e.style.marginLeft = px(-s / 2); e.style.top = px((c - s) / RATIO / 2); });
      var mid = exact(artB, B), at = exact(lockArt, C), on = phone.style; geo = { from: exact(own, A), at: { x: mid.x, y: mid.y, w: c }, to: { x: at.x, y: at.y, w: at.w / 2.5767 }, app: joined() ? { x: parseFloat(on.left) + parseFloat(on.height) * RATIO / 2, y: parseFloat(on.top) + parseFloat(on.height) / 2, w: parseFloat(on.height) * RATIO } : null, mac: box(mac, A), tab: box(tab, A), out: Math.min((c + s) / 2 + gap, (W - s) / 2 - 7), drop: Math.max(0, B.offsetHeight - H) };
      // The iPhone is laid out as large as it ever gets, and only ever made smaller from there: made larger, it would be blurred.
      var w = Math.ceil(Math.max(geo.at.w, geo.to.w, geo.app ? geo.app.w : 0)); if (w !== base) { base = w; seen = ''; hero.style.width = px(w); hero.style.marginLeft = px(-w / 2); hero.style.top = px((geo.at.w - w) / RATIO / 2); slab.size(w * 2.5767 * Math.min(3, window.devicePixelRatio || 1)); }
    };
    var put = function (x, y, w) { hero.style.transform = 'translate(' + px(x - geo.at.x) + ',' + px(y - geo.at.y) + ') scale(' + (w / base).toFixed(5) + ')'; };
    var say = function (list, p, from) { list.forEach(function (n) { n.style.opacity = p.toFixed(3); n.style.transform = p < 1 ? 'translateY(' + px(from * (1 - p)) + ')' : ''; }); };
    var fan = function (u) { var o = u ? spring(u) : 0; side.forEach(function (n, i) { n.style.transform = 'translateX(' + px((i ? 1 : -1) * geo.out * o) + ') scale(' + ((.8 + .2 * o) * (.62 + .38 * o)).toFixed(4) + ',' + (.8 + .2 * o).toFixed(4) + ')'; n.style.visibility = u ? '' : 'hidden'; }); };   // like the side panels of a three-part mirror, they unfold to the left and the right of the middle one

    // from the app to the Cloud
    var toCloud = function (a) {
      var e = glide(part(0, MOVE, a)), F = geo.from, G = geo.app, x = G.x + (F.x - G.x) * e, y = G.y + (F.y - G.y) * e, off = part(0, .3 * MOVE, a);
      put(x, y, G.w * Math.pow(F.w / G.w, e)); page.classList.toggle('is-on', a > .3 * MOVE); face(e);
      [[mac, geo.mac], [tab, geo.tab]].forEach(function (m, i) { var u = part(OUT[i], OUT[i] + SPREAD, a), o = spring(u), b = m[1], s = m[0].style; s.transform = 'translate(' + px((x - b.x) * (1 - o)) + ',' + px((y - b.y) * (1 - o)) + ') scale(' + (.3 + .7 * o).toFixed(4) + ')'; s.opacity = Math.max(.001, part(0, .16, u)).toFixed(3); });   // out from behind the iPhone
      if (a) { app.classList.add('is-handed'); stage.style.opacity = (1 - off).toFixed(3); stage.style.transform = 'translateY(' + px(-26 * off) + ')'; }   // what else is on the app's screen leaves; its own iPhone is this one from the first moment on
      say(saysA, soft(part(.5 * MOVE, 1.1 * MOVE, a)), 26); own.style.visibility = 'hidden'; say(saysB, 0, 26); fan(0);
    };
    // from the Cloud to the live album: the view closes in on the iPhone, and what stands around it moves out of the picture
    var toAlbum = function (t) {
      var z = glide(part(0, ZOOM, t)), F = geo.from, T = geo.at, w = F.w * Math.pow(T.w / F.w, z), x = F.x + (T.x - F.x) * z, y = F.y + (T.y - F.y) * z, big = w / F.w, gone = 1 - part(.06, .5, z), off = part(0, .3 * ZOOM, t), on;
      put(x, y, w); page.classList.add('is-on'); face(1 - z); if (t) own.style.visibility = 'hidden';
      [[mac, geo.mac, 1.12], [tab, geo.tab, 1.3]].forEach(function (m) { var b = m[1], f = big * (1 + (m[2] - 1) * z); m[0].style.transform = 'translate(' + px(x + (b.x - F.x) * f - b.x) + ',' + px(y + (b.y - F.y) * f - b.y) + ') scale(' + big.toFixed(4) + ')'; m[0].style.opacity = gone.toFixed(3); });
      saysA.forEach(function (n) { n.style.opacity = (1 - off).toFixed(3); n.style.transform = 'translateY(' + px(-26 * off) + ')'; });
      on = soft(part(.5 * ZOOM, 1.05 * ZOOM, t)); saysB.forEach(function (n) { say([n], n === last ? soft(part(WAIT + .45 * FLY, END, t)) : on, 26); }); fan(part(WAIT, END, t));
    };
    // from the live album to the film lock: the two fold back in behind it, and it turns toward the words and moves over, its display going black for the film
    var toLock = function (c) {
      var z = glide(part(OFF, OFF + TURN, c)), F = geo.at, T = geo.to, off = part(0, .3 * ZOOM, c);
      fan(1 - soft(part(0, FOLD, c))); put(F.x + (T.x - F.x) * z, F.y + (T.y + geo.drop - F.y) * z, F.w * Math.pow(T.w / F.w, z)); face(z, 1);
      screen.classList.toggle('is-dark', c > OFF); page.classList.toggle('is-on', c <= OFF);
      saysB.forEach(function (n) { n.style.opacity = (1 - off).toFixed(3); n.style.transform = 'translateY(' + px(-26 * off) + ')'; });
      lockArt.style.opacity = .001; saysC.forEach(function (n, i) { say([n], soft(part(OFF + (.5 + .08 * i) * TURN, OFF + (.9 + .08 * i) * TURN, c)), 26); });
    };
    // the scenes as they stand in the page
    var restA = function () { bare([mac, tab, own].concat(saysA)); }, restB = function () { bare(saysB); put(geo.at.x, geo.at.y, geo.at.w); screen.classList.remove('is-dark'); page.classList.add('is-on'); face(0); fan(1); }, restC = function () { bare([lockArt].concat(saysC)); };

    var pics = null, there = false, got = function () {   // every screen of a scene is here, unpacked: none flies out black
      if (pics) return; pics = $$('.dvh-duo img, .dvh-lock img'); pics.forEach(function (i) { i.fetchPriority = 'high'; i.loading = 'eager'; });
      Promise.all(pics.map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })).then(function () { there = true; });
    };
    var turn = function () { if (!slab.asked) { slab.asked = true; slab.fetch(); } };
    var all = function () { return there && slab.ready; };
    // (arm: it waits unseen over the scene before it, laid out the way its movement starts)
    var is = function (k, as) { return cells[k].classList.contains(as); }, arm = function () { if (!geo) return; if (is(0, 'is-over')) { if (geo.app) toCloud(0); } else if (is(1, 'is-over')) toAlbum(0); else if (is(2, 'is-over')) toLock(0); };
    shot.cloud = { cell: cells[0], pin: A, steps: [], load: function () { got(); turn(); }, size: function () { size(); if (is(1, 'is-now') || is(1, 'is-past')) restB(); arm(); },
      plain: function () { geo = null; seen = ''; screen.style.transform = ''; duo.classList.remove('is-live'); [artA, artB, hero, lockArt, stage, own, mac, tab].concat(wrap, side, saysA, saysB, saysC).forEach(function (e) { e.style.cssText = ''; }); app.classList.remove('is-handed'); roll.finish(); },
      enter: function (over, no) { if (!geo.app || slab.lost) return no(); until(all, 4000, function () { cells[0].classList.add('is-on'); cells[1].classList.add('is-on'); play(IN, toCloud, over); }, no); },
      arm: arm, first: function () { restA(); bare([stage]); app.classList.remove('is-handed'); cells[1].classList.remove('is-on'); }, last: restA };
    shot.album = { cell: cells[1], pin: B, steps: [], along: true,   // (along: it lies over the app's screen too, as the iPhone that moves is in it)
      enter: function (over, no) { if (slab.lost) return no(); until(all, 4000, function () { cells[1].classList.add('is-on'); play(END, toAlbum, over); }, no); }, arm: arm, first: function () { if (geo) restB(); }, last: function () { if (geo) restB(); } };
    shot.lock = { cell: cells[2], pin: C, steps: [], load: function () { roll.load(); }, over: roll.isOver, arm: arm,
      enter: function (over, no) { if (slab.lost) return no(); until(all, 4000, function () { cells[2].classList.add('is-on'); play(LAND, toLock, over); }, no); }, first: function () { roll.blank(); restC(); }, last: function () { restC(); roll.finish(); }, seen: function () { roll.play(function () { stacks.forEach(function (s) { s.foot(); }); }); } };
  })();

  // ---------- the bar's jump links ----------
  // The theme scrolls the body and has its own handler for "#" links, which lands in the wrong place on this page; these go straight to their section.
  // The two things to buy at the top (Lens, Software): the one picked is what the page goes on with below. The browser remembers it for this visit (history.state),
  // never in the address: with #lens there, a reload opened the page in the middle (Owen 12-31: "when I reload it why does it jump right to the 2nd section?").
  // A click on one of the two only picks it: it lights up, the part below becomes that one's, and the page stays where it is (Owen, asked on 12-31 what a click
  // should do: "Stay on page 1"; "should not scroll, auto to page 2" had been read as "go to page 2 by itself"). A reload starts at the top.
  // ON PHONES TOO: a tap never opens anything ("It should not change the page when you click it", Owen, 1-1). There the two are a page of their own (home.css),
  // and a swipe up brings the lit one in from the right; the browser's Back or the bar's logo slides it out again ("make it come in from the right on mobile").
  var root = $('.dvh'), picks = $$('.dvh-two__a'), html = document.documentElement, phone = window.matchMedia('(max-width: 699px) and (pointer: coarse)'), into = $('.dvh-two__go'), arrive = null;   // into: the way in for a screen reader, which cannot swipe
  var choose = function (name) {
    if (!picks.length) return;
    if (name !== root.getAttribute('data-on')) stacks.forEach(function (s) { s.reset(); });   // (each part starts from its first scene)
    root.setAttribute('data-on', name);
    picks.forEach(function (a) { var on = a.getAttribute('data-pick') === name; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (into) { into.setAttribute('href', '#' + name); into.textContent = 'Go to ' + name; }
    window.dispatchEvent(new Event('resize'));   // what was out of the page is measured again, now that it has a place in it
    if (turnHero) turnHero();   // the lens faces the visitor only while it is the one picked
  };
  var top = function (y) { [window, document.body].forEach(function (e) { e.scrollTo({ top: y || 0, behavior: 'instant' }); }); };   // on wide screens the theme scrolls the body
  var open = function (name) { stacks.forEach(function (s) { s.reset(); }); if (name) root.setAttribute('data-open', name); else root.removeAttribute('data-open'); choose(name || root.getAttribute('data-on')); if (name) document.getElementById(name).scrollIntoView({ behavior: 'instant', block: 'start' }); else top(); };
  // way: 'in' from the right, 'out' to the right (home.css). A browser without view transitions, or a visitor who wants less motion, gets the other page at once.
  var sliding = null, slide = function (way, name) {
    if (still || !document.startViewTransition || document.hidden) return open(name);
    html.setAttribute('data-slide', way);
    var t = document.startViewTransition(function () { open(name); }), done = function () { if (sliding === t) { sliding = null; html.removeAttribute('data-slide'); } };
    sliding = t; t.finished.then(done, done);
  };
  var bring = function (name) { var s = history.state || {}; try { history[s.open && s.dv === name ? 'replaceState' : 'pushState']({ dv: name, open: true, on: true }, ''); } catch (x) {} slide('in', name); };
  if (picks.length) {
    choose(root.getAttribute('data-on') || 'lens');
    // a link to one of the sections: there at once, and once more when everything has its size, unless the visitor has moved on. Or where the page was left. (Called at the end of this file, when the scenes are there.)
    arrive = function () {
      var go = window.DVopen || {}, to = go.to && document.getElementById(go.to), land = function () { if (!soft || !soft.show(to)) to.scrollIntoView({ behavior: 'instant', block: 'start' }); };
      if (to && !(phone.matches && to.classList.contains('dvh-part'))) {
        land(); var moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { moved = true; }, { passive: true, once: true }); });
        window.addEventListener('load', function () { if (!moved) land(); });
      } else if (go.y) { if (go.at && soft) soft.show(soft.scene(go.at.k), go.at.all); top(go.y); }
    };
    window.addEventListener('pagehide', function () { try { history.replaceState(Object.assign({}, history.state, spot()), ''); } catch (e) {} });
    window.addEventListener('popstate', function (e) {
      var s = e.state || {}, name = s.open && s.dv || '';
      if (name === (root.getAttribute('data-open') || '')) return;
      if (e.hasUAVisualTransition || !phone.matches) open(name); else slide(name ? 'in' : 'out', name);   // (a swipe from the screen's edge has moved the page already)
    });
    phone.addEventListener('change', function () { if (phone.matches && !root.hasAttribute('data-open') && (window.scrollY || document.body.scrollTop) > winH() / 2) root.setAttribute('data-open', root.getAttribute('data-on')); });   // a phone turned upright again while reading
    // what each part opens with is fetched once the page is there, so it does not come in empty (a part that is out of the page loads nothing by itself)
    // On a computer and a tablet that is the editor's window. It goes ahead of the lens's many pictures, or a slow line showed an empty window.
    // (out: its place in the line while its part is out of the page. The visitor is still at the two: first. Gone down into the lens's part: after what is there.)
    var ahead = function () {
      line.add({ cv: $('.dvh-ed__art'), out: function () { return window.scrollY < 4 ? 0 : 3; }, need: 1, put: function () {}, todo: $$(phone.matches ? '.dvh-short img, .dvh-ed__art picture.is-on img' : '.dvh-ed__art picture.is-on img'),
        get: function (i) { return new Promise(function (ok) { if (i.complete && i.naturalWidth) return ok(i); i.addEventListener('load', function () { ok(i); }); i.addEventListener('error', function () { ok(null); }); i.fetchPriority = 'high'; i.loading = 'eager'; }); } });
    };
    var then = function () { whenCalm(ahead); };   // (the first lens first)
    if (document.readyState === 'complete') setTimeout(then); else window.addEventListener('load', then);
    var two = $('.dvh-two'), from = null;   // a swipe up on the two: the lit one comes in from the right; nothing scrolls
    two.addEventListener('touchstart', function (e) { var d = document.scrollingElement; from = phone.matches && e.touches.length === 1 && !sliding && d.scrollHeight - d.clientHeight - d.scrollTop < 3 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    two.addEventListener('touchmove', function (e) {
      if (!from || e.touches.length !== 1) return;
      if (from.done) { if (e.cancelable) e.preventDefault(); return; }   // the rest of the same swipe does not scroll what came in
      var up = from.y - e.touches[0].clientY, side = Math.abs(from.x - e.touches[0].clientX);
      if (up < 0 && -up > 8) { from = null; return; }   // down: the browser's own (reload)
      if (up > side && e.cancelable) e.preventDefault();
      if (up > 36 && up > side) { from.done = true; bring(root.getAttribute('data-on')); }
    }, { passive: false });
  }
  document.addEventListener('click', function (e) {
    var p = e.target.closest && e.target.closest('.dvh a[data-pick]'), a = e.target.closest && e.target.closest('.dvh a[href^="#"]'), t = a && document.querySelector(a.getAttribute('href')); if (!t) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (a === into && phone.matches) return bring(root.getAttribute('data-on'));
    if (t.id === 'top' && phone.matches && root.hasAttribute('data-open')) {   // the bar's logo leads back to the two
      if ((history.state || {}).on) history.back(); else { try { history.replaceState({ dv: root.getAttribute('data-on') }, ''); } catch (x) {} slide('out', ''); }
      return;
    }
    if (p) { choose(p.getAttribute('data-pick')); try { history.replaceState(Object.assign({}, history.state, { dv: p.getAttribute('data-pick') }), ''); } catch (x) {} return; }
    var how = still ? 'auto' : 'smooth';
    if (t.id === 'top') { document.body.scrollTo({ top: 0, behavior: how }); window.scrollTo({ top: 0, behavior: how }); } else if (!soft || !soft.show(t)) t.scrollIntoView({ behavior: how, block: 'start' });
  }, true);

  // ---------- one line for all moving pictures: what is on the screen comes first ----------
  // Every movement asks here for its pictures. On a slow line they used to share it out among all of them, and the last lens stood behind 11 MB of pictures of a part long gone by
  // (Owen, 1-1: "it's been like 3 minutes now and the bottom lens still has not shown"). Now the nearest movement goes first, with the few pictures it can start with, and when the visitor
  // has moved on, pictures on their way to a part far off are called back.
  var line = (function () {
    var list = [], out = [], held = 0, wait = 0;
    var far = function (q) { if (!q.cv.offsetWidth) return q.out ? q.out() : 99; for (var k = 0, a; k < stacks.length; k++) if ((a = stacks[k].away(q.cv)) >= 0) return a; var r = q.cv.getBoundingClientRect(), H = winH(); if (r.top > H || r.bottom < 0) return .3 + (r.top > H ? r.top - H : -2 * r.bottom) / H;
      return Math.max(0, .3 - .6 * (Math.min(r.bottom, H) - Math.max(r.top, 0)) / Math.min(r.height, H)); };   // in screens; 0: at least half of it is on the screen. An edge of it (the caps above the last lens) doesn't count as much
    var next = function () { var best = null, b = 1e9; list.forEach(function (q) { if (!q.todo.length) return; var s = far(q) + (q.got < q.need ? 0 : .5 + q.got / q.all); if (s < b) { b = s; best = q; } }); return best; };
    var send = function (q, i) {
      var o = { q: q, i: i, stop: new AbortController() }; out.push(o);
      q.get(i, o.stop.signal, q.again[i]).then(function (img) {
        out.splice(out.indexOf(o), 1); if (list.indexOf(q) < 0) return pump();
        if (!img && o.back) q.todo.unshift(i); else if (!img && !q.again[i]) { q.again[i] = 1; q.todo.unshift(i); } else { q.got++; q.put(i, img); }
        pump();
      });
    };
    // What the nearest movement can start with comes alone, the rest three at a time: with more on a slow line, all of them came at the end and none early.
    var pump = function () {
      for (var q; !held && out.filter(function (o) { return !o.back; }).length < 3 && (q = next()); ) {
        var start = q.all - q.todo.length < q.need, d = far(q); if (out.some(function (o) { return o.q.got < o.q.need && far(o.q) <= d && !(start && o.q === q); })) return;
        send(q, q.todo.shift());
      }
    };
    var back = function (from) { out.forEach(function (o) { if (!o.back && far(o.q) > from) { o.back = true; o.stop.abort(); } }); };
    var clear = function () { var q = next(); if (q && !held) back(q.got < q.need ? far(q) : far(q) + 1); };   // the nearest part has nothing yet: everything farther away steps back for it
    window.addEventListener('scroll', function () { if (!wait) wait = setTimeout(function () { wait = 0; clear(); pump(); }, 150); }, { passive: true });
    var drop = function (q) { var i = list.indexOf(q); if (i >= 0) list.splice(i, 1); out.forEach(function (o) { if (o.q === q) { o.back = true; o.stop.abort(); } }); };
    return {
      add: function (q) { if (q.instead) drop(q.instead); q.again = {}; q.got = 0; q.all = q.todo.length; list.push(q); clear(); pump(); },
      drop: drop,
      // something the visitor asked for (a color was picked): it has the line to itself (beside three other colors on their way it took four times as long)
      hold: function (p) { held++; back(-1); var go = function () { held--; pump(); }; p.then(go, go); }
    };
  })();
  // one picture for the line; called back, it stops loading
  var picture = function (u, signal) { return new Promise(function (ok) { var i = new Image(); signal.addEventListener('abort', function () { i.onload = i.onerror = null; i.src = ''; ok(null); }); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = u; }); };
  document.addEventListener('dv-first', function (e) { line.hold(e.detail); });   // (the camera viewer's own script says so)
  (window.DVask || []).forEach(line.add); window.DVask = { push: line.add };   // (and asks here for its pictures)

  // ---------- a frame sequence on a canvas ----------
  var HOST = 'https://www.colorprecision.com/cdn/shop/files/';
  function Seq(cv) {
    var keys = cv.getAttribute('data-keys'), x = keys ? null : cv.getContext('2d'), n = +cv.getAttribute('data-n'), dir = cv.getAttribute('data-dir'), ext = cv.getAttribute('data-ext') || 'webp', frames = [], self = this;
    // Phones, and anyone who asked their browser to save data, get the lighter set: fewer and smaller pictures.
    var net = navigator.connection, light = cv.getAttribute('data-dir-s') && (winW() < 700 || (window.matchMedia('(pointer: coarse)').matches && winH() < 500) || (net && net.saveData));
    if (light) { dir = cv.getAttribute('data-dir-s'); n = +cv.getAttribute('data-n-s') || n; }
    // Big screens with fine pixels (tablets, Retina laptops) get the sharp set (data-dir-x): each picture is as large as it is shown there.
    else if (cv.getAttribute('data-dir-x') && (window.devicePixelRatio || 1) >= 1.5) dir = cv.getAttribute('data-dir-x');
    this.light = !!light; this.dir = dir;
    // The canvas holds as many pixels as the picture is shown at on a sharp screen (data-px; the lighter set has its own, data-px-s).
    var px = +cv.getAttribute(light ? 'data-px-s' : 'data-px'); if (px) cv.width = cv.height = px;
    var soft = +cv.getAttribute('data-soft') || 0;   // the pictures before this one pass too fast to need the large size
    var from = +cv.getAttribute('data-from') || 0;   // the movement starts at this picture; the ones before it are never asked for
    this.n = n; this.from = from; this.ready = false; this.here = 0;
    this.draw = function (img, b) { if (!img) return; var g = cv.width / 300; x.clearRect(0, 0, cv.width, cv.height); if (b) x.drawImage(img, b[0] * g, b[1] * g, b[2] * g, b[3] * g); else x.drawImage(img, 0, 0, cv.width, cv.height); cv.classList.add('is-on'); };
    // data-box: the pictures are cut to what is in them, and this says where each one goes (on a 300 x 300 grid). They (and those of data-move) are also unpacked as they arrive and
    // kept that way: unpacking one at the moment it is shown makes a movement that plays by itself stutter.
    var box = cv.getAttribute('data-box'); box = box && box.split(';').map(function (b) { return b.split(',').map(Number); });
    var move = cv.getAttribute('data-move'), flat = (box || move) && window.createImageBitmap;
    var open = function (b) { return (flat ? unpack(function () { return createImageBitmap(b); }) : load(URL.createObjectURL(b))).catch(function () { return null; }); };
    // While the pictures are still arriving, the nearest one that has arrived stands in.
    this.frame = function (i) { i = Math.max(0, Math.min(n - 1, i)); for (var d = 0, f, j; d < n; d++) { j = frames[i - d] ? i - d : i + d; f = frames[j]; if (f) { self.draw(f, box && box[j]); return true; } } return false; };
    this.has = function (i) { return !!frames[i]; };
    this.still = function (attr) { return load(cv.getAttribute(attr)).then(function (img) { self.draw(img); return img; }); };
    this.fetch = function () {
      if (self.loading) return self.loading;
      // The pictures come in bundles (tools/pack_pictures.py): every 16th first, then the ones between, so the movement plays from the start and gets finer as more arrive. In the first bundle or two
      // (need) are those it can start with (see able). They lie on the store's fast host; a bundle that fails is asked for once more, from this site.
      var packs = (window.DVpacks || {})[dir] || [], first = move ? 8 : 16, done = 0, good = 0, need = 0, few = keys && ((window.DVpacks || {})[keys] || {}).need || n, sum = 0, todo = packs.map(function (p, k) { for (var j = 1; j < p.length; j += 3) if (keys ? sum++ < few : (p[j] - from) % first === 0 || (move && p[j] === n - 1)) need = k + 1; return k; }); frames = new Array(n);
      return (self.loading = new Promise(function (ok) {
        self.ask = { cv: cv, todo: todo, need: need,
          // Each picture is taken out as soon as it has arrived; the bundle may still be on its way.
          get: function (k, signal, again) {
            var p = packs[k], j = 1, had = [], size = 0, all = [], mine = frames;
            var take = function () { for (; j < p.length && size >= p[j + 1] + p[j + 2]; j += 3) if (!mine[p[j]]) all.push(one(p[j], new Blob(had).slice(p[j + 1], p[j + 1] + p[j + 2], 'image/' + ext))); };
            var one = function (i, b) { if (keys) { if (mine[i]) return; mine[i] = true; self.here = ++good; return self.onpic(i, b); } return open(b).then(function (img) { if (!img) return; if (mine !== frames || mine[i]) { if (img.close) img.close(); return; } mine[i] = img; self.here = ++good; if (self.onframe) self.onframe(); }); };
            return fetch((again ? '/assets/home/packs/' : HOST) + p[0], { signal: signal }).then(function (r) {
              if (!r.ok) throw 0; if (!r.body || !r.body.getReader) return r.blob().then(function (b) { had = [b]; size = b.size; take(); });
              var from = r.body.getReader(); return (function more() { return from.read().then(function (c) { if (c.done) return; had.push(c.value); size += c.value.length; take(); return more(); }); })();
            }).then(function () { return Promise.all(all); }).then(function () { return j >= p.length; }).catch(function () { return null; });
          },
          put: function () { done++; if (self.onframe) self.onframe(); if (done === packs.length) { self.ready = good === n - from; ok(self.ready); } } };
        if (packs.length) line.add(self.ask); else ok(false);
      }));
    };
    this.drop = function () { if (self.ask) line.drop(self.ask); frames.forEach(function (f) { if (f && f.close) f.close(); else if (f) URL.revokeObjectURL(f.src); }); frames = []; self.ready = false; };
    // data-move: a turn around the lens's own axis (tools/lens_spin_move.py). It says how far around the lens is at each moment, and for each picture its angle and the lens in perspective.
    // So the two pictures on either side of any angle can be turned to that very angle and faded into each other: even at every speed and on every screen.
    // `layers`: the parts of the lens lie at different depths, and each turns around its own middle, from back to front, cut to its own circle; one middle for all left a double edge at the side.
    if (move) {
      this.move = (window.DVpacks || {})[move];   // (in the page itself: as a file of its own it came after the pictures on a slow line)
      // Where a point of the lens is in a picture: px, py on the front and z behind it.
      var spot = function (v, px, py, z) { var w = 1 + px * v[5] + py * v[8] + z * v[11]; return [(v[1] + px * v[3] + py * v[6] + z * v[9]) / w, (v[2] + px * v[4] + py * v[7] + z * v[10]) / w]; };
      // The middle and the two axes at depth z.
      var axes = function (v, z) { var w = 1 + z * v[11], m = spot(v, 0, 0, z); return [m[0], m[1], (v[3] - m[0] * v[5]) / w, (v[4] - m[1] * v[5]) / w, (v[6] - m[0] * v[8]) / w, (v[7] - m[1] * v[8]) / w]; };
      this.able = function () { if (!self.move) return false; for (var i = from; i < n; i += 8) if (!frames[i]) return false; return !!frames[n - 1]; };   // every 8th picture and the last are enough to start: it gets finer as the rest arrive
      // The lens at `a`: degrees around its own axis, or how far the camera has come around it (`side`: then the lens itself doesn't turn). way: [angle, picture] in order; all of them unless the movement has several ways.
      this.to = function (a, way) {
        var m = self.move, P = m.at, S = cv.width, Y = way || m.way || (m.way = P.map(function (p, i) { return [p[0], i]; })), i = 0;
        while (i < Y.length - 2 && Y[i + 1][0] <= a) i++;
        var part = function (l, h) { return h === l ? 0 : Math.max(0, Math.min(1, (a - Y[l][0]) / (Y[h][0] - Y[l][0]))); }, f = part(i, i + 1), p0 = P[Y[i][1]], p1 = P[Y[i + 1][1]], t = p0.map(function (v, n) { return v + (p1[n] - v) * f; });   // the lens now
        var lo = i, hi = i + 1; while (lo && !frames[Y[lo][1]]) lo--; while (hi < Y.length - 1 && !frames[Y[hi][1]]) hi++; if (!frames[Y[hi][1]]) hi = lo; f = part(lo, hi);   // the nearest pictures that have arrived
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
        m.layers.forEach(function (L) {   // [depth, radius of its circle, the circle's own depth, 1: this one does not turn]. The glass doesn't: what shines in it is the light, which stands still while the lens goes around (turned along, it jumped back at every new picture: Owen, 1-2, "the reflection of the light in the lens looks stuttery")
          var b = axes(t, L[0]), n, g; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath();
          for (n = 0; n < 90; n++) { g = spot(t, L[1] * Math.cos(n * Math.PI / 45), L[1] * Math.sin(n * Math.PI / 45), L[2] || L[0]); x.lineTo(S * g[0], S * g[1]); }
          x.clip();
          [[lo, 1], [hi, f]].forEach(function (w) {
            if (w[1] < .03) return;
            var p = axes(P[Y[w[0]][1]], L[0]), r = m.side || L[3] ? 0 : (a - Y[w[0]][0]) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), D = p[2] * p[5] - p[4] * p[3], ax = b[2] * c + b[4] * s, ay = b[3] * c + b[5] * s, bx = b[4] * c - b[2] * s, by = b[5] * c - b[3] * s;   // the two axes, turned on by r
            var A = (ax * p[5] - bx * p[3]) / D, B = (ay * p[5] - by * p[3]) / D, C = (bx * p[2] - ax * p[4]) / D, E = (by * p[2] - ay * p[4]) / D;
            x.globalAlpha = w[1]; x.globalCompositeOperation = w[0] === lo ? 'source-over' : 'source-atop';   // the next picture only where the lens is: no gray edge
            x.setTransform(A, B, C, E, S * (b[0] - A * p[0] - C * p[1]), S * (b[1] - B * p[0] - E * p[1])); x.drawImage(frames[Y[w[0]][1]], 0, 0, S, S);
          });
          x.restore();
        });
      };
    }
  }

  // ---------- an object drawn from a few sharp pictures of it ----------
  // Its real shape is known (tools/lens-parts.md), and where the camera stood for each picture. So each picture can be laid back on the shape, and the shape shown in any pose between two of them, the one fading
  // into the other: even at every speed, as sharp as the pictures, and a tenth of the data of a frame for every moment (Owen, 1-2: the movements "need to play"; on a slow line the frames came too late for it).
  // faces: triangles, seven numbers a corner (where it is, which way it faces, its kind). draw(list, f): [first corner, corners, pose now, pose of picture a, pose of b, a, b] for each part, from back to front; f: 0 all a, 1 all b.
  function Solid(cv, faces, box) {
    var gl = cv.getContext('webgl', { alpha: true, antialias: true, depth: true, powerPreference: 'high-performance' }), U, pics = {}, blobs = {}, turn = Promise.resolve(); if (!gl) return null;
    var V = 'attribute vec3 p;attribute vec4 n;uniform mat4 T,A,B;varying vec3 a,b,q;varying vec4 m;void main(){vec4 P=vec4(p,1.);vec3 t=(T*P).xyz;a=(A*P).xyz;b=(B*P).xyz;q=p;m=n;gl_Position=vec4(2.*t.x-t.z,t.z-2.*t.y,1.2222*t.z-.6667,t.z);}';
    var F = 'precision highp float;varying vec3 a,b,q;varying vec4 m;uniform sampler2D s,u;uniform vec4 ba,bb;uniform vec3 ea,eb;uniform float f;' +
      'vec4 g(sampler2D t,vec3 h,vec4 b){vec2 c=(h.xy/h.z-b.xy)/b.zw;vec2 o=step(vec2(0.),c)*step(c,vec2(1.));return texture2D(t,c)*o.x*o.y;}' +
      // A picture counts for what its camera saw: kind 0: what faced it. The rest lies inside the lens (see Apart). 1: seen through the front of the hole. 2: and through its narrowest place. 3: through the insert's front.
      'float thru(vec3 e,float z,float r){vec3 d=e-q;vec2 c=q.xy+d.xy*((z-q.z)/d.z);return 1.-smoothstep(r-.03,r+.01,length(c));}' +
      'float see(vec3 e){if(m.w<.5)return smoothstep(0.,.12,dot(normalize(m.xyz),normalize(e-q)));if(m.w<1.5)return thru(e,0.,1.93);if(m.w<2.5)return thru(e,0.,1.93)*thru(e,.67,1.312);return thru(e,.225,.63);}' +
      'void main(){float x=(1.-f)*see(ea)+.0005*(1.-f),y=f*see(eb)+.0005*f;vec4 c=(g(s,a,ba)*x+g(u,b,bb)*y)/(x+y);if(c.a<.004)discard;gl_FragColor=c;}';
    var start = function () {
      var pr = gl.createProgram(); [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]].forEach(function (k) { var o = gl.createShader(k[0]); gl.shaderSource(o, k[1]); gl.compileShader(o); gl.attachShader(pr, o); });
      gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr); gl.useProgram(pr); U = {}; ['T', 'A', 'B', 's', 'u', 'ba', 'bb', 'ea', 'eb', 'f'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); }); gl.uniform1i(U.s, 0); gl.uniform1i(U.u, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(faces), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    };
    // where the camera is, seen from the object
    var eye = function (m) { var a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]], d = [-m[12], -m[13], -m[14]], x = function (p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }, o = function (p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }, D = o(a, x(b, c)); return [o(d, x(b, c)) / D, o(a, x(d, c)) / D, o(a, x(b, d)) / D]; };
    // One picture a refresh goes to the graphics chip: several at once would hold up whatever moves meanwhile.
    var put = function (i) { turn = turn.then(function () { return unpack(function () { return createImageBitmap(blobs[i], { premultiplyAlpha: 'premultiply' }).then(function (img) { return new Promise(function (ok) { requestAnimationFrame(function () {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); img.close();
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); }); pics[i] = t; ok();
    }); }); }); }); }).catch(function () {}); return turn; };
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pics = {}; });   // (phones take it away from pages that wait in the background)
    cv.addEventListener('webglcontextrestored', function () { start(); Promise.all(Object.keys(blobs).map(put)).then(function () { if (me.onback) me.onback(); }); });
    start(); box = box || cv.getAttribute('data-box').split(';').map(function (b) { return b.split(',').map(Number); });   // the pictures are cut to what is in them: left, top, width, height, each 0 to 1
    var me = {
      put: function (i, blob) { blobs[i] = blob; return put(i); },
      has: function (i) { return !!pics[i]; },
      size: function (w) { if (cv.width !== w) cv.width = cv.height = w; },
      draw: function (list) {   // each: first corner, corners, how it lies now and lay in pictures a and b, a, b, how much of b
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        list.forEach(function (d) {
          gl.uniform1f(U.f, d[7]); gl.uniformMatrix4fv(U.T, false, d[2]); gl.uniformMatrix4fv(U.A, false, d[3]); gl.uniformMatrix4fv(U.B, false, d[4]); gl.uniform3fv(U.ea, eye(d[3])); gl.uniform3fv(U.eb, eye(d[4])); gl.uniform4fv(U.ba, box[d[5]]); gl.uniform4fv(U.bb, box[d[6]]);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pics[d[5]]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pics[d[6]]); gl.drawArrays(gl.TRIANGLES, d[0], d[1]);
        });
      }
    };
    return me;
  }

  // The iPhone: a slab with round corners and the camera's plateau on its back. All in its own height (16.334 cm); x to the right, y away from the camera, z up. The numbers were fitted to the renders.
  // data-keys: the moments the pictures show, 0 to 1. way(v, k): how it stands at moment v (k: of which movement), in the words of tools/phones.py. way.of: which pictures belong to movement k.
  function Phone(cv, way, of) {
    var W = .2402, H = .5009, R = .0875, E = .002, FRONT = -.0321, BACK = .0143, LENS = [-.216, .216, .255, .472, .044], faces = [], cos = Math.cos, sin = Math.sin;
    var tri = function (P, N) { P.forEach(function (p, i) { faces.push(p[0], p[1], p[2], N[i][0], N[i][1], N[i][2], 0); }); }, same = function (n) { return [n, n, n]; };
    var line = function (inset) { var o = [], r = R - inset; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(function (c) { for (var i = 0; i <= 12; i++) { var t = (c[2] + i / 12) * Math.PI / 2; o.push([c[0] * (W - R) + r * cos(t), c[1] * (H - R) + r * sin(t), cos(t), sin(t)]); } }); return o; }, out = line(0), ins = line(E);
    var band = function (L, M, y0, y1, n0, n1) { L.forEach(function (l, i) {
      var j = (i + 1) % L.length, a = L[j], m = M[i], b = M[j], n = function (v, k) { return [v[2] * k[0], k[1], v[3] * k[0]]; };
      tri([[l[0], y0, l[1]], [m[0], y1, m[1]], [a[0], y0, a[1]]], [n(l, n0), n(m, n1), n(a, n0)]); tri([[a[0], y0, a[1]], [m[0], y1, m[1]], [b[0], y1, b[1]]], [n(a, n0), n(m, n1), n(b, n1)]);
    }); };
    var cap = function (y, n) { ins.forEach(function (l, i) { var a = ins[(i + 1) % ins.length]; tri([[0, y, 0], [l[0], y, l[1]], [a[0], y, a[1]]], same([0, n, 0])); }); };
    [[0, 2, 1, 2, 0, -1], [1, 2, 1, 3, 1, 0], [1, 3, 0, 3, 0, 1], [0, 3, 0, 2, -1, 0]].forEach(function (s) { var a = LENS[s[0]], b = LENS[s[1]], c = LENS[s[2]], d = LENS[s[3]], n = same([s[4], 0, s[5]]); tri([[a, BACK, b], [a, LENS[4], b], [c, BACK, d]], n); tri([[c, BACK, d], [a, LENS[4], b], [c, LENS[4], d]], n); });
    cap(BACK, 1); band(out, ins, BACK - E, BACK, [1, 0], [.5, .86]); band(out, out, FRONT + E, BACK - E, [1, 0], [1, 0]); band(ins, out, FRONT, FRONT + E, [.5, -.86], [1, 0]); cap(FRONT, -1);
    var solid = null, wide = 0, keys = cv.getAttribute('data-keys').split(',').map(Number), seq = new Seq(cv), self = this, left = keys.length;
    // what takes a point of the iPhone into the square picture (and its depth)
    var mul = function (A, B) { var o = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; };
    var X = function (d) { d *= Math.PI / 180; return [1, 0, 0, 0, cos(d), -sin(d), 0, sin(d), cos(d)]; }, Y = function (d) { d *= Math.PI / 180; return [cos(d), 0, sin(d), 0, 1, 0, -sin(d), 0, cos(d)]; }, Z = function (d) { d *= Math.PI / 180; return [cos(d), -sin(d), 0, sin(d), cos(d), 0, 0, 0, 1]; };
    var pose = function (p) {
      var M = p.rise !== undefined ? mul(mul(Z(-35 * p.rise), X(-78 * p.rise)), Y(40 * p.rise)) : mul(mul(mul(Y(-p.roll), X(p.up)), Z(p.yaw)), X(-p.lean)), d = p.dist || 2.1, o = [];
      for (var k = 0; k < 3; k++) o.push(.5 * M[3 + k] / d + M[k] / 1.24, .5 * M[3 + k] / d - M[6 + k] / 1.24, M[3 + k] / d, 0); return o.concat([.5, .5, 1, 1]);
    };
    this.ready = this.lost = false;
    this.fetch = function () {
      solid = Solid(cv, faces); if (!solid) { self.lost = true; return Promise.resolve(false); } if (wide) solid.size(wide);
      seq.onpic = function (i, blob) { solid.put(i, blob).then(function () { if (!--left) { self.to(.5, 0); self.ready = true; if (self.onready) self.onready(); } }); };   // (drawn once unseen: the first time takes longest)
      return seq.fetch();
    };
    this.size = function (w) { wide = Math.min(1600, Math.round(w)); if (solid) solid.size(wide); };
    // the iPhone at moment v of movement k. False: its pictures are not there
    this.to = function (v, k) {
      var P = of ? of[k] : keys.map(function (_, i) { return i; }), i = 0; while (i < P.length - 2 && keys[P[i + 1]] <= v) i++;
      var a = P[i], b = P[i + 1]; if (!solid || !solid.has(a) || !solid.has(b)) return false;
      solid.draw([[0, faces.length / 7, pose(way(v, k)), pose(way(keys[a], k)), pose(way(keys[b], k)), a, b, Math.max(0, Math.min(1, (v - keys[a]) / (keys[b] - keys[a])))]]); return true;
    };
    // where the corners of its display are then, in the picture, 0 to 1: left and right top, right and left bottom
    this.corners = function (v, k) { var M = pose(way(v, k)); return [[-.2235, .486], [.2236, .486], [.2236, -.4837], [-.2235, -.4837]].map(function (c) { var t = function (n) { return M[n] * c[0] + M[4 + n] * -.0312 + M[8 + n] * c[1] + M[12 + n]; }, w = t(2); return [t(0) / w, t(1) / w]; }); };
  }

  // The lens, whole or in its three parts. What is in assets/home/lens-parts.json (tools/lens_parts.py makes it; it comes in the page): keys: for each part (housing, insert, glass) the moments its pictures show, 0 whole to 95 apart;
  // rows, at: how the camera stands at some moments, and how far along the axis each part has slid; box: where each picture lies; need: with this many of them (the first to come) it can start.
  function Apart(cv) {
    // The parts as simple round shapes, in cm, from the back to the front: [part, [kind (see Solid), z, r, z, r] ...], z from the front of the housing back, r from the axis.
    var SHAPES = [
      [0, [2, 1.94, 2, .82, 2], [2, .82, 2, .815, 1.875], [2, .815, 1.875, .73, 1.875]],
      [1, [0, .85, 1.86, .71, 1.86], [0, .71, 1.86, .7, 1.335], [0, .7, 1.335, .57, 1.208], [0, .57, 1.208, .45, 1.094], [0, .45, 1.094, .35, .96], [0, .35, .96, .29, .866], [0, .29, .866, .225, .725], [0, .225, .725, .224, .611], [3, .355, .612, .226, .612], [3, .355, .612, .355, 0]],
      [2, [0, .35, .612, .23, .612], [0, .23, .612, .2, .47], [0, .2, .47, .16, .3], [0, .16, .3, .145, 0]],
      [0, [1, .67, 1.312, .01, 1.932], [0, 1.45, 3.02, 1.12, 3.02], [0, 1.12, 3.02, 1.04, 3.1], [0, 1.04, 3.1, .4, 3.1], [0, .4, 3.1, .3, 3.02], [0, .3, 3.02, .03, 3.01], [0, .03, 3.01, 0, 2.985], [0, 0, 2.985, 0, 1.932]]];
    var D = (window.DVpacks || {})[cv.getAttribute('data-keys')], seq = new Seq(cv), self = this, solid = null, faces = [], from = [0, D.keys[0].length, D.keys[0].length + D.keys[1].length];
    var parts = SHAPES.map(function (S) {
      var first = faces.length / 7;
      S.slice(1).forEach(function (w) {
        var dz = w[3] - w[1], dr = w[4] - w[2], l = Math.hypot(dz, dr), nz = dr / l, nr = -dz / l;   // which way it faces: out of the part
        for (var i = 0; i < 128; i++) [[0, i], [1, i], [0, i + 1], [0, i + 1], [1, i], [1, i + 1]].forEach(function (e) { var t = e[1] * Math.PI / 64, c = Math.cos(t), s = Math.sin(t), r = e[0] ? w[4] : w[2]; faces.push(r * c, r * s, e[0] ? w[3] : w[1], nr * c, nr * s, nz, w[0]); });
      });
      return [S[0], first, faces.length / 7 - first];
    });
    var at = function (f) { var R = D.rows, i = 0; while (i < R.length - 2 && R[i + 1] <= f) i++; var t = Math.max(0, Math.min(1, (f - R[i]) / (R[i + 1] - R[i]))); return D.at[i].map(function (v, k) { return v + (D.at[i + 1][k] - v) * t; }); };
    var pose = function (v, p) { var z = [v[8], v[9], v[10]], d = v[11 + p]; return [v[2], v[3], v[4], 0, v[5], v[6], v[7], 0, z[0], z[1], z[2], 0, v[0] - d * z[0], v[1] - d * z[1], 1 - d * z[2], 1]; };
    this.able = this.lost = false; var wide = 0;
    var put = function (i, blob) { solid.put(i, blob).then(function () { if (!self.able && D.order.slice(0, D.need).every(solid.has)) { self.to(95); self.able = true; if (self.onready) self.onready(); } }); };   // (drawn once unseen: the first time takes longest)
    this.fetch = function () {
      solid = Solid(cv, faces, D.box[seq.dir]); if (!solid) { self.lost = true; return Promise.resolve(false); } if (wide) solid.size(wide); solid.onback = function () { if (self.onback) self.onback(); };
      seq.onpic = put; return seq.fetch();
    };
    this.size = function (w) { wide = Math.min(1800, Math.round(w)); if (solid) solid.size(wide); };
    // the lens at moment f: each part from its two nearest pictures that are there
    this.to = function (f) {
      var now = at(f), pick = D.keys.map(function (K, p) { var a = -1, b = -1; K.forEach(function (k, i) { if (solid.has(from[p] + i)) { if (k <= f || a < 0) a = i; if (k >= f && b < 0) b = i; } }); return [a, b < 0 ? a : b]; });
      solid.draw(parts.map(function (d) {
        var p = d[0], K = D.keys[p], a = pick[p][0], b = pick[p][1]; return [d[1], d[2], pose(now, p), pose(at(K[a]), p), pose(at(K[b]), p), from[p] + a, from[p] + b, a === b ? 0 : Math.max(0, Math.min(1, (f - K[a]) / (K[b] - K[a])))];
      }));
    };
  }

  // ---------- hero: the lens turns to face the camera (its front is in view all along, never its rear: Owen, 12-30), and faces it for as long as LENS is the one picked.
  //            While SOFTWARE is, it turns back to where it stood as the page came up, and a mouse on it turns it flat again (Owen, 1-1). ----------
  var heroCv = $('#dvh-hero-seq'), turnHero = null;
  // The pictures of the part below wait until the lens stands still: unpacking them took frames from its first turn to the side (Owen, 1-1: "it stutters"). A visitor on the way down gets them at once.
  var heroOn = false, waiting = [], calm = function () { waiting.splice(0).forEach(function (f) { f(); }); };
  var whenCalm = function (f) { if (heroCv && heroCv.offsetWidth && window.scrollY < 4 && (heroOn || (!still && !heroUp))) waiting.push(f); else f(); };   // (also until it has its own pictures: the 96 of the part below came in between, 5 MB, and on a slow line it stood still for most of a minute)
  window.addEventListener('scroll', function () { if (waiting.length && window.scrollY >= 4) calm(); }, { passive: true });
  if (heroCv) {
    var hero = new Seq(heroCv), heroA = heroCv.closest('a'), restPic = null, sidePic = null, heroOver = false, heroUp = false;
    var away = 0, pace = 0;   // how far it is turned away (0: flat, as the page comes up; 1: to the side), and how fast that changes. A spring, so a change of mind half way turns it around softly.
    var facing = function () { return heroOver || root.getAttribute('data-on') !== 'software'; };
    var drawHero = function () { if (still) hero.draw(away ? sidePic : restPic); else hero.to(1 - Math.max(0, Math.min(1, away))); };   // at the very angle, between the pictures too: whole pictures jumped while it slowed down at the side (Owen, 1-1)
    turnHero = function () {
      var g = facing() ? 0 : 1; if (!heroUp || heroOn || (away === g && !pace)) return;
      if (still || !heroCv.offsetWidth || heroCv.getBoundingClientRect().bottom < 0) { away = g; pace = 0; return drawHero(); }
      heroOn = true; var then = performance.now(), even = 0, tries = 0;
      requestAnimationFrame(function step(now) {
        if (even < 2 && tries++ < 6) { even = now - then < 25 ? even + 1 : 0; then = now; return requestAnimationFrame(step); }   // it sets off once the page runs evenly: changing the part below takes a tenth of a second the first time
        var d = Math.max(0, Math.min(50, now - then)) / 1000, K = 7.5, g = facing() ? 0 : 1, x = away - g, c = pace + K * x, e = Math.exp(-K * d); then = now;
        away = g + (x + c * d) * e; pace = (pace - K * c * d) * e;
        if (Math.abs(away - g) < .0004 && Math.abs(pace) < .004) { away = g; pace = 0; heroOn = false; } else requestAnimationFrame(step);
        drawHero(); if (!heroOn) calm();
      });
    };
    if (still) Promise.all([load(heroCv.getAttribute('data-rest')), load(heroCv.getAttribute('data-dir') + '/00.webp')]).then(function (p) { restPic = p[0]; sidePic = p[1]; heroUp = true; away = facing() ? 0 : 1; drawHero(); });
    else {   // it turns once its pictures are there; on a slow line, a moment after the first few are. Until then, and if they never come, the open lens under the canvas shows.
      var heroSoon = 0, heroSet = function () { clearTimeout(heroSoon); if (heroUp) return; if (!hero.able()) return calm(); heroUp = true; drawHero(); heroCv.classList.add('is-on'); turnHero(); if (!heroOn) calm(); };
      hero.onframe = function () { if (!heroUp && !heroSoon && hero.able()) heroSoon = setTimeout(heroSet, 700); }; hero.fetch().then(heroSet);
    }
    heroA.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { heroOver = true; turnHero(); } });
    heroA.addEventListener('pointerleave', function () { heroOver = false; turnHero(); });
  }

  // ---------- the colors' and the camera's first pictures: in the line as well (a browser asks for a "lazy" picture up to three screens ahead, in between everything else) ----------
  whenCalm(function () {
    $$('img[data-src]').forEach(function (i) {
      if (i.closest('.dvh-row')) return; var u = i.getAttribute('data-src');
      line.add({ cv: i, need: 1, todo: [0], put: function () {}, get: function (_, signal) {
        return new Promise(function (ok) {
          if (i.getAttribute('src')) return ok(i);   // a color was picked already
          signal.addEventListener('abort', function () { if (i.getAttribute('src') === u && !i.complete) { i.removeAttribute('srcset'); i.removeAttribute('src'); } ok(null); });
          i.addEventListener('load', function () { ok(i); }); i.addEventListener('error', function () { if (i.getAttribute('src') === u) i.removeAttribute('src'); ok(null); });
          if (i.getAttribute('data-srcset')) i.srcset = i.getAttribute('data-srcset'); i.src = u;
        });
      } });
    });
  });

  // ---------- the row of lenses under the two: in the line like everything else. Left to the browser, its 17 pictures (1.4 MB) came in between the first lens's on a slow line. (need: as many as fit across the screen) ----------
  var row = $('.dvh-row__track');
  if (row) whenCalm(function () {
    var imgs = $$('img', row), urls = imgs.map(function (i) { return i.getAttribute('data-src'); });
    line.add({ cv: row, need: Math.ceil(winW() / (imgs[0].offsetWidth * .7 || 200)) + 2, todo: urls.filter(function (u, k) { return urls.indexOf(u) === k; }), get: picture, put: function (u, i) { if (i) imgs.forEach(function (e, k) { if (urls[k] === u) e.src = u; }); } });
  });

  // ---------- inside: the lens starts in pieces, and a swipe brings it together ("don't change the animation just extend and
  //            reverse it"). It is drawn anew at every refresh from a few pictures of its three parts (Apart); as 96 whole pictures it was 11 MB, and jumped on a slow line
  //            (Owen, 1-2: "really jumpy"). Until it can be drawn it is a picture (.dvh-in__rest). The moments count from the whole lens, so it runs through them from the last to the first. ----------
  var inCv = $('#dvh-in-seq'), inSec = $('.dvh-in');
  if (inCv && inSec) {
    var inRest = $('.dvh-in__rest', inSec);
    if (still) { inRest.src = inCv.getAttribute('data-rest'); inSec.classList.add('is-apart'); }
    else {
      whenCalm(function () { line.add({ cv: inCv, need: 1, todo: ['data-rest'], get: function (a, signal) { return picture(inCv.getAttribute(a), signal); }, put: function (a, img) { if (img) { inRest.onload = function () { opens = true; paint(); }; inRest.src = img.src; } } }); });
      var trio = new Apart(inCv), opens = false, WIDE = 95, at = WIDE, JOIN = 2300, stop = null;   // at: the moment it stands at; JOIN: milliseconds the movement takes
      var pin = $('.dvh-in__pin', inSec), art = $('.dvh-in__art', inSec), head = $('.dvh-in__head', inSec), spec = $('.dvh-in__spec', inSec), geo = null, ios = window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none');
      // As the lens comes together it grows to fill the screen and pushes the headline out at the top ("As this grows, the text should be pushed out").
      var grow = function (e) {
        if (!art.offsetWidth) return;   // out of the page while Software is picked: nothing to measure
        if (!geo) {
          art.style.transform = head.style.transform = '';
          var H = pin.offsetHeight, ln = pinTop(), A = art.offsetWidth, t0 = art.offsetTop;
          // grown size: 900 px was "a little too big" (12-20)
          // The grown lens and the spec line under it stand in the middle together, between the bar and the bottom of the screen. On low screens the lens grows a little less, so both fit.
          // The lens reaches .451 of its picture's side below the middle, and .448 above it.
          var s = Math.max(A, Math.min(pin.clientWidth * .96, (H + ln) * .85, 760)) / A, th = spec.offsetHeight, gap = Math.max(14, Math.min(40, H * .04)), low, mid;
          for (;; s *= .98) { low = A * s * .451; mid = (H + A * s * .448 - low - gap - th) / 2; if (s <= 1 || mid - A * s * .448 >= 6) break; }
          trio.size(A * s * Math.max(2, window.devicePixelRatio || 1));   // (at least twice: smaller than its pictures, its ridges shimmered)
          geo = { s: s, mid: mid, dy: mid - (t0 + A / 2), up: t0 + ln + 12, head: head.offsetTop + ln, spec: mid + low + gap };
        }
        var f = Math.max(0, Math.min(1, (e - .62) / .24)); f = f * f * (3 - 2 * f);   // the line comes in while the insert slides into the housing
        spec.style.opacity = f.toFixed(3); spec.style.transform = 'translateY(' + (geo.spec + 18 * (1 - f)).toFixed(1) + 'px)';
        e = e * e * (3 - 2 * e);
        art.style.transform = 'translateY(' + (geo.dy * e).toFixed(1) + 'px) scale(' + (1 + (geo.s - 1) * e).toFixed(4) + ')';
        head.style.transform = 'translateY(' + (-geo.up * e).toFixed(1) + 'px)';
        // iPhone and iPad: gone before it reaches the clock line, where Safari would slice it (all pinned content is cut there)
        if (ios) head.style.opacity = Math.max(0, Math.min(1, (geo.head - geo.up * e - 6) / 44)).toFixed(3);
      };
      var pinTop = function () { return parseFloat(getComputedStyle(pin).getPropertyValue('--ln')) || 0; };   // one bar's height below the top
      var paint = function () {
        var now = trio.able || trio.lost ? at : WIDE; inSec.classList.toggle('is-apart', now > .95 * WIDE && opens);   // the part names show with the open view, once its picture is there. Until the lens can be drawn, it stands there in pieces
        grow(1 - now / WIDE); if (trio.able) trio.to(now); inSec.classList.toggle('is-drawn', trio.able);   // (the drawing takes the picture's place as soon as it can: put up as the movement began, it cost Safari its first frames)
      };
      var set = function (e) { if (stop) stop(); stop = null; at = WIDE * (1 - e); if (e && trio.lost) inRest.src = inCv.getAttribute('data-first'); paint(); };
      var join = function (over) { stop = play(JOIN, function (t) { t /= JOIN; at = WIDE * (1 - (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))); paint(); }, function () { stop = null; if (over) over(); }); };
      trio.onback = function () { if (!stop) paint(); };
      // On a very slow line its pictures can come after its swipe: if it is still on the screen, it comes together then.
      trio.onready = function () { var r = art.getBoundingClientRect(); if (!at && r.bottom > winH() * .35 && r.top < winH() * .65) join(); else if (!stop) paint(); };
      shot.inside = { cell: inSec, pin: pin, first: function () { set(0); }, last: function () { set(1); }, size: function () { geo = null; paint(); }, plain: function () { set(1); },
        // It sets off with what it can start with; on a fast line all of it is there by then. The page waits four seconds for it, and then goes on.
        steps: [function (over) { until(function () { return trio.able || trio.lost; }, 4000, function () { if (trio.able) return join(over); set(1); over(); }); }],
        load: function () { if (this.asked) return; this.asked = true; whenCalm(trio.fetch); } };
    }
  }

  // ---------- the last scene of the lens part: the lens spins like a prize wheel through the colors, and comes to rest on black ----------
  // "The moment you see the last lens, it should be spinning and changing colors" (Owen, 1-1): it goes around at full speed from before its first edge shows, for as long as only a part of it does.
  // Once it is well in view it slows down, and its colors with it, to rest on black. On the way up, with less than a quarter of it left on the screen, it starts anew ("if you scroll up a section, it should be reset").
  // The footer waits for it (`dvh-spin` on <html>, see home.css). Pictures and ways: tools/lens_spin_move.py.
  var wheelCv = $('.dvh-end__spin'), wheelArt = $('.dvh-end__art');
  if (wheelCv && !still && window.IntersectionObserver) (function () {
    var run = null, near = false, seen = 0, done = false, on = false, late = 0, low = false, FULL = 720;   // near: on the screen or about to be; seen: 0 off the screen, 1 a part of it, 2 well in view; low: less than a quarter of it, at the bottom
    var hold = function (wait) { document.documentElement.classList.toggle('dvh-spin', wait); };
    // Under the canvas lies the black lens, larger and sharper. It is the same picture the canvas ends on, so it comes after what the spin starts with, and the canvas stays until it is there.
    var end = $('.dvh-end__img'), SRC = end.getAttribute('src'), under = function () { if (!end.getAttribute('src')) { end.loading = 'eager'; end.src = SRC; } }; if (!end.complete || !end.naturalWidth) end.removeAttribute('src');
    var bare = function () { if (done && end.complete && end.naturalWidth) wheelArt.classList.remove('is-turning'); }; end.addEventListener('load', bare);
    var rest = function () { done = true; clearTimeout(late); under(); if (!run || !run.here) wheelArt.classList.remove('is-turning'); bare(); hold(false); };
    var anew = function () { done = false; clearTimeout(late); hold(true); if (run) { run.a = 0; run.from = -1; } if (run && run.has(0)) { run.frame(0); wheelArt.classList.add('is-turning'); } };
    var go = function () {
      if (on || done || !near || !run || !run.able()) return; on = true; clearTimeout(late);
      var me = run, W = me.move, V = 2.25 * FULL / W.ms, then = 0;   // V: degrees in a millisecond at full speed; a: where it stands; from: where it began to slow down (-1: not yet)
      requestAnimationFrame(function tick(now) {
        if (run !== me || !near || done) { on = false; return; }
        var d = then ? Math.min(50, now - then) : 0; then = now;
        if (me.from < 0) { me.a = (me.a + V * d) % FULL; if (seen === 2 && me.a < FULL / 3) { me.from = me.a; me.t = 0; } me.to(me.a, W.ways.loop); }   // it slows down over more than a turn, so it may have to come around once more
        else { me.t += V * d / 2.25 / (FULL - me.from); if (me.t >= 1) { on = false; rest(); if (low) { anew(); go(); } return; } me.a = me.from + (FULL - me.from) * (1 - Math.pow(1 - me.t, 2.25)); me.to(me.a, W.ways.end); }
        requestAnimationFrame(tick);
      });
    };
    hold(true);
    new IntersectionObserver(function (e) {   // four screens away the pictures come, and further away they go
      if (!e[e.length - 1].isIntersecting) { near = false; if (run) run.drop(); run = null; anew(); wheelArt.classList.remove('is-turning'); return; }
      if (run) return; var me = run = new Seq(wheelCv); me.a = 0; me.from = -1;
      me.onframe = function () { if (run !== me) return; if (!me.up && me.has(me.n - 1)) { me.up = true; if (!done) { me.frame(me.n - 1); wheelArt.classList.add('is-turning'); } } if (me.able()) under(); go(); };   // the picture it ends on, the black lens, comes first and stands there until the spin can start
      me.fetch().then(function () { if (run === me) { if (me.able()) go(); else rest(); } });
    }, { rootMargin: '400% 0px' }).observe(wheelArt);
    new IntersectionObserver(function (e) { near = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '15% 0px' }).observe(wheelArt);
    new IntersectionObserver(function (e) {
      e = e[e.length - 1]; var was = seen, below = e.boundingClientRect.top > 0; seen = !e.isIntersecting ? 0 : e.intersectionRatio >= .55 ? 2 : 1; low = below && e.intersectionRatio < .25;
      if (was && !seen && !below) rest(); else if (was && below && (!seen || (low && done))) anew();   // off the top: over, and the footer may come; on the way out at the bottom: once more
      if (seen === 2 && !done && !on) { clearTimeout(late); late = setTimeout(function () { hold(false); }, 5000); } go();   // a slow line: after five seconds the footer may come. The lens stands there in black, and still spins once it can
    }, { threshold: [0, .25, .55] }).observe(wheelArt);
  })();

  // ---------- color pickers: the picture changes at once (every picture is fetched ahead, as the section comes near). One that isn't there yet comes before everything else, and the old one steps back
  //            until it is: a color that was marked with the old lens still standing there looked broken (Owen, 1-1). Never a small picture as a stand-in ----------
  $$('.dvh-stage').forEach(function (stage) {
    var img = $('.dvh-stage__img', stage), label = $('.dvh-stage__label', stage), links = $$('a', stage), buttons = $$('.dvh-sw button', stage), kept = {}, want = 0;
    var w = Math.min(+stage.getAttribute('data-w'), winW() < 700 ? 900 : 1400), src = function (b) { return b.getAttribute('data-img') + '&width=' + w; };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        label.textContent = b.getAttribute('aria-label'); var n = ++want, u = src(b), put = function () { if (n !== want) return; img.removeAttribute('srcset'); img.src = u; img.classList.remove('is-waiting'); img.classList.toggle('is-dim', b.hasAttribute('data-dim')); img.alt = b.getAttribute('data-alt') || img.alt; };
        if (kept[u] && kept[u].there) put(); else { img.classList.add('is-waiting'); var p = load(u, true).then(function (i) { if (i) { i.there = true; kept[u] = i; } put(); }); line.hold(p); }
        var h = b.getAttribute('data-href'); if (h) links.forEach(function (a) { a.setAttribute('href', h); });
      });
    });
    new IntersectionObserver(function (e, io) {
      if (!e[0].isIntersecting) return; io.disconnect();
      line.add({ cv: stage, todo: buttons.map(src).filter(function (u) { return !kept[u]; }), need: 0, put: function (u, i) { if (i) { i.there = true; kept[u] = i; } },
        get: function (u, signal) { return kept[u] ? Promise.resolve(kept[u]) : picture(u, signal); } });
    }, { rootMargin: '100% 0px' }).observe(stage);
  });

  // ---------- the editor. In the small view the edit plays by itself: exposure, then contrast. The first swipe makes the photo grow to its large place, the next one turns it black and white ----------
  // (Owen, 1-1: "The desktop editor should go from exp to contrast in the small screen. The first swipe should animate the image getting bigger".)
  var ed = $('.dvh-ed');
  if (ed && !still) (function () {
    var art = $('.dvh-ed__art', ed), pics = $$('.dvh-ed__art picture', ed), steps = $$('.dvh-ed__steps img', ed), zoom = document.createElement('picture');
    zoom.className = 'dvh-ed__zoom'; pics[1].after(zoom); zoom.innerHTML = pics[1].innerHTML; $('img', zoom).alt = '';   // (a clone of it loaded the picture at once, on every visit)
    var WHEN = [700, 1150, 1850, 2450, 2900], done = -1, timer = 0, plays = 0;   // WHEN: milliseconds to each step of the edit. done: steps shown, -1: not started
    var step = function (i) { done = i; steps.forEach(function (e, j) { e.classList.toggle('is-on', j === i - 1); }); };
    var view = function (i) { pics.forEach(function (e, j) { e.classList.toggle('is-on', j <= i); }); zoom.classList.toggle('is-on', i > 0); };
    var atOnce = function (i) { art.classList.add('is-quick'); view(i); void art.offsetWidth; art.classList.remove('is-quick'); };
    var come = function (list, f) { var t = 0, go = function () { if (!t) { t = 1; f(); } }; Promise.all(list.map(function (i) { i.loading = 'eager'; return i.decode ? i.decode().catch(function () {}) : 0; })).then(go); setTimeout(go, 3000); };   // once they are there, unpacked
    var edit = function () {
      if (done >= 0) return; step(0); var turn = ++plays;
      come([$('img', pics[0])].concat(steps), function () {
        if (turn !== plays || done) return; var from = performance.now();
        (function next() { timer = setTimeout(function () { step(done + 1); if (done < steps.length) next(); }, Math.max(0, WHEN[done] - (performance.now() - from))); })();
      });
    };
    shot.editor = { cell: ed, pin: $('.dvh-ed__pin', ed), seen: edit, busy: function () { return done < steps.length; },
      steps: [function (over) { come([$('img', pics[1]), $('img', zoom)], function () { view(1); setTimeout(over, 1250); }); }, function (over) { come([$('img', pics[2])], function () { view(2); setTimeout(over, 800); }); }],
      first: function () { plays++; clearTimeout(timer); step(0); done = -1; atOnce(0); }, last: function () { plays++; clearTimeout(timer); step(steps.length); atOnce(2); },
      load: function () { if (this.asked) return; this.asked = true; pics.concat(zoom).map(function (p) { return $('img', p); }).concat(steps).forEach(function (i) { i.loading = 'eager'; }); } };
  })();

  // ---------- the phone app: the DispoVision logo unfolds into the app's icon as the page scrolls ----------
  // Each letter slides into its own stretch of the icon's outline (points from tools/morph.py), the app's own icon takes over, the red dot switches on like a flash light (Owen 12-22: "turned on"
  // once the shape is formed), and the words come in. That plays by itself as the section comes up. The first swipe brings in the phone (Owen 12-22: "just be an animation trigger, not the animate on
  // scroll"): the icon and the headline move left while a phone rises lying flat and stands up to face the page. The next one brings in the app's roll. With scripts off, or reduced motion, the icon, the words, and the phone are simply there.
  var app = $('.dvh-app');
  if (app && !still) (function () {
    var pin = $('.dvh-app__pin', app), art = $('.dvh-app__art', app), words = $('.dvh-app__words', app), cv = $('.dvh-app__cv', app), x = cv.getContext('2d');
    var head = $('.dvh-h', words), say = $('.dvh-say', words), does = $('.dvh-app__does', app), note = $('.dvh-app__note', app), phone = $('.dvh-app__phone', app), screens = app.querySelectorAll('.dvh-app__screen > img');
    // at: how far the logo is on its way to the icon with its words, 0 to 1, in UNFOLD milliseconds. fly: how many milliseconds of the phone's entrance have played, of DUR. LANDED: with the flash up, too. rolled: the roll is in
    var UNFOLD = 2000, DUR = 1650, LANDED = DUR + 350, SLOW = 1.3, fly = 0, rolled = false, loaded = false, drew = -1, popped = null, stop = null, ready = false, broken = false;   // SLOW: how much it slows down toward the end
    // The phone's way in is one movement: it rises, stands up, and swivels to face the page all at once, on one curve (pose), from the first picture to
    // the last (Owen 12-23: "It should all be swiveling and moving up at the same time"; before, it rose lying flat and only then stood up).
    // LOW: how far below its middle the phone reaches, at 100 moments of the way.
    // The icon and the headline move on the same curve, so everything starts and stops together (Owen 12-23: "They should be synced up").
    var stand = $('.dvh-app__stand', app), slab = new Phone(stand, function (v) { return { rise: (1 - v) * (1 - v) }; }), LOW = stand.getAttribute('data-low').split(',').map(Number), HIGH = .0967;
    var pose = function (u) { return 1 - (1 - u) * (1 - u); };
    // iPhone and iPad Safari cut pinned things off in a straight line above the address bar: the rising phone fades into the page there instead
    var dusk = pin.appendChild(document.createElement('span')); dusk.className = 'dvh-app__dusk';
    var data = null, pics = null, geo = null, at = 0, drawn = -1, lit = 0, FLARE = 620;   // lit: when the dot went on (0: it is off)
    // where along the scroll (0 to 1) each part starts and ends
    var MORPH = [.06, .56], TILE = [.3, .54], GRAIN = [.56, .62], ON = .68, RISE = [.7, .88], WORDS = [.76, .92];
    var part = function (r, p) { var v = (p - r[0]) / (r[1] - r[0]); return v < 0 ? 0 : v > 1 ? 1 : v; }, soft = function (v) { return v * v * (3 - 2 * v); };
    var size = function () { var w = Math.round(art.offsetWidth * Math.min(3, window.devicePixelRatio || 1)); if (cv.width !== w) cv.width = cv.height = w; };
    var trace = function (from, to, k) { for (var i = 0; i < from.length; i += 2) { var px = from[i] + (to[i] - from[i]) * k, py = from[i + 1] + (to[i + 1] - from[i + 1]) * k; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); };
    var tile = function () { var r = 229; x.beginPath(); x.moveTo(r, 0); x.arcTo(1024, 0, 1024, 1024, r); x.arcTo(1024, 1024, 0, 1024, r); x.arcTo(0, 1024, 0, 0, r); x.arcTo(0, 0, 1024, 0, r); x.closePath(); };
    var draw = function (p, now) {
      var m = part(MORPH, p), k = soft(m), grain = part(GRAIN, p), t = soft(part(TILE, p));
      x.setTransform(cv.width / 1024, 0, 0, cv.width / 1024, 0, 0); x.clearRect(0, 0, 1024, 1024);
      if (t) { x.save(); x.globalAlpha = t; x.translate(512, 512); x.scale(.9 + .1 * t, .9 + .1 * t); x.translate(-512, -512); tile(); x.fillStyle = '#000'; x.fill(); x.restore(); }
      if (m === 0) x.drawImage(pics[0], data.logo[0], data.logo[1], data.logo[2], data.logo[3]);
      else if (grain < 1) {
        x.fillStyle = '#fff';
        data.pieces.forEach(function (q) {
          x.beginPath(); trace(q.a, q.b, k);
          if (q.h && k < .5) { for (var c = [], i = 0; i < q.h.length; i += 2) c.push(q.c[0], q.c[1]); trace(q.h, c, k * 2); }
          x.fill('evenodd');
        });
      }
      if (grain) { x.save(); tile(); x.clip(); x.globalAlpha = grain; x.drawImage(lit ? pics[2] : pics[1], 0, 0, 1024, 1024); x.restore(); }
      if (lit && now - lit < FLARE) {   // full brightness at once, then the glow dies down to the plain dot
        var f = Math.pow(1 - Math.max(0, now - lit) / FLARE, 2), g = x.createRadialGradient(data.dot[0], data.dot[1], data.dot[2] * .5, data.dot[0], data.dot[1], data.dot[2] * 5.2);
        g.addColorStop(0, 'rgba(255,92,72,' + .95 * f + ')'); g.addColorStop(.22, 'rgba(255,59,48,' + .5 * f + ')'); g.addColorStop(1, 'rgba(255,59,48,0)');
        x.save(); tile(); x.clip(); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); x.restore();
      }
    };
    // big: how much larger (nearer) it starts; from: where its middle starts, with all of it just below the screen
    var climb = function (g, wide) { var F = g.phone, all = F.h / .8117; F.big = wide ? 1.35 : Math.min(1.4, g.W * .92 / (all * .66)); F.from = g.H + all * F.big * HIGH + 4; };
    // Where everything stands, measured once per size: in the middle first, then beside the phone (wide screens) or in a row above it (upright ones).
    var measure = function () {
      [art, words, head, say].forEach(function (e) { e.style.transform = ''; });
      var P = pin.getBoundingClientRect(), box = function (e) { var r = e.getBoundingClientRect(); return { l: r.left - P.left, t: r.top - P.top, w: r.width, h: r.height }; };
      var pics = head.querySelectorAll('img'), one = box(pics[0]), two = box(pics[pics.length - 1]), ink = { l: Math.min(one.l, two.l), r: Math.max(one.l + one.w, two.l + two.w) }, a = box(art), h = box(head), t = box(say);
      var g = { dy: P.height / 2 - (a.t + a.h / 2), W: P.width }, wide = P.width >= 700 && winW() >= winH(), w = ink.r - ink.l, ph, pw, k, top, under = note.offsetHeight + 12;   // under: the small line below the phone, and the space over it
      if (wide) {
        var room = Math.min(1180, P.width - 44), col = room / 2 - 24, dx = -room / 4;
        k = Math.min(1, col / w); var lost = h.h * (1 - k) / 2;
        g.art = [dx, lost, 1]; g.head = [dx, lost, k]; g.say = [dx, -lost];
        g.does = { l: P.width / 2 + dx - col / 2, t: t.t - lost, w: col };
        ph = Math.min(P.height - 48 - under, 760); pw = ph * 1266 / 2682;
        g.phone = { l: P.width / 2 + room / 4 - pw / 2, t: (P.height - ph - under) / 2 }; top = Math.min(g.phone.t, a.t);
      } else {
        var s = Math.max(52, Math.min(92, P.width * .14)), gap = s * .26, y = air(); k = Math.min(1, (P.width - 44 - s - gap) / w);
        var left = (P.width - s - gap - w * k) / 2, row = Math.max(s, h.h * k);
        g.art = [left + s / 2 - (a.l + a.w / 2), y + row / 2 - (a.t + a.h / 2), s / a.w];
        g.head = [left + s + gap + w * k / 2 - (ink.l + ink.r) / 2, y + row / 2 - h.h * k / 2 - h.t, k];
        // upright: the headline, the phone, the small line, and the button last, as in the sections after this one (Owen, 1-1: "Bad layout with the coming soon, make it below the phone")
        var from = y + row + 22; g.say = [0, y + row + 14 - t.t]; does.style.width = P.width - 44 + 'px';
        ph = P.height - from - under - 16 - does.offsetHeight - 12; pw = ph * 1266 / 2682;
        g.phone = { l: (P.width - pw) / 2, t: from }; g.does = { l: 22, t: from + ph + under + 16, w: P.width - 44 }; top = y;
      }
      does.style.left = g.does.l + 'px'; does.style.top = g.does.t + 'px'; does.style.width = g.does.w + 'px';
      slab.size(ph / .8117 * Math.min(3, window.devicePixelRatio || 1)); drew = -1; phone.style.height = ph + 'px'; phone.style.left = g.phone.l + 'px'; phone.style.top = g.phone.t + 'px';
      note.style.left = g.phone.l + pw / 2 + 'px'; note.style.top = g.phone.t + ph + 12 + 'px';
      g.phone.w = pw; g.phone.h = ph; g.H = P.height; climb(g, wide); head.style.transformOrigin = (ink.l + ink.r) / 2 - h.l + 'px 0'; g.top = top; g.wide = wide; return g;
    };
    // The logo starts in the middle of the screen; as the words come in below it, the icon rises to make room for them. p: the scroll, q: the phone's entrance, both 0 to 1.
    var place = function (p, q) {
      if (!geo) geo = measure();
      var w = soft(part(WORDS, p)), up = !geo.wide,
        u = Math.min(1, fly / DUR), s = q ? pose(u) : 0, on = function (p) { return q ? 1 - Math.pow(1 - u, p) : 0; },
        a = up ? on(3.4) : s, m = up ? on(3) : s, my = up ? on(1.5) : s,   // upright screens: the icon goes a little ahead and the headline climbs behind it, or the headline would cross the icon; all of it stops together
        v = function (n) { return n.toFixed(1); };
      art.style.transform = 'translate(' + v(geo.art[0] * a) + 'px,' + v(geo.dy * (1 - soft(part(RISE, p))) + geo.art[1] * a) + 'px) scale(' + (1 + (geo.art[2] - 1) * a).toFixed(4) + ')';
      words.style.transform = 'translateY(' + v(28 * (1 - w)) + 'px)'; words.style.opacity = w.toFixed(3);
      head.style.transform = 'translate(' + v(geo.head[0] * m) + 'px,' + v(geo.head[1] * my) + 'px) scale(' + (1 + (geo.head[2] - 1) * m).toFixed(4) + ')';
      say.style.transform = 'translate(' + v(geo.say[0] * m) + 'px,' + v(geo.say[1] * my) + 'px)';
      var seen = 1 - part(up ? [0, .13] : [.02, .2], q); say.style.opacity = seen.toFixed(3); say.style.visibility = seen < .02 ? 'hidden' : '';   // switched off once faded: Chrome could leave a ghost of the letters behind
      var i = Math.round(u * (LOW.length - 1)), lie = 1 - s, F = geo.phone, all = F.h / .8117, k = 1 + (F.big - 1) * lie;   // all: the side of the whole square picture
      var mid = F.t + F.h / 2, y = mid + (F.from - mid) * lie, over = y + LOW[i] * all * k - geo.H + 14;   // over: how far the phone still reaches past the bottom of the screen
      var dx = (geo.W / 2 + all * k * .05 - F.l - F.w / 2) * (geo.wide ? .06 : 1) * lie + (up ? 0 : (.08 + .18 * s) * geo.W * lie);   // comes in from farther right on wide screens, and keeps to the right until the headline has moved out of its way: clear of its last letters
      phone.style.transform = s === 1 || !q ? 'none' : 'translate(' + v(dx) + 'px,' + v(y - mid) + 'px) scale(' + k.toFixed(4) + ')';
      phone.classList.toggle('is-moving', s < 1); if (q && u !== drew) drew = slab.to(u) ? u : -1;   // the last frame stays under the still picture: Safari showed the page through for a moment while it swapped them
      dusk.style.opacity = ios ? Math.max(0, Math.min(1, over / 50)).toFixed(3) : 0; phone.style.visibility = q > 0 || p > .6 ? 'visible' : 'hidden';   // already there, unseen, while the words are up: Safari unpacks the big pictures then, and the landing only has to show them
      stand.style.visibility = q > 0 && slab.ready ? '' : 'hidden';
      stand.style.opacity = fly >= LANDED ? .001 : '';   // the still one has been seen: from now on the last picture, with the camera on its display, must not show through along the edge of the next page
      [].forEach.call(screens, function (e, i) { e.classList.toggle('is-on', i === +rolled); });
      var n = fly >= DUR; if (n !== popped) { popped = n; phone.classList.toggle('is-lit', n); }   // the flash is down until the phone has landed, then pops up
      does.style.transform = m === 1 || up ? 'none' : 'translate(' + v(geo.head[0] * (m - 1)) + 'px,' + v(geo.head[1] * (my - 1)) + 'px)';   // wide screens: rides in under the headline
      n = up ? u >= .92 : q >= .66; does.classList.toggle('is-on', n); note.classList.toggle('is-on', u >= .92);   // upright: only as everything settles; before that the phone is still where the button goes
    };
    var show = function (now) {
      if (at >= ON && !lit) lit = now; else if (at < ON) lit = 0;
      if (data && (at < 1 || drawn !== 1 || now - lit < FLARE + 50)) draw(drawn = at, now);   // the icon is finished once the phone comes in
      place(at, 1 - Math.pow(1 - Math.min(1, fly / DUR), SLOW));   // quick in, then it settles
    };
    var set = function (a, f, r) { if (stop) stop(); stop = null; at = a; fly = f; rolled = r; ready = a === 1; drawn = -1; lit = a === 1 ? -FLARE - 99 : 0; show(performance.now()); };
    var ios = window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none'), here = false;
    var unfold = function () { if (!here || ready || stop || !data) return; stop = play(UNFOLD + 100, function (t, now) { at = Math.min(1, t / UNFOLD); show(now); }, function () { stop = null; ready = true; }); };
    var plain = function () { data = null; app.classList.remove('is-live'); app.classList.add('is-plain'); [art, words, head, say, phone, stand, note, does].forEach(function (e) { e.style.cssText = ''; }); phone.classList.remove('is-moving'); };
    // The logo and the icon are four small files. They are fetched once the page is there, long before anyone gets here: on a slow line these screens stayed empty until they came.
    var few = null, small = function () { return few || (few = Promise.all([fetch('/assets/home/morph.json?v=1').then(function (r) { return r.json(); }), load('/assets/dv-logo.svg?v=2', true), load('/assets/home/app-icon-off.webp?v=1', true), load('/assets/home/app-icon.webp?v=1', true)])); };
    var early = function () { small().then(function (got) { if (!got[1] || !got[2] || !got[3]) few = null; }, function () { few = null; }); };   // (one did not come: asked for again at the section)
    var earlyOn = function () { whenCalm(early); }; if (document.readyState === 'complete') setTimeout(earlyOn); else window.addEventListener('load', earlyOn);
    var measured = function () { geo = null; size(); drawn = -1; show(performance.now()); };
    shot.app = { cell: app, pin: pin, first: function () { here = false; set(0, 0, false); }, last: function () { set(1, LANDED, true); }, seen: function () { here = true; unfold(); }, busy: function () { return !!here && !ready && !app.classList.contains('is-plain'); },
      size: function () { if (!broken) { app.classList.remove('is-plain'); app.classList.add('is-live'); measured(); unfold(); } }, plain: function () { var d = data; if (stop) stop(); stop = null; plain(); data = d; },
      steps: [function (over) {   // every second picture is enough to start: the rest arrive while it plays
        if (app.classList.contains('is-plain')) return over(); until(function () { return loaded; }, 2500, function () { stop = play(LANDED, function (t, now) { fly = t; show(now); }, function () { stop = null; over(); }); });
      }, function (over) { rolled = true; show(performance.now()); setTimeout(over, app.classList.contains('is-plain') ? 0 : 800); }],
      load: function () {
        if (this.asked) return; this.asked = true;
        whenCalm(function () {
          [].forEach.call(phone.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
          slab.onready = function () { loaded = true; }; slab.fetch().then(function (ok) { if (!ok) loaded = true; });
          small().then(function (got) { if (!got[1] || !got[2] || !got[3]) throw 0; pics = got.slice(1); data = got[0]; if (app.classList.contains('is-live')) { measured(); unfold(); } }).catch(function () { broken = true; plain(); stacks.forEach(function (s) { s.size(); }); });
        });
      } };
  })();

  // the scenes of the two parts, in the order they stand in the page
  if (shot.editor && shot.app && shot.cloud) soft = new Stack($('#software'), [shot.editor, shot.app, shot.cloud, shot.album, shot.lock]);
  if (shot.inside) lens = new Stack($('#lens'), [shot.inside], true);
  stacks.forEach(function (s) { s.size(); }); if (arrive) arrive();
})();
