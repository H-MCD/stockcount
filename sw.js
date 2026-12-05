/* Stock Count service worker (5 Dec 2026)
   - Keeps the scan readers (lib/, ~40 MB) on the phone after the first download, so scans never wait for them.
   - The app page itself is always fetched fresh when online (so updates show up), with a saved copy for offline.
   - Adds the "cross-origin isolated" headers to the page, which lets the better reader use several phone cores. */
const LIBC = "sc-lib-v1", PAGEC = "sc-page-v1";  // bump to refresh the saved copies
const ISO = h => { const n = new Headers(h); n.set("Cross-Origin-Opener-Policy", "same-origin"); n.set("Cross-Origin-Embedder-Policy", "require-corp"); n.set("Cross-Origin-Resource-Policy", "same-origin"); return n };
const iso = r => r.type === "opaque" ? r : new Response(r.body, { status: r.status, statusText: r.statusText, headers: ISO(r.headers) });

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("sc-") && k !== LIBC && k !== PAGEC) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate") {
    e.respondWith((async () => {
      try { const n = await fetch(r); if (n.ok) (await caches.open(PAGEC)).put(r.url.split("#")[0], n.clone()); return iso(n) }
      catch (err) { const c = await (await caches.open(PAGEC)).match(r.url.split("#")[0], { ignoreSearch: true }); if (c) return iso(c); throw err }
    })());
    return;
  }
  if (u.pathname.includes("/lib/")) {
    e.respondWith((async () => {
      const c = await caches.open(LIBC), hit = await c.match(r.url);
      // reader scripts run as workers inside the isolated page, so they need the same headers
      if (hit) return iso(hit);
      const n = await fetch(r); if (n.ok) c.put(r.url, n.clone()); return iso(n);
    })());
  }
});

// the page asks for the readers to be saved in the background: {warm:[urls]} -> progress messages {warm:done,total}
self.addEventListener("message", e => {
  const d = e.data || {}; if (!d.warm) return;
  e.waitUntil((async () => {
    const c = await caches.open(LIBC); let done = 0;
    for (const url of d.warm) {
      try { if (!(await c.match(url))) { const n = await fetch(url); if (n.ok) await c.put(url, n) } done++ } catch (err) {}
      if (e.source) e.source.postMessage({ warm: done, total: d.warm.length });
    }
  })());
});
