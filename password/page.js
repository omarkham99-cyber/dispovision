// The link's token is after the "#", which is never sent to a server with the address. The new password isn't either: what goes is what the
// browser makes of it, as the apps do (dispovision-cloud's README).
const API = "https://dispovision-cloud.dispovision.workers.dev";
const $ = (i) => document.getElementById(i), token = location.hash.slice(1);
let email = "", busy = false;
// Another link in the same tab changes only what comes after the "#".
addEventListener("hashchange", () => location.reload());

const ask = async (what, body) => {
  const r = await fetch(API + "/v1/reset/" + what, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, ...body }) });
  return { status: r.status, ...(await r.json().catch(() => ({}))) };
};
const show = (title, text, open) => {
  $("ask").hidden = true; $("done").hidden = false; $("title").textContent = title; $("text").textContent = text; $("open").hidden = !open;
};
const ended = () => show("This link has ended", "Press Forgot password in the DispoVision app to get a new link.");
const say = (t) => { $("said").textContent = t; };
const off = () => { $("save").disabled = busy || !$("password").value; };

const keyOf = async (password) => {
  const say = new TextEncoder(), k = await crypto.subtle.importKey("raw", say.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const b = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: say.encode("dispovision-cloud:" + email), iterations: 600000 }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

$("password").addEventListener("input", () => { say(""); off(); });
$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = $("password").value;
  if (busy || !password) return;
  // As the apps count them.
  if ([...password].length < 8) return say("Use a password of 8 characters or more.");
  busy = true; off(); say("");
  try {
    const r = await ask("save", { key: await keyOf(password) });
    if (r.status === 200) { $("password").value = ""; return show("Password saved", "Sign in again on all your devices with your new password.", /iPhone/.test(navigator.userAgent)); }
    if (r.status === 410) return ended();
    say(r.status === 429 ? "That's a lot of tries. Wait a minute and try again." : "The password couldn't be saved. Try again in a few minutes.");
  } catch { say("Couldn't connect. Check your internet connection and try again."); }
  busy = false; off();
});

(async () => {
  // Never inside another site's page.
  if (top !== self) return;
  if (!/^[\w-]{43}$/.test(token)) return ended();
  const look = async () => {
    const r = await ask("look");
    if (r.status === 410) return ended();
    if (r.status !== 200) throw r;
    email = r.email; $("email").value = email; $("ask").hidden = false; off(); $("password").focus();
  };
  // (A server that answered with a problem isn't this person's internet connection.)
  try { await look(); } catch { try { await new Promise((r) => setTimeout(r, 1500)); await look(); } catch (e) { if (e && e.status) show("Couldn't open this link", "DispoVision Cloud had a problem. Open the link again in a few minutes."); else show("Couldn't connect", "Check your internet connection and open the link again."); } }
})();
