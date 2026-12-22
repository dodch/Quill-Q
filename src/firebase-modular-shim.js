/**
 * src/firebase-modular-shim.js
 * Tree-shaken Firebase v10 Modular SDK bundle exposing the exact slim
 * `window.firebase` surface used by Quill-Q (Auth, Firestore, Messaging).
 */
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged as modularOnAuthStateChanged,
  signInWithPopup as modularSignInWithPopup,
  signInWithRedirect as modularSignInWithRedirect,
  getRedirectResult as modularGetRedirectResult,
  signOut as modularSignOut
} from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  enableNetwork as modularEnableNetwork,
  collection as modularCollection,
  doc as modularDoc,
  getDoc,
  getDocFromServer,
  getDocFromCache,
  getDocs,
  getDocsFromServer,
  getDocsFromCache,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot as modularOnSnapshot,
  query as modularQuery,
  where as modularWhere,
  orderBy as modularOrderBy,
  limit as modularLimit,
  limitToLast as modularLimitToLast,
  startAfter as modularStartAfter,
  serverTimestamp,
  deleteField,
  increment,
  arrayUnion,
  arrayRemove,
  writeBatch,
  terminate as modularTerminate,
  clearIndexedDbPersistence,
  Timestamp
} from "firebase/firestore";
import {
  getMessaging,
  getToken as modularGetToken,
  onMessage as modularOnMessage
} from "firebase/messaging";

let _rawApp = null;
let _rawAuth = null;
let _rawDb = null;
let _rawMessaging = null;
let _wrappedAuth = null;
let _wrappedDb = null;
let _wrappedMessaging = null;

function ensureApp() {
  if (_rawApp) return _rawApp;
  const existing = getApps();
  if (existing && existing.length > 0) {
    _rawApp = getApp();
  }
  return _rawApp;
}

