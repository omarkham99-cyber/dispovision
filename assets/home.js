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
      try { if (sessionStorage.getItem('dv-home-tried') === live) return; sessionStorage.setItem('dv-home-tried', live); history.replaceState(Object.assign({}, history.state, { keep: true }), ''); } catch (e) { return; }   // (keep: the visitor stays where they are)
      location.reload();
    }).catch(function () {});
  };
  fresh(); window.addEventListener('pageshow', function (e) { if (e.persisted) { asked = 0; fresh(); } }); document.addEventListener('visibilitychange', function () { if (!document.hidden) fresh(); });

  // the style that lays a flat picture, w by t pixels, on four corners (left top, right top, right bottom, left bottom): a page on a display that is turned
  var lay = function (c, w, t) {
    var x1 = c[1][0] - c[2][0], x2 = c[3][0] - c[2][0], sx = c[0][0] - c[1][0] + c[2][0] - c[3][0], y1 = c[1][1] - c[2][1], y2 = c[3][1] - c[2][1], sy = c[0][1] - c[1][1] + c[2][1] - c[3][1], det = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / det, k = (x1 * sy - sx * y1) / det;
    return 'matrix3d(' + [(c[1][0] - c[0][0] + g * c[1][0]) / w, (c[1][1] - c[0][1] + g * c[1][1]) / w, 0, g / w, (c[3][0] - c[0][0] + k * c[3][0]) / t, (c[3][1] - c[0][1] + k * c[3][1]) / t, 0, k / t, 0, 0, 1, 0, c[0][0], c[0][1], 0, 1].map(function (v) { return v.toFixed(9); }).join(',') + ')';
  };

  // the room between the bar and a title, in pixels (home.css: --air)
  var air = function () { return parseFloat(getComputedStyle($('.dvh-ln'), '::after').height) || 0; };

  // ---------- one iPhone through three scenes: the app's moves to its place in the Cloud while the computer and the tablet fly out from behind it; then it zooms in, and the live album's two phones fly out ----------
  // (Owen, 1-1: "Why are these two separate section? I told you the iPhone from the first should become one of the iPhones in the second".)
  // The Cloud and the live album hold on one screen (home.css: .dvh-duo), and that screen lies over the end of the app's, which is still held there: for
  // `over` of scroll both are, and nothing but the iPhone is on both. Each move starts a little into its stretch and plays by itself, like the app's phone.
  // Scrolling back up plays it backward. (This stands before the jump links: they need the page at its full length.)
  var duo = $('.dvh-duo');
  if (duo && !still) (function () {
    var pin = $('.dvh-duo__pin', duo), A = $('.dvh-cloud', duo), B = $('.dvh-live', duo), here = $('#cloud'), to = $('#live-album'), wrap = [$('.dvh-wrap', A), $('.dvh-wrap', B)];
    var artA = $('.dvh-cloud__art', A), artB = $('.dvh-live__art', B), mac = $('.dvh-cloud__mac', A), tab = $('.dvh-cloud__pad', A), own = $('.dvh-cloud__phone', artA), side = $$('.dvh-live__side', artB);
    var app = $('.dvh-app'), stage = app && $('.dvh-app__pin', app), phone = app && $('.dvh-app__phone', app), roll = phone && $('.dvh-app__screen > img:last-child', phone);
    // The iPhone of all three: the app's page it comes with lies under the Cloud's page, which slides in over it as pages do in the app, and both lie under the
    // phone (its display is see-through). On the way to the Cloud it turns in toward the computer, on the way to the live album back to
    // the front: `cv` plays that, one still picture each stands at the two ends, and `quads` says where the corners of the display are (tools/phones.py).
    var hero = $('.dvh-duo__hero', artB), screen = $('.dvh-app__screen', hero), page = screen.lastElementChild, cv = $('.dvh-duo__turn', hero), ends = $$('img.dvh-cloud__body', hero), turn = new Seq(cv), turned = false, seen = -1;
    var quads = cv.getAttribute('data-quads').split(';').map(function (q) { return q.split(',').map(Number); }), LAST = quads.length - 1;
    var fit = function (q, W) {   // lays the flat page on the display: the four corners, in a phone W wide
      var H = W / RATIO; return lay([0, 2, 4, 6].map(function (i) { return [(q[i] * 2.5767 - .7883 - .02865) * W, (q[i + 1] * 1.232 - .116 - .0098) * H]; }), .9429 * W, .9779 * H);
    };
    var face = function (v) {   // v: how far it is turned, 0 (front) to 1 (in toward the computer)
      var i = Math.round(v * LAST), key = i + ' ' + base; if (key === seen) return; seen = key;
      if (i && i < LAST) turn.frame(i);
      screen.style.transform = i ? fit(quads[i], base) : ''; ends[0].style.opacity = i ? .001 : 1; ends[1].style.opacity = i === LAST ? 1 : .001; cv.style.opacity = i && i < LAST ? 1 : .001;   // the two not shown stay unpacked
    };
    new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); whenCalm(function () { turn.fetch().then(function () { turned = true; }); }); } }, { rootMargin: '350% 0px' }).observe(app || duo);
    var rest = function (w) { return [].filter.call(w.children, function (e) { return e !== artA && e !== artB; }); }, saysA = rest(wrap[0]), saysB = rest(wrap[1]), last = saysB[saysB.length - 1];
    // a: milliseconds of the way in that have played, MOVE: the iPhone's, OUT: when the computer and the tablet start, SPREAD: how long each takes
    var MOVE = 950, OUT = [240, 380], SPREAD = 850, IN = OUT[1] + SPREAD, GOA = .42, BACKA = .34, a = 0, wantA = false, over = 0, low = 0, slip = 0;   // low: how far this screen hangs below its pin while the way back still plays; slip: how far the app's had gone up when the way in began
    // t: the same for the live album. ZOOM, FLY: how many milliseconds each takes; WAIT: when the two fly out; GO, BACK: how far into the pin it starts, and how far back up it turns around; SIDE: their size next to the middle one's (the same: three iPhones of one size, turned like a three-part mirror; they were .88, and Owen, 1-1: "should be more similar size")
    var ZOOM = 950, WAIT = 800, FLY = 800, END = WAIT + FLY, GO = .2, BACK = .1, SIDE = 1, RATIO = .4781, t = -1, want = false, running = false, geo = null, was = '', lastTop = null, base = 0, again = 0;
    var part = function (a, b, p) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }, soft = function (p) { return p * p * (3 - 2 * p); }, px = function (n) { return n.toFixed(2) + 'px'; };
    var glide = function (p) { return p < .5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2; }, spring = function (p) { return 1 + 2.1 * Math.pow(p - 1, 3) + 1.1 * Math.pow(p - 1, 2); };
    var bar = function () { return parseFloat(getComputedStyle(pin).getPropertyValue('--ln')) || 0; };
    var box = function (e, top) { var x = 0, y = 0, w = e.offsetWidth, h = e.offsetHeight; for (var n = e; n && n !== (top || pin); n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x: x + w / 2, y: y + h / 2, w: w, h: h }; };   // the middle and the size, as laid out: what moves it does not count
    var joined = function () { return !!phone && !app.classList.contains('is-plain'); };
    var clear = function () { if (stage) { stage.style.opacity = stage.style.transform = ''; app.classList.remove('is-handed'); } };
    var plain = function () {
      geo = null; t = -1; over = 0; seen = -1; screen.style.transform = ''; duo.classList.remove('is-live'); pin.classList.remove('is-off'); duo.style.height = duo.style.marginTop = to.style.top = here.style.top = ''; pin.insertBefore(to, B); clear();
      [artA, artB, A, B, mac, tab, hero].concat(side, saysA, saysB).forEach(function (e) { e.style.cssText = ''; });
    };
    // The iPhone is laid out as large as it ever gets, and only ever made smaller from there: made larger, it would be blurred.
    var seat = function () {
      geo.app = over ? box(phone, stage) : geo.from; var w = Math.max(geo.at.w, Math.round(geo.app.w)); if (w === base) return; base = w;
      hero.style.width = px(w); hero.style.marginLeft = px(-w / 2); hero.style.top = px((geo.at.w - w) / RATIO / 2);
    };
    var size = function () {
      var now = winW() + ' ' + document.documentElement.clientHeight + ' ' + joined(); if (!duo.offsetWidth || now === was) return; was = now;
      if (winH() < 480) return geo ? plain() : undefined;   // a phone on its side
      duo.classList.add('is-live'); artB.style.height = ''; artA.style.width = '1px'; var H = A.offsetHeight; artA.style.width = '';   // H: the screen under the bar
      var W = pin.offsetWidth, shape = artA.offsetWidth / artA.offsetHeight, room = parseFloat(getComputedStyle(A, '::before').minHeight) || 0, high = Math.min(artA.offsetHeight, H - (wrap[0].offsetHeight - artA.offsetHeight) - 2 * room);   // room: free above the title, and as much under the button (home.css: --room)
      if (high < 150) return plain();
      artA.style.width = px(high * shape);
      // the middle phone: as high as the screen has room for. With no room for the button as well, that comes after it, and shows as the page goes on.
      var words = wrap[1].offsetHeight - artB.offsetHeight, foot = last.offsetHeight + parseFloat(getComputedStyle(artB).marginBottom), tall = H - words - 2 * room; if (tall < 320) tall = H - words + foot - room - 20;
      var c = Math.min(tall, 640) * RATIO, gap = Math.min(56, W * .035); if (c * (1 + 2 * SIDE) + 2 * gap > W - 24) c = Math.min(c, Math.max(W < 600 ? .355 * W : 0, (W - 24 - 2 * gap) / (1 + 2 * SIDE)));   // on a phone there is no room for three in a row: the two look out from behind the one in the middle
      c = Math.round(Math.max(c, 130)); var s = Math.round(c * SIDE);
      artB.style.height = px(c / RATIO);
      side.forEach(function (e) { e.style.width = px(s); e.style.marginLeft = px(-s / 2); e.style.top = px((c - s) / RATIO / 2); });
      var deep = joined() ? stage.offsetHeight : 0; over = Math.round(deep * .5); duo.style.marginTop = over ? px(-deep - over) : '';
      var far = Math.round(H * .8), all = Math.max(H, B.offsetHeight); duo.style.height = px(over + far + all); duo.appendChild(to); to.style.top = px(over + far); here.style.top = px(over);
      var mid = box(artB); geo = { far: far, from: box(own), at: { x: mid.x, y: mid.y, w: c }, mac: box(mac), tab: box(tab), out: Math.min((c + s) / 2 + gap, (W - s) / 2 - 7) };
      base = 0; seat(); if (!over) clear();
      if (t >= 0) draw();
    };
    var draw = function () {
      var away = !over || a >= IN, z = glide(part(0, ZOOM, t)), e = glide(part(0, MOVE, a)), F = geo.from, T = geo.at, x, y, w, off, on, end;
      if (away) { w = F.w * Math.pow(T.w / F.w, z); x = F.x + (T.x - F.x) * z; y = F.y + (T.y - F.y) * z; }
      else { w = geo.app.w * Math.pow(F.w / geo.app.w, e); x = geo.app.x + (F.x - geo.app.x) * e; y = geo.app.y + slip + (F.y - geo.app.y - slip) * e + low * (1 - e); }
      hero.style.transform = 'translate(' + px(x - T.x) + ',' + px(y - T.y) + ') scale(' + (w / base).toFixed(5) + ')'; hero.style.opacity = away || a > 0 ? 1 : .001;   // not seen yet, but kept unpacked
      page.classList.toggle('is-on', away || a > .3 * MOVE); face(away ? 1 - z : e);
      var big = w / F.w, gone = 1 - part(.06, .5, z);
      [[mac, geo.mac, 1.12], [tab, geo.tab, 1.3]].forEach(function (m, i) {
        var b = m[1], s = m[0].style, f = big * (1 + (m[2] - 1) * z), u = part(OUT[i], OUT[i] + SPREAD, a), o = spring(u);
        if (!away) { s.transform = 'translate(' + px((x - b.x) * (1 - o)) + ',' + px((y - b.y) * (1 - o)) + ') scale(' + (.3 + .7 * o).toFixed(4) + ')'; s.opacity = Math.max(.001, part(0, .16, u)).toFixed(3); return; }   // out from behind the iPhone
        s.transform = z ? 'translate(' + px(x + (b.x - F.x) * f - b.x) + ',' + px(y + (b.y - F.y) * f - b.y) + ') scale(' + big.toFixed(4) + ')' : ''; s.opacity = gone.toFixed(3);   // the view closes in on the iPhone: what stands around it moves out of the picture
      });
      if (over) {   // what else is on the app's screen leaves; its own iPhone is this one from the first moment on
        off = part(0, .3 * MOVE, a); app.classList.toggle('is-handed', a > 0); stage.style.opacity = a > 0 ? (1 - off).toFixed(3) : ''; stage.style.transform = a > 0 ? 'translateY(' + px(-26 * off) + ')' : '';
      }
      on = away ? 1 : soft(part(.5 * MOVE, 1.1 * MOVE, a)); off = part(0, .3 * ZOOM, t);
      saysA.forEach(function (n) { n.style.opacity = (on * (1 - off)).toFixed(3); n.style.transform = on < 1 ? 'translateY(' + px(26 * (1 - on)) + ')' : off ? 'translateY(' + px(-26 * off) + ')' : ''; });
      on = soft(part(.5 * ZOOM, 1.05 * ZOOM, t)); end = soft(part(WAIT + .45 * FLY, END, t));
      saysB.forEach(function (n) { var p = n === last ? end : on; n.style.opacity = p.toFixed(3); n.style.transform = p < 1 ? 'translateY(' + px(26 * (1 - p)) + ')' : ''; });
      var u = part(WAIT, END, t), o = u ? spring(u) : 0;   // like the side panels of a three-part mirror, they unfold to the left and the right of the middle one
      side.forEach(function (n, i) { var d = i ? 1 : -1; n.style.transform = 'translateX(' + px(d * geo.out * o) + ') scale(' + ((.8 + .2 * o) * (.62 + .38 * o)).toFixed(4) + ',' + (.8 + .2 * o).toFixed(4) + ')'; n.style.visibility = u ? 'visible' : 'hidden'; });
      A.style.visibility = t >= ZOOM ? 'hidden' : ''; A.style.pointerEvents = away ? '' : 'none'; B.style.pointerEvents = t >= ZOOM ? '' : 'none';
      hero.style.willChange = running ? '' : 'auto';   // at rest it is drawn anew at the size it has
      hold();
    };
    // NOTHING COMES AFTER THIS SCREEN UNTIL IT HAS PLAYED (Owen, 1-1: "if you scroll too fast, the footer comes up without the phone animation even finishing, that should never happen"):
    // until then the page simply ends here (home.css: html.dvh-wait), so the fastest swipe stops at the scene, and what comes next is there the moment the two iPhones have landed.
    var hold = function () { document.documentElement.classList.toggle('dvh-wait', !!geo && !!duo.offsetWidth && !(want && t === END)); };
    var still2 = function () { return (!over || a === (wantA ? IN : 0)) && t === (want ? END : 0); };
    // The app's iPhone has landed, and its second page has slid in and been seen: only then is it the same picture as this one. And every screen of the scene is here, unpacked: none flies out black.
    var shots = $$('img', duo), asked = false, here2 = false;
    var come = function () { if (!asked && shots.every(function (i) { return i.complete && i.naturalWidth; })) { asked = true; Promise.all(shots.map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })).then(function () { here2 = true; }); } return here2 && turned; };
    var ready = function (y) { return y > over || phone.classList.contains('is-lit') && roll.classList.contains('is-on') && performance.now() - (phone.dvTurned || 0) > 1300 && come(); };
    var tick = function () { if (zoomed()) return;
      if (!duo.offsetWidth) return hold(); size(); if (!geo) return hold();
      var r = duo.getBoundingClientRect(), y = bar() - r.top, p = (y - over) / geo.far;
      if (ios && r.top !== lastTop) { var down = lastTop === null || r.top < lastTop; lastTop = r.top; pin.classList.toggle('is-off', y - (r.height - pin.offsetHeight) > (down ? 1 : 4)); }
      if (over && !a) { seat(); slip = Math.min(0, over - y); } low = Math.min(0, y);
      if (t < 0) { want = p >= GO; wantA = !over || y >= GOA * over; t = want ? END : 0; a = wantA ? IN : 0; return draw(); }   // opened below this point: it has played
      if (p >= GO) want = true; else if (p < BACK) want = false;
      if (over) { if (y < BACKA * over) wantA = false; else if (y >= GOA * over && !wantA) { if (a || ready(y)) wantA = true; else { clearTimeout(again); again = setTimeout(tick, 90); } } } else wantA = true;
      if (want) wantA = true;
      hold();
      if (r.top > winH() || r.bottom < 0) { if (!still2()) { t = want ? END : 0; a = wantA ? IN : 0; draw(); } return; }   // out of sight: nothing to play
      if (running || still2()) return; running = true; var then = performance.now();
      requestAnimationFrame(function step(now) {
        var d = Math.max(0, Math.min(50, now - then)); then = now; if (!geo) { running = false; return; } if (a < IN) low = Math.min(0, bar() - duo.getBoundingClientRect().top);
        if (over && a < IN && wantA) a = Math.min(IN, a + d); else if (want) t = Math.min(END, t + d); else if (t > 0) t = Math.max(0, t - d * 1.7); else if (over && !wantA) a = Math.max(0, a - d * 1.7);   // one after the other, and back the same way
        running = !still2(); draw(); if (running) requestAnimationFrame(step);
      });
    };
    var ios = window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none');
    document.addEventListener('scroll', tick, { passive: true, capture: true }); window.addEventListener('resize', tick); tick();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { was = ''; tick(); });
  })();

  // ---------- the bar's jump links ----------
  // The theme scrolls the body and has its own handler for "#" links, which lands in the wrong place on this page; these go straight to their section.
  // The two things to buy at the top (Lens, Software): the one picked is what the page goes on with below. The browser remembers it for this visit (history.state),
  // never in the address: with #lens there, a reload opened the page in the middle (Owen 12-31: "when I reload it why does it jump right to the 2nd section?").
  // A click on one of the two only picks it: it lights up, the part below becomes that one's, and the page stays where it is (Owen, asked on 12-31 what a click
  // should do: "Stay on page 1"; "should not scroll, auto to page 2" had been read as "go to page 2 by itself"). A reload starts at the top.
  // ON PHONES TOO: a tap never opens anything ("It should not change the page when you click it", Owen, 1-1). There the two are a page of their own (home.css),
  // and a swipe up brings the lit one in from the right; the browser's Back or the bar's logo slides it out again ("make it come in from the right on mobile").
  var root = $('.dvh'), picks = $$('.dvh-two__a'), html = document.documentElement, phone = window.matchMedia('(max-width: 699px) and (pointer: coarse)'), into = $('.dvh-two__go');   // into: the way in for a screen reader, which cannot swipe
  var choose = function (name) {
    if (!picks.length) return;
    root.setAttribute('data-on', name);
    picks.forEach(function (a) { var on = a.getAttribute('data-pick') === name; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (into) { into.setAttribute('href', '#' + name); into.textContent = 'Go to ' + name; }
    window.dispatchEvent(new Event('resize'));   // what was out of the page is measured again, now that it has a place in it
    if (turnHero) turnHero();   // the lens faces the visitor only while it is the one picked
  };
  var top = function (y) { [window, document.body].forEach(function (e) { e.scrollTo({ top: y || 0, behavior: 'instant' }); }); };   // on wide screens the theme scrolls the body
  var open = function (name) { if (name) root.setAttribute('data-open', name); else root.removeAttribute('data-open'); choose(name || root.getAttribute('data-on')); if (name) document.getElementById(name).scrollIntoView({ behavior: 'instant', block: 'start' }); else top(); };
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
    var go = window.DVopen || {}, to = go.to && document.getElementById(go.to), land = function () { to.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    if (to && !(phone.matches && to.classList.contains('dvh-part'))) {   // a link to one of the sections: there at once, and once more when everything has its size, unless the visitor has moved on
      land(); var moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { moved = true; }, { passive: true, once: true }); });
      window.addEventListener('load', function () { if (!moved) land(); });
    } else if (go.y) top(go.y);
    window.addEventListener('pagehide', function () { try { history.replaceState(Object.assign({}, history.state, { y: Math.round(window.scrollY || document.body.scrollTop) }), ''); } catch (e) {} });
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
    if (t.id === 'top') { document.body.scrollTo({ top: 0, behavior: how }); window.scrollTo({ top: 0, behavior: how }); } else t.scrollIntoView({ behavior: how, block: 'start' });
  }, true);

  // ---------- one line for all moving pictures: what is on the screen comes first ----------
  // Every movement asks here for its pictures. On a slow line they used to share it out among all of them, and the last lens stood behind 11 MB of pictures of a part long gone by
  // (Owen, 1-1: "it's been like 3 minutes now and the bottom lens still has not shown"). Now the nearest movement goes first, with the few pictures it can start with, and when the visitor
  // has moved on, pictures on their way to a part far off are called back.
  var line = (function () {
    var list = [], out = [], held = 0, wait = 0;
    var far = function (q) { if (!q.cv.offsetWidth) return q.out ? q.out() : 99; var r = q.cv.getBoundingClientRect(), H = winH(); if (r.top > H || r.bottom < 0) return .3 + (r.top > H ? r.top - H : -2 * r.bottom) / H;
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
    var x = cv.getContext('2d'), n = +cv.getAttribute('data-n'), dir = cv.getAttribute('data-dir'), ext = cv.getAttribute('data-ext') || 'webp', frames = [], self = this;
    // Phones, and anyone who asked their browser to save data, get the lighter set: fewer and smaller pictures.
    var net = navigator.connection, light = cv.getAttribute('data-dir-s') && (winW() < 700 || (window.matchMedia('(pointer: coarse)').matches && winH() < 500) || (net && net.saveData));
    if (light) { dir = cv.getAttribute('data-dir-s'); n = +cv.getAttribute('data-n-s') || n; }
    // Big screens with fine pixels (tablets, Retina laptops) get the sharp set (data-dir-x): each picture is as large as it is shown there.
    else if (cv.getAttribute('data-dir-x') && (window.devicePixelRatio || 1) >= 1.5) dir = cv.getAttribute('data-dir-x');
    this.light = !!light;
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
    var open = function (b) { return (flat ? createImageBitmap(b) : load(URL.createObjectURL(b))).catch(function () { return null; }); };
    // While the pictures are still arriving, the nearest one that has arrived stands in.
    this.frame = function (i) { i = Math.max(0, Math.min(n - 1, i)); for (var d = 0, f, j; d < n; d++) { j = frames[i - d] ? i - d : i + d; f = frames[j]; if (f) { self.draw(f, box && box[j]); return true; } } return false; };
    this.has = function (i) { return !!frames[i]; };
    this.still = function (attr) { return load(cv.getAttribute(attr)).then(function (img) { self.draw(img); return img; }); };
    this.fetch = function () {
      if (self.loading) return self.loading;
      // The pictures come in bundles (tools/pack_pictures.py): every 16th first, then the ones between, so the movement plays from the start and gets finer as more arrive. In the first bundle or two
      // (need) are those it can start with (see able). They lie on the store's fast host; a bundle that fails is asked for once more, from this site.
      var packs = (window.DVpacks || {})[dir] || [], first = move ? 8 : 16, done = 0, good = 0, need = 0, todo = packs.map(function (p, k) { for (var j = 1; j < p.length; j += 3) if ((p[j] - from) % first === 0 || (move && p[j] === n - 1)) need = k + 1; return k; }); frames = new Array(n);
      return (self.loading = new Promise(function (ok) {
        self.ask = { cv: cv, todo: todo, need: need,
          // Each picture is taken out as soon as it has arrived; the bundle may still be on its way.
          get: function (k, signal, again) {
            var p = packs[k], j = 1, had = [], size = 0, all = [], mine = frames;
            var take = function () { for (; j < p.length && size >= p[j + 1] + p[j + 2]; j += 3) if (!mine[p[j]]) all.push(one(p[j], new Blob(had).slice(p[j + 1], p[j + 1] + p[j + 2], 'image/' + ext))); };
            var one = function (i, b) { return open(b).then(function (img) { if (!img) return; if (mine !== frames || mine[i]) { if (img.close) img.close(); return; } mine[i] = img; self.here = ++good; if (self.onframe) self.onframe(); }); };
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

  // ---------- inside: the lens starts in pieces and comes together as the page scrolls ("don't change the animation just extend and
  //            reverse it"). The frames are numbered whole lens first, so the scroll runs through them from the last to the first. ----------
  var inCv = $('#dvh-in-seq'), inSec = $('.dvh-in');
  if (inCv && inSec) {
    var parts = new Seq(inCv), first = null, last = null, shown = -1;
    if (still) { parts.still('data-rest'); inSec.classList.add('is-apart'); }
    else {
      whenCalm(function () {
        // first the lens in pieces, which it opens with; the whole one (the largest, for the end) once its movement is half there
        line.add({ cv: inCv, need: 1, todo: ['data-rest', 'data-first'], get: function (a, signal) { return picture(inCv.getAttribute(a), signal).then(function (i) { return i && i.decode ? i.decode().then(function () { return i; }, function () { return i; }) : i; }); },
          put: function (a, img) {
            if (a === 'data-first') { first = img; if (shown <= 0) { shown = -1; show(Math.round(at < 0 ? 0 : at)); } }
            else { last = img; if (shown === parts.n - 1) { shown = -1; show(parts.n - 1); } paint(); }
          } });
      });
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
      // where the section holds on screen: one bar's height below the top (--ln; the pin's own "top" is "auto" while it is taken off, below)
      var pinTop = function () { var c = getComputedStyle(pin); return parseFloat(c.getPropertyValue('--ln')) || parseFloat(c.top) || 0; };
      var where = function () { var r = inSec.getBoundingClientRect(), room = r.height - pin.offsetHeight, top = pinTop(); return room > 0 ? Math.max(0, Math.min(1, (top - r.top) / room)) : 0; };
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
      // iPhone and iPad Safari cut pinned content off at the clock line, also after the pin has let go at the end of the section. Past that point
      // the pin is taken off (.is-off, home.css): same place on the page, but now ordinary content that passes under the clock whole. Both ways of
      // placing it look the same from the moment it lets go until the lens reaches the clock, so the switch is made as early as possible in each
      // direction: on the way down as soon as it lets go, on the way up as soon as the lens is clear of the clock.
      var lastTop = null;
      var unpin = function () {
        if (!inSec.offsetHeight) return;
        var r = inSec.getBoundingClientRect(), ln = pinTop(), past = (ln - r.top) - (r.height - pin.offsetHeight);   // how far the page has moved since the pin let go
        var down = lastTop === null || r.top < lastTop; if (r.top === lastTop) return; lastTop = r.top;
        if (!geo) grow(at < 0 ? 0 : at / (parts.n - 1));
        var clear = ln + geo.mid - art.offsetWidth * geo.s / 2 - 66;   // the grown lens's top, measured from the clock line
        pin.classList.toggle('is-off', past > (down ? 1 : Math.max(4, clear - 12)));
      };
      var tick = ios ? function () { unpin(); paint(); } : paint;
      document.addEventListener('scroll', tick, { passive: true, capture: true }); window.addEventListener('resize', function () { geo = null; tick(); if (at >= 0) grow(at / (parts.n - 1)); });   // the theme scrolls the body, so the scroll is caught on its way down
      parts.onframe = function () { if (!running) { shown = -1; show(Math.round(at < 0 ? 0 : at)); } };
      new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); whenCalm(function () { parts.fetch().then(function () { shown = -1; show(Math.round(at < 0 ? 0 : at)); }); }); } }, { rootMargin: '150% 0px' }).observe(inSec);
      tick();
    }
  }

  // ---------- the last scene of the software part: a roll of film is loaded on the iPhone ----------
  // It plays every time it is reached, not only the first. Its pictures (evenly spaced in time) come as it gets near. The footer waits for it: until it has played,
  // the page ends there (`wait`: a class on <html>, see home.css). cv: the canvas; art: what has to be in view; MS: how long it takes; near: what brings the pictures in, when that is not `art`.
  var finale = function (cv, art, MS, wait, near) {
    if (!cv || still || !window.IntersectionObserver) return;
    var run = null, seen = false, played = false, late = 0, hold = function (on) { document.documentElement.classList.toggle(wait, on); };
    var over = function () { played = true; clearTimeout(late); art.classList.remove('is-turning'); hold(false); if (run) run.drop(); };
    var go = function () {
      if (!seen || played || !run || !run.ready || run.on) return; run.on = true; clearTimeout(late); var t0 = null, me = run;
      requestAnimationFrame(function tick(now) {
        if (run !== me) return; if (t0 === null) t0 = now; var u = (now - t0) / MS;
        if (u >= 1) return over(); me.frame(Math.round(u * (me.n - 1))); requestAnimationFrame(tick);
      });
    };
    hold(true);
    new IntersectionObserver(function (e) {   // near: a screen and a half away
      e = e[e.length - 1];
      if (!e.isIntersecting) { if (run) { run.drop(); run = null; } played = seen = false; clearTimeout(late); art.classList.remove('is-turning'); hold(true); return; }
      if (run) return; var me = run = new Seq(cv);
      me.onframe = function () { if (!me.up && me.has(0) && run === me && !played) { me.up = true; me.frame(0); art.classList.add('is-turning'); } };
      me.fetch().then(function (ok) { if (run !== me || played) return; if (ok) go(); else over(); });
    }, { rootMargin: '150% 0px' }).observe(near || art);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen && !played && run && !run.on) { clearTimeout(late); late = setTimeout(over, 5000); go(); } }, { threshold: .55 }).observe(art);   // a slow line: after five seconds the last picture simply stands there
  };
  var film = $('.dvh-lock__film'), lockArt = $('.dvh-lock__art');
  if (film) {   // the drawing lies on the display, which is turned: 15 drawings a second, as in the app (it ran twice as fast, and Owen, 1-2: "why does the film lock animation play so fast?")
    var flat = function () { var w = lockArt.offsetWidth, c = film.getAttribute('data-quad').split(',').map(function (v) { return v * w; }); if (w) film.style.transform = lay([[c[0], c[1]], [c[2], c[3]], [c[4], c[5]], [c[6], c[7]]], film.offsetWidth, film.offsetHeight); };
    if (window.ResizeObserver) new ResizeObserver(flat).observe(lockArt); flat();
    finale(film, lockArt, 6800, 'dvh-load', $('.dvh-lock'));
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

  // ---------- the editor: its window stays on screen. In the small view the edit plays by itself: exposure, then contrast. The first swipe makes the photo grow to its large place, the next one turns it black and white ----------
  // (Owen, 1-1: "The desktop editor should go from exp to contrast in the small screen. The first swipe should animate the image getting bigger".)
  var ed = $('.dvh-ed');
  if (ed && !still) (function () {
    var pin = $('.dvh-ed__pin', ed), art = $('.dvh-ed__art', ed), pics = $$('.dvh-ed__art picture', ed), steps = $$('.dvh-ed__steps img', ed), zoom = document.createElement('picture'), n = 0, lastTop = null, ios = window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none');
    zoom.className = 'dvh-ed__zoom'; pics[1].after(zoom); zoom.innerHTML = pics[1].innerHTML; $('img', zoom).alt = '';   // (a clone of it loaded the picture at once, on every visit)
    // AT: how far into the pin the photo grows, and turns black and white; WHEN: milliseconds to each step of the edit. done: steps shown, -1: not started. swiped: a new swipe since the edit started
    var AT = [.15, .6], WHEN = [700, 1150, 1850, 2450, 2900], done = -1, timer = 0, swiped = false, lastWheel = 0, grown = 0, later = 0, GROW = 1400, plays = 0;
    var step = function (i) { done = i; steps.forEach(function (e, j) { e.classList.toggle('is-on', j === i - 1); }); };
    var end = function () { clearTimeout(timer); step(steps.length); };
    var play = function () {
      if (done >= 0) return; step(0); swiped = false; var turn = ++plays, come = Promise.all([$('img', pics[0])].concat(steps).map(function (i) { i.loading = 'eager'; return i.decode ? i.decode().catch(function () {}) : 0; }));
      Promise.race([come, new Promise(function (ok) { setTimeout(ok, 3000); })]).then(function () { if (turn === plays && done === 0) run(); });
    };
    var run = function () {
      var from = performance.now();
      (function next() { timer = setTimeout(function () { step(done + 1); if (done < steps.length) next(); else tick(); }, Math.max(0, WHEN[done] - (performance.now() - from))); })();
    };
    var tick = function () { if (zoomed()) return;
      var r = ed.getBoundingClientRect(), room = r.height - pin.offsetHeight; if (room <= 0) return;
      var ln = parseFloat(getComputedStyle(pin).getPropertyValue('--ln')) || 0, y = ln - r.top, p = y / room, i = p < AT[0] ? 0 : p < AT[1] ? 1 : 2;
      if (done < 0 && i) end();   // opened below the small view
      if (i && !n && done < steps.length) { if (swiped) end(); else i = 0; }   // still gliding from the swipe that brought it here: the edit plays to its end first
      if (i && !n) grown = performance.now();
      var left = i === 2 && n < 2 ? GROW - (performance.now() - grown) : 0; if (left > 0) { i = 1; clearTimeout(later); later = setTimeout(tick, left + 20); }   // a hard swipe: the large photo is seen first all the same
      if (i !== n) { n = i; pics.forEach(function (e, j) { e.classList.toggle('is-on', j <= i); }); zoom.classList.toggle('is-on', i > 0); }
      // iPhone and iPad Safari: taken off its pin once it has let go, so it passes under the clock whole (see the lens above)
      if (ios && r.top !== lastTop) { var down = lastTop === null || r.top < lastTop; lastTop = r.top; pin.classList.toggle('is-off', y - room > (down ? 1 : 4)); }
    };
    window.addEventListener('touchstart', function () { swiped = true; }, { passive: true }); window.addEventListener('keydown', function () { swiped = true; });
    window.addEventListener('wheel', function (e) { if (e.ctrlKey) return; if (e.timeStamp - lastWheel > 220) swiped = true; lastWheel = e.timeStamp; }, { passive: true });   // a pause before it: a new turn of the wheel, not the last one running out
    document.addEventListener('scroll', tick, { passive: true, capture: true }); window.addEventListener('resize', tick); tick();
    new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); pics.concat(zoom).map(function (p) { return $('img', p); }).concat(steps).forEach(function (i) { i.loading = 'eager'; }); } }, { rootMargin: '150% 0px' }).observe(ed);
    new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) play(); }, { threshold: .7 }).observe(art);
    new IntersectionObserver(function (e) { var l = e[e.length - 1]; if (!l.isIntersecting && l.boundingClientRect.top >= 0) { clearTimeout(timer); step(0); done = -1; } }).observe(ed);   // back above it: it plays again the next time
  })();

  // ---------- the phone app: the DispoVision logo unfolds into the app's icon as the page scrolls ----------
  // The section holds on screen like the lens above. Each letter slides into its own stretch of the icon's outline (points from tools/morph.py),
  // the app's own icon takes over, the red dot switches on like a flash light (Owen 12-22: "turned on" once the shape is formed), and the words
  // come in. A little further down the phone's entrance starts and plays by itself (Owen 12-22: "just be an animation trigger, not the animate on
  // scroll"): the icon and the headline move left while a phone rises lying flat and stands up to face the page. Scrolling on changes the app's page.
  // Scrolling back up sends the phone out again, then folds the icon back into the logo. With scripts off, or reduced motion, the icon, the words, and the phone are simply there.
  var app = $('.dvh-app');
  if (app && !still && window.fetch) (function () {
    var pin = $('.dvh-app__pin', app), art = $('.dvh-app__art', app), words = $('.dvh-app__words', app), cv = $('.dvh-app__cv', app), x = cv.getContext('2d');
    var head = $('.dvh-h', words), say = $('.dvh-say', words), does = $('.dvh-app__does', app), note = $('.dvh-app__note', app), phone = $('.dvh-app__phone', app), screens = app.querySelectorAll('.dvh-app__screen > img');
    // `at` runs 0 to 1 while the logo becomes the icon, then on to 2 while the phone is there. TAIL: the second part's share of the section's height (home.css: 170 of 420vh).
    var TAIL = 170 / 420, IN = .12, STEPS = [0, .6], step = -1;   // IN: where in the second part the phone's entrance starts; STEPS: where each of the app's screens comes up
    // The entrance runs on the clock. fly: how many milliseconds of it have played; HOLD: how long the first screen stays before the next may come; BACK: the way out is this much faster
    var DUR = 1650, HOLD = 900, BACK = 2.4, SLOW = 1.3, fly = 0, want = false, asked = 0, loaded = false, last = 0, drew = -1, hold = 0, popped = false;   // SLOW: how much it slows down toward the end. hold: the phone may not leave before this time (the roll is sliding away, the flash is going down)
    // The phone's way in is one movement: it rises, stands up, and swivels to face the page all at once, on one curve (pose), from the first picture to
    // the last (Owen 12-23: "It should all be swiveling and moving up at the same time"; before, it rose lying flat and only then stood up).
    // LOW: how far below the middle of each picture the phone reaches. One picture per refresh of the screen: DUR is LOW.length - 1 refreshes at 60 a
    // second, and the pictures have the same curve in them (tools/iphone.py: pose).
    // The icon and the headline move on the same curve, so everything starts and stops together (Owen 12-23: "They should be synced up").
    var stand = $('.dvh-app__stand', app), seq = new Seq(stand), LOW = stand.getAttribute('data-low').split(',').map(Number), HIGH = .5 - stand.getAttribute('data-box').split(',')[1] / 300;
    var pose = function (u) { return 1 - (1 - u) * (1 - u); };
    // iPhone and iPad Safari cut pinned things off in a straight line above the address bar: the rising phone fades into the page there instead
    var dusk = pin.appendChild(document.createElement('span')); dusk.className = 'dvh-app__dusk';
    var data = null, pics = null, geo = null, at = -1, goal = 0, drawn = -1, running = false, lit = 0, FLARE = 620;   // lit: when the dot went on (0: it is off)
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
      phone.style.height = ph + 'px'; phone.style.left = g.phone.l + 'px'; phone.style.top = g.phone.t + 'px';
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
      phone.classList.toggle('is-moving', s < 1); if (q && i !== drew) drew = seq.frame(i) && seq.ready ? i : -1;   // the last frame stays under the still picture: Safari showed the page through for a moment while it swapped them
      dusk.style.opacity = ios ? Math.max(0, Math.min(1, over / 50)).toFixed(3) : 0; phone.style.visibility = q > 0 || p > .6 ? 'visible' : 'hidden';   // already there, unseen, while the words are up: Safari unpacks the big pictures then, and the landing only has to show them
      stand.style.visibility = q > 0 && (s < 1 || seq.has(LOW.length - 1)) ? '' : 'hidden';   // landed before the last picture came (slow connection): the tilted one standing in for it must not show behind the phone
      stand.style.opacity = fly >= DUR + HOLD ? .001 : '';   // the still one has been seen: from now on the last picture, with the camera on its display, must not show through along the edge of the next page
      var n = 0; while (n + 1 < STEPS.length && fly >= DUR + HOLD && at >= 1 + STEPS[n + 1]) n++;
      if (n !== step) { if (n < step) hold = performance.now() + 600; step = n; phone.dvTurned = performance.now(); [].forEach.call(screens, function (e, i) { e.classList.toggle('is-on', i === n); }); }
      // the flash is down until the phone has landed, then pops up, and goes down again before the phone leaves
      n = want && fly >= DUR; if (n !== popped) { popped = n; phone.classList.toggle('is-lit', n); if (!n) hold = Math.max(hold, performance.now() + 220); }
      does.style.transform = m === 1 || up ? 'none' : 'translate(' + v(geo.head[0] * (m - 1)) + 'px,' + v(geo.head[1] * (my - 1)) + 'px)';   // wide screens: rides in under the headline
      n = up ? u >= .92 : q >= .66; does.classList.toggle('is-on', n); note.classList.toggle('is-on', u >= .92);   // upright: only as everything settles; before that the phone is still where the button goes
    };
    var bar = function () { return parseFloat(getComputedStyle(pin).getPropertyValue('--ln')) || 0; };
    var where = function () { var r = app.getBoundingClientRect(), room = r.height - pin.offsetHeight; if (room <= 0) return 0; var tail = r.height * TAIL, y = bar() - r.top, p = y / (room - tail); return p <= 1 ? Math.max(0, p) : 1 + Math.min(1, (y - room + tail) / tail); };
    // While the phone comes in or leaves, the page does not scroll. The section is pinned there, so moving the scroll back to one spot in it shows nothing.
    // On a phone the window scrolls, and is simply switched off. On a computer <body> scrolls: Safari on a Mac went on pushing a switched-off page up
    // and down by up to 70 px, so there the section is fixed on the screen, and what is left of the scroll runs out behind it.
    var held = null, KEYS = { ' ': 1, PageDown: 1, PageUp: 1, ArrowDown: 1, ArrowUp: 1, Home: 1, End: 1 };
    var quiet = function (e) { if (e.ctrlKey && e.type === 'wheel') return; if (e.cancelable && (e.type !== 'keydown' || KEYS[e.key])) e.preventDefault(); };
    var jump = function (far) { if (Math.abs(held.box.scrollTop - held.y) > far) held.box.scrollTo({ top: held.y, behavior: 'instant' }); };
    var free = function () {
      if (!held) return; jump(0); pin.classList.remove('is-held'); held.box.style.removeProperty('overflow-y'); document.documentElement.classList.remove('dvh-held'); held = null;
      ['wheel', 'keydown'].forEach(function (t) { window.removeEventListener(t, quiet, { capture: true }); });
    };
    var freeze = function (p, out) {   // p: the place to hold, on the scale of `at`; out: the phone is leaving
      var r = app.getBoundingClientRect(), room = r.height - pin.offsetHeight, tail = r.height * TAIL, y = bar() - r.top; if (held || y < 0 || y > room) return;   // only while the section is pinned
      var b = document.body, box = b.scrollTop > 0 ? b : document.scrollingElement;
      held = { box: box, y: Math.round(box.scrollTop + room - tail + (p - 1) * tail - y), p: p, at: performance.now(), out: out };
      document.documentElement.classList.add('dvh-held');
      if (box === b) pin.classList.add('is-held'); else box.style.setProperty('overflow-y', 'hidden', 'important');
      ['wheel', 'keydown'].forEach(function (t) { window.addEventListener(t, quiet, { capture: true, passive: false }); });
      jump(0);
    };
    var show = function (now, first) {
      if (at >= ON && !lit) lit = first ? -FLARE : now; else if (at < ON) lit = 0;   // opened with the section already past this point: the dot is on, without the flare
      if (at < 1 || drawn !== 1 || now - lit < FLARE + 50) draw(drawn = Math.min(1, at), now);   // the icon is finished once the phone comes in
      place(Math.min(1, at), 1 - Math.pow(1 - Math.min(1, fly / DUR), SLOW));   // quick in, then it settles
    };
    var paint = function () {
      if (!data) return; if (held) { jump(held.box === document.body ? 240 : 1); goal = held.p; } else goal = where();
      if (at >= 0 && !held) {
        if (loaded && fly < DUR && goal >= 1 + IN) freeze(Math.min(goal, 1 + IN + .04)); else if (fly >= DUR && goal < 1 + IN - .08) freeze(Math.max(goal, 1 + IN - .1), true);
        if (held) goal = held.p;
      }
      if (at < 0) { at = goal; want = at >= 1 + IN; fly = want ? DUR + HOLD : 0; app.classList.add('is-live'); show(performance.now(), true); return; }   // opened below this point: the phone is already there
      if (running || (at === goal && !(lit && performance.now() - lit < FLARE))) return; running = true; last = performance.now();
      requestAnimationFrame(function step(now) {
        var to = fly && goal < 1 ? 1 : goal, d = to - at, gone = Math.max(0, Math.min(50, now - last)); last = now; if (gone > 12) gone = Math.round(gone * .06) / .06;   // whole refreshes: the browser's clock is a little uneven, and that would show a picture twice
           // on the way back up the icon waits until the phone has left
        at = Math.abs(d) < .0008 ? to : at + d * .22;   // glides to where the scroll is, like the lens
        if (at >= 1 + IN) { if (!want) { want = true; asked = now; } } else if (at < 1 + IN - .08) want = false;
        if (!want) { if (now > hold) fly = Math.max(0, Math.min(fly, DUR) - gone * BACK); } else if (fly || loaded || now - asked > 2500) fly = Math.min(DUR + HOLD, fly + gone);   // starts once its pictures are here
        if (held && (now - held.at > 4500 || (held.out ? !fly : fly >= DUR + 200))) { free(); goal = where(); }   // the flash has popped up, or the phone has gone
        show(now);
        if (held || at !== goal || (lit && now - lit < FLARE) || fly !== (want ? DUR + HOLD : 0)) requestAnimationFrame(step); else running = false;
      });
    };
    // iPhone and iPad Safari: taken off its pin once it has let go, so the icon passes under the clock whole (see the lens above)
    var ios = window.CSS && CSS.supports && CSS.supports('-webkit-touch-callout', 'none'), lastTop = null;
    var unpin = function () {
      var r = app.getBoundingClientRect(), ln = bar(), past = (ln - r.top) - (r.height - pin.offsetHeight), down = lastTop === null || r.top < lastTop;
      if (r.top === lastTop) return; lastTop = r.top;
      pin.classList.toggle('is-off', past > (down ? 1 : Math.max(4, ln + (geo ? geo.top : 0) - 78)));
    };
    var tick = function () { if (zoomed()) return; if (!app.offsetHeight) return; if (ios) unpin(); paint(); };   // no height: out of the page while Lens is picked
    document.addEventListener('scroll', tick, { passive: true, capture: true });
    window.addEventListener('resize', function () { if (!data || !app.offsetHeight) return; geo = null; size(); if (at >= 0) { drawn = -1; show(performance.now()); } tick(); });
    // The logo and the icon are four small files. They are fetched once the page is there, long before anyone gets here: on a slow line these screens stayed empty until they came.
    var few = null, small = function () { return few || (few = Promise.all([fetch('/assets/home/morph.json?v=1').then(function (r) { return r.json(); }), load('/assets/dv-logo.svg?v=2', true), load('/assets/home/app-icon-off.webp?v=1', true), load('/assets/home/app-icon.webp?v=1', true)])); };
    var early = function () { small().then(function (got) { if (!got[1] || !got[2] || !got[3]) few = null; }, function () { few = null; }); };   // (one did not come: asked for again at the section)
    var earlyOn = function () { whenCalm(early); }; if (document.readyState === 'complete') setTimeout(earlyOn); else window.addEventListener('load', earlyOn);
    new IntersectionObserver(function (e, io) {
      if (!e[0].isIntersecting) return; io.disconnect(); whenCalm(function () { [].forEach.call(phone.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
      // The next scene's pictures go ahead of this one's hundred. Safari asks for a lazy picture only once it is on the screen: the Cloud's screens were black for nine seconds.
      $$('.dvh-duo img').forEach(function (i) { i.fetchPriority = 'high'; i.loading = 'eager'; }); seq.onframe = function () { if (seq.here > seq.n / 2) loaded = true; }; seq.fetch().then(function () { loaded = true; });   // every second picture is enough to start: the rest arrive while it plays
      small().then(function (got) {
        if (!got[1] || !got[2] || !got[3]) throw 0;
        pics = got.slice(1); size(); data = got[0]; tick(); app.classList.add('is-live');
      }).catch(function () { data = null; app.classList.remove('is-live'); app.classList.add('is-plain'); [art, words, head, say, phone, stand, note].forEach(function (e) { e.style.cssText = ''; }); phone.classList.remove('is-moving'); }); });
    }, { rootMargin: '350% 0px' }).observe(app);
  })();
})();
