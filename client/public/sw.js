/*
 * ClearPath service worker.
 *
 * Strategy:
 * - Versioned cache names with a clearpath- prefix so activate only removes old
 *   ClearPath caches.
 * - Install precaches a small static shell and also discovers hashed build
 *   assets by fetching /index.html and parsing script/link URLs. This keeps the
 *   app shell available offline after the first online load without needing a
 *   build-time manifest. DOMParser is unavailable in workers, so parsing uses
 *   simple regex extraction of same-origin asset URLs.
 * - Each precache URL is fetched/cached independently with Promise.allSettled so
 *   one failure does not abort installation.
 * - Navigation: network-first. Only ok HTML responses are cached as the app
 *   shell. Error responses are never cached. Offline/failure falls back to
 *   cached /index.html, then /offline.html.
 * - Same-origin static assets: stale-while-revalidate. /api/ and /uploads/ are
 *   always network-only. Cross-origin requests are ignored.
 * - Push/notificationclick handlers are defensive and keep the app focus/open
 *   behavior predictable.
 */
const VERSION = 'v2';
const CACHE_PREFIX = 'clearpath-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-${VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${VERSION}`;
const APP_SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

function isCacheableAssetPath(pathname) {
  // Cache built/static assets. Avoid Vite dev/HMR endpoints and source modules,
  // which should stay network-fresh during development.
  if (
    pathname.startsWith('/@') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/node_modules/')
  ) {
    return false;
  }
  return (
    pathname.startsWith('/assets/') ||
    /\.(?:js|css|mjs|map|woff2?|ttf|png|svg|ico|webmanifest)$/i.test(pathname)
  );
}

function extractAssetUrls(html) {
  const urls = new Set();
  const patterns = [
    /<script[^>]+src=["']([^"']+)["']/gi,
    /<link[^>]+href=["']([^"']+)["'][^>]*rel=["'](?:stylesheet|modulepreload|preload)["']/gi,
    /<link[^>]+rel=["'](?:stylesheet|modulepreload|preload)["'][^>]+href=["']([^"']+)["']/gi
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(html))) {
      try {
        const url = new URL(match[1], self.location.origin);
        if (url.origin === self.location.origin && isCacheableAssetPath(url.pathname)) {
          urls.add(url.pathname + url.search);
        }
      } catch {
        // Ignore malformed URLs in HTML.
      }
    }
  }

  return [...urls];
}

async function cacheRequest(cache, request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
      return { ok: true, url: request.url || String(request) };
    }
    return { ok: false, url: request.url || String(request), status: response?.status };
  } catch (error) {
    return { ok: false, url: request.url || String(request), error: String(error) };
  }
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  const urls = new Set(APP_SHELL);

  try {
    const indexResponse = await fetch('/index.html', { cache: 'no-store' });
    if (indexResponse.ok) {
      const html = await indexResponse.clone().text();
      for (const assetUrl of extractAssetUrls(html)) urls.add(assetUrl);
      await cache.put('/index.html', indexResponse.clone());
      await cache.put('/', indexResponse.clone());
    }
  } catch {
    // Offline during install or index unavailable; static shell fallback below.
  }

  const results = await Promise.allSettled([...urls].map((url) => cacheRequest(cache, url)));
  return results;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    const contentType = response.headers.get('content-type') || '';
    if (response.ok && contentType.includes('text/html')) {
      const cache = await caches.open(SHELL_CACHE);
      const copy = response.clone();
      await cache.put('/index.html', copy.clone());
      await cache.put('/', copy);
    }
    return response;
  } catch {
    // Fall through to cache.
  }

  const shell = await caches.open(SHELL_CACHE);
  return (
    (await shell.match('/index.html', { ignoreSearch: true })) ||
    (await shell.match('/', { ignoreSearch: true })) ||
    (await shell.match('/offline.html', { ignoreSearch: true })) ||
    Response.error()
  );
}



self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Live data must never be served from cache as current. The service worker
  // script itself should come from the network so updates are not delayed.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/uploads/') ||
    url.pathname === '/sw.js'
  ) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = await cache.match(request);
    const network = fetch(request)
      .then(async (response) => {
        if (response && response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      })
      .catch(() => undefined);

    if (cached) {
      event.waitUntil(network.then(() => undefined));
      return cached;
    }

    const response = await network;
    if (response) return response;

    const shell = await caches.open(SHELL_CACHE);
    return (await shell.match(request)) || Response.error();
  })());
});

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let payload = {};
    try {
      payload = event.data ? event.data.json() : {};
    } catch {
      try {
        payload = { body: event.data ? event.data.text() : '' };
      } catch {
        payload = {};
      }
    }

    const title = typeof payload.title === 'string' && payload.title.trim() ? payload.title : 'ClearPath update';
    const body = typeof payload.body === 'string' ? payload.body : 'A new accessibility update is available.';
    const targetUrl = typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/notifications';

    await self.registration.showNotification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: targetUrl },
      tag: typeof payload.tag === 'string' ? payload.tag : undefined
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification?.data?.url;
  const url = typeof target === 'string' && target.startsWith('/') ? new URL(target, self.location.origin).href : new URL('/notifications', self.location.origin).href;

  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if ('focus' in client) {
        try {
          await client.focus();
          if ('navigate' in client && client.url !== url) await client.navigate(url);
          return;
        } catch {
          // Try another client or open a new window.
        }
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
});
