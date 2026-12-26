/**
 * firebase-config.js - Shared Firebase Credentials & Init for Quill-Q
 */
var firebaseConfig = window.firebaseConfig || {
  projectId: "quill-q-dodch",
  appId: "1:648049411331:web:880ce305ebe145df9e9536",
  storageBucket: "quill-q-dodch.firebasestorage.app",
  apiKey: "AIzaSyBhOd39WoozsZBCrCRjQt1D23uoTJqqZgk",
  authDomain: "quill-q-dodch.firebaseapp.com",
  messagingSenderId: "648049411331",
  projectNumber: "648049411331",
  vapidKey: "BFYzADoTQ1yCuaWyT00HXmt06FFxJ1xgW8Af7xrskV3-i51JYoL6idPnTnPqZAMRuyMl6D5tYebZ5ZWGmGcIyYw",
  // Cloudflare Worker Push Dispatcher URL
  pushEndpoint: "https://quill-push-dispatcher.dodchadam.workers.dev"
};
window.firebaseConfig = firebaseConfig;

var _firestorePersistenceInitialized = false;
var _firestoreSettingsApplied = false;

function initFirebase() {
  if (typeof firebase !== "undefined" && !firebase.apps.length) {
    try {
      firebase.initializeApp(firebaseConfig);
    } catch (e) {
      console.warn("Firebase initialization warning:", e);
    }
  }

  const firestoreDb = (typeof firebase !== "undefined" && typeof firebase.firestore === "function")
    ? firebase.firestore()
    : null;

  // Apply Safari/iOS-safe transport settings BEFORE any Firestore read/write
  // On iOS Safari / WebKit, streaming WebChannel sockets silently stall after sleep/network handoffs;
  // force long-polling on iOS WebKit and auto-detect everywhere else.
  var isIosWebKit = typeof navigator !== "undefined" && (
    /iPad|iPhone|iPod/.test(navigator.userAgent || "") ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
  if (firestoreDb && !_firestoreSettingsApplied) {
    _firestoreSettingsApplied = true;
    try {
      firestoreDb.settings(isIosWebKit
        ? { experimentalForceLongPolling: true, merge: true }
        : { experimentalAutoDetectLongPolling: true, merge: true }
      );
    } catch (sErr) {
      console.warn("Firestore settings warning:", sErr);
    }
  }

  // Enable Firestore offline persistence on all platforms.
  // On iOS Safari / Home Screen PWA, use single-tab mode (synchronizeTabs: false) to avoid
  // multi-tab IndexedDB lease deadlocks while still caching docs & queries offline.
  if (firestoreDb && !_firestorePersistenceInitialized && typeof window !== "undefined") {
    _firestorePersistenceInitialized = true;
    try {
      firestoreDb.enablePersistence(isIosWebKit ? { synchronizeTabs: false } : { synchronizeTabs: true }).catch((err) => {
        if (err.code === "failed-precondition") {
          console.log("Firestore persistence: active in another tab.");
        } else if (err.code === "unimplemented") {
          console.log("Firestore persistence: browser does not support persistence.");
        } else {
          console.warn("Firestore persistence warning:", err);
        }
      });
    } catch (pErr) {}

    // Wake stalled Firestore sockets automatically when returning online or from iOS bfcache/sleep
    var lastHiddenAt = 0;
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        lastHiddenAt = Date.now();
      } else if (lastHiddenAt && Date.now() - lastHiddenAt > 8000) {
        try {
          if (typeof firestoreDb.enableNetwork === "function") {
            firestoreDb.enableNetwork().catch(function () {});
          }
        } catch (e) {}
      }
    });
    window.addEventListener("online", function () {
      try {
        if (typeof firestoreDb.enableNetwork === "function") {
          firestoreDb.enableNetwork().catch(function () {});
        }
      } catch (e) {}
    });
    window.addEventListener("pageshow", function (ev) {
      if (ev && ev.persisted) {
        try {
          if (typeof firestoreDb.enableNetwork === "function") {
            firestoreDb.enableNetwork().catch(function () {});
          }
        } catch (e) {}
      }
    });
  }

  return {
    auth: typeof firebase !== "undefined" ? firebase.auth() : null,
    db: firestoreDb,
    storage: typeof firebase !== "undefined" && typeof firebase.storage === "function" ? firebase.storage() : null
  };
}

/**
 * QuillNet: Shared connectivity, timeout, and in-app WebView resilience helpers
 */
