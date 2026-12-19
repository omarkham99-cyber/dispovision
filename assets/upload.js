/* DispoVision photo uploads (Owen 12-19, of the contact page: "Why no upload button").
   Contact page: #dv-up, pick photos, give a name and email, and they go straight to a private bucket; dispo@colorprecision.com gets an email.
   Photos page (/photos/#<id>, the link in that email): shows one set of photos.
   The function behind it lives in ~/Documents/Color Precision/ColorPrecisionCameraRequest/dv_photos.py. It only answers colorprecision.com with
   CORS headers, so each question is an ordinary form posted into a hidden frame, and the answer comes back with postMessage. */
(function () {
  var API = 'https://bobhds5wi8.execute-api.us-east-1.amazonaws.com/request', API_ORIGIN = 'https://bobhds5wi8.execute-api.us-east-1.amazonaws.com';
  var MAX_FILES = 10, MAX_BYTES = 30 * 1024 * 1024;
  var TYPES = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff'};
  var OK = {'image/jpeg': 1, 'image/png': 1, 'image/heic': 1, 'image/heif': 1, 'image/webp': 1, 'image/tiff': 1};
  var MAIL = 'dispo@colorprecision.com';

  function ask(obj) {
    return new Promise(function (res, rej) {
      var rid = 'r' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      var fr = document.createElement('iframe'); fr.name = rid; fr.hidden = true; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
      var f = document.createElement('form'); f.method = 'POST'; f.action = API; f.target = rid; f.hidden = true;
      var i = document.createElement('input'); i.type = 'hidden'; i.name = 'p'; obj.rid = rid; i.value = JSON.stringify(obj); f.appendChild(i);
      document.body.appendChild(fr); document.body.appendChild(f);
      function end(fn, v) { removeEventListener('message', on); clearTimeout(t); fr.remove(); f.remove(); fn(v); }
      function on(e) { if (e.origin !== API_ORIGIN || e.source !== fr.contentWindow || !e.data || e.data.dv !== 'photos' || e.data.rid !== rid) return; end(res, e.data); }
      addEventListener('message', on);
      var t = setTimeout(function () { end(rej, new Error('timeout')); }, 30000);
      f.submit();
    });
  }
  function typeOf(file) { var t = (file.type || '').toLowerCase(); if (OK[t]) return t; var m = /\.([a-z0-9]+)$/i.exec(file.name || ''); return (m && TYPES[m[1].toLowerCase()]) || ''; }
  function send(post, file, type, onp) {
    return new Promise(function (res, rej) {
      var fd = new FormData(); Object.keys(post.fields).forEach(function (k) { fd.append(k, post.fields[k]); });
      fd.append('file', new Blob([file], {type: type}), 'photo');
      var x = new XMLHttpRequest(); x.open('POST', post.url);
      x.upload.onprogress = function (e) { onp(e.loaded); };
      x.onload = function () { x.status >= 200 && x.status < 300 ? res() : rej(new Error('upload ' + x.status)); };
      x.onerror = function () { rej(new Error('network')); };
      x.send(fd);
    });
  }

  // ---- contact page ----
  var box = document.getElementById('dv-up');
  if (box) {
    var input = box.querySelector('input[type=file]'), pick = box.querySelector('.dv-up__pick'), form = box.querySelector('form'),
        count = box.querySelector('.dv-up__count'), msg = box.querySelector('.dv-up__msg'), go = form.querySelector('button[type=submit]'), files = [], busy = false;
    var say = function (text, bad) { msg.textContent = text; msg.hidden = !text; msg.classList.toggle('dv-up__msg--bad', !!bad); };
    var FAIL = 'Something went wrong. Please try again, or email your photos to ' + MAIL + '.';
    pick.addEventListener('click', function () { if (!busy) input.click(); });
    input.addEventListener('change', function () {
      var all = Array.prototype.slice.call(input.files || []); input.value = '';
      if (!all.length) return;
      if (all.length > MAX_FILES) return say('Up to ' + MAX_FILES + ' photos at a time.', true);
      if (all.some(function (f) { return !typeOf(f); })) return say('Photos only, please: JPG, PNG, HEIC, WebP, or TIFF.', true);
      if (all.some(function (f) { return f.size > MAX_BYTES; })) return say('Each photo can be up to 30 MB.', true);
      if (all.some(function (f) { return !f.size; })) return say('One of those files is empty.', true);
      files = all; say('');
      count.textContent = files.length === 1 ? '1 photo selected' : files.length + ' photos selected';
      pick.textContent = 'Change Photos'; pick.classList.add('dv-up__pick--quiet'); form.hidden = false;
      var first = form.querySelector('input[name=name]'); if (first) first.focus({preventScroll: true});
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy || !files.length) return;
      var email = form.email.value.trim();
      if (!/^[^@\s<>"']{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/.test(email)) { say('Please enter your email address.', true); form.email.focus(); return; }
      busy = true; go.disabled = true; pick.disabled = true; say('Starting…');
      var total = files.reduce(function (n, f) { return n + f.size; }, 0), sent = 0, id = '';
      ask({action: 'dv_photos_start', email: email, name: form.name.value, instagram: form.instagram.value,
           files: files.map(function (f) { return {name: f.name, size: f.size, type: typeOf(f)}; })})
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'start');
          id = r.id;
          return files.reduce(function (chain, f, i) {
            return chain.then(function () {
              return send(r.posts[i], f, typeOf(f), function (loaded) { say('Uploading ' + (i + 1) + ' of ' + files.length + ' · ' + Math.min(99, Math.round((sent + loaded) / total * 100)) + '%'); })
                .then(function () { sent += f.size; });
            });
          }, Promise.resolve());
        })
        .then(function () { say('Finishing…'); return ask({action: 'dv_photos_done', id: id}); })
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'done');
          form.hidden = true; pick.hidden = true; files = []; say('Thank you. We got your photos.');
        })
        .catch(function (err) { if (window.console) console.warn('dv upload', err && err.message); say(FAIL, true); })
        .then(function () { busy = false; go.disabled = false; pick.disabled = false; });
    });
  }

  // ---- photos page ----
  var wall = document.getElementById('dv-photos');
  if (wall) {
    var note = function (text) { wall.textContent = ''; var p = document.createElement('p'); p.className = 'dv-ph__note'; p.textContent = text; wall.appendChild(p); };
    var id = (location.hash || '').replace(/^#/, '');
    if (!/^[0-9a-f]{32}$/.test(id)) note('This link is missing its code. Open the link from the email again.');
    else {
      note('Loading…');
      ask({action: 'dv_photos_view', id: id}).then(function (r) {
        if (!r.ok) return note('These photos could not be found.');
        wall.textContent = '';
        var head = document.createElement('p'); head.className = 'dv-ph__who';
        head.textContent = [r.name, r.instagram ? '@' + r.instagram : '', new Date(r.at * 1000).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'})].filter(Boolean).join(' · ');
        wall.appendChild(head);
        if (!r.files.length) { var none = document.createElement('p'); none.className = 'dv-ph__note'; none.textContent = 'No photos arrived with this upload.'; wall.appendChild(none); return; }
        var grid = document.createElement('div'); grid.className = 'dv-ph__grid';
        r.files.forEach(function (f) {
          var fig = document.createElement('figure'); fig.className = 'dv-ph__item';
          var a = document.createElement('a'); a.href = f.url; a.target = '_blank'; a.rel = 'noopener';
          var im = document.createElement('img'); im.alt = f.name; im.loading = 'lazy'; im.src = f.url;
          im.onerror = function () { a.textContent = f.name; a.className = 'dv-ph__nofile'; };   // HEIC and TIFF do not show in every browser
          a.appendChild(im); fig.appendChild(a);
          var cap = document.createElement('figcaption');
          var d = document.createElement('a'); d.href = f.download; d.textContent = 'Download'; d.className = 'dv-ph__dl';
          cap.appendChild(document.createTextNode((f.size < 1048576 ? Math.max(1, Math.round(f.size / 1024)) + ' KB' : (f.size / 1048576).toFixed(1) + ' MB') + ' · ')); cap.appendChild(d); fig.appendChild(cap);
          grid.appendChild(fig);
        });
        wall.appendChild(grid);
      }).catch(function () { note('These photos could not be loaded. Please try again.'); });
    }
  }
})();
