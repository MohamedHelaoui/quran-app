// Offline support: keep the app, the mushaf text and the fonts on the device.
// Bump VERSION whenever index.html or the data files change, so phones pick up the new version.
const VERSION = "v125-2026-12-30";
// ASSET_V must match the ?v.. on the css/js links in index.html (tools/bump.py changes both)
const ASSET_V = "v125";
const JS = ["01-surahs", "02-dates", "03-state", "04-sync", "05-logic", "06-mode", "07-similar", "08-myrev", "08b-tekrar", "12b-export", "12c-dhabt", "12d-qasas", "12e-surah-self", "12f-lawh", "12g-wath", "12h-khawatim", "12i-surah-test", "12j-tasmi", "12k-tasmi-judge", "12l-musabaqa", "12m-tasmi-log", "09-plan", "10-mutashabihat", "11-ui", "12-tools", "13-week", "14-khatma", "15-prayer", "16-calendar", "17-views", "18-tafsir-themes", "19-mushaf", "19b-lines", "20-adhkar", "21-main", "22-maps", "23-route", "24-apps"];
const CORE = ["./", "index.html", "css/style.css?" + ASSET_V, "fonts/qaloon-v21.woff", ...JS.map(n => "js/" + n + ".js?" + ASSET_V),
  "qaloon.json", "themes.json", "mut.json", "wath.json", "lines.json", "maps.json", "manifest.webmanifest", "favicon-48.png", "icon-apple-v2.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open("core-" + VERSION).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("core-") && k !== "core-" + VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  // accounts and data always go to the network (the app keeps its own copy for offline use)
  if (url.hostname.endsWith("supabase.co")) return;
  // the recitation model: the engine keeps its own verified copy
  if (url.hostname === "tilawa.dev") return;
  // the page itself: newest version when online, saved copy when offline
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith("/index.html"))) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open("core-" + VERSION).then(c => c.put("index.html", cp)); return r; })
      .catch(() => caches.match("index.html").then(r => r || caches.match("./"))));
    return;
  }
  // mushaf text, icons, library, fonts: saved copy first, refreshed in the background
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(url.origin === location.origin ? "core-" + VERSION : "ext").then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