var QuillNet = {
  withTimeout: function (promise, timeoutMs = 8000, label = "Request") {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s`)), timeoutMs);
      })
    ]).finally(() => clearTimeout(timer));
  },

  fetchDocResilient: async function (docRef, timeoutMs = 8000) {
    try {
      return await QuillNet.withTimeout(docRef.get({ source: "default" }), timeoutMs, "Server fetch");
    } catch (serverErr) {
      // Security: NEVER serve IndexedDB cache when the server denies permission!
      if (serverErr && (serverErr.code === "permission-denied" || serverErr.code === "unauthenticated")) {
        throw serverErr;
      }
      try {
        const cached = await docRef.get({ source: "cache" });
        if (cached && cached.exists) return cached;
      } catch (cacheErr) {}
      // Last-chance direct server retry after waking stalled socket
      return await QuillNet.withTimeout(docRef.get({ source: "server" }), timeoutMs, "Server retry");
    }
  },

  wipeOfflineCache: async function () {
    try { sessionStorage.clear(); } catch (e) {}
    try {
      if (typeof localStorage !== "undefined") {
        const toRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("quill_q_doc_cache_") || k.startsWith("quill_q_subject_docs_") || k.startsWith("quill_q_search_docs_") || k.startsWith("quill_q_chat_cache_"))) {
            toRemove.push(k);
          }
        }
        toRemove.forEach((k) => localStorage.removeItem(k));
      }
    } catch (e) {}
    try {
      if (typeof caches !== "undefined" && typeof caches.delete === "function") {
        await caches.delete("quill-q-fullpages-v1");
        await caches.delete("quill-q-doc-bodies-v1");
      }
    } catch (e) {}
    try {
      if (typeof firebase !== "undefined" && firebase.apps && firebase.apps.length && typeof firebase.firestore === "function") {
        const fdb = firebase.firestore();
        await fdb.terminate();
        await fdb.clearPersistence();
      }
    } catch (e) {}
  },

  detectInAppBrowser: function () {
    if (typeof navigator === "undefined") return null;
    const ua = navigator.userAgent || "";
    if (/FBAN|FBAV|Messenger/i.test(ua)) return "Facebook Messenger";
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/WhatsApp/i.test(ua)) return "WhatsApp";
    if (/Snapchat/i.test(ua)) return "Snapchat";
    if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) return "TikTok";
    if (/Line\//i.test(ua)) return "LINE";
    return null;
  },

  isAndroid: function () {
    return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");
  },

  getExternalBrowserUrl: function (targetUrl) {
    const url = targetUrl || (typeof window !== "undefined" ? window.location.href : "");
    if (QuillNet.isAndroid() && url.startsWith("https://")) {
      const stripped = url.replace(/^https:\/\//, "");
      return `intent://${stripped}#Intent;scheme=https;action=android.intent.action.VIEW;end`;
    }
    return url;
  }
};

/**
 * Universal background push notification dispatcher.
 * Sends payload to Cloudflare Worker, which delivers to Google FCM
 * even when users have closed their browser tabs and locked devices.
 */
async function broadcastPushNotification({ title, body, url, targetView, tag, targetGroup, targetRole }) {
  const endpoint = (typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
    ? firebaseConfig.pushEndpoint
    : (typeof localStorage !== "undefined" ? (localStorage.getItem("quill_push_endpoint") || "") : "");

  if (!endpoint) {
    // Worker not configured yet; silences until configured
    return;
  }

  try {
    let senderId = null;
    let senderName = null;
    if (typeof firebase !== "undefined" && firebase.auth && firebase.auth().currentUser) {
      const u = firebase.auth().currentUser;
      senderId = u.uid;
      senderName = u.displayName || null;
    }

    const isApproval = (targetView === "approvals");
    let resolvedUrl = url || "./index.html";
    if (typeof window !== "undefined" && window.location) {
      try {
        const base = window.location.href.split("?")[0].split("#")[0];
        const parsed = new URL(resolvedUrl, base);
        if (targetView && targetView !== "home" && !parsed.searchParams.has("view")) {
          parsed.searchParams.set("view", targetView);
        }
        resolvedUrl = parsed.href;
      } catch (e) {
        resolvedUrl = window.location.href;
      }
    }

    const payload = {
      title: title || "Quill-Q Notification",
      body: body || "",
      url: resolvedUrl,
      targetView: targetView || "home",
      targetGroup: isApproval ? null : (targetGroup || null),
      targetRole: targetRole || (isApproval ? "teacher" : null),
      tag: tag || ("quill-" + Date.now()),
      senderId,
      senderName
    };

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch((err) => console.warn("Push dispatch error:", err));
  } catch (e) {
    console.warn("Could not dispatch push notification:", e);
  }
}

if (typeof window !== "undefined") {
  window.firebaseConfig = firebaseConfig;
  window.initFirebase = initFirebase;
  window.broadcastPushNotification = broadcastPushNotification;
  window.QuillNet = QuillNet;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { firebaseConfig, initFirebase, broadcastPushNotification };
}