function ensureRawFirestore() {
  if (_rawDb) return _rawDb;
  const app = ensureApp();
  if (!app) return null;
  const isIosWebKit = typeof navigator !== "undefined" && (
    /iPad|iPhone|iPod/.test(navigator.userAgent || "") ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
  try {
    _rawDb = initializeFirestore(
      app,
      isIosWebKit
        ? {
            experimentalForceLongPolling: true,
            localCache: memoryLocalCache()
          }
        : {
            experimentalAutoDetectLongPolling: true,
            localCache: persistentLocalCache({
              tabManager: persistentMultipleTabManager()
            })
          }
    );
  } catch (e) {
    try {
      _rawDb = getFirestore(app);
    } catch (e2) {
      return null;
    }
  }
  return _rawDb;
}

function wrapDocSnap(rawSnap) {
  if (!rawSnap) return rawSnap;
  return {
    _raw: rawSnap,
    id: rawSnap.id,
    ref: rawSnap.ref ? wrapDocRef(rawSnap.ref) : null,
    get exists() {
      return typeof rawSnap.exists === "function" ? rawSnap.exists() : Boolean(rawSnap.exists);
    },
    data: (opts) => rawSnap.data(opts),
    get: (field) => rawSnap.get(field),
    metadata: rawSnap.metadata || { fromCache: false, hasPendingWrites: false }
  };
}

function wrapQuerySnap(rawSnap) {
  if (!rawSnap) return rawSnap;
  return {
    _raw: rawSnap,
    empty: rawSnap.empty,
    size: rawSnap.size,
    metadata: rawSnap.metadata || { fromCache: false, hasPendingWrites: false },
    get docs() {
      return rawSnap.docs.map(wrapDocSnap);
    },
    forEach: (cb) => {
      rawSnap.docs.forEach((d) => cb(wrapDocSnap(d)));
    },
    docChanges: () => {
      if (typeof rawSnap.docChanges !== "function") return [];
      return rawSnap.docChanges().map((c) => ({
        type: c.type,
        doc: wrapDocSnap(c.doc),
        oldIndex: c.oldIndex,
        newIndex: c.newIndex
      }));
    }
  };
}

function wrapDocRef(rawRef) {
  return {
    _raw: rawRef,
    id: rawRef.id,
    path: rawRef.path,
    collection: (subPath) => wrapColRef(modularCollection(rawRef, subPath)),
    get: (opts) => {
      const src = opts && opts.source;
      const p = src === "server"
        ? getDocFromServer(rawRef)
        : (src === "cache" ? getDocFromCache(rawRef) : getDoc(rawRef));
      return p.then(wrapDocSnap);
    },
    set: (data, opts) => (opts ? setDoc(rawRef, data, opts) : setDoc(rawRef, data)),
    update: (...args) => updateDoc(rawRef, ...args),
    delete: () => deleteDoc(rawRef),
    onSnapshot: (...args) => {
      let onNext;
      let onErr;
      if (args.length > 0 && typeof args[0] === "object" && args[0] !== null && typeof args[1] === "function") {
        onNext = args[1];
        onErr = args[2];
        return modularOnSnapshot(rawRef, args[0], (s) => onNext(wrapDocSnap(s)), onErr);
      }
      onNext = args[0];
      onErr = args[1];
      return modularOnSnapshot(rawRef, (s) => onNext(wrapDocSnap(s)), onErr);
    }
  };
}

function wrapQuery(rawTarget, constraints = []) {
  const build = () => (constraints.length ? modularQuery(rawTarget, ...constraints) : rawTarget);
  return {
    _build: build,
    where: (field, op, value) => wrapQuery(rawTarget, [...constraints, modularWhere(field, op, value)]),
    orderBy: (field, dir) => wrapQuery(rawTarget, [...constraints, dir ? modularOrderBy(field, dir) : modularOrderBy(field)]),
    limit: (n) => wrapQuery(rawTarget, [...constraints, modularLimit(n)]),
    limitToLast: (n) => wrapQuery(rawTarget, [...constraints, modularLimitToLast(n)]),
    startAfter: (...args) => wrapQuery(
      rawTarget,
      [...constraints, modularStartAfter(...args.map((a) => (a && a._raw) ? a._raw : a))]
    ),
    get: (opts) => {
      const q = build();
      const src = opts && opts.source;
      const p = src === "server"
        ? getDocsFromServer(q)
        : (src === "cache" ? getDocsFromCache(q) : getDocs(q));
      return p.then(wrapQuerySnap);
    },
    onSnapshot: (...args) => {
      const q = build();
      if (args.length > 0 && typeof args[0] === "object" && args[0] !== null && typeof args[1] === "function") {
        const onNext = args[1];
        const onErr = args[2];
        return modularOnSnapshot(q, args[0], (s) => onNext(wrapQuerySnap(s)), onErr);
      }
      const onNext = args[0];
      const onErr = args[1];
      return modularOnSnapshot(q, (s) => onNext(wrapQuerySnap(s)), onErr);
    }
  };
}

function wrapColRef(rawCol) {
  const base = wrapQuery(rawCol, []);
  return Object.assign(base, {
    _raw: rawCol,
    id: rawCol.id,
    path: rawCol.path,
    doc: (docId) => wrapDocRef(docId ? modularDoc(rawCol, docId) : modularDoc(rawCol)),
    add: (data) => addDoc(rawCol, data).then(wrapDocRef)
  });
}

function firebaseAuth() {
  const app = ensureApp();
  if (!app) return null;
  if (!_rawAuth) _rawAuth = getAuth(app);
  if (!_wrappedAuth) {
    _wrappedAuth = {
      get currentUser() {
        return _rawAuth.currentUser;
      },
      onAuthStateChanged: (cb, errCb) => modularOnAuthStateChanged(_rawAuth, cb, errCb),
      signInWithPopup: (provider) => modularSignInWithPopup(_rawAuth, provider),
      signInWithRedirect: (provider) => modularSignInWithRedirect(_rawAuth, provider),
      getRedirectResult: () => modularGetRedirectResult(_rawAuth),
      signOut: () => modularSignOut(_rawAuth)
    };
  }
  return _wrappedAuth;
}
firebaseAuth.GoogleAuthProvider = GoogleAuthProvider;

function firebaseFirestore() {
  const rawDb = ensureRawFirestore();
  if (!rawDb) return null;
  if (!_wrappedDb) {
    _wrappedDb = {
      _raw: rawDb,
      collection: (path) => wrapColRef(modularCollection(rawDb, path)),
      doc: (path) => wrapDocRef(modularDoc(rawDb, path)),
      batch: () => {
        const b = writeBatch(rawDb);
        const wrapper = {
          set: (ref, data, opts) => {
            const r = (ref && ref._raw) ? ref._raw : ref;
            if (opts) b.set(r, data, opts);
            else b.set(r, data);
            return wrapper;
          },
          update: (ref, data) => {
            const r = (ref && ref._raw) ? ref._raw : ref;
            b.update(r, data);
            return wrapper;
          },
          delete: (ref) => {
            const r = (ref && ref._raw) ? ref._raw : ref;
            b.delete(r);
            return wrapper;
          },
          commit: () => b.commit()
        };
        return wrapper;
      },
      settings: () => {},
      enablePersistence: () => Promise.resolve(),
      enableNetwork: () => modularEnableNetwork(rawDb),
      terminate: () => modularTerminate(rawDb),
      clearPersistence: () => clearIndexedDbPersistence(rawDb)
    };
  }
  return _wrappedDb;
}
firebaseFirestore.FieldValue = {
  serverTimestamp,
  delete: deleteField,
  increment,
  arrayUnion,
  arrayRemove
};
firebaseFirestore.Timestamp = Timestamp;

function firebaseMessaging() {
  const app = ensureApp();
  if (!app) return null;
  if (!_rawMessaging) _rawMessaging = getMessaging(app);
  if (!_wrappedMessaging) {
    _wrappedMessaging = {
      getToken: (opts) => modularGetToken(_rawMessaging, opts),
      onMessage: (cb) => modularOnMessage(_rawMessaging, cb)
    };
  }
  return _wrappedMessaging;
}

const firebaseCompatShim = {
  get apps() {
    return getApps();
  },
  initializeApp(config) {
    if (!getApps().length) {
      _rawApp = initializeApp(config);
    } else {
      _rawApp = getApp();
    }
    ensureRawFirestore();
    return _rawApp;
  },
  auth: firebaseAuth,
  firestore: firebaseFirestore,
  messaging: firebaseMessaging
};

if (typeof window !== "undefined") {
  window.firebase = firebaseCompatShim;
}
if (typeof globalThis !== "undefined") {
  globalThis.firebase = firebaseCompatShim;
}
