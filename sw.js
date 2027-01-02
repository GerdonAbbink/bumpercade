// Lets the game start without internet. With internet you always get the newest files, so an update is never held back.
// There is no list of files to keep: the page itself says what it needs.
'use strict';
const BOX = 'bumpercade', PAGE = './';
const parts = html => [...new Set([...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+)"|url\(([^):]+)\)/g)].map(m => (m[1] || m[2]).replace(/^\.\//, '')))];
// what this file looks after: the page and its own files. Rooms, lobbies and everything from another address go straight through
const mine = (url, home) => { const u = new URL(url), h = new URL(home); if (u.origin !== h.origin || !u.pathname.startsWith(h.pathname)) return ''; const p = u.pathname.slice(h.pathname.length); return p === '' || p === 'index.html' ? PAGE : /^(lib\/)?[\w.-]+\.(js|woff2|png|webp|webmanifest)$/.test(p) && p !== 'sw.js' ? p : ''; };

async function fill() {
  const box = await caches.open(BOX), get = async f => { const r = await fetch(f, {cache: 'no-cache'}); if (!r.ok) throw new Error(f); return r; };
  const page = await get(PAGE), files = parts(await page.clone().text());
  await Promise.all(files.map(async f => box.put(f, await get(f)))); await box.put(PAGE, page);
}
async function answer(req, name) {
  const box = await caches.open(BOX);
  try { const r = await fetch(req); if (r.ok && !r.redirected) await box.put(name, r.clone()).catch(() => {}); return r; }
  catch (e) { const old = await box.match(name); if (old) return old; throw e; }
}
if (typeof module !== 'undefined') module.exports = {parts, mine};
else {
  addEventListener('install', e => { skipWaiting(); e.waitUntil(fill()); });
  addEventListener('activate', e => e.waitUntil(clients.claim()));
  addEventListener('fetch', e => { const name = e.request.method === 'GET' && mine(e.request.url, registration.scope); if (name) e.respondWith(answer(e.request, name)); });
}
