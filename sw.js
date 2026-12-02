const CACHE_NAME = 'azrar-cache-v1.31-no-forced-reload';
const ASSETS = [
  "./",
  "./site.js",
  "./youtube-lite.js?v=1",
  "./azrar-performance.css?v=20261026-1",
  "./assets/logo-64.webp",
  "./assets/fonts/tajawal-400-arabic.woff2",
  "./assets/fonts/tajawal-900-arabic.woff2",
  "./assets/youtube-a3-Igtky25E-960.webp",
  "./favicon.ico"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Use cache.addAll, but catch individual failures so it doesn't fail completely
      return Promise.allSettled(
        ASSETS.map(url => {
          return cache.add(url).catch(err => {
            console.warn(`[SW Cache] Failed to cache: ${url}`, err);
          });
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      // Only remove this application's older caches. Other workers share this origin.
      return Promise.all(keys.filter(key => key.startsWith('azrar-cache-') && key !== CACHE_NAME)
        .map(key => caches.delete(key)))
        // Network-first pages and code receive updates on navigation. Never reload an
        // open form or create another page view just because the worker was updated.
        .then(() => self.clients.claim());
    })
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // Bypass non-GET requests (e.g. Analytics tracking)
  if (req.method !== 'GET') return;

  // Bypass third-party domains (Analytics, Facebook API, Fonts)
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Let the browser and server handle video range requests; avoid caching large media.
  if (req.headers.has('range') || /\.(?:mp4|webm|srt|vtt)$/i.test(url.pathname)) return;

  const isHtml = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  // Code that must match the page it ships with (CSS/JS) is treated like the page itself.
  const isCode = /\.(?:css|js)$/.test(url.pathname);

  // Pages and code: network first, so a deploy shows up on the next load. 'no-cache' makes the browser
  // revalidate with the server instead of reusing GitHub Pages' max-age=600 copy.
  // Cache is only the offline fallback.
  if (isHtml || isCode) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then(res => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then(hit => hit || (isHtml ? caches.match('./index.html') : undefined))
          .then(hit => hit || (isHtml ? caches.match('./') : undefined))
      )
    );
    return;
  }

  // Other assets (images, fonts, media): cache first, refreshed in the background.
  event.respondWith(
    caches.match(req).then(cached => {
      const refresh = fetch(req, { cache: 'no-cache' }).then(res => {
        if (res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return res;
      });
      if (cached) {
        // keep the worker alive until the background refresh is stored, or the browser may drop it
        event.waitUntil(refresh.catch(() => {}));
        return cached;
      }
      return refresh;
    })
  );
});
