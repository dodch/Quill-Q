// Firebase Cloud Messaging Background Service Worker
// Automatically loaded by Firebase Messaging SDK for background and locked-screen push notifications

importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js');

const CACHE_NAME = 'quill-q-static-v17';
const MEDIA_CACHE_NAME = 'quill-q-media-v1';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './subject.html',
  './editor.html',
  './styles.home.min.css',
  './styles.subject.min.css',
  './styles.editor.min.css',
  './firebase-config.js',
  './subjects-config.js',
  './custom-dialog.js',
  './academic-config.js',
  './profile-manager.js',
  './app.min.js',
  './subject.min.js',
  './editor.min.js',
  './libs/firebase-modular.bundle.js',
  './manifest.json',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/avatar.jpg',
  './assets/landingpageuni.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache each asset individually so one failing file on iOS never aborts the entire offline shell
      return Promise.allSettled(
        PRECACHE_ASSETS.map((asset) =>
          cache.add(asset).catch((err) => {
            console.warn('PWA Precache skipped:', asset, err);
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== MEDIA_CACHE_NAME && key !== 'quill-q-fullpages-v1' && key !== 'quill-q-doc-bodies-v1' && key !== 'quill-q-prefs') {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(req, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(req, { signal: controller.signal })
    .finally(() => clearTimeout(timer));
}

// Versioned vendor bundles (/libs/*): Cache-First (immutable via ?v= query)
// HTML/App JS/CSS: Network-First with 10s timeout fallback to cache
// Static media/fonts: Cache-First with background refresh
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache local dev servers so file edits always appear immediately
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return;
  }

  // Cache read-only static fonts, Flaticon UIcons, and R2 media images for iOS offline support
  const isCacheableExternalStatic = (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'cdn-uicons.flaticon.com' ||
    (url.hostname.includes('workers.dev') && url.pathname.startsWith('/media/')) ||
    (url.hostname.includes('r2.dev') && /\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname))
  );
  if (isCacheableExternalStatic) {
    event.respondWith(
      caches.open(MEDIA_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const networkRes = await fetch(req);
          if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque')) {
            cache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Never intercept Firebase, Auth, Cloudflare Worker API, external CDNs, or SW itself
  if (
    url.origin !== self.location.origin ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('identitytoolkit') ||
    url.hostname.includes('securetoken') ||
    url.hostname.includes('workers.dev') ||
    url.pathname.endsWith('firebase-messaging-sw.js') ||
    url.pathname.endsWith('sw.js') ||
    url.protocol.startsWith('chrome-extension')
  ) {
    return;
  }

  const isVersionedBundle = (
    url.pathname.includes('/libs/') ||
    url.pathname.endsWith('.min.js') ||
    url.pathname.endsWith('.min.css')
  ) && url.search.includes('v=');
  if (isVersionedBundle) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const exactCached = await cache.match(req);
        if (exactCached) return exactCached;
        try {
          const networkRes = await fetchWithTimeout(req, 5000);
          if (networkRes && networkRes.status === 200) {
            cache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          // Offline fallback: match precached unversioned bundle so iOS Home Screen still boots
          const fallbackCached = await cache.match(req, { ignoreSearch: true });
          if (fallbackCached) return fallbackCached;
          throw err;
        }
      })
    );
    return;
  }

  const isCodeOrDoc =
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('/');

  if (isCodeOrDoc) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkRes = await fetchWithTimeout(req, req.mode === 'navigate' ? 3500 : 4500);
          if (networkRes && networkRes.status === 200) {
            cache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          const cached = await cache.match(req) || await cache.match(req, { ignoreSearch: true });
          if (cached) return cached;
          if (req.mode === 'navigate') {
            const shell = await cache.match('./index.html');
            if (shell) return shell;
          }
          throw err;
        }
      })
    );
    return;
  }

  // Static media/assets: Cache-First with background refresh
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      const fetchPromise = fetch(req).then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          cache.put(req, networkRes.clone());
        }
        return networkRes;
      }).catch(() => cached);

      return cached || fetchPromise;
    })
  );
});

// Initialize Firebase in worker context
firebase.initializeApp({
  projectId: "quill-q-dodch",
  appId: "1:648049411331:web:880ce305ebe145df9e9536",
  storageBucket: "quill-q-dodch.firebasestorage.app",
  apiKey: "AIzaSyBhOd39WoozsZBCrCRjQt1D23uoTJqqZgk",
  authDomain: "quill-q-dodch.firebaseapp.com",
  messagingSenderId: "648049411331",
  projectNumber: "648049411331"
});

const messaging = firebase.messaging();

async function isChatMutedInSW() {
  try {
    const cache = await caches.open('quill-q-prefs');
    const res = await cache.match('/__quill_chat_mute__');
    if (res) {
      const txt = (await res.text()).trim();
      return txt === 'true';
    }
  } catch (e) {}
  return false;
}

async function formatAndShowNotification(payload) {
  const notification = (payload && payload.notification) || {};
  const data = (payload && payload.data) || {};
  const notificationTitle = notification.title || data.title || 'Quill-Q Notification';
  const targetView = data.targetView || 'home';
  const tag = data.tag || '';

  // Suppress background push notifications for chat when user muted chat
  const isChatNotif = targetView === 'chat' || String(tag).startsWith('chat-');
  if (isChatNotif && (await isChatMutedInSW())) {
    return;
  }
  const baseScope = self.registration ? self.registration.scope : self.location.href;
  let resolvedUrl = data.url || './index.html';

  try {
    const parsed = new URL(resolvedUrl, baseScope);
    if (targetView && targetView !== 'home' && !parsed.searchParams.has('view')) {
      parsed.searchParams.set('view', targetView);
    }
    resolvedUrl = parsed.href;
  } catch (e) {
    resolvedUrl = baseScope;
  }

  const notificationOptions = {
    body: notification.body || data.body || data.desc || data.message || '',
    icon: notification.icon || data.icon || 'assets/icon-192.png',
    badge: notification.badge || data.badge || 'assets/favicon-32x32-light.png',
    tag: data.tag || ('quill-bg-' + Date.now()),
    data: {
      url: resolvedUrl,
      targetView: targetView
    },
    vibrate: [150, 80, 150],
    renotify: true
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
}

// Handle background messages delivered when browser/app is closed or phone is locked
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload);
  // Avoid double-display when FCM already auto-displays a `notification` payload
  if (payload && payload.notification && (payload.notification.title || payload.notification.body)) {
    return;
  }
  return formatAndShowNotification(payload);
});

// Fallback for standard Web Push events
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let parsed = null;
  try {
    parsed = event.data.json();
  } catch (e) {
    parsed = { notification: { body: event.data.text() } };
  }

  // If FCM SDK already processed it, don't duplicate
  if (parsed && (parsed.fcmMessageId || parsed['google.c.sender.id'] || parsed.from)) {
    return;
  }

  event.waitUntil(formatAndShowNotification(parsed));
});

// User taps on notification when app was closed
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const notifData = event.notification.data || {};
  const targetView = notifData.targetView || 'home';
  const baseScope = self.registration ? self.registration.scope : self.location.href;
  let targetUrl = notifData.url || './index.html';

  try {
    const parsed = new URL(targetUrl, baseScope);
    if (targetView && targetView !== 'home' && !parsed.searchParams.has('view')) {
      parsed.searchParams.set('view', targetView);
    }
    targetUrl = parsed.href;
  } catch (e) {
    targetUrl = baseScope;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.postMessage({
            type: 'NAVIGATE_VIEW',
            view: targetView,
            url: targetUrl
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
