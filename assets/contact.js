// The form on the Contact page (Owen, 1-1: "give an email form on the contact page"). The cloud server (src/contact.ts) sends what is written here to the address on the page; an answer goes to the visitor.
(function () {
  var f = document.querySelector('.dvh-form'), line = f && f.querySelector('.dvh-form__line'), btn = f && f.querySelector('button'), busy = false; if (!f) return;
  var box = function (n) { return f.elements[n]; };
  var tell = function (words, n) { line.textContent = words; [].forEach.call(f.querySelectorAll('[aria-invalid]'), function (e) { e.removeAttribute('aria-invalid'); }); if (n) { box(n).setAttribute('aria-invalid', 'true'); box(n).focus(); } };
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var v = {}; ['name', 'email', 'message', 'website'].forEach(function (n) { v[n] = box(n).value.trim(); });
    if (!v.name) return tell('Name missing.', 'name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v.email)) return tell(v.email ? 'Email address not valid.' : 'Email missing.', 'email');
    if (!v.message) return tell('Message missing.', 'message');
    busy = true; btn.setAttribute('aria-disabled', 'true'); tell('Sending…');
    var stop = new AbortController(), late = setTimeout(function () { stop.abort(); }, 20000);
    fetch(f.getAttribute('data-to'), {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(v), signal: stop.signal}).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j.sent) { f.reset(); tell('Message sent.'); }
        else if (r.status === 429) tell('Too many messages. Email dispo@colorprecision.com.');
        else if (j.error === 'bad_email') tell('Email address not valid.', 'email');
        else throw 0;
      });
    }).catch(function () { tell('Message not sent. Try again, or email dispo@colorprecision.com.'); }).then(function () { clearTimeout(late); busy = false; btn.removeAttribute('aria-disabled'); });
  });
})();
