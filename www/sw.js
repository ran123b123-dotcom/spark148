/* 148 · ניצוץ יומי — service worker: מטמון לעבודה ללא רשת + התראות יומיות */
/* OneSignal (התראות שרת) — נטען רק אם זמין; אם אין רשת, ה-SW ממשיך לעבוד כרגיל */
/* הערה: OneSignal נטען מתוך OneSignalSDKWorker.js, לא מכאן. */

var CACHE = 'spark148-v43-tefillin';
var SHELL = ['./', 'index.html', 'over.css', 'i18n-en.js', 'i18n-fr.js', 'apple2.css', 'polish.css', 'polish.js', 'OneSignalSDKWorker.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    for (var i = 0; i < keys.length; i++) { if (keys[i] !== CACHE) await caches.delete(keys[i]); }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.headers.has('range') || /\.mp4$/.test(new URL(r.url).pathname)) return; /* סרטונים: ישירות מהרשת */
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { return c.put(r, copy); }).catch(function () {}); }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()); });
    })
  );
});

/* ── אחסון קטן (IndexedDB) להגדרות — ה-SW לא יכול לקרוא localStorage ── */
function db() {
  return new Promise(function (res, rej) {
    var q = indexedDB.open('spark148', 1);
    q.onupgradeneeded = function () { q.result.createObjectStore('kv'); };
    q.onsuccess = function () { res(q.result); };
    q.onerror = function () { rej(q.error); };
  });
}
function kvGet(k) {
  return db().then(function (d) {
    return new Promise(function (res) {
      var t = d.transaction('kv').objectStore('kv').get(k);
      t.onsuccess = function () { res(t.result); };
      t.onerror = function () { res(undefined); };
    });
  }).catch(function () { return undefined; });
}
function kvSet(k, v) {
  return db().then(function (d) {
    return new Promise(function (res) {
      var t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k);
      t.oncomplete = function () { res(); }; t.onerror = function () { res(); };
    });
  }).catch(function () {});
}
function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dayNum(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
function dayIdx(d, start, n) { var p = String(start || '1970-01-01').split('-'); var k = dayNum(d) - Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); return Math.max(0, k) % n; }

/* מציג את ניצוץ היום אם הגיעה השעה ועוד לא נשלח היום (חלון של 12 שעות) */
async function maybeNotify() {
  var cfg = await kvGet('cfg');
  if (!cfg || !cfg.enabled || !cfg.quotes || !cfg.quotes.length) return;
  var now = new Date(), p = String(cfg.time || '08:00').split(':');
  var target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +p[0], +p[1], 0);
  var diff = now - target;
  if (diff < 0 || diff > 12 * 3600 * 1000) return;
  var key = dayKey(now);
  if ((await kvGet('last')) === key) return;
  await kvSet('last', key);
  var q = cfg.quotes[dayIdx(now, cfg.start, cfg.quotes.length)];
  await self.registration.showNotification('ניצוץ 148 ✦', {
    body: q.text + '\n' + q.author, icon: 'icon-192.png', badge: 'icon-192.png',
    tag: 'spark148-daily', lang: 'he', dir: 'rtl', data: { spark: true, url: './' }
  });
}

/* תזכורת תפילין בשחרית (דפדפן): 3 שעות מהשעה שנבחרה, פעם ביום, לא בשבת ובחגים */
function isYT(d) {
  try {
    var m = '', x = 0;
    new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }).formatToParts(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)).forEach(function (p) { if (p.type === 'month') m = p.value; if (p.type === 'day') x = +p.value; });
    return (m === 'Tishri' && (x === 1 || x === 2 || x === 10 || x === 15 || x === 22)) || (m === 'Nisan' && (x === 15 || x === 21)) || (m === 'Sivan' && x === 6);
  } catch (e) { return false; }
}
async function maybeTefillin() {
  var c = await kvGet('tf');
  if (!c || !c.on) return;
  var now = new Date(), p = String(c.t || '06:45').split(':'), dd = c.d || [1, 1, 1, 1, 1, 1];
  if (now.getDay() === 6 || !dd[now.getDay()] || isYT(now)) return;
  var diff = now - new Date(now.getFullYear(), now.getMonth(), now.getDate(), +p[0], +p[1], 0);
  if (diff < 0 || diff > 3 * 3600 * 1000) return;
  var key = dayKey(now);
  if ((await kvGet('lastTf')) === key) return;
  await kvSet('lastTf', key);
  await self.registration.showNotification('148 · ניצוץ יומי', {
    body: 'בוקר טוב. תפילין מחכים\nרגע לפני שהיום מתחיל.', icon: 'icon-192.png', badge: 'icon-192.png',
    tag: 'spark148-tefillin', lang: 'he', dir: 'rtl', data: { spark: true, url: './?go=tefillin', go: 'tefillin' }
  });
}

self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'config') e.waitUntil(kvSet('cfg', { enabled: !!d.enabled, time: d.time, quotes: d.quotes, start: d.start }));
  else if (d.type === 'shown') e.waitUntil(kvSet('last', d.key));
  else if (d.type === 'tf') e.waitUntil(kvSet('tf', { on: !!d.on, t: d.t, d: d.d }));
  else if (d.type === 'check') e.waitUntil(Promise.all([maybeNotify(), maybeTefillin()]));
});

/* Chrome באנדרואיד (אפליקציה מותקנת): התעוררות תקופתית ברקע */
self.addEventListener('periodicsync', function (e) {
  if (e.tag === 'daily-spark') e.waitUntil(Promise.all([maybeNotify(), maybeTefillin()]));
});

self.addEventListener('notificationclick', function (e) {
  if (!(e.notification.data && e.notification.data.spark)) return; /* התראות OneSignal מטופלות על ידם */
  e.notification.close();
  e.waitUntil((async function () {
    var list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    var go = e.notification.data.go || '';
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { if (go) list[i].postMessage({ go: go }); return list[i].focus(); } }
    return self.clients.openWindow(go ? './?go=' + go : './');
  })());
});
