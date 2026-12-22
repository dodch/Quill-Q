/**
 * winter-snow.js — Temporary Winter Easter Egg for Quill-Q
 * Realistic slow bokeh snowfall + organic, non-repeating procedural snowdrifts
 * that gently accumulate where snowflakes land on cards.
 */
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const STORAGE_KEY = "quill_winter_snow_enabled";
  let isEnabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "0") isEnabled = false;
  } catch (e) {}

  let canvas = null;
  let ctx = null;
  let snowmanEl = null;
  let snowmanStyleEl = null;
  let reindeerEl = null;
  let reindeerStyleEl = null;
  let holidayDecorEl = null;
  let holidayStyleEl = null;
  let catRootEl = null;
  let catStyleEl = null;
  let catIntervals = [];
  let flakes = [];
  let rafId = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let lastFrameTime = 0;
  const FRAME_INTERVAL_MS = 1000 / 30; // Cap at 30 FPS to save CPU & battery
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerVx = 0;
  let pointerVy = 0;
  let lastPointerMove = 0;

  // Pre-rendered soft bokeh snowflake sprites (light & dark)
  const sprites = { dark: [], light: [] };

  // Dynamic snowdrift surfaces tracked by element ("here and there" on top-exposed surfaces)
  const surfaceSelector = [
    ".home-quick-card",
    "#sticky-homework-note.sticky-home-view",
    "#view-chat .chat-input-wrapper",
    "#view-subjects .bento-subject-card",
    "body.subject-hub-page .doc-card",
    "body.subject-hub-page #btn-create-document",
    "#homeworks-side-wrap .hw-side-card",
    "#view-homeworks .hw-task-card",
    "#view-profile .profile-hero-card",
    "#view-approvals .approvals-section-card:first-of-type",
    "body.admin-page-body .admin-panel-card",
    "body.editor-page .a4-page-sheet:first-of-type",
    "body.editor-page .a4-rail-track"
  ].join(",");
  const driftState = new WeakMap();
  const mountedDrifts = new Set();
  let driftStyleEl = null;
  let lastDriftDark = null;
  let themeObserver = null;
  let cachedSurfaces = [];
  let lastSurfaceScan = 0;

  function isDarkTheme() {
    return (
      document.documentElement.getAttribute("data-doc-theme") === "dark" ||
      (document.body && document.body.getAttribute("data-doc-theme") === "dark")
    );
  }

  function buildSprites() {
    const radii = [1.2, 2.0, 3.2]; // crisp pinprick, delicate mid flake, soft foreground glow
    ["dark", "light"].forEach((mode) => {
      sprites[mode] = radii.map((r) => {
        const size = Math.ceil(r * 3.6);
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const g = c.getContext("2d");
        const cx = size / 2;
        const grad = g.createRadialGradient(cx, cx, 0, cx, cx, r * 1.45);
        if (mode === "dark") {
          grad.addColorStop(0, "rgba(255, 255, 255, 1)");
          grad.addColorStop(0.4, "rgba(232, 244, 255, 0.8)");
          grad.addColorStop(0.75, "rgba(200, 224, 255, 0.2)");
          grad.addColorStop(1, "rgba(200, 224, 255, 0)");
        } else {
          grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
          grad.addColorStop(0.42, "rgba(155, 188, 226, 0.68)");
          grad.addColorStop(1, "rgba(140, 175, 215, 0)");
        }
        g.fillStyle = grad;
        g.beginPath();
        g.arc(cx, cx, r * 1.45, 0, Math.PI * 2);
        g.fill();
        return { canvas: c, half: cx };
      });
    });
  }

  function createFlake(randomY) {
    const depth = Math.random();
    const tier = depth < 0.56 ? 0 : (depth < 0.88 ? 1 : 2);
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10 - Math.random() * 40,
      tier,
      scale: 0.72 + depth * 0.45,
      vy: 0.14 + depth * 0.34,
      vx: (Math.random() - 0.5) * 0.16,
      windVx: 0,
      windVy: 0,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 0.14 + depth * 0.26,
      swayFreq: 0.005 + Math.random() * 0.007,
      alpha: 0.25 + depth * 0.54,
      twinklePhase: Math.random() * Math.PI * 2
    };
  }

  function ensureDriftStyle() {
    if (driftStyleEl) return;
    driftStyleEl = document.createElement("style");
    driftStyleEl.id = "quill-card-drift-style";
    driftStyleEl.textContent = `
      .quill-card-drift-canvas {
        position: absolute;
        pointer-events: none;
        z-index: 8;
        display: none;
      }
      html.winter-snow-active .quill-card-drift-canvas {
        display: block;
      }
      @media print {
        .quill-card-drift-canvas { display: none !important; }
      }
    `;
    document.head.appendChild(driftStyleEl);
  }

  function getOrCreateDrift(el, rectWidth) {
    let state = driftState.get(el);
    const bins = Math.max(24, Math.min(72, Math.round(rectWidth / 6)));
    if (!state || state.bins !== bins) {
      const heights = new Float32Array(bins);
      const seed = (rectWidth * 0.13 + (el.id ? el.id.length * 3.7 : 1.9));
      for (let i = 0; i < bins; i++) {
        const u = i / (bins - 1);
        // Smooth organic taper to 0 at both rounded corners
        const edge = Math.sin(u * Math.PI);
        const taper = Math.pow(edge, 0.55);
        // Multi-frequency organic snow mound
        const wave =
          0.54 +
          0.22 * Math.sin(u * Math.PI * 3.1 + seed) +
          0.16 * Math.sin(u * Math.PI * 6.7 + seed * 1.7) +
          0.10 * Math.cos(u * Math.PI * 11.3 + seed * 0.6);
        heights[i] = Math.max(0, taper * (4.2 + wave * 3.8));
      }
      state = {
        bins,
        heights,
        canvas: state ? state.canvas : null,
        g: state ? state.g : null,
        host: state ? state.host : null,
        external: state ? state.external : false,
        lastW: 0,
        lastH: 0,
        lastTop: null,
        lastLeft: null,
        lastDark: null,
        dirty: true
      };
      driftState.set(el, state);
    }
    return state;
  }

  function depositSnow(state, u) {
    const { bins, heights } = state;
    const center = Math.round(u * (bins - 1));
    const maxH = 11.5;
    for (let dx = -3; dx <= 3; dx++) {
      const idx = center + dx;
      if (idx <= 1 || idx >= bins - 2) continue;
      const falloff = Math.exp(-(dx * dx) / 3.8);
      const edge = Math.sin((idx / (bins - 1)) * Math.PI);
      heights[idx] = Math.min(maxH * Math.pow(edge, 0.4), heights[idx] + 0.35 * falloff);
    }
    state.dirty = true;
  }

  function renderCardDrift(el, boxWidth, boxHeight, dark) {
    if (isMobileEditor()) return;
    ensureDriftStyle();
    const inset = Math.min(16, boxWidth * 0.12);
    const driftWidth = Math.max(12, boxWidth - inset * 2);
    const state = getOrCreateDrift(el, driftWidth);
    const padTop = 15;

    const cs = window.getComputedStyle(el);
    const borderTop = parseFloat(cs.borderTopWidth) || 0;
    const borderLeft = parseFloat(cs.borderLeftWidth) || 0;
    const containsPaint =
      cs.contentVisibility === "auto" ||
      cs.contentVisibility === "hidden" ||
      (cs.contain && /(paint|strict|content)/.test(cs.contain));
    const clips =
      containsPaint ||
      cs.overflow === "hidden" ||
      cs.overflowY === "hidden" ||
      cs.overflow === "clip" ||
      cs.overflowY === "clip" ||
      cs.overflowY === "auto" ||
      cs.overflowY === "scroll";

    const desiredExternal = clips && el.parentNode && el.parentNode !== document.body;
    const desiredHost = desiredExternal ? el.parentNode : el;

    if (!state.canvas || state.host !== desiredHost || !desiredHost.contains(state.canvas)) {
      if (state.canvas && state.canvas.parentNode) {
        state.canvas.parentNode.removeChild(state.canvas);
      }
      const hostCs = window.getComputedStyle(desiredHost);
      if (hostCs.position === "static") {
        desiredHost.style.position = "relative";
      }
      const c = document.createElement("canvas");
      c.className = "quill-card-drift-canvas";
      c.setAttribute("aria-hidden", "true");
      desiredHost.appendChild(c);
      state.canvas = c;
      state.g = c.getContext("2d");
      state.host = desiredHost;
      state.external = desiredExternal;
      state.lastTop = null;
      state.lastLeft = null;
      state.dirty = true;
      mountedDrifts.add(el);
    }

    const cw = Math.round(boxWidth);
    const ch = Math.round(Math.min(56 + padTop, boxHeight + padTop));

    // Align strictly to the card's outer top/left border using host rect (zero clipping, zero scroll lag)
    const c = state.canvas;
    let posTop;
    let posLeft;
    if (state.external) {
      const er = el.getBoundingClientRect();
      const hr = desiredHost.getBoundingClientRect();
      posTop = Math.round(er.top - hr.top - padTop);
      posLeft = Math.round(er.left - hr.left);
    } else {
      posTop = -(padTop + borderTop);
      posLeft = -borderLeft;
    }
    if (state.lastTop !== posTop) {
      c.style.top = posTop + "px";
      state.lastTop = posTop;
    }
    if (state.lastLeft !== posLeft) {
      c.style.left = posLeft + "px";
      state.lastLeft = posLeft;
    }
    c.style.width = cw + "px";

    if (!state.dirty && state.lastW === cw && state.lastH === ch && state.lastDark === dark) {
      return;
    }

    state.lastW = cw;
    state.lastH = ch;
    state.lastDark = dark;
    state.dirty = false;

    const g = state.g;
    if (!g || cw < 10 || ch < 10) return;

    c.width = cw;
    c.height = ch;
    c.style.height = ch + "px";
    g.clearRect(0, 0, cw, ch);

    const { bins, heights } = state;
    const step = driftWidth / (bins - 1);
    const baseTop = padTop + 1;
    const boxTop = padTop;

    // Snow pile resting cleanly ON TOP of the card's top border
    g.save();
    g.beginPath();
    g.moveTo(inset, baseTop + 1.5);
    for (let i = 0; i < bins; i++) {
      const px = inset + i * step;
      const py = Math.max(0.5, baseTop - heights[i]);
      if (i === 0) {
        g.lineTo(px, py);
      } else {
        const prevX = inset + (i - 1) * step;
        const prevY = Math.max(0.5, baseTop - heights[i - 1]);
        const midX = (prevX + px) * 0.5;
        const midY = (prevY + py) * 0.5;
        g.quadraticCurveTo(prevX, prevY, midX, midY);
      }
    }
    g.lineTo(cw - inset, baseTop + 1.5);
    g.closePath();

    const grad = g.createLinearGradient(0, Math.max(0, baseTop - 10), 0, baseTop + 2);
    if (dark) {
      grad.addColorStop(0, "rgba(244, 249, 255, 0.96)");
      grad.addColorStop(0.55, "rgba(218, 232, 248, 0.91)");
      grad.addColorStop(1, "rgba(182, 205, 232, 0.8)");
    } else {
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.65, "rgba(242, 248, 255, 0.94)");
      grad.addColorStop(1, "rgba(214, 229, 245, 0.86)");
    }
    g.fillStyle = grad;
    g.fill();

    // Delicate icy top rim
    g.strokeStyle = dark ? "rgba(255, 255, 255, 0.42)" : "rgba(186, 208, 232, 0.62)";
    g.lineWidth = 0.85;
    g.stroke();

    // Subtle crisp frost glints along the crest
    for (let k = 2; k < bins - 2; k += 8) {
      const sx = inset + k * step;
      const sy = Math.max(1, baseTop - heights[k] + 0.6);
      g.fillStyle = dark ? "rgba(255, 255, 255, 0.68)" : "rgba(255, 255, 255, 0.82)";
      g.beginPath();
      g.arc(sx, sy, 1.0, 0, Math.PI * 2);
      g.fill();
    }

    // Realistic windowpane corner frost strictly clipped INSIDE the card's rounded corners
    const frostSpan = Math.min(44, cw * 0.24);
    if (frostSpan >= 18 && boxHeight >= 40) {
      const rad = Math.min(16, boxHeight * 0.35);
      g.save();
      g.beginPath();
      if (typeof g.roundRect === "function") {
        g.roundRect(0, boxTop, cw, boxHeight, rad);
      } else {
        g.rect(0, boxTop, cw, boxHeight);
      }
      g.clip();

      const corners = [
        { x: 0, y: boxTop, dir: 1 },
        { x: cw, y: boxTop, dir: -1 }
      ];
      for (let ci = 0; ci < corners.length; ci++) {
        const cn = corners[ci];
        g.strokeStyle = dark ? "rgba(220, 238, 255, 0.2)" : "rgba(148, 184, 222, 0.25)";
        g.lineWidth = 0.65;
        g.beginPath();
        const rays = [
          { ax: 0.95, ay: 0.14, len: 1.0 },
          { ax: 0.82, ay: 0.36, len: 0.88 },
          { ax: 0.62, ay: 0.58, len: 0.78 },
          { ax: 0.36, ay: 0.80, len: 0.65 },
          { ax: 0.14, ay: 0.94, len: 0.55 }
        ];
        for (let j = 0; j < rays.length; j++) {
          const ry = rays[j];
          const ex = cn.x + cn.dir * frostSpan * ry.ax * ry.len;
          const ey = cn.y + frostSpan * ry.ay * ry.len;
          g.moveTo(cn.x + cn.dir * 2, cn.y + 2);
          g.lineTo(ex, ey);
          const bx = cn.x + cn.dir * frostSpan * ry.ax * ry.len * 0.55;
          const by = cn.y + frostSpan * ry.ay * ry.len * 0.55;
          g.moveTo(bx, by);
          g.lineTo(bx + cn.dir * 5, by - 2);
          g.moveTo(bx, by);
          g.lineTo(bx + cn.dir * 1, by + 5);
        }
        g.stroke();

        g.fillStyle = dark ? "rgba(232, 244, 255, 0.28)" : "rgba(160, 194, 228, 0.3)";
        for (let p = 0; p < 12; p++) {
          const t1 = ((p * 17 + ci * 7) % 11) / 11;
          const t2 = ((p * 23 + ci * 5) % 13) / 13;
          const px = cn.x + cn.dir * (4 + t1 * t1 * frostSpan * 0.85);
          const py = cn.y + (4 + t2 * t2 * frostSpan * 0.78);
          g.fillRect(px, py, 1.1, 1.1);
        }
      }
      g.restore();
    }
    g.restore();
  }

  function removeCardDrift(el) {
    const old = driftState.get(el);
    if (old && old.canvas && old.canvas.parentNode) {
      old.canvas.parentNode.removeChild(old.canvas);
      old.canvas = null;
      mountedDrifts.delete(el);
    }
  }

  function scanSurfaces(now) {
    if (now - lastSurfaceScan < 400) return;
    lastSurfaceScan = now;
    updateSnowmanVisibility();
    updateReindeerVisibility();
    updateHolidayDecorVisibility();
    const dark = isDarkTheme();
    if (lastDriftDark !== dark) {
      lastDriftDark = dark;
      mountedDrifts.forEach((el) => {
        const st = driftState.get(el);
        if (st) st.dirty = true;
      });
    }
    const nodes = document.querySelectorAll(surfaceSelector);
    const candidates = [];
    nodes.forEach((el) => {
      if (el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      if (r.width < 36 || r.height < 30) return;
      if (isMobileEditor()) return;
      // Skip flat snowdrifts on circular FAB buttons (e.g. mobile + Create button on subject.html)
      if (el.id === "btn-create-document" && Math.abs(r.width - r.height) < 8) {
        removeCardDrift(el);
        return;
      }
      candidates.push({ el, r });
    });

    const list = [];
    for (let i = 0; i < candidates.length; i++) {
      const { el, r } = candidates[i];
      // Realism check: if ANY visible sibling element in the same container sits directly
      // above this card (even if it has no snow itself, e.g. Poetry above Writing),
      // it shelters this card from falling snow so skip its snow pile.
      let sheltered = false;
      const parent = el.parentNode;
      if (parent && parent.children) {
        const siblings = parent.children;
        for (let j = 0; j < siblings.length; j++) {
          const sib = siblings[j];
          if (sib === el || sib.classList.contains("quill-card-drift-canvas")) continue;
          if (sib.offsetParent === null) continue;
          const or = sib.getBoundingClientRect();
          if (or.width < 24 || or.height < 24) continue;
          const vertGap = r.top - or.bottom;
          if (vertGap < -8 || vertGap > 72) continue;
          const overlapX = Math.min(r.right, or.right) - Math.max(r.left, or.left);
          if (overlapX > Math.min(r.width, or.width) * 0.35) {
            sheltered = true;
            break;
          }
        }
      }
      if (sheltered) {
        removeCardDrift(el);
        continue;
      }

      renderCardDrift(el, r.width, r.height, dark);
      if (r.top < 54 || r.top > height + 20) continue;
      const inset = Math.min(16, r.width * 0.12);
      list.push({
        el,
        boxWidth: r.width,
        boxHeight: r.height,
        left: r.left + inset,
        right: r.right - inset,
        top: r.top + 1,
        width: r.width - inset * 2
      });
    }
    cachedSurfaces = list;
  }

  function redrawDirtyDrifts(dark) {
    for (let s = 0; s < cachedSurfaces.length; s++) {
      const surf = cachedSurfaces[s];
      const st = driftState.get(surf.el);
      if (st && st.dirty) {
        renderCardDrift(surf.el, surf.boxWidth, surf.boxHeight, dark);
      }
    }
  }

  function isEditorDesktop() {
    return Boolean(document.body && document.body.classList.contains("editor-page") && window.innerWidth >= 1140);
  }

  function isHtmlPageViewerOpen() {
    const viewer = document.getElementById("html-page-viewer");
    return Boolean(viewer && !viewer.classList.contains("view-hidden"));
  }

  function updateSnowmanVisibility() {
    if (!snowmanEl) return;
    const show = isEnabled && isEditorDesktop() && !isHtmlPageViewerOpen();
    snowmanEl.style.display = show ? "block" : "none";
  }

  function isReindeerDesktopView() {
    if (window.innerWidth < 1024) return false;
    const viewSubjects = document.getElementById("view-subjects");
    const viewHomeworks = document.getElementById("view-homeworks");
    const onSubjects = Boolean(viewSubjects && !viewSubjects.classList.contains("view-hidden"));
    const onHomeworks = Boolean(viewHomeworks && !viewHomeworks.classList.contains("view-hidden"));
    return onSubjects || onHomeworks;
  }

  function updateReindeerVisibility() {
    if (!reindeerEl) return;
    const show = isEnabled && isReindeerDesktopView() && !isHtmlPageViewerOpen();
    reindeerEl.style.display = show ? "block" : "none";
  }

  function updateHolidayDecorVisibility() {
    if (!holidayDecorEl) return;
    const show = isEnabled && !isMobileEditor() && !isHtmlPageViewerOpen();
    holidayDecorEl.style.display = show ? "block" : "none";
  }

  const MOCHI_VIS_KEY = "quill_mochi_visible";
  const isMobileDefault = typeof window !== "undefined" && (
    window.innerWidth <= 768 ||
    (typeof window.matchMedia === "function" && window.matchMedia("(max-width: 768px)").matches)
  );
  let mochiVisible = !isMobileDefault;
  try {
    const savedMochiVis = localStorage.getItem(MOCHI_VIS_KEY);
    if (savedMochiVis === "1") mochiVisible = true;
    else if (savedMochiVis === "0") mochiVisible = false;
  } catch (e) {}

  function isOnHomeView() {
    const viewHome = document.getElementById("view-home");
    if (!viewHome) return false;
    return !viewHome.classList.contains("view-hidden");
  }

  function updateCatVisibility() {
    if (!catRootEl) return;
    const onEditor = Boolean(document.body && document.body.classList.contains("editor-page"));
    const onSubject = Boolean(document.body && document.body.classList.contains("subject-hub-page"));
    const onAdmin = Boolean(document.body && document.body.classList.contains("admin-page-body"));
    const show = isEnabled && mochiVisible && kittenDocReady && Boolean(kittenUid) && !onEditor && !onSubject && !onAdmin && !isHtmlPageViewerOpen() && isOnHomeView();
    catRootEl.style.display = show ? "block" : "none";
    if (!show && typeof stopPurr === "function") stopPurr(true);
  }

  /* ================= Mochi's Study Treats (kitten study game) ================= */
  const KITTEN_ADMIN_EMAILS = ["dodchadam@gmail.com", "dotchadam@gmail.com"];
  let kittenIsAdmin = false;                // Enabled dynamically ONLY for verified admins
  function isKittenDev() { return kittenIsAdmin; }
  const KITTEN_KEY_BASE = "quill_kitten_v1";
  const KITTEN_LOCK_KEY = "quill_kitten_study_lock";
  const TREAT_MS = 10 * 60 * 1000;          // 10 min of active study = 1 treat
  const DAILY_TREAT_CAP = 8;                // max treats earnable per day
  const IDLE_MS = 2 * 60 * 1000;            // no input for 2 min -> paused
  const STRONG_MS = 6 * 60 * 1000;          // must scroll/type/click at least every 6 min (beats mouse jigglers)
  const HTML_IDLE_MS = 5 * 60 * 1000;       // full-page viewer: iframe hides input, so allow 5 min
  const HUNGER_PER_HOUR = 5;                // fullness lost per hour
  const CHONK_DECAY_MS = 20 * 60 * 1000;    // loses 1 chonk level every 20 min
  const BED_GOAL_MS = 30 * 60 * 1000;       // 30 min active reading unlocks cozy red socks
  const KITTEN_SYNC_MS = 60 * 1000;         // flush study progress to Firestore every 60s
  const KITTEN_NAME = "Mochi";
  const studyTabId = Math.random().toString(36).slice(2);
  let kittenCache = null;
  let kittenUid = null;
  let kittenUnsub = null;
  let kittenDocReady = false;
  let kittenDocExists = false;
  let kittenDirty = false;
  let kittenSyncInFlight = false;
  let kittenLastSyncAt = 0;
  let kittenAuthBound = false;
  let qkEls = null;
  let studyStatus = "none";
  let studyLastTick = 0;
  let studyPrevActive = false;
  let lastStudyInputAt = Date.now();
  let lastStudyStrongAt = Date.now();
  let qkToastEl = null;
  let qkToastTimer = null;

  function kittenKey() {
    if (kittenUid) return KITTEN_KEY_BASE + "_" + kittenUid;
    try {
      const fb = window.firebase;
      const u = fb && fb.apps && fb.apps.length && fb.auth().currentUser;
      if (u && u.uid) return KITTEN_KEY_BASE + "_" + u.uid;
    } catch (e) {}
    return KITTEN_KEY_BASE;
  }

  function kittenToday() {
    const d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function defaultKittenState() {
    const now = Math.floor(Date.now());
    return {
      treats: 0,
      studyMs: 0,
      totalStudyMs: 0,
      fed: 0,
      fullness: 70,
      fullnessAt: now,
      day: kittenToday(),
      todayTreats: 0,
      chonk: 0,
      chonkAt: 0,
      hasBed: false,
      bedStudyMs: 0,
      coldStartAt: 0
    };
  }

  function normalizeKitten(raw) {
    const s = (raw && typeof raw === "object") ? Object.assign({}, raw) : {};
    const now = Math.floor(Date.now());
    s.treats = Math.max(0, Math.min(99, Math.floor(+s.treats || 0)));
    s.studyMs = Math.max(0, Math.min(TREAT_MS, Math.floor(+s.studyMs || 0)));
    s.totalStudyMs = Math.max(0, Math.floor(+s.totalStudyMs || 0));
    s.fed = Math.max(0, Math.floor(+s.fed || 0));
    if (typeof s.fullness !== "number" || !isFinite(s.fullness)) {
      s.fullness = 70;
      s.fullnessAt = now;
    }
    const hrs = Math.max(0, (now - (+s.fullnessAt || now)) / 3600000);
    s.fullness = Math.max(0, Math.min(100, s.fullness - hrs * HUNGER_PER_HOUR));
    s.fullnessAt = now;
    if (s.day !== kittenToday()) {
      s.day = kittenToday();
      s.todayTreats = 0;
    }
    s.todayTreats = Math.max(0, Math.min(DAILY_TREAT_CAP, Math.floor(+s.todayTreats || 0)));
    s.chonk = Math.max(0, Math.min(8, Math.floor(+s.chonk || 0)));
    s.chonkAt = Math.max(0, Math.floor(+s.chonkAt || 0));
    s.hasBed = Boolean(s.hasBed);
    s.bedStudyMs = Math.max(0, Math.min(BED_GOAL_MS, Math.floor(+s.bedStudyMs || 0)));
    s.coldStartAt = Math.max(0, Math.floor(+s.coldStartAt || 0));
    s.devColdStage = isKittenDev() && typeof s.devColdStage === "number" ? s.devColdStage : -1;
    if (s.chonk > 0 && s.chonkAt) {
      const steps = Math.floor((now - s.chonkAt) / CHONK_DECAY_MS);
      if (steps > 0) {
        s.chonk = Math.max(0, s.chonk - steps);
        s.chonkAt = now;
      }
    }
    if (isKittenDev()) s.treats = 99;
    return s;
  }

  function loadKitten() {
    // Once synced with Firestore, always trust the server-backed cache over localStorage
    if (kittenDocReady && kittenCache) {
      return normalizeKitten(kittenCache);
    }
    let s = null;
    try { s = JSON.parse(localStorage.getItem(kittenKey()) || "null"); } catch (e) {}
    return normalizeKitten(s);
  }

  function getColdStage(s) {
    if (!s || s.hasBed || s.fed < 1) return 0;
    if (isKittenDev() && s.devColdStage >= 0) return Math.min(4, s.devColdStage);
    if (!s.coldStartAt) return 1;
    const elapsedMin = (Date.now() - s.coldStartAt) / 60000;
    if (elapsedMin >= 75) return 4; // Fully buried in snow, cannot awaken
    if (elapsedMin >= 45) return 3; // Sleeping shaking + snow starting to pile up
    if (elapsedMin >= 20) return 2; // Sad, shivering faster, ignores pets
    return 1;                       // Just fed first treat: feeling cold
  }

  function getKittenDocRef() {
    try {
      const fb = window.firebase;
      if (!fb || !fb.apps || !fb.apps.length || typeof fb.firestore !== "function") return null;
      const u = fb.auth().currentUser;
      if (!u || !u.uid) return null;
      return fb.firestore().collection("users").doc(u.uid).collection("pet").doc("mochi");
    } catch (e) {
      return null;
    }
  }

  function toFirestorePayload(s) {
    const fb = window.firebase;
    return {
      treats: Math.max(0, Math.min(99, Math.floor(+s.treats || 0))),
      studyMs: Math.max(0, Math.min(TREAT_MS, Math.floor(+s.studyMs || 0))),
      totalStudyMs: Math.max(0, Math.floor(+s.totalStudyMs || 0)),
      fed: Math.max(0, Math.floor(+s.fed || 0)),
      fullness: Math.max(0, Math.min(100, Number((+s.fullness || 0).toFixed(2)))),
      fullnessAt: Math.max(0, Math.floor(+s.fullnessAt || Date.now())),
      day: String(s.day || kittenToday()),
      todayTreats: Math.max(0, Math.min(DAILY_TREAT_CAP, Math.floor(+s.todayTreats || 0))),
      chonk: Math.max(0, Math.min(8, Math.floor(+s.chonk || 0))),
      chonkAt: Math.max(0, Math.floor(+s.chonkAt || 0)),
      hasBed: Boolean(s.hasBed),
      bedStudyMs: Math.max(0, Math.min(BED_GOAL_MS, Math.floor(+s.bedStudyMs || 0))),
      coldStartAt: Math.max(0, Math.floor(+s.coldStartAt || 0)),
      updatedAt: fb.firestore.FieldValue.serverTimestamp()
    };
  }

  function syncKittenToFirestore(force) {
    if (!kittenUid || !kittenDocReady || !kittenCache) return;
    if (!force && !kittenDirty) return;
    if (!force && kittenSyncInFlight) return;
    const ref = getKittenDocRef();
    if (!ref) return;
    kittenSyncInFlight = true;
    kittenDirty = false;
    kittenLastSyncAt = Date.now();
    const payload = toFirestorePayload(kittenCache);
    const op = kittenDocExists ? ref.update(payload) : ref.set(payload);
    op.then(() => {
      kittenDocExists = true;
      kittenSyncInFlight = false;
    }).catch((err) => {
      kittenSyncInFlight = false;
      console.warn("Mochi Firestore sync rejected/failed:", err && err.code ? err.code : err);
      // Re-pull authoritative state from Firestore so tampered local state is reverted
      ref.get().then((snap) => {
        if (snap && snap.exists) {
          kittenDocExists = true;
          const serverData = normalizeKitten(snap.data());
          kittenCache = serverData;
          try { localStorage.setItem(kittenKey(), JSON.stringify(serverData)); } catch (e) {}
          renderKittenHud();
        }
      }).catch(() => {});
    });
  }

  function bindKittenAuth() {
    if (kittenAuthBound) return;
    const tryAttach = () => {
      try {
        const fb = window.firebase;
        if (!fb || !fb.apps || !fb.apps.length || typeof fb.auth !== "function" || typeof fb.firestore !== "function") {
          setTimeout(tryAttach, 250);
          return;
        }
        if (kittenAuthBound) return;
        kittenAuthBound = true;
        fb.auth().onAuthStateChanged((user) => {
          if (kittenUnsub) {
            try { kittenUnsub(); } catch (e) {}
            kittenUnsub = null;
          }
          kittenDocReady = false;
          kittenDocExists = false;
          kittenDirty = false;
          kittenIsAdmin = false;
          kittenUid = user && user.uid ? user.uid : null;
          updateCatVisibility();
          if (!kittenUid) {
            kittenCache = defaultKittenState();
            renderKittenHud();
            return;
          }
          const email = (user.email || "").toLowerCase();
          if (KITTEN_ADMIN_EMAILS.indexOf(email) !== -1) {
            kittenIsAdmin = true;
          } else {
            fb.firestore().collection("users").doc(kittenUid).get().then((uSnap) => {
              if (uSnap && uSnap.exists && uSnap.data() && uSnap.data().role === "admin") {
                kittenIsAdmin = true;
                renderKittenHud();
              }
            }).catch(() => {});
          }
          const ref = fb.firestore().collection("users").doc(kittenUid).collection("pet").doc("mochi");
          kittenUnsub = ref.onSnapshot((snap) => {
            if (snap && snap.exists) {
              kittenDocExists = true;
              kittenDocReady = true;
              const serverData = normalizeKitten(snap.data());
              kittenCache = serverData;
              try { localStorage.setItem(kittenKey(), JSON.stringify(serverData)); } catch (e) {}
              renderKittenHud();
              updateCatVisibility();
            } else {
              // SECURITY FIX: Never initialize/overwrite Mochi from an empty offline cache snapshot!
              // Wait until Firestore confirms from the server that the document truly does not exist.
              if (snap && snap.metadata && snap.metadata.fromCache) {
                return;
              }
              ref.get({ source: "server" }).then((srvSnap) => {
                if (srvSnap && srvSnap.exists) {
                  kittenDocExists = true;
                  kittenDocReady = true;
                  const serverData = normalizeKitten(srvSnap.data());
                  kittenCache = serverData;
                  try { localStorage.setItem(kittenKey(), JSON.stringify(serverData)); } catch (e) {}
                  renderKittenHud();
                  updateCatVisibility();
                  return;
                }
                // Confirmed on server: genuinely a brand-new account with no Mochi doc yet
                kittenDocExists = false;
                const fresh = defaultKittenState();
                kittenCache = fresh;
                kittenDocReady = true;
                try { localStorage.setItem(kittenKey(), JSON.stringify(fresh)); } catch (e) {}
                renderKittenHud();
                updateCatVisibility();
                return ref.set(toFirestorePayload(fresh)).then(() => {
                  kittenDocExists = true;
                });
              }).catch((err) => {
                console.warn("Mochi init skipped (server check failed):", err && err.code ? err.code : err);
              });
            }
          }, (err) => {
            console.warn("Mochi snapshot error:", err && err.code ? err.code : err);
            kittenDocReady = false;
            updateCatVisibility();
          });
        });
      } catch (e) {
        setTimeout(tryAttach, 400);
      }
    };
    tryAttach();
  }

  function saveKitten(s, syncNow) {
    kittenCache = s;
    try { localStorage.setItem(kittenKey(), JSON.stringify(s)); } catch (e) {}
    if (kittenUid) {
      kittenDirty = true;
      if (syncNow || (Date.now() - kittenLastSyncAt >= KITTEN_SYNC_MS)) {
        syncKittenToFirestore(Boolean(syncNow));
      }
    }
  }

  function fmtStudy(ms) {
    const m = Math.floor(ms / 60000);
    const h = Math.floor(m / 60);
    return h ? `${h}h ${m % 60}m` : `${m}m`;
  }

  function showKittenToast(msg) {
    if (!document.body) return;
    if (!qkToastEl) {
      qkToastEl = document.createElement("div");
      qkToastEl.className = "qk-toast";
      qkToastEl.setAttribute("role", "status");
      qkToastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(qkToastEl);
    }
    qkToastEl.textContent = msg;
    qkToastEl.classList.add("is-visible");
    clearTimeout(qkToastTimer);
    qkToastTimer = setTimeout(() => qkToastEl && qkToastEl.classList.remove("is-visible"), 3200);
  }

  function renderKittenHud() {
    const s = loadKitten();
    kittenCache = s;
    if (!qkEls) return;
    const onEditor = Boolean(document.body && document.body.classList.contains("editor-page"));
    const mins = Math.floor(s.studyMs / 60000);
    const pct = Math.min(100, Math.round((s.studyMs / TREAT_MS) * 100));
    const hungry = s.fullness < 35;
    let statusLine;
    let dot = "";
    if (onEditor) {
      if (studyStatus === "studying") { statusLine = `Studying · ${mins}/10 min`; dot = "is-on"; }
      else if (studyStatus === "idle") { statusLine = `Paused · ${mins}/10 min`; dot = "is-paused"; }
      else if (studyStatus === "away") { statusLine = "Paused · return to doc"; dot = "is-paused"; }
      else if (studyStatus === "othertab") { statusLine = "Counting in another tab"; dot = "is-paused"; }
      else if (studyStatus === "capped") { statusLine = "Daily limit reached"; dot = "is-paused"; }
      else { statusLine = `${mins}/10 min`; }
    } else {
      statusLine = `Open a doc to study · ${mins}/10 min`;
    }
    qkEls.dot.className = "qk-dot " + dot;
    qkEls.statusLine.textContent = hungry ? `${KITTEN_NAME} is hungry · ${statusLine}` : statusLine;
    qkEls.badge.textContent = String(s.treats);
    qkEls.badge.classList.toggle("is-visible", s.treats > 0);
    // Mini bar under bowl: shows fullness when hungry, otherwise study progress toward next treat
    if (hungry) {
      qkEls.miniFill.style.width = Math.round(s.fullness) + "%";
      qkEls.miniFill.className = "qk-mini-fill " + (s.fullness < 12 ? "is-starving" : "is-hungry");
    } else {
      qkEls.miniFill.style.width = pct + "%";
      qkEls.miniFill.className = "qk-mini-fill" + (onEditor && studyStatus === "studying" ? " is-studying" : "");
    }
    // Update circular progress rings (r = 25, circumference = 157.08)
    const RING_C = 157.08;
    const setRing = (el, p) => {
      if (!el) return;
      const clamped = Math.max(0, Math.min(100, p));
      el.style.strokeDasharray = `${RING_C}`;
      el.style.strokeDashoffset = `${(RING_C * (1 - clamped / 100)).toFixed(2)}`;
    };
    setRing(qkEls.studyFill, pct);
    setRing(qkEls.barFill, s.fullness);
    qkEls.barFill.setAttribute("class", "qk-ring-prog qk-full-fill" + (s.fullness < 12 ? " is-starving" : (hungry ? " is-hungry" : "")));
    const bedPct = Math.min(100, Math.round(((s.bedStudyMs || 0) / BED_GOAL_MS) * 100));
    const bedMinsRing = Math.floor((s.bedStudyMs || 0) / 60000);
    if (qkEls.socksWrap) {
      const showSocksRing = s.fed >= 1 && !s.hasBed;
      qkEls.socksWrap.style.display = showSocksRing ? "flex" : "none";
      if (showSocksRing) {
        setRing(qkEls.socksFill, bedPct);
        if (qkEls.socksVal) qkEls.socksVal.textContent = `${bedMinsRing}/30m`;
      }
    }
    qkEls.bowl.setAttribute("data-level", String(Math.min(3, s.treats)));
    qkEls.bowl.setAttribute("aria-label", `Food bowl, ${s.treats} treats. ${statusLine}.`);
    const dev = isKittenDev();
    qkEls.feedBtn.disabled = !dev && (s.treats <= 0 || s.fullness >= 90);
    qkEls.feedBtn.textContent = dev
      ? `Feed ${KITTEN_NAME} (Dev ∞)`
      : (s.treats <= 0
        ? "Need 1 treat"
        : (s.fullness >= 90 ? `${KITTEN_NAME} is full` : `Feed ${KITTEN_NAME}`));
    const devBar = qkEls.modal && qkEls.modal.querySelector("#qk-dev-controls");
    if (devBar) devBar.style.display = dev ? "flex" : "none";
    const bond = 1 + Math.floor(s.fed / 5);
    const chonk = s.chonk || 0;
    if (qkEls.cat) {
      // Only show chonky stages after genuine overeating (not a single normal treat!)
      let tier = 0;
      if (chonk >= 5) tier = 3;
      else if (chonk >= 4) tier = 2;
      else if (chonk >= 3) tier = 1;
      qkEls.cat.setAttribute("data-chonk", String(tier));
      qkEls.cat.classList.toggle("is-skinny", s.fullness < 20 && tier === 0);
      qkEls.cat.classList.toggle("is-hungry-mood", s.fullness < 35);
    }
    if (chonk >= 5 && statusLine.indexOf("Chonky") === -1) {
      qkEls.statusLine.textContent = `${qkEls.statusLine.textContent} · Chonky`;
    } else if (s.fullness < 20 && statusLine.indexOf("Starving") === -1) {
      qkEls.statusLine.textContent = `${qkEls.statusLine.textContent} · Thin`;
    }
    // Dynamic cold quest state (after first treat until 30m reading unlocks cozy red socks)
    const coldStage = getColdStage(s);
    if (qkEls.cat) {
      qkEls.cat.setAttribute("data-cold", String(coldStage));
      qkEls.cat.classList.toggle("has-socks", Boolean(s.hasBed));
      if (coldStage >= 3) {
        qkEls.cat.classList.add("is-sleeping");
      } else if (coldStage === 0 && s.hasBed && qkEls.cat.dataset.wasColdSleep === "1") {
        qkEls.cat.classList.remove("is-sleeping");
        qkEls.cat.dataset.wasColdSleep = "";
      }
      if (coldStage >= 3) qkEls.cat.dataset.wasColdSleep = "1";
    }
    if (coldStage === 4) qkEls.statusLine.textContent = `${KITTEN_NAME} is snowed in! Read 30 min for cozy red socks.`;
    else if (coldStage === 3) qkEls.statusLine.textContent = `${KITTEN_NAME} is freezing asleep! Read 30 min for red socks.`;
    else if (coldStage === 2) qkEls.statusLine.textContent = `${KITTEN_NAME} is very cold and sad. Read 30 min for red socks.`;
    else if (coldStage === 1) qkEls.statusLine.textContent = `${KITTEN_NAME} is cold! Read 30 min for cozy red socks.`;
    // Update navbar Settings menu Mochi shortcut + mission notification dots
    const m1Done = s.todayTreats >= 1 || mins >= 10;
    const m2Done = s.todayTreats >= 2;
    const m3Done = s.fullness >= 50;
    const hasColdQuest = s.fed >= 1 && !s.hasBed;
    const hasMissionAlert = Boolean(kittenDocReady && kittenUid && (coldStage > 0 || hungry || hasColdQuest || !m1Done || !m2Done || !m3Done));
    const prefsMochiState = document.getElementById("prefs-mochi-state");
    if (prefsMochiState) {
      prefsMochiState.textContent = coldStage > 0 ? "Cold" : (hungry ? "Hungry" : `Lv ${bond}`);
      prefsMochiState.classList.toggle("is-on", hungry || coldStage > 0);
    }
    const prefsBtnEl = document.getElementById("btn-global-prefs-toggle");
    if (prefsBtnEl) prefsBtnEl.classList.toggle("has-mochi-alert", hasMissionAlert);
    const prefsMochiDot = document.getElementById("prefs-mochi-dot");
    if (prefsMochiDot) prefsMochiDot.classList.toggle("is-visible", hasMissionAlert);
    // Render compact minimalist missions inside Mochi modal
    if (qkEls.missions) {
      const bedMins = Math.floor((s.bedStudyMs || 0) / 60000);
      const missionRow = (done, title, meta) => `
        <div class="qk-mission ${done ? "is-done" : ""}">
          <span class="qk-mission-check">${done ? "✓" : ""}</span>
          <span class="qk-mission-title">${title}</span>
          <span class="qk-mission-meta">${meta}</span>
        </div>
      `;
      const bedMission = (s.fed >= 1 || s.hasBed)
        ? missionRow(s.hasBed, "Cozy red socks", s.hasBed ? "Warm" : `${bedMins}/30m`)
        : "";
      qkEls.missions.innerHTML = [
        bedMission,
        missionRow(m1Done, "Warm-up read", m1Done ? "Done" : `${mins}/10m`),
        missionRow(m2Done, "Focus session", m2Done ? "Done" : `${Math.min(2, s.todayTreats)}/2`),
        missionRow(m3Done, "Keep full (50%+)", `${Math.round(s.fullness)}%`)
      ].join("");
    }
    if (qkEls.visBtn) {
      qkEls.visBtn.classList.toggle("is-on", mochiVisible);
      qkEls.visBtn.setAttribute("aria-checked", mochiVisible ? "true" : "false");
      qkEls.visBtn.setAttribute("title", mochiVisible ? "Hide Mochi" : "Show Mochi");
    }
    if (qkEls.studyVal) qkEls.studyVal.textContent = `${mins}/10m`;
    if (qkEls.fullVal) qkEls.fullVal.textContent = `${Math.round(s.fullness)}%`;
    qkEls.stats.innerHTML = `<b>${s.treats}</b> treats · <b>${s.todayTreats}/${DAILY_TREAT_CAP}</b> today · <b>Lv ${bond}</b>`;
  }

  function markStudyInput(strong) {
    const n = Date.now();
    lastStudyInputAt = n;
    if (strong) lastStudyStrongAt = n;
  }

  function holdStudyLock() {
    const now = Date.now();
    let l = null;
    try { l = JSON.parse(localStorage.getItem(KITTEN_LOCK_KEY) || "null"); } catch (e) {}
    if (!l || l.id === studyTabId || now - l.ts > 9000) {
      try { localStorage.setItem(KITTEN_LOCK_KEY, JSON.stringify({ id: studyTabId, ts: now })); } catch (e) {}
      return true;
    }
    return false;
  }

  function releaseStudyLock() {
    try {
      const l = JSON.parse(localStorage.getItem(KITTEN_LOCK_KEY) || "null");
      if (l && l.id === studyTabId) localStorage.removeItem(KITTEN_LOCK_KEY);
    } catch (e) {}
  }

  function studyTick() {
    const nowP = performance.now();
    const delta = studyLastTick ? Math.min(nowP - studyLastTick, 6000) : 0;
    studyLastTick = nowP;
    const now = Date.now();
    const html = isHtmlPageViewerOpen();
    const idleLimit = html ? HTML_IDLE_MS : IDLE_MS;
    const strongLimit = html ? HTML_IDLE_MS : STRONG_MS;

    let status;
    if (document.visibilityState !== "visible" || !document.hasFocus()) status = "away";
    else if (now - lastStudyInputAt > idleLimit || now - lastStudyStrongAt > strongLimit) status = "idle";
    else if (!holdStudyLock()) status = "othertab";
    else status = "studying";

    const active = status === "studying";
    if (active && studyPrevActive && delta > 0) {
      let syncNow = false;
      const s = loadKitten();
      s.totalStudyMs += Math.round(delta);
      // Progress toward Mochi's cozy red socks quest (30 min after first treat)
      if (s.fed >= 1 && !s.hasBed) {
        s.bedStudyMs = Math.min(BED_GOAL_MS, (s.bedStudyMs || 0) + Math.round(delta));
        if (s.bedStudyMs >= BED_GOAL_MS) {
          s.hasBed = true;
          s.devColdStage = -1;
          syncNow = true;
          showKittenToast(`Cozy red socks unlocked! ${KITTEN_NAME} is warm now.`);
        }
      }
      if (s.todayTreats >= DAILY_TREAT_CAP) {
        status = "capped";
      } else {
        s.studyMs += Math.round(delta);
        if (s.studyMs >= TREAT_MS) {
          s.studyMs -= TREAT_MS;
          s.treats += 1;
          s.todayTreats += 1;
          syncNow = true;
          showKittenToast(`Treat obtained! +1 for ${KITTEN_NAME}`);
        }
      }
      saveKitten(s, syncNow);
    }
    studyPrevActive = active;
    studyStatus = status;
    renderKittenHud();
  }

  function startStudyTracker() {
    bindKittenAuth();
    window.addEventListener("storage", (e) => {
      if (e.key && e.key.indexOf(KITTEN_KEY_BASE) === 0 && !kittenDocReady) renderKittenHud();
    });
    window.addEventListener("beforeunload", () => {
      if (kittenDirty) syncKittenToFirestore(true);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && kittenDirty) syncKittenToFirestore(true);
    });
    if (!document.body || !document.body.classList.contains("editor-page")) {
      setInterval(renderKittenHud, 15000);
      renderKittenHud();
      return;
    }
    const strong = () => markStudyInput(true);
    const weak = () => markStudyInput(false);
    ["keydown", "pointerdown", "wheel", "touchstart"].forEach((ev) => {
      window.addEventListener(ev, strong, { passive: true, capture: true });
    });
    document.addEventListener("scroll", strong, { passive: true, capture: true });
    window.addEventListener("mousemove", weak, { passive: true });
    window.addEventListener("focus", studyTick);
    window.addEventListener("blur", studyTick);
    document.addEventListener("visibilitychange", studyTick);
    window.addEventListener("pagehide", releaseStudyLock);
    setInterval(studyTick, 5000);
    studyTick();
  }

  function mountInteractiveCat() {
    if (!catStyleEl) {
      catStyleEl = document.createElement("style");
      catStyleEl.id = "quill-winter-cat-style";
      catStyleEl.textContent = `
        #quill-winter-cat {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          height: 220px;
          pointer-events: none;
          z-index: 38;
          overflow: visible;
          user-select: none;
          -webkit-user-select: none;
        }
        #quill-winter-cat svg {
          height: 100%;
          width: 100%;
          display: block;
        }
        /* Light mode: cozy dark charcoal kitten with cream eyes */
        #quill-winter-cat polygon,
        #quill-winter-cat path {
          fill: #2c2824;
        }
        #quill-winter-cat polygon.qcat-eyes {
          fill: #f7e4b5;
        }
        /* Dark mode: soft warm-white kitten with dark eyes */
        html[data-doc-theme="dark"] #quill-winter-cat polygon,
        html[data-doc-theme="dark"] #quill-winter-cat path,
        body[data-doc-theme="dark"] #quill-winter-cat polygon,
        body[data-doc-theme="dark"] #quill-winter-cat path {
          fill: #f2efe9;
        }
        html[data-doc-theme="dark"] #quill-winter-cat polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat polygon.qcat-eyes {
          fill: #1b1916;
        }
        #quill-winter-cat .qcat_wrapper {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 0;
        }
        #quill-winter-cat .qcat {
          position: absolute;
          bottom: 14px;
          left: 110px;
          height: 27px;
          width: 54px;
          transition: left 1.45s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          transform-origin: center;
          background: transparent;
          touch-action: none;
          -webkit-tap-highlight-color: transparent;
          -webkit-touch-callout: none;
          user-select: none;
          -webkit-user-select: none;
          filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.14));
        }
        /* Generous invisible hit area so petting/tapping Mochi on mobile feels effortless */
        #quill-winter-cat .qcat::after {
          content: "";
          position: absolute;
          inset: -26px -14px -12px -14px;
          pointer-events: auto;
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat {
          filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.42));
        }
        #quill-winter-cat .qcat-body {
          position: absolute;
          height: 27px;
          width: 54px;
        }
        #quill-winter-cat .face_left .qcat-body {
          animation: qcatTurnLeft forwards 0.5s;
        }
        #quill-winter-cat .face_right .qcat-body {
          animation: qcatTurnRight forwards 0.5s;
        }
        @keyframes qcatTurnLeft {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(0.5, 1); }
        }
        @keyframes qcatTurnRight {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(0.5, 1); }
        }
        #quill-winter-cat .qcat_head {
          position: absolute;
          height: 36px;
          width: 44px;
          right: -9px;
          top: -27px;
          transition: top 0.45s ease, right 0.35s ease;
          z-index: 2;
        }
        #quill-winter-cat .first_pose .qcat_head,
        #quill-winter-cat .face_left .qcat_head {
          right: 20px;
        }
        #quill-winter-cat .qcat-tail {
          position: absolute;
          top: -23px;
          height: 33px;
          width: 14px;
          animation: qcatTailRight 2.2s infinite ease-in-out;
          transform-origin: bottom right;
        }
        @keyframes qcatTailRight {
          0%, 100% { left: -4px; transform: rotate(0deg) scale(1); }
          50% { left: -9px; transform: rotate(-42deg) scale(-1, 1); }
        }
        #quill-winter-cat .first_pose .qcat-tail,
        #quill-winter-cat .face_left .qcat-tail {
          left: 41px;
          animation: qcatTailLeft 2.2s infinite ease-in-out;
        }
        @keyframes qcatTailLeft {
          0%, 100% { left: 41px; transform: rotate(0deg) scale(1); }
          50% { left: 36px; transform: rotate(42deg) scale(-1, 1); }
        }
        #quill-winter-cat .qcat-leg {
          position: absolute;
          height: 18px;
          width: 9px;
          transform-origin: top center;
        }
        #quill-winter-cat .qcat-front-legs,
        #quill-winter-cat .qcat-back-legs {
          position: absolute;
          height: 27px;
          transition: 0.65s;
        }
        #quill-winter-cat .qcat-front-legs { width: 27px; right: 0; }
        #quill-winter-cat .qcat-back-legs { width: 22px; left: 0; }
        #quill-winter-cat .face_left .qcat-leg svg { transform: scale(-1, 1); }
        #quill-winter-cat .face_right .qcat-front-legs { right: 0; }
        #quill-winter-cat .first_pose .qcat-front-legs,
        #quill-winter-cat .face_left .qcat-front-legs { right: 27px; }
        #quill-winter-cat .face_right .qcat-back-legs { left: 0; }
        #quill-winter-cat .first_pose .qcat-back-legs,
        #quill-winter-cat .face_left .qcat-back-legs { left: 32px; }
        #quill-winter-cat .qcat-one,
        #quill-winter-cat .qcat-three { bottom: -14px; right: 0; }
        #quill-winter-cat .qcat-two,
        #quill-winter-cat .qcat-four { bottom: -14px; left: 0; }
        #quill-winter-cat .qcat-one.walk,
        #quill-winter-cat .qcat-three.walk { animation: qcatWalk 0.3s infinite; }
        #quill-winter-cat .qcat-two.walk,
        #quill-winter-cat .qcat-four.walk { animation: qcatWalkAlt 0.3s infinite; }
        @keyframes qcatWalk {
          0%, 100% { transform: rotate(-10deg); }
          50% { transform: rotate(10deg); }
        }
        @keyframes qcatWalkAlt {
          0%, 100% { transform: rotate(10deg); }
          50% { transform: rotate(-10deg); }
        }
        #quill-winter-cat .qcat_wrapper.jump {
          animation: qcatJump forwards 0.95s ease-in-out;
        }
        @keyframes qcatJump {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-135px); }
        }
        #quill-winter-cat .qcat_wrapper.jump .qcat-one { animation: qcatWalk 0.3s infinite; }
        #quill-winter-cat .qcat_wrapper.jump .qcat-two { animation: qcatWalkAlt 0.3s infinite; }
        #quill-winter-cat .qcat_wrapper.jump .qcat-three,
        #quill-winter-cat .qcat_wrapper.jump .qcat-four { animation: none; }
        #quill-winter-cat .qcat_wrapper.jump .qcat.face_right .qcat-back-legs { transform: rotate(45deg); }
        #quill-winter-cat .qcat_wrapper.jump .qcat.face_left .qcat-back-legs { transform: rotate(-45deg); }
        #quill-winter-cat .qcat_wrapper.jump .qcat.face_right .qcat-front-legs { transform: rotate(-55deg); }
        #quill-winter-cat .qcat_wrapper.jump .qcat.face_left .qcat-front-legs { transform: rotate(55deg); }
        #quill-winter-cat .qcat_wrapper.jump .face_left {
          animation: forwards 0.45s qcatStandLeft;
          transform-origin: right bottom;
        }
        #quill-winter-cat .qcat_wrapper.jump .face_right {
          animation: forwards 0.45s qcatStandRight;
          transform-origin: left bottom;
        }
        @keyframes qcatStandRight {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-38deg); }
        }
        @keyframes qcatStandLeft {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(38deg); }
        }
        /* Petting, happy face, purr, sleep & hearts */
        #quill-winter-cat .qcat {
          pointer-events: auto;
          cursor: pointer;
        }
        #quill-winter-cat .qcat-face-alt { display: none; fill: none; stroke-linecap: square; stroke-linejoin: miter; }
        #quill-winter-cat .qcat-happy polyline { stroke: #f7e4b5; stroke-width: 3; }
        #quill-winter-cat .qcat-sleepy line { stroke: #f7e4b5; stroke-width: 3; }
        #quill-winter-cat .qcat-blush rect { fill: #f29a9a; opacity: 0.85; stroke: none; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-happy polyline,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-happy polyline,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-sleepy line,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-sleepy line { stroke: #1b1916; }
        #quill-winter-cat .qcat.is-petted polygon.qcat-eyes,
        #quill-winter-cat .qcat.is-sleeping polygon.qcat-eyes { fill: #2c2824; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat.is-petted polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat.is-petted polygon.qcat-eyes,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat.is-sleeping polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat.is-sleeping polygon.qcat-eyes { fill: #f2efe9; }
        /* Dynamic weight & facial expressions based on hunger, chonk, and sickness */
        #quill-winter-cat .qcat-sad line,
        #quill-winter-cat .qcat-sad polyline,
        #quill-winter-cat .qcat-sick line,
        #quill-winter-cat .qcat-sick polyline { stroke: #f7e4b5; stroke-width: 2.8; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-sad line,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-sad polyline,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-sad line,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-sad polyline,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-sick line,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-sick polyline,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-sick line,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-sick polyline { stroke: #1b1916; }
        #quill-winter-cat .qcat.is-hungry-mood:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes,
        #quill-winter-cat .qcat.is-blegh polygon.qcat-eyes { fill: #2c2824; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat.is-hungry-mood:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat.is-hungry-mood:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat.is-blegh polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat.is-blegh polygon.qcat-eyes { fill: #f2efe9; }
        #quill-winter-cat .qcat.is-hungry-mood:not(.is-petted):not(.is-sleeping):not(.is-blegh) .qcat-sad,
        #quill-winter-cat .qcat.is-blegh .qcat-sick,
        #quill-winter-cat .qcat[data-chonk="3"]:not(.is-petted):not(.is-blegh) .qcat-blush { display: inline; }
        #quill-winter-cat .qcat.is-skinny .qcat-body { transform: scale(0.88, 0.86); }
        #quill-winter-cat .qcat.is-skinny .qcat_head { top: -21px; }
        #quill-winter-cat .qcat.is-hungry-mood:not(.is-sleeping) .qcat-tail { animation-duration: 4.2s; }
        #quill-winter-cat .qcat.is-petted .qcat-happy,
        #quill-winter-cat .qcat.is-petted .qcat-blush,
        #quill-winter-cat .qcat.is-sleeping .qcat-sleepy { display: inline; }
        #quill-winter-cat .qcat.is-petted .qcat_head {
          rotate: -9deg;
          transition: top 0.45s ease, right 0.35s ease, rotate 0.25s ease;
        }
        #quill-winter-cat .qcat.face_left.is-petted .qcat_head { rotate: 9deg; }
        #quill-winter-cat .qcat.is-petted .qcat-body {
          animation: qcatPurr 0.11s infinite linear;
        }
        @keyframes qcatPurr {
          0%, 100% { translate: 0 0; }
          50% { translate: 0 0.7px; }
        }
        #quill-winter-cat .qcat.is-petted .qcat-tail { animation-duration: 3.4s; }
        #quill-winter-cat .qcat {
          transition: left 1.45s cubic-bezier(0.25, 0.46, 0.45, 0.94), translate 0.6s ease;
        }
        #quill-winter-cat .qcat-leg { transition: transform 0.5s ease; }
        /* Lie down to sleep: legs tucked, body resting on the ground, tail curled flat */
        #quill-winter-cat .qcat.is-sleeping { translate: 0 13px; }
        #quill-winter-cat .qcat.is-sleeping .qcat-leg { transform: scaleY(0.2); }
        #quill-winter-cat .qcat.is-sleeping .qcat_head { top: -11px !important; }
        #quill-winter-cat .qcat.is-sleeping .qcat-tail {
          animation: none;
          transform: rotate(-78deg);
          transition: transform 0.6s ease;
        }
        #quill-winter-cat .qcat.is-sleeping.first_pose .qcat-tail,
        #quill-winter-cat .qcat.is-sleeping.face_left .qcat-tail { transform: rotate(78deg); }
        #quill-winter-cat .qcat.twitch .qcat_head { animation: qcatTwitch 0.42s ease-in-out; }
        @keyframes qcatTwitch {
          0%, 100% { rotate: 0deg; }
          30% { rotate: -8deg; }
          65% { rotate: 6deg; }
        }
        #quill-winter-cat .qcat.stretch { animation: qcatStretch 0.72s ease-in-out; }
        @keyframes qcatStretch {
          0%, 100% { scale: 1 1; }
          40% { scale: 1.14 0.86; }
          70% { scale: 0.97 1.04; }
        }
        #quill-winter-cat .qcat.is-sleeping .qcat-body { animation: qcatBreathe 3.2s infinite ease-in-out; }
        @keyframes qcatBreathe {
          0%, 100% { scale: 1 1; }
          50% { scale: 1 1.06; }
        }
        #quill-winter-cat .qcat_wrapper.hop {
          animation: qcatHop 0.46s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @keyframes qcatHop {
          0%, 100% { transform: translateY(0); }
          45% { transform: translateY(-24px); }
        }
        .quill-cat-heart {
          position: fixed;
          z-index: 39;
          width: 15px;
          height: 15px;
          color: #e8657a;
          pointer-events: none;
          animation: quillCatHeart 1.35s ease-out forwards;
          filter: drop-shadow(0 2px 4px rgba(232, 101, 122, 0.35));
        }
        .quill-cat-heart.is-big { width: 19px; height: 19px; }
        .quill-cat-heart svg { width: 100%; height: 100%; display: block; }
        @keyframes quillCatHeart {
          0% { opacity: 0; transform: translate(-50%, 0) scale(0.35); }
          18% { opacity: 1; transform: translate(calc(-50% + var(--dx) * 0.25), -12px) scale(1.08); }
          100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), -78px) scale(0.85) rotate(var(--rot)); }
        }
        .quill-cat-z {
          position: fixed;
          z-index: 39;
          pointer-events: none;
          font-family: "Outfit", system-ui, sans-serif;
          font-weight: 700;
          font-size: 12px;
          color: #8c8275;
          animation: quillCatZ 2.2s ease-out forwards;
        }
        html[data-doc-theme="dark"] .quill-cat-z,
        body[data-doc-theme="dark"] .quill-cat-z { color: #b9b1a4; }
        @keyframes quillCatZ {
          0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
          25% { opacity: 0.9; }
          100% { opacity: 0; transform: translate(16px, -38px) scale(1.25); }
        }
        /* Eating at the bowl */
        /* Getting chonky after genuine overeating (3/4/5+ treats) — clean, glitch-free transforms */
        #quill-winter-cat .qcat-body {
          transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
          transform-origin: center bottom;
        }
        #quill-winter-cat .qcat-belly {
          position: absolute;
          left: 3px;
          right: 3px;
          bottom: -2px;
          height: 92%;
          border-radius: 50% / 55%;
          background: #2c2824;
          opacity: 0;
          transform: scale(0.8, 0.6);
          transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat-belly,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat-belly {
          background: #f2efe9;
        }
        #quill-winter-cat .qcat[data-chonk="1"] .qcat-body { transform: scale(1.08, 1.16); }
        #quill-winter-cat .qcat[data-chonk="1"] .qcat-belly { opacity: 0.75; transform: scale(0.95, 0.72); }
        #quill-winter-cat .qcat[data-chonk="2"] .qcat-body { transform: scale(1.16, 1.32); }
        #quill-winter-cat .qcat[data-chonk="2"] .qcat-belly { opacity: 0.95; transform: scale(1.04, 0.88); }
        #quill-winter-cat .qcat[data-chonk="2"] { transition: left 2.4s ease-in-out, translate 0.55s ease; }
        #quill-winter-cat .qcat[data-chonk="3"] .qcat-body { transform: scale(1.26, 1.5); }
        #quill-winter-cat .qcat[data-chonk="3"] .qcat-belly { opacity: 1; transform: scale(1.12, 1.0); bottom: -4px; }
        #quill-winter-cat .qcat[data-chonk="3"] .qcat-leg { transform: scaleY(0.76); }
        #quill-winter-cat .qcat.is-sleeping .qcat-belly { opacity: 0 !important; }
        #quill-winter-cat .qcat.is-sleeping .qcat-leg,
        #quill-winter-cat .qcat[data-chonk="3"].is-sleeping .qcat-leg { transform: scaleY(0.2); }
        #quill-winter-cat .qcat[data-chonk="3"] { transition: left 3.5s ease-in-out, translate 0.55s ease; }
        #quill-winter-cat .qcat[data-chonk="3"] .qcat-leg.walk { animation-duration: 0.58s; }
        /* Prevent turn animation from snapping/fighting chonk scale */
        #quill-winter-cat .qcat[data-chonk="1"].face_left .qcat-body,
        #quill-winter-cat .qcat[data-chonk="1"].face_right .qcat-body,
        #quill-winter-cat .qcat[data-chonk="2"].face_left .qcat-body,
        #quill-winter-cat .qcat[data-chonk="2"].face_right .qcat-body,
        #quill-winter-cat .qcat[data-chonk="3"].face_left .qcat-body,
        #quill-winter-cat .qcat[data-chonk="3"].face_right .qcat-body { animation: none; }
        #quill-winter-cat .qcat[data-chonk="3"].is-waddle:not(.is-blegh):not(.is-sleeping) .qcat-body {
          animation: qcatWaddle 0.62s infinite ease-in-out;
        }
        @keyframes qcatWaddle {
          0%, 100% { transform: scale(1.26, 1.5) rotate(-3.5deg); }
          50% { transform: scale(1.26, 1.5) rotate(3.5deg); }
        }
        /* Funny overfed "blegh" / hairball toss */
        #quill-winter-cat .qcat.is-blegh .qcat_head {
          top: -12px !important;
          animation: qcatBlegh 0.28s infinite ease-in-out;
        }
        #quill-winter-cat .qcat.is-blegh .qcat-body {
          animation: qcatBleghBody 0.28s infinite ease-in-out;
        }
        @keyframes qcatBlegh {
          0%, 100% { rotate: 10deg; translate: 0 0; }
          50% { rotate: 18deg; translate: 2px 3px; }
        }
        @keyframes qcatBleghBody {
          0%, 100% { transform: scale(1.34, 1.62); }
          50% { transform: scale(1.42, 1.46); }
        }
        .quill-cat-puff {
          position: fixed;
          z-index: 39;
          width: 9px;
          height: 9px;
          border-radius: 3px;
          background: #9fc088;
          box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.14);
          pointer-events: none;
          animation: quillCatPuff 1.15s ease-out forwards;
        }
        @keyframes quillCatPuff {
          0% { opacity: 1; transform: translate(0, 0) scale(0.7); }
          35% { opacity: 1; transform: translate(var(--px), -14px) scale(1.1); }
          75% { opacity: 0.9; transform: translate(calc(var(--px) * 1.45), 14px) scale(1); }
          100% { opacity: 0; transform: translate(calc(var(--px) * 1.55), 16px) scale(0.6); }
        }
        /* Cold quest: unmistakable whole-body shiver, icy blue frost tint, snowpile, and cozy bed */
        #quill-winter-cat .qcat[data-cold="1"] .qcat-body,
        #quill-winter-cat .qcat[data-cold="1"] .qcat_head {
          animation: qcatShiver 0.14s infinite linear;
        }
        #quill-winter-cat .qcat[data-cold="2"] .qcat-body,
        #quill-winter-cat .qcat[data-cold="2"] .qcat_head,
        #quill-winter-cat .qcat[data-cold="3"] .qcat-body,
        #quill-winter-cat .qcat[data-cold="3"] .qcat_head {
          animation: qcatShiverHard 0.09s infinite linear;
        }
        @keyframes qcatShiver {
          0%, 100% { translate: -1.8px 0; }
          50% { translate: 1.8px 0; }
        }
        @keyframes qcatShiverHard {
          0%, 100% { translate: -3px -0.5px; }
          50% { translate: 3px 0.5px; }
        }
        /* Frosty icy-blue tint + glow when cold
           Light mode uses a deeper frosty slate-blue so Mochi stays crisp against cream;
           Dark mode keeps the pale glowing ice-blue. Belly always matches the body! */
        #quill-winter-cat .qcat[data-cold="1"] polygon,
        #quill-winter-cat .qcat[data-cold="1"] path { fill: #5f8bb8 !important; }
        #quill-winter-cat .qcat[data-cold="1"] .qcat-belly { background: #5f8bb8 !important; }
        #quill-winter-cat .qcat[data-cold="2"] polygon,
        #quill-winter-cat .qcat[data-cold="2"] path,
        #quill-winter-cat .qcat[data-cold="3"] polygon,
        #quill-winter-cat .qcat[data-cold="3"] path { fill: #4873a1 !important; }
        #quill-winter-cat .qcat[data-cold="2"] .qcat-belly,
        #quill-winter-cat .qcat[data-cold="3"] .qcat-belly { background: #4873a1 !important; }
        #quill-winter-cat .qcat[data-cold="1"] {
          filter: drop-shadow(0 0 8px rgba(74, 130, 190, 0.42));
        }
        #quill-winter-cat .qcat[data-cold="2"],
        #quill-winter-cat .qcat[data-cold="3"],
        #quill-winter-cat .qcat[data-cold="4"] {
          filter: drop-shadow(0 0 12px rgba(60, 118, 185, 0.58));
        }
        #quill-winter-cat .qcat[data-cold="1"]:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes {
          fill: #5f8bb8 !important;
        }
        #quill-winter-cat .qcat[data-cold="2"]:not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes {
          fill: #4873a1 !important;
        }
        #quill-winter-cat .qcat[data-cold="1"]:not(.is-petted):not(.is-sleeping):not(.is-blegh) .qcat-sad,
        #quill-winter-cat .qcat[data-cold="2"]:not(.is-sleeping):not(.is-blegh) .qcat-sad {
          display: inline;
        }
        #quill-winter-cat .qcat[data-cold="1"] .qcat-sad line,
        #quill-winter-cat .qcat[data-cold="1"] .qcat-sad polyline,
        #quill-winter-cat .qcat[data-cold="2"] .qcat-sad line,
        #quill-winter-cat .qcat[data-cold="2"] .qcat-sad polyline {
          stroke: #f7f4ea !important;
        }
        #quill-winter-cat .qcat[data-cold="1"].is-petted .qcat-happy polyline,
        #quill-winter-cat .qcat[data-cold="2"].is-petted .qcat-happy polyline,
        #quill-winter-cat .qcat[data-cold="1"].is-sleeping .qcat-zzz,
        #quill-winter-cat .qcat[data-cold="3"].is-sleeping .qcat-zzz {
          stroke: #f7f4ea !important;
        }
        #quill-winter-cat .qcat[data-cold="1"] .qcat-ice,
        #quill-winter-cat .qcat[data-cold="2"] .qcat-ice,
        #quill-winter-cat .qcat[data-cold="3"] .qcat-ice {
          opacity: 1;
        }

        /* Dark mode: glowing pale ice-blue */
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] polygon,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] polygon,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] path,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] path { fill: #d7ecff !important; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-belly,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-belly { background: #d7ecff !important; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] polygon,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] polygon,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] path,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] path,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] polygon,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] polygon,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] path,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] path { fill: #b8dcff !important; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-belly,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-belly,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] .qcat-belly,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"] .qcat-belly { background: #b8dcff !important; }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"],
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] {
          filter: drop-shadow(0 0 8px rgba(130, 198, 255, 0.52));
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"],
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"],
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"],
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="3"],
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="4"],
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="4"] {
          filter: drop-shadow(0 0 13px rgba(120, 196, 255, 0.78));
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"]:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"]:not(.is-petted):not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes {
          fill: #d7ecff !important;
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"]:not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"]:not(.is-sleeping):not(.is-blegh) polygon.qcat-eyes {
          fill: #b8dcff !important;
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-sad line,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-sad line,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-sad polyline,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="1"] .qcat-sad polyline,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-sad line,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-sad line,
        html[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-sad polyline,
        body[data-doc-theme="dark"] #quill-winter-cat .qcat[data-cold="2"] .qcat-sad polyline {
          stroke: #1b3650 !important;
        }
        #quill-winter-cat .qcat-ice {
          position: absolute;
          top: -38px;
          left: -10px;
          right: -10px;
          height: 20px;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.35s ease;
          animation: qcatIceFloat 1.8s infinite ease-in-out;
        }
        @keyframes qcatIceFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        #quill-winter-cat .qcat-snowpile {
          position: absolute;
          left: -14px;
          right: -14px;
          bottom: -14px;
          height: 36px;
          pointer-events: none;
          opacity: 0;
          transform: translateY(12px) scaleY(0.4);
          transform-origin: center bottom;
          transition: opacity 0.6s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 6;
        }
        #quill-winter-cat .qcat[data-cold="3"] .qcat-snowpile {
          opacity: 0.72;
          transform: translateY(4px) scaleY(0.62);
        }
        #quill-winter-cat .qcat[data-cold="4"] .qcat-snowpile {
          opacity: 1;
          transform: translateY(-2px) scaleY(1.18);
        }
        #quill-winter-cat .qcat[data-cold="4"] { cursor: default; }
        /* Cozy red knit socks on all 4 paws (unlocked after 30m active reading) */
        #quill-winter-cat .qcat-sock {
          position: absolute;
          left: -1px;
          right: -1px;
          bottom: 0;
          height: 8px;
          background: #d9483b;
          border-top: 3px solid #fff5e6;
          border-radius: 0 0 2px 2px;
          opacity: 0;
          transform: scaleY(0.4);
          transform-origin: center bottom;
          transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
          pointer-events: none;
        }
        #quill-winter-cat .qcat.has-socks .qcat-sock {
          opacity: 1;
          transform: scaleY(1);
        }
        #quill-winter-cat .qcat.eating .qcat_head {
          top: -9px !important;
          animation: qcatEat 0.34s infinite ease-in-out;
        }
        @keyframes qcatEat {
          0%, 100% { translate: 0 0; }
          50% { translate: 0 2px; }
        }
        /* Food bowl with compact built-in progress & popover */
        #quill-winter-cat .qk-bowl-wrap {
          position: absolute;
          left: 196px;
          bottom: 0;
          z-index: 3;
          pointer-events: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
        }
        #quill-winter-cat .qk-bowl {
          position: relative;
          width: 44px;
          height: 24px;
          cursor: pointer;
          transition: transform 0.16s ease;
        }
        #quill-winter-cat .qk-bowl-wrap:hover .qk-bowl { transform: translateY(-2px); }
        #quill-winter-cat .qk-bowl:focus-visible { outline: 2px solid #d96b43; outline-offset: 3px; border-radius: 6px; }
        #quill-winter-cat .qk-bowl polygon.qk-bowl-body { fill: #d96b43; }
        #quill-winter-cat .qk-bowl rect.qk-bowl-rim { fill: #b9552f; }
        #quill-winter-cat .qk-bowl rect.qk-kibble { fill: #c98a4b; display: none; }
        #quill-winter-cat .qk-bowl[data-level="1"] .k1,
        #quill-winter-cat .qk-bowl[data-level="2"] .k1,
        #quill-winter-cat .qk-bowl[data-level="2"] .k2,
        #quill-winter-cat .qk-bowl[data-level="3"] .qk-kibble { display: inline; }
        #quill-winter-cat .qk-badge {
          position: absolute;
          top: -6px;
          right: -6px;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 999px;
          background: #1f1d1a;
          color: #f7f4ea;
          border: 1.5px solid #f7f4ea;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 9.5px;
          font-weight: 700;
          line-height: 13px;
          text-align: center;
          display: none;
          pointer-events: none;
        }
        #quill-winter-cat .qk-badge.is-visible { display: inline-flex; align-items: center; justify-content: center; }
        html[data-doc-theme="dark"] #quill-winter-cat .qk-badge,
        body[data-doc-theme="dark"] #quill-winter-cat .qk-badge {
          background: #f5f1e8;
          color: #1c1a17;
          border-color: #171614;
        }
        #quill-winter-cat .qk-mini-row {
          display: none;
          align-items: center;
          gap: 4px;
          width: 44px;
        }
        #quill-winter-cat .qk-dot { width: 5px; height: 5px; border-radius: 50%; background: #a39a8c; flex-shrink: 0; }
        #quill-winter-cat .qk-dot.is-on { background: #5fa777; box-shadow: 0 0 0 2px rgba(95, 167, 119, 0.25); }
        #quill-winter-cat .qk-dot.is-paused { background: #e0a23b; }
        #quill-winter-cat .qk-mini-bar {
          flex: 1;
          height: 3px;
          border-radius: 99px;
          background: rgba(28, 25, 23, 0.14);
          overflow: hidden;
        }
        html[data-doc-theme="dark"] #quill-winter-cat .qk-mini-bar,
        body[data-doc-theme="dark"] #quill-winter-cat .qk-mini-bar { background: rgba(255, 255, 255, 0.16); }
        #quill-winter-cat .qk-mini-fill {
          height: 100%;
          width: 0%;
          border-radius: inherit;
          background: #d96b43;
          transition: width 0.4s ease;
        }
        #quill-winter-cat .qk-mini-fill.is-studying { background: #5fa777; }
        #quill-winter-cat .qk-mini-fill.is-hungry { background: #e0a23b; }
        #quill-winter-cat .qk-mini-fill.is-starving { background: #e0614b; }
        /* Centered Mochi Missions & Progress modal (no popup blocking cards on bowl hover) */
        .qk-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1400;
          background: rgba(20, 18, 15, 0.42);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          display: none;
          align-items: center;
          justify-content: center;
          padding: 14px;
          box-sizing: border-box;
          overflow-x: hidden;
        }
        .qk-modal-backdrop.is-open { display: flex; }
        .qk-modal-card {
          box-sizing: border-box;
          width: min(390px, calc(100vw - 28px));
          max-width: 100%;
          max-height: calc(100dvh - 28px);
          overflow-y: auto;
          overflow-x: hidden;
          overflow-wrap: break-word;
          padding: 20px;
          border-radius: 18px;
          background: #fdfcf8;
          border: 1px solid #e2dcd0;
          box-shadow: 0 24px 60px rgba(24, 20, 14, 0.22);
          color: #3f3a35;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 12.5px;
          line-height: 1.48;
          animation: qkModalIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @media (max-width: 480px) {
          .qk-modal-backdrop { padding: 10px; }
          .qk-modal-card {
            width: calc(100vw - 20px);
            max-height: calc(100dvh - 20px);
            padding: 15px 14px;
            border-radius: 16px;
          }
        }
        @keyframes qkModalIn {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .qk-rules-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 4px;
        }
        .qk-modal-card h4 { margin: 0; font-family: "Outfit", system-ui, sans-serif; font-size: 18px; font-weight: 700; color: #1f1d1a; }
        .qk-modal-close {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: none;
          background: transparent;
          color: #7c7366;
          font-size: 20px;
          line-height: 1;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .qk-modal-close:hover { background: rgba(28, 25, 23, 0.06); color: #1f1d1a; }
        .qk-ios-switch {
          position: relative;
          width: 36px;
          height: 21px;
          padding: 0;
          border: none;
          border-radius: 999px;
          background: rgba(28, 25, 23, 0.2);
          cursor: pointer;
          transition: background-color 0.2s ease;
          flex-shrink: 0;
        }
        .qk-ios-switch.is-on {
          background: #5fa777;
        }
        .qk-ios-thumb {
          position: absolute;
          top: 2px;
          left: 2px;
          width: 17px;
          height: 17px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.26);
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .qk-ios-switch.is-on .qk-ios-thumb {
          transform: translateX(15px);
        }
        html[data-doc-theme="dark"] .qk-ios-switch:not(.is-on),
        body[data-doc-theme="dark"] .qk-ios-switch:not(.is-on) {
          background: rgba(255, 255, 255, 0.18);
        }
        .qk-status-line { font-size: 12.5px; font-weight: 500; color: #7c7366; margin-bottom: 14px; }
        .qk-rings {
          display: flex;
          align-items: flex-start;
          justify-content: center;
          gap: 24px;
          margin: 6px 0 18px;
        }
        .qk-ring-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          min-width: 68px;
        }
        .qk-ring {
          position: relative;
          width: 62px;
          height: 62px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .qk-ring svg {
          width: 62px;
          height: 62px;
          transform: rotate(-90deg);
        }
        .qk-ring-track {
          fill: none;
          stroke: rgba(28, 25, 23, 0.1);
          stroke-width: 5;
        }
        .qk-ring-prog {
          fill: none;
          stroke: #5fa777;
          stroke-width: 5;
          stroke-linecap: round;
          stroke-dasharray: 157.08;
          stroke-dashoffset: 157.08;
          transition: stroke-dashoffset 0.5s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease;
        }
        .qk-ring-prog.is-study { stroke: #d96b43; }
        .qk-ring-prog.is-socks { stroke: #5f9cd9; }
        .qk-ring-prog.is-hungry { stroke: #e0a23b; }
        .qk-ring-prog.is-starving { stroke: #e0614b; }
        .qk-ring-icon {
          position: absolute;
          font-size: 18px;
          line-height: 1;
          color: #1f1d1a;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .qk-ring-icon.is-study { color: #d96b43; }
        .qk-ring-icon.is-full { color: #5fa777; }
        .qk-ring-icon.is-socks { color: #5f9cd9; }
        .qk-ring-val {
          font-size: 13px;
          font-weight: 700;
          color: #1f1d1a;
          line-height: 1.1;
        }
        .qk-ring-lbl {
          font-size: 10.5px;
          font-weight: 500;
          color: #8c8275;
          line-height: 1;
        }
        .qk-feed-btn {
          width: 100%;
          height: 38px;
          margin-bottom: 8px;
          border: none;
          border-radius: 10px;
          background: #d96b43;
          color: #ffffff;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.15s ease, opacity 0.15s ease;
        }
        .qk-feed-btn:hover:not(:disabled) { background: #c55c36; }
        .qk-feed-btn:disabled { opacity: 0.45; cursor: default; }
        .qk-dev-reset-btn {
          width: 100%;
          height: 28px;
          margin: 0;
          border: 1px solid rgba(28, 25, 23, 0.14);
          border-radius: 8px;
          background: transparent;
          color: #6e665b;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
        }
        .qk-dev-reset-btn:hover { background: rgba(28, 25, 23, 0.06); }
        .qk-section-label {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #8c8275;
          margin: 14px 0 6px;
        }
        .qk-missions { display: flex; flex-direction: column; gap: 2px; }
        .qk-mission {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 7px 2px;
        }
        .qk-mission + .qk-mission {
          border-top: 1px solid rgba(28, 25, 23, 0.06);
        }
        .qk-mission.is-done { opacity: 0.65; }
        .qk-mission-check {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 1.5px solid #c9c0b1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 9.5px;
          font-weight: 700;
          color: #ffffff;
          flex-shrink: 0;
        }
        .qk-mission.is-done .qk-mission-check {
          background: #5fa777;
          border-color: #5fa777;
        }
        .qk-mission-title { flex: 1; min-width: 0; font-size: 12.5px; font-weight: 500; color: #1f1d1a; }
        .qk-mission-meta { font-size: 11.5px; font-weight: 600; color: #8c8275; flex-shrink: 0; }
        .qk-mission.is-done .qk-mission-meta { color: #4c9163; }
        .qk-rules-stats {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid rgba(28, 25, 23, 0.08);
          text-align: center;
          font-size: 12px;
          color: #7c7366;
        }
        .qk-rules-stats b { color: #1f1d1a; font-weight: 600; }
        .qk-footnote {
          margin: 6px 0 0;
          text-align: center;
          font-size: 11px;
          color: #9b9284;
        }
        html[data-doc-theme="dark"] .qk-modal-card,
        body[data-doc-theme="dark"] .qk-modal-card {
          background: #22201d;
          border-color: #36322b;
          color: #d6d0c7;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.56);
        }
        html[data-doc-theme="dark"] .qk-modal-card h4,
        body[data-doc-theme="dark"] .qk-modal-card h4,
        html[data-doc-theme="dark"] .qk-rules-stats b,
        body[data-doc-theme="dark"] .qk-rules-stats b,
        html[data-doc-theme="dark"] .qk-mission-title,
        body[data-doc-theme="dark"] .qk-mission-title { color: #f3efe6; }
        html[data-doc-theme="dark"] .qk-modal-close:hover,
        body[data-doc-theme="dark"] .qk-modal-close:hover { background: rgba(255, 255, 255, 0.08); color: #f3efe6; }
        html[data-doc-theme="dark"] .qk-ring-track,
        body[data-doc-theme="dark"] .qk-ring-track { stroke: rgba(255, 255, 255, 0.1); }
        html[data-doc-theme="dark"] .qk-ring-val,
        body[data-doc-theme="dark"] .qk-ring-val { color: #f3efe6; }
        html[data-doc-theme="dark"] .qk-ring-lbl,
        body[data-doc-theme="dark"] .qk-ring-lbl { color: #9e9689; }
        html[data-doc-theme="dark"] .qk-mission + .qk-mission,
        body[data-doc-theme="dark"] .qk-mission + .qk-mission { border-top-color: rgba(255, 255, 255, 0.07); }
        html[data-doc-theme="dark"] .qk-mission-check,
        body[data-doc-theme="dark"] .qk-mission-check { border-color: #5c554a; }
        html[data-doc-theme="dark"] .qk-dev-reset-btn,
        body[data-doc-theme="dark"] .qk-dev-reset-btn { border-color: rgba(255, 255, 255, 0.16); color: #b9b1a4; }
        html[data-doc-theme="dark"] .qk-dev-reset-btn:hover,
        body[data-doc-theme="dark"] .qk-dev-reset-btn:hover { background: rgba(255, 255, 255, 0.08); }
        html[data-doc-theme="dark"] .qk-status-line,
        body[data-doc-theme="dark"] .qk-status-line,
        html[data-doc-theme="dark"] .qk-meter-row,
        body[data-doc-theme="dark"] .qk-meter-row,
        html[data-doc-theme="dark"] .qk-meter-val,
        body[data-doc-theme="dark"] .qk-meter-val,
        html[data-doc-theme="dark"] .qk-footnote,
        body[data-doc-theme="dark"] .qk-footnote,
        html[data-doc-theme="dark"] .qk-rules-stats,
        body[data-doc-theme="dark"] .qk-rules-stats { border-top-color: rgba(255, 255, 255, 0.08); color: #9e9689; }
        @media (max-width: 640px) {
          #quill-winter-cat .qk-bowl-wrap {
            left: 14px;
            transform: scale(0.84);
            transform-origin: bottom left;
          }
          #quill-winter-cat .qcat_wrapper {
            transform: scale(0.84);
            transform-origin: bottom center;
          }
        }
        @media print {
          .qk-modal-backdrop { display: none !important; }
        }
        .qk-toast {
          position: fixed;
          left: 50%;
          bottom: 64px;
          z-index: 1300;
          padding: 9px 14px;
          border-radius: 12px;
          background: #1f1d1a;
          color: #f7f4ea;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 12.5px;
          font-weight: 600;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.24);
          pointer-events: none;
          opacity: 0;
          transform: translate(-50%, 8px);
          transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .qk-toast.is-visible { opacity: 1; transform: translate(-50%, 0); }
        html[data-doc-theme="dark"] .qk-toast,
        body[data-doc-theme="dark"] .qk-toast { background: #f5f1e8; color: #1c1a17; }
        @media print {
          #quill-winter-cat,
          .qk-toast,
          .quill-cat-heart,
          .quill-cat-z { display: none !important; }
        }
      `;
      document.head.appendChild(catStyleEl);
    }

    if (!catRootEl) {
      catRootEl = document.createElement("div");
      catRootEl.id = "quill-winter-cat";
      catRootEl.setAttribute("aria-hidden", "true");
      catRootEl.setAttribute("data-credit", "masahito / ma5a.com");
      catRootEl.innerHTML = `
        <div class="qcat_wrapper">
          <div class="qcat first_pose">
            <div class="qcat_head">
              <svg x="0px" y="0px" width="100%" height="100%" viewBox="0 0 76.4 61.2">
                <polygon class="qcat-eyes" points="63.8,54.1 50.7,54.1 50.7,59.6 27.1,59.6 27.1,54.1 12.4,54.1 12.4,31.8 63.8,31.8"/>
                <path d="M15.3,45.9h5.1V35.7h-5.1C15.3,35.7,15.3,45.9,15.3,45.9z M45.8,56.1V51H30.6v5.1H45.8z M61.1,35.7H56v10.2h5.1V35.7z M10.2,61.2v-5.1H5.1V51H0V25.5h5.1V15.3h5.1V5.1h5.1V0h5.1v5.1h5.1v5.1h5.1v5.1c0,0,15.2,0,15.2,0v-5.1h5.1V5.1H56V0h5.1v5.1h5.1v10.2h5.1v10.2h5.1l0,25.5h-5.1v5.1h-5.1v5.1H10.2z"/>
                <g class="qcat-face-alt qcat-happy">
                  <polyline points="14.2,44.5 17.9,38.6 21.6,44.5"/>
                  <polyline points="54.9,44.5 58.6,38.6 62.3,44.5"/>
                  <polyline points="32.4,52.6 38.2,56.4 44,52.6"/>
                </g>
                <g class="qcat-face-alt qcat-blush">
                  <rect x="7" y="47.5" width="6" height="3.4"/>
                  <rect x="63.4" y="47.5" width="6" height="3.4"/>
                </g>
                <g class="qcat-face-alt qcat-sleepy">
                  <line x1="14.2" y1="42" x2="21.6" y2="42"/>
                  <line x1="54.9" y1="42" x2="62.3" y2="42"/>
                </g>
                <g class="qcat-face-alt qcat-sad">
                  <line x1="14" y1="40" x2="21.6" y2="43.5"/>
                  <line x1="62.4" y1="40" x2="54.8" y2="43.5"/>
                  <polyline points="32.4,56.2 38.2,52.8 44,56.2"/>
                </g>
                <g class="qcat-face-alt qcat-sick">
                  <line x1="14.5" y1="38.5" x2="21.3" y2="45.3"/>
                  <line x1="21.3" y1="38.5" x2="14.5" y2="45.3"/>
                  <line x1="55.1" y1="38.5" x2="61.9" y2="45.3"/>
                  <line x1="61.9" y1="38.5" x2="55.1" y2="45.3"/>
                  <polyline points="31.5,54.8 34.8,52.2 38.2,55.2 41.6,52.2 44.9,54.8"/>
                </g>
              </svg>
            </div>
            <div class="qcat-body">
              <div class="qcat-belly" aria-hidden="true"></div>
              <svg x="0px" y="0px" width="100%" height="100%" viewBox="0 0 91.7 40.8">
                <path d="M91.7,40.8H0V10.2h5.1V5.1h5.1V0h66.2v5.1h10.2v5.1h5.1L91.7,40.8z"/>
              </svg>
              <div class="qcat-tail">
                <svg x="0px" y="0px" width="100%" height="100%" viewBox="0 0 25.5 61.1">
                  <polygon points="10.2,56 10.2,50.9 5.1,50.9 5.1,40.7 0,40.7 0,20.4 5.1,20.4 5.1,10.2 10.2,10.2 10.2,5.1 15.3,5.1 15.3,0 25.5,0 25.5,10.2 20.4,10.2 20.4,15.3 15.3,15.3 15.3,20.4 10.2,20.4 10.2,40.7 15.3,40.7 15.3,45.8 20.4,45.8 20.4,50.9 25.5,50.9 25.5,61.1 15.3,61.1 15.3,56"/>
                </svg>
              </div>
            </div>
            <div class="qcat-front-legs">
              <div class="qcat-leg qcat-one"><svg viewBox="0 0 14 30.5"><polygon points="15.3,30.5 5.1,30.5 5.1,25.4 0,25.4 0,0 15.3,0"/></svg><span class="qcat-sock" aria-hidden="true"></span></div>
              <div class="qcat-leg qcat-two"><svg viewBox="0 0 14 30.5"><polygon points="15.3,30.5 5.1,30.5 5.1,25.4 0,25.4 0,0 15.3,0"/></svg><span class="qcat-sock" aria-hidden="true"></span></div>
            </div>
            <div class="qcat-ice" aria-hidden="true">
              <svg viewBox="0 0 74 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 3 L12 13 M7 8 L17 8 M8.5 4.5 L15.5 11.5 M15.5 4.5 L8.5 11.5" stroke="#a6d8ff" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M60 5 L60 13 M56 9 L64 9 M57 6 L63 12 M63 6 L57 12" stroke="#cfeaff" stroke-width="1.4" stroke-linecap="round"/>
                <circle cx="36" cy="4" r="1.8" fill="#d9f0ff"/>
              </svg>
            </div>
            <div class="qcat-snowpile" aria-hidden="true">
              <svg viewBox="0 0 84 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 35 C6 15, 22 4, 42 5 C62 4, 78 15, 82 35 Z" fill="#f3f8ff" stroke="#bfd4ea" stroke-width="1.4"/>
                <path d="M12 22 C24 14, 40 12, 58 17" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
              </svg>
            </div>
            <div class="qcat-back-legs">
              <div class="qcat-leg qcat-three"><svg viewBox="0 0 14 30.5"><polygon points="15.3,30.5 5.1,30.5 5.1,25.4 0,25.4 0,0 15.3,0"/></svg><span class="qcat-sock" aria-hidden="true"></span></div>
              <div class="qcat-leg qcat-four"><svg viewBox="0 0 14 30.5"><polygon points="15.3,30.5 5.1,30.5 5.1,25.4 0,25.4 0,0 15.3,0"/></svg><span class="qcat-sock" aria-hidden="true"></span></div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(catRootEl);

      const catWrapper = catRootEl.querySelector(".qcat_wrapper");
      const cat = catRootEl.querySelector(".qcat");
      const head = catRootEl.querySelector(".qcat_head");
      const legs = catRootEl.querySelectorAll(".qcat-leg");
      const pos = { x: null, y: null };
      let lastMoveAt = Date.now();
      let petting = false;
      let sleeping = false;
      let petTimer = null;
      let strokeAccum = 0;
      let lastPetX = null;
      let lastPetY = null;
      let lastHeartAt = 0;

      const HEART_SVG = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.2-4.6-9.4-9.1C1.1 8.8 3 5 6.7 5c2 0 3.4 1.1 4.3 2.4C11.9 6.1 13.4 5 15.4 5 19 5 20.9 8.8 19.4 11.9 17.2 16.4 12 21 12 21z"/></svg>`;

      const headPoint = () => {
        const r = head.getBoundingClientRect();
        return { x: r.left + r.width / 2 + (Math.random() - 0.5) * 18, y: r.top - 2 };
      };

      const spawnHeart = (big) => {
        const p = headPoint();
        const h = document.createElement("span");
        h.className = "quill-cat-heart" + (big ? " is-big" : "");
        h.innerHTML = HEART_SVG;
        h.style.left = p.x + "px";
        h.style.top = p.y + "px";
        h.style.setProperty("--dx", ((Math.random() - 0.5) * 56).toFixed(1) + "px");
        h.style.setProperty("--rot", ((Math.random() - 0.5) * 40).toFixed(0) + "deg");
        document.body.appendChild(h);
        setTimeout(() => h.remove(), 1400);
      };

      const spawnZ = (text) => {
        const r = head.getBoundingClientRect();
        const z = document.createElement("span");
        z.className = "quill-cat-z";
        z.textContent = text || (Math.random() > 0.5 ? "z" : "Z");
        z.style.left = (cat.classList.contains("face_left") ? r.left - 4 : r.right - 6) + "px";
        z.style.top = (r.top - 4) + "px";
        document.body.appendChild(z);
        setTimeout(() => z.remove(), 2300);
      };

      let nudges = 0;
      let lastNudgeAt = 0;
      let busyUntil = 0;

      const twitch = () => {
        cat.classList.remove("twitch");
        void cat.offsetWidth;
        cat.classList.add("twitch");
        setTimeout(() => cat.classList.remove("twitch"), 450);
      };

      // Saunter off (grumpy / not in the mood)
      const walkAway = () => {
        const rect = cat.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const goRight = pos.x === null ? Math.random() > 0.5 : pos.x < cx;
        const dist = 180 + Math.random() * 160;
        const maxLeft = Math.max(20, window.innerWidth - 76);
        const target = Math.max(12, Math.min(maxLeft, rect.left + (goRight ? dist : -dist)));
        cat.classList.remove("first_pose", goRight ? "face_left" : "face_right");
        cat.classList.add(goRight ? "face_right" : "face_left");
        cat.style.left = target + "px";
        setWalking(true);
        busyUntil = Date.now() + 1800;
        setTimeout(() => { if (!petting) setWalking(false); }, 1500);
      };

      // Nudging a sleeping kitten: she may ignore you, twitch, or finally wake up
      const nudge = (weight) => {
        const st = kittenCache || loadKitten();
        const cs = getColdStage(st);
        if (cs >= 4) {
          showKittenToast(`${KITTEN_NAME} is snowed in! Read 30 min to unlock cozy red socks.`);
          spawnZ("brr");
          return;
        }
        if (cs === 3) {
          showKittenToast(`${KITTEN_NAME} is freezing! Read 30 min for cozy red socks.`);
          spawnZ("brr!");
          return;
        }
        const now = Date.now();
        if (now - lastNudgeAt < 450) return;
        lastNudgeAt = now;
        nudges += weight;
        const pWake = Math.min(0.92, 0.1 + nudges * 0.22);
        if (Math.random() < pWake) {
          nudges = 0;
          sleeping = false;
          cat.classList.remove("is-sleeping");
          lastMoveAt = now;
          busyUntil = now + 900;
          cat.classList.add("stretch");
          setTimeout(() => cat.classList.remove("stretch"), 750);
          const mood = Math.random();
          if (mood < 0.5) {
            setTimeout(() => spawnHeart(false), 350);
          } else if (mood < 0.8) {
            spawnZ("!");
            setTimeout(walkAway, 600);
          } else {
            spawnZ("?");
          }
        } else {
          const r = Math.random();
          if (r < 0.45) {
            twitch();
          } else if (r < 0.75) {
            spawnZ("…");
          } else {
            twitch();
            setTimeout(() => spawnZ(), 250);
          }
        }
      };

      const wake = () => {
        if (!sleeping) return;
        sleeping = false;
        cat.classList.remove("is-sleeping");
      };

      const stopPet = () => {
        petting = false;
        cat.classList.remove("is-petted");
        strokeAccum = 0;
        lastPetX = null;
        lastPetY = null;
        stopPurr();
      };

      const startPet = () => {
        const cs = getColdStage(kittenCache || loadKitten());
        if (cs >= 2) {
          stopPurr();
          spawnZ("brr");
          return;
        }
        if (sleeping || Date.now() < busyUntil) {
          stopPurr();
          return;
        }
        if (!petting) {
          // Cats are moody: sometimes she just isn't in the mood
          if (Math.random() < 0.12) {
            spawnZ("…");
            walkAway();
            return;
          }
          petting = true;
          cat.classList.remove("first_pose");
          cat.classList.add("is-petted");
          legs.forEach((l) => l.classList.remove("walk"));
        }
        startPurr();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 750);
      };

      // Stroke & hold-to-pet (desktop mouse + mobile touchscreen)
      let touchHoldTimer = null;
      const stopTouchHold = () => {
        if (touchHoldTimer) {
          clearInterval(touchHoldTimer);
          touchHoldTimer = null;
        }
      };

      const handlePetStroke = (x, y) => {
        if (!isEnabled) return;
        if (sleeping) {
          nudge(1);
          return;
        }
        if (lastPetX !== null) {
          strokeAccum += Math.hypot(x - lastPetX, y - lastPetY);
        }
        lastPetX = x;
        lastPetY = y;
        startPet();
        if (!petting) return;
        const now = Date.now();
        if (strokeAccum > 20 && now - lastHeartAt > 190) {
          strokeAccum = 0;
          lastHeartAt = now;
          if (kittenCache && kittenCache.fullness < 35 && Math.random() < 0.5) {
            spawnZ("meow");
          } else {
            spawnHeart(false);
          }
        }
      };

      cat.addEventListener("pointerdown", (e) => {
        if (!isEnabled) return;
        e.stopPropagation();
        if (sleeping) {
          nudge(2);
          return;
        }
        lastPetX = e.clientX;
        lastPetY = e.clientY;
        startPet();
        if (e.pointerType === "touch" && petting) {
          spawnHeart(false);
          stopTouchHold();
          touchHoldTimer = setInterval(() => {
            if (!isEnabled || sleeping || !petting) {
              stopTouchHold();
              return;
            }
            startPet();
            if (Math.random() < 0.55) spawnHeart(false);
          }, 420);
        }
      });

      cat.addEventListener("pointermove", (e) => {
        handlePetStroke(e.clientX, e.clientY);
      });

      cat.addEventListener("pointerup", () => {
        stopTouchHold();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 480);
      });

      cat.addEventListener("pointercancel", () => {
        stopTouchHold();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 320);
      });

      cat.addEventListener("pointerleave", () => {
        stopTouchHold();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 380);
      });

      // Explicit touch listeners so mobile browsers don't hijack strokes for scrolling
      cat.addEventListener("touchstart", (e) => {
        if (!isEnabled) return;
        e.stopPropagation();
        const t = e.touches && e.touches[0];
        if (!t) return;
        if (sleeping) {
          nudge(2);
          return;
        }
        lastPetX = t.clientX;
        lastPetY = t.clientY;
        startPet();
      }, { passive: true });

      cat.addEventListener("touchmove", (e) => {
        if (!isEnabled) return;
        const t = e.touches && e.touches[0];
        if (!t) return;
        e.preventDefault();
        e.stopPropagation();
        handlePetStroke(t.clientX, t.clientY);
      }, { passive: false });

      cat.addEventListener("touchend", () => {
        stopTouchHold();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 480);
      }, { passive: true });

      cat.addEventListener("touchcancel", () => {
        stopTouchHold();
        clearTimeout(petTimer);
        petTimer = setTimeout(stopPet, 320);
      }, { passive: true });

      // Tap / click: happy hop + heart burst
      cat.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!isEnabled) return;
        if (sleeping) {
          nudge(2);
          return;
        }
        startPet();
        if (!petting) return;
        catWrapper.classList.remove("hop");
        void catWrapper.offsetWidth;
        catWrapper.classList.add("hop");
        setTimeout(() => catWrapper.classList.remove("hop"), 480);
        for (let i = 0; i < 6; i++) {
          setTimeout(() => spawnHeart(true), i * 70);
        }
      });

      const setWalking = (active) => {
        if (active) {
          cat.classList.remove("first_pose");
          cat.classList.add("is-waddle");
          legs.forEach((l) => l.classList.add("walk"));
        } else {
          cat.classList.remove("is-waddle");
          legs.forEach((l) => l.classList.remove("walk"));
        }
      };

      const onMove = (x, y) => {
        if (!isEnabled) return;
        const csNow = getColdStage(kittenCache || loadKitten());
        pos.x = x;
        pos.y = y;
        lastMoveAt = Date.now();
        if (csNow >= 3) {
          setWalking(false);
          return;
        }
        if (!petting && !sleeping && Date.now() >= busyUntil) setWalking(true);
      };

      document.addEventListener("mousemove", (e) => {
        onMove(e.clientX, e.clientY);
      }, { passive: true });
      document.addEventListener("touchmove", (e) => {
        if (e.touches && e.touches[0]) {
          onMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      const moveTimer = setInterval(() => {
        if (!isEnabled || document.hidden) return;
        const csNow = getColdStage(kittenCache || loadKitten());
        if (csNow >= 3) {
          sleeping = true;
          cat.classList.add("is-sleeping");
          setWalking(false);
          return;
        }
        // Doze off after a quiet moment
        if (!petting && !sleeping && !(kittenCache && kittenCache.fullness < 20) && Date.now() - lastMoveAt > 12000) {
          sleeping = true;
          cat.classList.add("is-sleeping");
          setWalking(false);
        }
        if (petting || sleeping || Date.now() < busyUntil || pos.x === null || pos.y === null) return;
        const rect = cat.getBoundingClientRect();
        const catCenterX = rect.left + rect.width * 0.5;
        const dist = Math.abs(catCenterX - pos.x);
        const maxLeft = Math.max(20, window.innerWidth - 76);

        if (dist > 34) {
          if (catCenterX < pos.x) {
            const target = Math.max(12, Math.min(maxLeft, pos.x - 82));
            cat.style.left = target + "px";
            cat.classList.remove("face_left");
            cat.classList.add("face_right");
          } else {
            const target = Math.max(12, Math.min(maxLeft, pos.x + 12));
            cat.style.left = target + "px";
            cat.classList.remove("face_right");
            cat.classList.add("face_left");
          }
          setWalking(true);
        } else if (Date.now() - lastMoveAt > 350) {
          setWalking(false);
        }

        head.style.top = pos.y > window.innerHeight - 100 ? "-14px" : "-27px";
      }, 120);

      const jumpTimer = setInterval(() => {
        if (!isEnabled || document.hidden) return;
        if (getColdStage(kittenCache || loadKitten()) >= 3) return;
        if (sleeping) {
          spawnZ();
          return;
        }
        // Random idle behavior: glance around now and then
        if (!petting && Date.now() - lastMoveAt > 2500 && Math.random() < 0.18) {
          twitch();
        }
        if (petting || Date.now() < busyUntil || pos.x === null || pos.y === null) return;
        if (Date.now() - lastMoveAt > 1200) return;
        const rect = cat.getBoundingClientRect();
        const nearX = Math.abs(rect.left + rect.width * 0.5 - pos.x) < 140;
        if (nearX && pos.y < window.innerHeight - 210 && pos.y > window.innerHeight - 360) {
          // Too chonky to jump!
          if ((kittenCache && kittenCache.chonk >= 5)) {
            if (Math.random() < 0.35) spawnZ("oof");
            return;
          }
          catWrapper.classList.remove("jump");
          void catWrapper.offsetWidth;
          catWrapper.classList.add("jump");
          setTimeout(() => catWrapper.classList.remove("jump"), 980);
        }
      }, 1400);

      // ---------- Pure Food Bowl (no blocking hover popup) ----------
      catRootEl.insertAdjacentHTML("beforeend", `
        <div class="qk-bowl-wrap">
          <div class="qk-bowl" role="button" tabindex="0" data-level="0" aria-label="Food bowl">
            <svg viewBox="0 0 42 24">
              <rect class="qk-kibble k1" x="10" y="4" width="6" height="5"/>
              <rect class="qk-kibble k2" x="18" y="1" width="6" height="7"/>
              <rect class="qk-kibble k3" x="26" y="4" width="6" height="5"/>
              <rect class="qk-bowl-rim" x="0" y="8" width="42" height="4"/>
              <polygon class="qk-bowl-body" points="2,12 40,12 36,23 6,23"/>
            </svg>
            <span class="qk-badge">0</span>
          </div>
          <div class="qk-mini-row">
            <span class="qk-dot"></span>
            <span class="qk-mini-bar"><span class="qk-mini-fill"></span></span>
          </div>
        </div>
      `);
      // ---------- Centered Mochi Missions & Progress Modal ----------
      const modalBackdrop = document.createElement("div");
      modalBackdrop.className = "qk-modal-backdrop";
      modalBackdrop.id = "qk-modal";
      modalBackdrop.setAttribute("role", "dialog");
      modalBackdrop.setAttribute("aria-modal", "true");
      modalBackdrop.setAttribute("aria-label", `${KITTEN_NAME}'s missions and progress`);
      modalBackdrop.innerHTML = `
        <div class="qk-modal-card">
          <div class="qk-rules-head">
            <div style="display:inline-flex;align-items:center;gap:8px;">
              <button type="button" class="qk-back-btn" id="qk-prefs-back" aria-label="Back to settings" title="Back">
                <i class="fi fi-rr-angle-small-left"></i>
              </button>
              <h4>${KITTEN_NAME}</h4>
            </div>
            <div style="display:inline-flex;align-items:center;gap:6px;">
              <button type="button" class="qk-ios-switch is-on" id="qk-vis-toggle" role="switch" aria-checked="true" aria-label="Show Mochi" title="Show Mochi">
                <span class="qk-ios-thumb"></span>
              </button>
              <button type="button" class="qk-modal-close" aria-label="Close">&times;</button>
            </div>
          </div>
          <div class="qk-status-line"></div>
          <div class="qk-rings">
            <div class="qk-ring-item">
              <div class="qk-ring">
                <svg viewBox="0 0 62 62" aria-hidden="true">
                  <circle class="qk-ring-track" cx="31" cy="31" r="25"></circle>
                  <circle class="qk-ring-prog is-study qk-study-prog" cx="31" cy="31" r="25"></circle>
                </svg>
                <span class="qk-ring-icon is-study" aria-hidden="true"><i class="fi fi-rr-clock"></i></span>
              </div>
              <span class="qk-ring-val qk-study-val">0/10m</span>
              <span class="qk-ring-lbl">Study</span>
            </div>
            <div class="qk-ring-item">
              <div class="qk-ring">
                <svg viewBox="0 0 62 62" aria-hidden="true">
                  <circle class="qk-ring-track" cx="31" cy="31" r="25"></circle>
                  <circle class="qk-ring-prog qk-full-fill" cx="31" cy="31" r="25"></circle>
                </svg>
                <span class="qk-ring-icon is-full" aria-hidden="true"><i class="fi fi-rr-paw"></i></span>
              </div>
              <span class="qk-ring-val qk-full-val">70%</span>
              <span class="qk-ring-lbl">Fullness</span>
            </div>
            <div class="qk-ring-item qk-socks-ring-wrap" style="display:none;">
              <div class="qk-ring">
                <svg viewBox="0 0 62 62" aria-hidden="true">
                  <circle class="qk-ring-track" cx="31" cy="31" r="25"></circle>
                  <circle class="qk-ring-prog is-socks qk-socks-prog" cx="31" cy="31" r="25"></circle>
                </svg>
                <span class="qk-ring-icon is-socks" aria-hidden="true"><i class="fi fi-rr-snowflake"></i></span>
              </div>
              <span class="qk-ring-val qk-socks-val">0/30m</span>
              <span class="qk-ring-lbl">Red socks</span>
            </div>
          </div>
          <button type="button" class="qk-feed-btn">Feed ${KITTEN_NAME}</button>
          <div id="qk-dev-controls" style="display:none;gap:6px;margin-bottom:4px;">
            <button type="button" class="qk-dev-reset-btn" id="qk-dev-cold-btn" style="flex:1;">Cold +1</button>
            <button type="button" class="qk-dev-reset-btn" id="qk-dev-bed-btn" style="flex:1;">Red socks</button>
            <button type="button" class="qk-dev-reset-btn" id="qk-dev-reset-btn" style="flex:1;">Reset</button>
          </div>
          <div class="qk-section-label">Missions</div>
          <div class="qk-missions"></div>
          <div class="qk-rules-stats"></div>
          <p class="qk-footnote">10 min active reading = 1 treat · max ${DAILY_TREAT_CAP}/day</p>
        </div>
      `;
      document.body.appendChild(modalBackdrop);

      const modalCard = modalBackdrop.querySelector(".qk-modal-card");
      const openKittenModal = () => {
        if (modalCard && modalCard.parentNode !== modalBackdrop) {
          modalBackdrop.appendChild(modalCard);
        }
        renderKittenHud();
        modalBackdrop.classList.add("is-open");
      };
      const closeKittenModal = () => modalBackdrop.classList.remove("is-open");
      modalBackdrop.querySelector(".qk-modal-close").addEventListener("click", closeKittenModal);
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeKittenModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modalBackdrop.classList.contains("is-open")) closeKittenModal();
      });
      window.QuillKittenOpen = openKittenModal;

      qkEls = {
        cat,
        bowl: catRootEl.querySelector(".qk-bowl"),
        badge: catRootEl.querySelector(".qk-badge"),
        dot: catRootEl.querySelector(".qk-dot"),
        miniFill: catRootEl.querySelector(".qk-mini-fill"),
        statusLine: modalBackdrop.querySelector(".qk-status-line"),
        studyFill: modalBackdrop.querySelector(".qk-study-prog"),
        studyVal: modalBackdrop.querySelector(".qk-study-val"),
        fullVal: modalBackdrop.querySelector(".qk-full-val"),
        socksWrap: modalBackdrop.querySelector(".qk-socks-ring-wrap"),
        socksFill: modalBackdrop.querySelector(".qk-socks-prog"),
        socksVal: modalBackdrop.querySelector(".qk-socks-val"),
        visBtn: modalBackdrop.querySelector("#qk-vis-toggle"),
        barFill: modalBackdrop.querySelector(".qk-full-fill"),
        feedBtn: modalBackdrop.querySelector(".qk-feed-btn"),
        missions: modalBackdrop.querySelector(".qk-missions"),
        stats: modalBackdrop.querySelector(".qk-rules-stats")
      };

      let catActionId = 0;
      let isSick = false;
      let isFeeding = false;
      const getWalkDuration = (distPx) => {
        if (distPx < 30) return 320;
        const ch = cat.getAttribute("data-chonk");
        if (ch === "3") return 3400;
        if (ch === "2") return 2350;
        return 1450;
      };

      // Walk over to the bowl (and optionally eat, then get sick if overfed)
      const walkToBowl = (eat, sickAfter) => {
        if (isSick || isFeeding) return;
        isFeeding = Boolean(eat);
        const actionId = ++catActionId;
        const br = qkEls.bowl.getBoundingClientRect();
        const bc = br.left + br.width / 2;
        const rect = cat.getBoundingClientRect();
        const cc = rect.left + rect.width / 2;
        const goRight = bc > cc;
        const maxLeft = Math.max(20, window.innerWidth - 76);
        const target = Math.max(4, Math.min(maxLeft, goRight ? bc - 41 : bc - 12));
        const walkMs = getWalkDuration(Math.abs(target - rect.left));
        if (sleeping) {
          sleeping = false;
          cat.classList.remove("is-sleeping");
        }
        clearTimeout(petTimer);
        stopPet();
        cat.classList.remove("first_pose", "eating", goRight ? "face_left" : "face_right");
        cat.classList.add(goRight ? "face_right" : "face_left");
        cat.style.left = target + "px";
        setWalking(true);
        lastMoveAt = Date.now();
        busyUntil = Date.now() + walkMs + (eat ? (sickAfter ? 6200 : 2600) : 400);
        setTimeout(() => {
          if (actionId !== catActionId) return;
          setWalking(false);
          if (!eat) return;
          cat.classList.add("eating");
          setTimeout(() => {
            if (actionId !== catActionId) return;
            cat.classList.remove("eating");
            isFeeding = false;
            if (sickAfter) {
              doBlegh();
            } else {
              for (let i = 0; i < 4; i++) setTimeout(() => spawnHeart(true), i * 110);
            }
          }, 2300);
        }, walkMs);
      };

      const doBlegh = () => {
        const actionId = ++catActionId;
        isSick = true;
        isFeeding = false;
        clearTimeout(petTimer);
        stopPet();
        cat.classList.remove("eating", "is-sleeping");
        sleeping = false;
        const rect = cat.getBoundingClientRect();
        const cc = rect.left + rect.width / 2;
        const target = Math.max(20, Math.min(window.innerWidth - 76, window.innerWidth / 2 - 27));
        const goRight = target >= cc;
        const walkMs = getWalkDuration(Math.abs(target - rect.left));
        cat.classList.remove("first_pose", goRight ? "face_left" : "face_right");
        cat.classList.add(goRight ? "face_right" : "face_left");
        cat.style.left = target + "px";
        setWalking(true);
        lastMoveAt = Date.now();
        busyUntil = Date.now() + walkMs + 2100;
        showKittenToast(`Oh no! ${KITTEN_NAME} is sick...`);

        // Wait for her slow waddle to reach the center, then "blegh!"
        setTimeout(() => {
          if (actionId !== catActionId) return;
          setWalking(false);
          cat.classList.add("is-blegh");
          spawnZ("blegh!");
          const r = head.getBoundingClientRect();
          const sx = goRight ? r.right - 2 : r.left + 2;
          const sy = r.bottom - 10;
          for (let i = 0; i < 4; i++) {
            setTimeout(() => {
              const p = document.createElement("span");
              p.className = "quill-cat-puff";
              p.style.left = sx + "px";
              p.style.top = sy + "px";
              p.style.setProperty("--px", ((goRight ? 1 : -1) * (18 + Math.random() * 24)).toFixed(1) + "px");
              document.body.appendChild(p);
              setTimeout(() => p.remove(), 1200);
            }, 220 + i * 240);
          }
          setTimeout(() => {
            if (actionId !== catActionId) return;
            cat.classList.remove("is-blegh");
            isSick = false;
            const fresh = loadKitten();
            fresh.chonk = Math.max(2, (fresh.chonk || 0) - 2);
            fresh.chonkAt = Math.floor(Date.now());
            saveKitten(fresh, true);
            renderKittenHud();
            showKittenToast(`${KITTEN_NAME} feels a little better now.`);
          }, 1650);
        }, walkMs);
      };

      const feed = () => {
        if (!isEnabled) return;
        const csNow = getColdStage(loadKitten());
        if (csNow >= 3) {
          showKittenToast(csNow >= 4
            ? `${KITTEN_NAME} is snowed in! Read 30 min to unlock cozy red socks.`
            : `${KITTEN_NAME} is freezing asleep! Read 30 min for cozy red socks.`);
          spawnZ("brr");
          return;
        }
        if (isSick) {
          showKittenToast(`${KITTEN_NAME} isn't feeling well right now.`);
          return;
        }
        if (isFeeding) return;
        const s = loadKitten();
        if (!isKittenDev() && s.treats <= 0) {
          showKittenToast("No treats yet. Study 10 minutes in a doc to earn one.");
          if (s.fullness < 35) spawnZ("meow");
          return;
        }
        if (!isKittenDev() && s.fullness >= 90) {
          showKittenToast(`${KITTEN_NAME} is full right now. Save it for later.`);
          spawnZ("…");
          return;
        }
        const wasFirstTreat = s.fed === 0;
        if (!isKittenDev()) s.treats -= 1;
        s.fullness = Math.min(100, s.fullness + 40);
        s.fed += 1;
        if (wasFirstTreat && !s.hasBed) {
          s.coldStartAt = Math.floor(Date.now());
        }
        s.chonk = Math.min(8, (s.chonk || 0) + 1);
        s.chonkAt = Math.floor(Date.now());
        saveKitten(s, true);
        renderKittenHud();
        const willBeSick = s.chonk >= 7 || (s.chonk === 6 && Math.random() < 0.7);
        walkToBowl(true, willBeSick);
        if (wasFirstTreat && !s.hasBed) {
          setTimeout(() => showKittenToast(`${KITTEN_NAME} is cold! Read 30 min for cozy red socks.`), 1200);
        } else if (!willBeSick) {
          if (s.chonk === 5) showKittenToast(`${KITTEN_NAME} is getting chonky!`);
          else if (s.chonk === 8) showKittenToast(`Absolute unit! ${KITTEN_NAME} needs a nap.`);
          else if (s.fed % 5 === 0) showKittenToast(`Bond level up! ${KITTEN_NAME} loves you more.`);
        }
      };

      qkEls.bowl.addEventListener("click", (e) => {
        e.stopPropagation();
        const s = loadKitten();
        if (isKittenDev() || (s.treats > 0 && s.fullness < 90)) {
          feed();
        } else {
          openKittenModal();
        }
      });
      qkEls.bowl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          qkEls.bowl.click();
        }
      });
      qkEls.feedBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        feed();
      });
      if (qkEls.visBtn) {
        qkEls.visBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          mochiVisible = !mochiVisible;
          try { localStorage.setItem(MOCHI_VIS_KEY, mochiVisible ? "1" : "0"); } catch (err) {}
          updateCatVisibility();
          renderKittenHud();
        });
      }
      const devColdBtn = modalBackdrop.querySelector("#qk-dev-cold-btn");
      if (devColdBtn) {
        devColdBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!isKittenDev()) return;
          const st = loadKitten();
          if (st.fed < 1) st.fed = 1;
          st.hasBed = false;
          const next = (getColdStage(st) + 1) % 5;
          st.devColdStage = next;
          if (next >= 3) {
            sleeping = true;
            cat.classList.add("is-sleeping");
          } else {
            sleeping = false;
            cat.classList.remove("is-sleeping");
          }
          saveKitten(st);
          renderKittenHud();
          const msgs = [
            `${KITTEN_NAME} is warm (stage 0).`,
            `${KITTEN_NAME} is cold! Read 30 min for cozy red socks.`,
            `${KITTEN_NAME} is very cold and ignoring pets.`,
            `${KITTEN_NAME} is freezing asleep — snow is piling up!`,
            `${KITTEN_NAME} is snowed in and cannot awaken!`
          ];
          showKittenToast(msgs[next]);
        });
      }
      const devBedBtn = modalBackdrop.querySelector("#qk-dev-bed-btn");
      if (devBedBtn) {
        devBedBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!isKittenDev()) return;
          const st = loadKitten();
          st.hasBed = true;
          st.bedStudyMs = BED_GOAL_MS;
          st.devColdStage = -1;
          sleeping = false;
          cat.classList.remove("is-sleeping");
          saveKitten(st, true);
          renderKittenHud();
          showKittenToast(`Cozy red socks unlocked! ${KITTEN_NAME} is warm now.`);
        });
      }
      const devResetBtn = modalBackdrop.querySelector("#qk-dev-reset-btn");
      if (devResetBtn) {
        devResetBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!isKittenDev()) return;
          catActionId++;
          isSick = false;
          isFeeding = false;
          sleeping = false;
          petting = false;
          stopPurr(true);
          clearTimeout(petTimer);
          cat.classList.remove("is-blegh", "eating", "is-sleeping", "is-petted", "is-waddle", "is-skinny", "is-hungry-mood");
          try { localStorage.removeItem(kittenKey()); } catch (err) {}
          const fresh = defaultKittenState();
          kittenCache = fresh;
          const ref = getKittenDocRef();
          if (ref) ref.set(toFirestorePayload(fresh)).catch(() => {});
          renderKittenHud();
          showKittenToast(`${KITTEN_NAME}'s progress has been reset.`);
        });
      }

      // Hunger: meowing and wandering to the bowl
      const hungerTimer = setInterval(() => {
        if (!isEnabled || document.hidden) return;
        const s = kittenCache || loadKitten();
        if (s.fullness >= 35 || sleeping || petting || Date.now() < busyUntil) return;
        if (Math.random() < 0.25) spawnZ(s.fullness < 12 ? "MEOW" : "meow");
        if (Date.now() - lastMoveAt > 4000 && Math.random() < 0.12) walkToBowl(false);
      }, 2000);

      // Cold reminder: subtle "brr..." bubble every 10s, toast once per minute
      let lastColdToastAt = 0;
      const coldTimer = setInterval(() => {
        if (!isEnabled || document.hidden) return;
        if (!catRootEl || catRootEl.style.display === "none") return;
        const st = kittenCache || loadKitten();
        const cs = getColdStage(st);
        if (cs <= 0) return;
        spawnZ(cs >= 3 ? "brr!" : "brr...");
        const now = Date.now();
        if (now - lastColdToastAt >= 60000) {
          lastColdToastAt = now;
          const msgs = {
            1: `${KITTEN_NAME} is cold! Read 30 min for cozy red socks.`,
            2: `${KITTEN_NAME} is very cold and sad. Read 30 min for red socks.`,
            3: `${KITTEN_NAME} is freezing! Read 30 min for red socks.`,
            4: `${KITTEN_NAME} is snowed in! Read 30 min for cozy red socks.`
          };
          showKittenToast(msgs[cs] || `${KITTEN_NAME} is cold.`);
        }
      }, 10000);

      renderKittenHud();
      catIntervals.push(moveTimer, jumpTimer, hungerTimer, coldTimer);

      // Show Mochi only on Home view; hide immediately when switching to Chat, Homeworks, Subjects, etc.
      const viewHome = document.getElementById("view-home");
      if (viewHome && typeof MutationObserver === "function") {
        const viewObs = new MutationObserver(() => updateCatVisibility());
        viewObs.observe(viewHome, { attributes: true, attributeFilter: ["class"] });
      }
      const mainEl = document.querySelector(".main");
      if (mainEl && typeof MutationObserver === "function") {
        const mainObs = new MutationObserver(() => updateCatVisibility());
        mainObs.observe(mainEl, { attributes: true, attributeFilter: ["data-current-page"] });
      }
    }

    updateCatVisibility();
  }

  function mountHolidayDecor() {
    if (!holidayStyleEl) {
      holidayStyleEl = document.createElement("style");
      holidayStyleEl.id = "quill-holiday-decor-style";
      holidayStyleEl.textContent = `
        #quill-holiday-decor {
          position: fixed;
          inset: auto 0 0 0;
          height: 0;
          pointer-events: none;
          z-index: 40;
          user-select: none;
          -webkit-user-select: none;
        }
        .quill-holiday-wire {
          stroke: rgba(58, 52, 46, 0.36);
          stroke-width: 1.15;
          fill: none;
        }
        html[data-doc-theme="dark"] .quill-holiday-wire,
        body[data-doc-theme="dark"] .quill-holiday-wire {
          stroke: rgba(210, 220, 232, 0.3);
        }
        .quill-bulb-cap {
          fill: #4b4640;
        }
        html[data-doc-theme="dark"] .quill-bulb-cap,
        body[data-doc-theme="dark"] .quill-bulb-cap {
          fill: #8d8880;
        }
        .quill-bulb {
          transform-box: fill-box;
          transform-origin: center top;
          pointer-events: auto;
          cursor: pointer;
        }
        .quill-bulb-a { animation: quillBulbTwinkle 3.4s ease-in-out infinite; }
        .quill-bulb-b { animation: quillBulbTwinkle 4.1s ease-in-out infinite 0.9s; }
        .quill-bulb-c { animation: quillBulbTwinkle 3.7s ease-in-out infinite 1.8s; }
        .quill-bulb-d { animation: quillBulbTwinkle 4.5s ease-in-out infinite 2.5s; }
        .quill-bulb:hover,
        .quill-bulb.is-flicker {
          animation: quillBulbFlicker 0.85s ease-in-out;
        }
        .quill-bulb:hover .quill-bulb-halo,
        .quill-bulb.is-flicker .quill-bulb-halo {
          opacity: 0.78;
        }
        .quill-bulb-halo {
          opacity: 0.28;
          transition: opacity 0.14s ease;
        }
        html[data-doc-theme="dark"] .quill-bulb-halo,
        body[data-doc-theme="dark"] .quill-bulb-halo {
          opacity: 0.5;
        }
        .quill-holiday-corner {
          position: fixed;
          bottom: 0;
          width: 180px;
          height: 112px;
          pointer-events: none;
          opacity: 0.94;
        }
        .quill-holiday-corner.is-left { left: 0; }
        .quill-holiday-corner.is-right { right: 0; transform: scaleX(-1); }
        body.editor-page .quill-holiday-corner.is-right { display: none; }
        @keyframes quillBulbTwinkle {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.54; }
        }
        @keyframes quillBulbFlicker {
          0%   { opacity: 1;    transform: rotate(0deg); }
          10%  { opacity: 0.22; transform: rotate(-7deg); }
          20%  { opacity: 1;    transform: rotate(6deg); }
          30%  { opacity: 0.16; transform: rotate(-5deg); }
          42%  { opacity: 1;    transform: rotate(4deg); }
          56%  { opacity: 0.35; transform: rotate(-3deg); }
          70%  { opacity: 1;    transform: rotate(2deg); }
          84%  { opacity: 0.6;  transform: rotate(-1deg); }
          100% { opacity: 1;    transform: rotate(0deg); }
        }
        @media (max-width: 900px) {
          .quill-holiday-corner { width: 120px; height: 76px; opacity: 0.82; }
        }
        @media (max-width: 640px) {
          .quill-holiday-corner { display: none !important; }
        }
        @media print {
          #quill-holiday-decor { display: none !important; }
        }
      `;
      document.head.appendChild(holidayStyleEl);
    }

    if (!holidayDecorEl) {
      holidayDecorEl = document.createElement("div");
      holidayDecorEl.id = "quill-holiday-decor";
      holidayDecorEl.setAttribute("aria-hidden", "true");

      // Cozy corner pine bough, holly berries & draped twinkling fairy lights (bottom corners — zero navbar overlap)
      const cornerSvg = (sideClass) => `
        <svg class="quill-holiday-corner ${sideClass}" viewBox="0 0 180 112" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="qCornerSnow-${sideClass}" x1="0" y1="90" x2="0" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#f6fbff" stop-opacity="0.9"/>
              <stop offset="100%" stop-color="#cde0f2" stop-opacity="0.65"/>
            </linearGradient>
          </defs>

          <!-- Soft ground snowdrift hugging the corner -->
          <path d="M0 112 L0 86 C36 88, 72 95, 118 102 C142 106, 160 109, 174 112 Z" fill="url(#qCornerSnow-${sideClass})"/>

          <!-- Draped fairy light wire along the corner bough -->
          <path class="quill-holiday-wire" d="M-2 30 C16 54, 34 62, 56 58 C78 76, 108 86, 146 96"/>

          <!-- Pine boughs sweeping upward & outward from bottom corner -->
          <path d="M-2 106 C10 74, 18 46, 14 14" stroke="#2d553e" stroke-width="3" stroke-linecap="round"/>
          <path d="M2 104 C28 96, 62 94, 104 99" stroke="#366248" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M4 98 C24 80, 44 68, 66 60" stroke="#3e7052" stroke-width="2.2" stroke-linecap="round"/>

          <!-- Pine needle tufts -->
          <g stroke="#467c5c" stroke-width="1.6" stroke-linecap="round">
            <path d="M12 72 L2 58 M14 58 L4 44 M15 44 L7 30 M14 30 L8 18"/>
            <path d="M16 66 L26 56 M16 50 L27 42 M15 36 L25 28"/>
            <path d="M30 88 L22 76 M44 80 L38 68 M54 71 L50 59 M40 84 L52 78"/>
            <path d="M32 96 L42 87 M52 95 L63 86 M72 95 L84 88 M88 97 L99 92"/>
          </g>

          <!-- Subtle snow dusting on upper pine needles -->
          <path d="M10 34 C14 31, 18 29, 22 27 M46 69 C52 66, 58 63, 64 60" stroke="rgba(244,249,255,0.75)" stroke-width="1.5" stroke-linecap="round"/>

          <!-- Holly berry clusters -->
          <g>
            <circle cx="24" cy="84" r="3.4" fill="#d95344"/>
            <circle cx="31" cy="87.5" r="3" fill="#c44234"/>
            <circle cx="23.5" cy="91.5" r="2.8" fill="#e06658"/>
            <circle cx="23" cy="83" r="0.85" fill="rgba(255,255,255,0.62)"/>
            <circle cx="30" cy="86.6" r="0.75" fill="rgba(255,255,255,0.55)"/>
          </g>

          <!-- Twinkling warm fairy bulbs -->
          <g class="quill-bulb quill-bulb-a">
            <circle class="quill-bulb-halo" cx="22" cy="57" r="7" fill="#f4c55b"/>
            <rect class="quill-bulb-cap" x="20.6" y="51" width="2.8" height="2.4" rx="0.6"/>
            <ellipse cx="22" cy="56" rx="2.5" ry="3.2" fill="#f4c55b"/>
          </g>
          <g class="quill-bulb quill-bulb-b">
            <circle class="quill-bulb-halo" cx="56" cy="64" r="7" fill="#e0614b"/>
            <rect class="quill-bulb-cap" x="54.6" y="58" width="2.8" height="2.4" rx="0.6"/>
            <ellipse cx="56" cy="63" rx="2.5" ry="3.2" fill="#e0614b"/>
          </g>
          <g class="quill-bulb quill-bulb-c">
            <circle class="quill-bulb-halo" cx="92" cy="83" r="7" fill="#53a470"/>
            <rect class="quill-bulb-cap" x="90.6" y="77" width="2.8" height="2.4" rx="0.6"/>
            <ellipse cx="92" cy="82" rx="2.5" ry="3.2" fill="#53a470"/>
          </g>
          <g class="quill-bulb quill-bulb-d">
            <circle class="quill-bulb-halo" cx="128" cy="95" r="7" fill="#f7dca0"/>
            <rect class="quill-bulb-cap" x="126.6" y="89" width="2.8" height="2.4" rx="0.6"/>
            <ellipse cx="128" cy="94" rx="2.5" ry="3.2" fill="#f7dca0"/>
          </g>
        </svg>
      `;

      holidayDecorEl.innerHTML = `
        ${cornerSvg("is-left")}
        ${cornerSvg("is-right")}
      `;
      holidayDecorEl.querySelectorAll(".quill-bulb").forEach((bulb) => {
        bulb.addEventListener("pointerenter", () => {
          bulb.classList.remove("is-flicker");
          void bulb.getBoundingClientRect();
          bulb.classList.add("is-flicker");
          setTimeout(() => bulb.classList.remove("is-flicker"), 880);
        });
      });
      document.body.appendChild(holidayDecorEl);
    }

    updateHolidayDecorVisibility();
  }

  function mountEditorSnowman() {
    if (!document.body || !document.body.classList.contains("editor-page")) return;
    if (!snowmanStyleEl) {
      snowmanStyleEl = document.createElement("style");
      snowmanStyleEl.id = "quill-winter-snowman-style";
      snowmanStyleEl.textContent = `
        #quill-winter-snowman {
          position: fixed;
          bottom: 0;
          right: clamp(10px, calc((100vw - 920px) / 4 - 84px), 78px);
          width: 210px;
          height: 194px;
          z-index: 3;
          pointer-events: none;
          user-select: none;
          -webkit-user-select: none;
          opacity: 0.94;
          transition: opacity 0.25s ease;
        }
        #quill-winter-snowman svg {
          width: 100%;
          height: 100%;
          display: block;
          overflow: visible;
          filter: drop-shadow(0 6px 14px rgba(15, 23, 42, 0.14));
        }
        body.editor-page[data-doc-theme="dark"] #quill-winter-snowman svg {
          filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.45));
        }
        #quill-winter-snowman .snowman-hit {
          pointer-events: auto;
          cursor: pointer;
          transform-origin: 70px 150px;
          transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        #quill-winter-snowman .snowman-arm-r {
          transform-origin: 90px 92px;
          transition: transform 0.3s ease;
        }
        #quill-winter-snowman .snowman-scarf-tail {
          transform-origin: 83px 80px;
          transition: transform 0.35s ease;
        }
        #quill-winter-snowman .snowman-eyes {
          transform-origin: 70px 58px;
          animation: quillSnowmanBlink 6.4s infinite;
        }
        #quill-winter-snowman .snowman-hit:hover .snowman-arm-r {
          animation: quillSnowmanWave 0.65s ease-in-out 2;
        }
        #quill-winter-snowman .snowman-hit:hover .snowman-scarf-tail {
          transform: rotate(-7deg);
        }
        #quill-winter-snowman .snowman-hit.is-cheer {
          animation: quillSnowmanCheer 0.58s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        #quill-winter-snowman .snowman-hit.is-cheer .snowman-arm-r {
          animation: quillSnowmanWave 0.32s ease-in-out 2;
        }
        @keyframes quillSnowmanBlink {
          0%, 46%, 50%, 100% { transform: scaleY(1); }
          48% { transform: scaleY(0.12); }
        }
        @keyframes quillSnowmanWave {
          0%, 100% { transform: rotate(0deg); }
          35% { transform: rotate(-18deg); }
          70% { transform: rotate(8deg); }
        }
        @keyframes quillSnowmanCheer {
          0% { transform: scale(1) rotate(0deg); }
          30% { transform: scale(1.04, 0.95) rotate(-3deg); }
          62% { transform: scale(0.98, 1.05) rotate(3deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @media (max-width: 1139px), print {
          #quill-winter-snowman { display: none !important; }
        }
      `;
      document.head.appendChild(snowmanStyleEl);
    }

    if (!snowmanEl) {
      snowmanEl = document.createElement("div");
      snowmanEl.id = "quill-winter-snowman";
      snowmanEl.setAttribute("aria-hidden", "true");
      snowmanEl.innerHTML = `
        <svg viewBox="0 0 180 165" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="qSnowBody" cx="38%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="68%" stop-color="#f2f6fb"/>
              <stop offset="100%" stop-color="#d4e2f1"/>
            </radialGradient>
            <linearGradient id="qSnowMound" x1="90" y1="138" x2="90" y2="165" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#f8fbff" stop-opacity="0.96"/>
              <stop offset="60%" stop-color="#dce9f6" stop-opacity="0.92"/>
              <stop offset="100%" stop-color="#c3d7ec" stop-opacity="0.72"/>
            </linearGradient>
            <linearGradient id="qScarfGrad" x1="88" y1="73" x2="134" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#e27a52"/>
              <stop offset="100%" stop-color="#c4562e"/>
            </linearGradient>
            <linearGradient id="qHatGrad" x1="90" y1="22" x2="128" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#3c3834"/>
              <stop offset="100%" stop-color="#221f1c"/>
            </linearGradient>
          </defs>

          <!-- Soft ground snow mound -->
          <path d="M4 165 C22 143, 56 138, 92 139 C128 140, 158 144, 176 165 Z" fill="url(#qSnowMound)"/>
          <ellipse cx="110" cy="147" rx="34" ry="6.5" fill="rgba(120, 148, 178, 0.22)"/>
          <ellipse cx="42" cy="146" rx="20" ry="4.5" fill="rgba(120, 148, 178, 0.18)"/>

          <!-- Companion snow-dusted mini pine tree -->
          <g>
            <rect x="38.5" y="132" width="7" height="14" rx="2" fill="#634836"/>
            <path d="M42 74 L24 106 L31 106 L19 124 L27 124 L16 137 L68 137 L57 124 L65 124 L53 106 L60 106 Z" fill="#2f5d44" stroke="#244a35" stroke-width="1" stroke-linejoin="round"/>
            <!-- Subtle snow dusting on branches -->
            <path d="M42 74 L33 90 C38 92, 46 92, 51 90 Z" fill="rgba(244, 249, 255, 0.85)"/>
            <path d="M24 106 L31 106 C37 108, 47 108, 53 106 L60 106 L56 101 C47 104, 37 104, 28 101 Z" fill="rgba(244, 249, 255, 0.55)"/>
            <path d="M19 124 L27 124 C36 126.5, 48 126.5, 57 124 L65 124 L61 119 C49 122, 35 122, 23 119 Z" fill="rgba(244, 249, 255, 0.45)"/>
            <!-- Tiny warm ornaments -->
            <circle cx="37" cy="100" r="2" fill="#e0614b"/>
            <circle cx="48" cy="112" r="2.1" fill="#f4c55b"/>
            <circle cx="33" cy="118" r="2" fill="#f7dca0"/>
            <circle cx="45" cy="129" r="2.2" fill="#e0614b"/>
            <!-- Top star -->
            <path d="M42 64 L43.7 68.2 L48.2 68.5 L44.7 71.4 L45.8 75.8 L42 73.3 L38.2 75.8 L39.3 71.4 L35.8 68.5 L40.3 68.2 Z" fill="#f4c55b"/>
          </g>

          <g class="snowman-hit" transform="translate(40 0)">
            <!-- Left twig arm -->
            <g stroke="#6c5240" stroke-linecap="round" stroke-linejoin="round">
              <path d="M49 93 L25 81" stroke-width="2.6"/>
              <path d="M33 85 L27 75" stroke-width="1.9"/>
              <path d="M31 84 L21 85" stroke-width="1.8"/>
            </g>

            <!-- Right twig arm (waves on hover/click) -->
            <g class="snowman-arm-r" stroke="#6c5240" stroke-linecap="round" stroke-linejoin="round">
              <path d="M91 93 L115 76" stroke-width="2.6"/>
              <path d="M107 82 L111 70" stroke-width="1.9"/>
              <path d="M109 80 L119 79" stroke-width="1.8"/>
            </g>

            <!-- Bottom snowball -->
            <circle cx="70" cy="122" r="28" fill="url(#qSnowBody)" stroke="rgba(165, 188, 212, 0.45)" stroke-width="1"/>
            <!-- Middle torso snowball -->
            <circle cx="70" cy="89" r="21" fill="url(#qSnowBody)" stroke="rgba(165, 188, 212, 0.45)" stroke-width="1"/>

            <!-- Coal buttons -->
            <circle cx="70" cy="89" r="2.2" fill="#2c2825"/>
            <circle cx="70" cy="99" r="2.3" fill="#2c2825"/>
            <circle cx="70" cy="113" r="2.4" fill="#2c2825"/>

            <!-- Head snowball -->
            <circle cx="70" cy="58" r="16.5" fill="url(#qSnowBody)" stroke="rgba(165, 188, 212, 0.45)" stroke-width="1"/>

            <!-- Rosy cheeks -->
            <ellipse cx="59.5" cy="62.5" rx="3.2" ry="1.9" fill="rgba(229, 126, 112, 0.36)"/>
            <ellipse cx="80.5" cy="62.5" rx="3.2" ry="1.9" fill="rgba(229, 126, 112, 0.36)"/>

            <!-- Eyes (with gentle blink) -->
            <g class="snowman-eyes">
              <circle cx="64" cy="56.5" r="2.1" fill="#23201d"/>
              <circle cx="76" cy="56.5" r="2.1" fill="#23201d"/>
              <circle cx="63.3" cy="55.8" r="0.65" fill="#ffffff"/>
              <circle cx="75.3" cy="55.8" r="0.65" fill="#ffffff"/>
            </g>

            <!-- Carrot nose -->
            <path d="M70 59.2 L82.5 61.5 L70 63.6 Z" fill="#e67e35"/>
            <path d="M70 59.2 L82.5 61.5 L70 61.4 Z" fill="#f29754"/>

            <!-- Dotted coal smile -->
            <circle cx="64.5" cy="65.5" r="1.05" fill="#2b2724"/>
            <circle cx="67.5" cy="67.1" r="1.05" fill="#2b2724"/>
            <circle cx="70.8" cy="67.4" r="1.05" fill="#2b2724"/>
            <circle cx="74.0" cy="66.6" r="1.05" fill="#2b2724"/>

            <!-- Warm terracotta knit scarf -->
            <g class="snowman-scarf-tail">
              <path d="M80 74 C86 80, 90 90, 88 100 L80 98 C81 90, 78 82, 74 76 Z" fill="#c4562e"/>
              <path d="M81 99 L80 103 M84 99.5 L83.5 103.5 M87 100 L87 104" stroke="#e27a52" stroke-width="1.3" stroke-linecap="round"/>
            </g>
            <path d="M53 71.5 C61 76.2, 79 76.2, 87 71.5 C88.5 73.8, 88.2 76.8, 86.2 78.2 C78 82.6, 62 82.6, 53.8 78.2 C51.8 76.8, 51.5 73.8, 53 71.5 Z" fill="url(#qScarfGrad)"/>
            <path d="M58 75.2 C65 78.2, 75 78.2, 82 75.2" stroke="rgba(255,244,236,0.35)" stroke-width="1" stroke-linecap="round"/>

            <!-- Cozy charcoal knit beanie with terracotta stripe & pom-pom -->
            <g transform="rotate(-8 70 44)">
              <circle cx="70" cy="21" r="4.6" fill="#f4f8fc" stroke="rgba(165, 188, 212, 0.5)" stroke-width="0.8"/>
              <path d="M54 44 C54 31, 61 24, 70 24 C79 24, 86 31, 86 44 Z" fill="url(#qHatGrad)"/>
              <path d="M54.6 38.5 C63 36.8, 77 36.8, 85.4 38.5 L85.8 41.5 C77 39.8, 63 39.8, 54.2 41.5 Z" fill="#d96b43"/>
              <rect x="52" y="41" width="36" height="6.8" rx="3.4" fill="#2a2623" stroke="rgba(255,255,255,0.08)" stroke-width="0.7"/>
              <path d="M57 42.5 V46.2 M62 42.3 V46.4 M67 42.2 V46.5 M72 42.2 V46.5 M77 42.3 V46.4 M82 42.5 V46.2" stroke="rgba(255,255,255,0.12)" stroke-width="1" stroke-linecap="round"/>
            </g>
          </g>
        </svg>
      `;

      const hit = snowmanEl.querySelector(".snowman-hit");
      if (hit) {
        hit.addEventListener("click", () => {
          hit.classList.remove("is-cheer");
          void hit.offsetWidth;
          hit.classList.add("is-cheer");
          // Gentle snow puff around the snowman on click
          const rect = snowmanEl.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.45;
          for (let i = 0; i < 6; i++) {
            const f = createFlake(false);
            f.x = cx + (Math.random() - 0.5) * 44;
            f.y = cy + (Math.random() - 0.5) * 32;
            f.windVx = (Math.random() - 0.5) * 2.2;
            f.windVy = -0.8 - Math.random() * 1.1;
            flakes.push(f);
            if (flakes.length > 64) flakes.shift();
          }
          setTimeout(() => hit.classList.remove("is-cheer"), 620);
        });
      }

      document.body.appendChild(snowmanEl);
    }

    updateSnowmanVisibility();
  }

  function mountSubjectsReindeer() {
    const viewSubjects = document.getElementById("view-subjects");
    if (!viewSubjects) return;
    if (!reindeerStyleEl) {
      reindeerStyleEl = document.createElement("style");
      reindeerStyleEl.id = "quill-winter-reindeer-style";
      reindeerStyleEl.textContent = `
        #quill-winter-reindeer {
          position: fixed;
          bottom: 0;
          right: 130px;
          width: 220px;
          height: auto;
          z-index: 12;
          pointer-events: none;
          user-select: none;
          -webkit-user-select: none;
          display: none;
          transform: scale(0.88);
          transform-origin: bottom right;
        }
        #quill-winter-reindeer,
        #quill-winter-reindeer *,
        #quill-winter-reindeer *::before,
        #quill-winter-reindeer *::after {
          box-sizing: content-box !important;
        }
        #quill-winter-reindeer .qdeer-stage {
          position: relative;
          width: 220px;
          height: auto;
          padding-bottom: 3px;
          overflow: visible;
        }
        #quill-winter-reindeer .deer {
          width: 50px;
          margin: 0 auto;
          position: relative;
        }
        #quill-winter-reindeer .rocking {
          animation: qdeer-rocking .4s ease-in-out infinite alternate-reverse;
          transform-origin: bottom left;
          position: relative;
          z-index: 1;
        }
        #quill-winter-reindeer .head {
          position: relative;
          width: 50px;
        }
        #quill-winter-reindeer .horns {
          animation: qdeer-rocking .4s cubic-bezier(0.4, 0, 0.2, 1) infinite alternate-reverse;
          height: 55px;
          position: relative;
          top: 21px;
          width: 50px;
        }
        #quill-winter-reindeer .horn {
          position: relative;
        }
        #quill-winter-reindeer .horn::before {
          background-color: #91655d;
          border-radius: 7px 7px 0 0;
          content: '';
          display: block;
          height: 55px;
          position: absolute;
          width: 7px;
          z-index: 1;
        }
        #quill-winter-reindeer .horn .line {
          background-color: #91655d;
          border-radius: 7px 0 0 7px;
          height: 7px;
          width: 20px;
          margin-bottom: 15px;
          position: relative;
          top: 10px;
        }
        #quill-winter-reindeer .horn .line-one {
          width: 15px;
        }
        #quill-winter-reindeer .horn .line-three {
          top: -22px;
          width: 17px;
        }
        #quill-winter-reindeer .horn-left {
          top: -7px;
          transform: rotate(-25deg);
        }
        #quill-winter-reindeer .horn-left::before {
          box-shadow: inset 2px 0 0 0 #9c7169;
        }
        #quill-winter-reindeer .horn-left .line {
          box-shadow: inset 0 2px 0 0 #9c7169;
          right: 15px;
          transform: rotate(30deg);
        }
        #quill-winter-reindeer .horn-left .line-one {
          right: 10px;
        }
        #quill-winter-reindeer .horn-left .line-three {
          box-shadow: inset 0 -2px 0 0 #9c7169;
          right: -3px;
          transform: rotate(160deg);
        }
        #quill-winter-reindeer .horn-right {
          bottom: 55px;
          left: 40px;
          transform: rotate(25deg);
        }
        #quill-winter-reindeer .horn-right::before {
          box-shadow: inset -2px 0 0 0 #835f5a;
        }
        #quill-winter-reindeer .horn-right .line {
          box-shadow: inset 0 2px 0 0 #835f5a;
          right: -2px;
          transform: rotate(150deg);
        }
        #quill-winter-reindeer .horn-right .line-three {
          right: 13px;
          transform: rotate(20deg);
        }
        #quill-winter-reindeer .ears {
          position: absolute;
          top: 70px;
        }
        #quill-winter-reindeer .ear {
          background-color: #91655d;
          border-radius: 100% 50% 50% 50%;
          height: 18px;
          position: relative;
          right: 20px;
          top: 10px;
          transform: rotate(30deg);
          transform-origin: 100%;
          width: 30px;
        }
        #quill-winter-reindeer .ear::before {
          background-color: #e7beb2;
          border-radius: 100% 50% 50% 50%;
          height: 9px;
          content: '';
          display: block;
          left: 5px;
          position: relative;
          top: 5px;
          width: 15px;
        }
        #quill-winter-reindeer .ear-left {
          animation: qdeer-ear-left 2s cubic-bezier(0.6, -0.28, 0.74, 0.05) infinite alternate-reverse;
          transform: rotate(30deg);
        }
        #quill-winter-reindeer .ear-right {
          animation: qdeer-ear-right 2s cubic-bezier(0.6, -0.28, 0.74, 0.05) 2s infinite alternate-reverse;
          left: 10px;
          right: 0;
          top: -8px;
          transform: rotate(160deg);
        }
        #quill-winter-reindeer .eyes {
          position: absolute;
          top: 90px;
          right: -5px;
          width: 32px;
          z-index: 2;
        }
        #quill-winter-reindeer .eyes .eye {
          background: linear-gradient(0deg, white 50%, #aa8275 50%);
          border-radius: 15px;
          height: 15px;
          width: 15px;
        }
        #quill-winter-reindeer .eyes .eye::before {
          animation: qdeer-eaves 3s infinite alternate-reverse;
          background-color: #aa8275;
          border-radius: 9px 9px 0 0;
          height: 9px;
          content: '';
          display: block;
          position: relative;
          width: 15px;
          top: -1px;
          z-index: 1;
        }
        #quill-winter-reindeer .eyes .eye::after {
          animation: qdeer-eyes 3s infinite alternate-reverse;
          background-color: #495169;
          border-radius: 5px;
          height: 5px;
          content: '';
          display: block;
          left: 5px;
          position: relative;
          top: -3px;
          transform: translate(3px, 2px);
          width: 5px;
        }
        #quill-winter-reindeer .eyes .eye-left {
          float: left;
        }
        #quill-winter-reindeer .eyes .eye-right {
          float: right;
        }
        #quill-winter-reindeer .nose {
          background-color: #91655d;
          border-radius: 0 7px 15px;
          top: 47px;
          height: 18px;
          left: 40px;
          position: relative;
          width: 20px;
          z-index: 2;
        }
        #quill-winter-reindeer .nose::before {
          background-color: #fb5d5d;
          border-radius: 15px;
          content: '';
          display: block;
          height: 14px;
          position: absolute;
          right: -.5px;
          top: -.5px;
          width: 16px;
        }
        #quill-winter-reindeer .nose::after {
          background-color: white;
          border-radius: 5px;
          content: '';
          display: block;
          height: 2px;
          position: absolute;
          right: 4px;
          top: 2px;
          width: 5px;
        }
        #quill-winter-reindeer .body {
          background-color: #91655d;
          border-radius: 50px 50px 0;
          box-shadow: inset 7px 0 0 0 #9c7169;
          height: 140px;
          position: relative;
          width: 50px;
          z-index: 1;
        }
        #quill-winter-reindeer .body::before {
          background-color: #e7beb2;
          border-radius: 20px 0 0 20px;
          bottom: 20px;
          box-shadow: inset -7px 0 0 0 #c39e9a;
          content: '';
          display: block;
          height: 65px;
          position: absolute;
          right: 0;
          width: 20px;
        }
        #quill-winter-reindeer .hooves {
          position: relative;
          bottom: 40px;
          right: 34px;
        }
        #quill-winter-reindeer .hoof-one {
          animation: qdeer-jump .3s ease-in-out infinite alternate-reverse;
          left: 10px;
          position: relative;
          top: 70px;
          transform: rotate(25deg);
          transform-origin: 100% 50%;
        }
        #quill-winter-reindeer .hoof-one .line {
          height: 30px;
          border: 20px solid;
          border-radius: 40px;
          border-color: transparent transparent #91655d transparent;
          left: 25px;
          width: 30px;
          position: relative;
          top: 5px;
          transform: rotate(-30deg);
        }
        #quill-winter-reindeer .hoof-one .anim-part {
          position: relative;
          bottom: 23px;
          left: 81px;
          transform: rotate(-75deg);
          transform-origin: left;
        }
        #quill-winter-reindeer .hoof-one .circle {
          animation: qdeer-hoof-one .3s ease-in-out infinite alternate-reverse;
          background-color: #91655d;
          height: 20px;
          width: 20px;
          border-radius: 30px;
          transform: translateX(3px) rotate(0deg);
        }
        #quill-winter-reindeer .hoof-one .circle-last {
          border-radius: 20px 0 0 20px;
          transform: translateX(2px) rotate(0deg);
        }
        #quill-winter-reindeer .hoof-one .circle-last::before {
          content: '';
          display: block;
          border-top: 20px solid #674a4a;
          border-left: 7px solid transparent;
          height: 0;
          left: 10px;
          width: 7px;
          position: relative;
          z-index: 1;
        }
        #quill-winter-reindeer .hoof-one .circle-last::after {
          background-color: #ffb63c;
          border-radius: 10px;
          bottom: 30px;
          content: '';
          display: block;
          height: 40px;
          left: 19px;
          position: relative;
          width: 9px;
        }
        #quill-winter-reindeer .hoof-two {
          animation: qdeer-jump-two .3s ease-in-out infinite alternate-reverse;
          left: 55px;
          position: relative;
          top: 10px;
          z-index: -1;
        }
        #quill-winter-reindeer .hoof-two .line-one,
        #quill-winter-reindeer .hoof-two .line-two {
          height: 10px;
          border: 20px solid;
          border-radius: 40px;
          border-color: transparent transparent #91655d transparent;
          width: 10px;
          position: absolute;
        }
        #quill-winter-reindeer .hoof-two .line-one {
          transform: rotate(-45deg);
        }
        #quill-winter-reindeer .hoof-two .line-two {
          left: 30px;
          transform: rotate(135deg);
        }
        #quill-winter-reindeer .tail {
          background-color: #9c7169;
          bottom: 0;
          left: 4px;
          position: absolute;
          width: 20px;
          z-index: 0;
        }
        #quill-winter-reindeer .tail .circle {
          animation: qdeer-tail 2s cubic-bezier(0, 0.02, 0.9, 2) infinite;
          background-color: #9c7169;
          border-radius: 11px;
          height: 12px;
          position: relative;
          right: 2px;
          transform: rotate(-5deg);
          width: 12px;
        }
        #quill-winter-reindeer .legs {
          position: relative;
        }
        #quill-winter-reindeer .legs::before {
          background: linear-gradient(to left, #91655d 50%, #9c7169 50%);
          bottom: 0;
          content: '';
          display: block;
          height: 10px;
          left: 7px;
          position: absolute;
          width: 30px;
          z-index: 0;
        }
        #quill-winter-reindeer .leg-left::before,
        #quill-winter-reindeer .leg-left::after,
        #quill-winter-reindeer .leg-right::before,
        #quill-winter-reindeer .leg-right::after {
          content: '';
          display: block;
          position: absolute;
          z-index: 1;
        }
        #quill-winter-reindeer .leg-left .anim-part {
          animation: qdeer-leg-left .4s ease-out infinite alternate-reverse;
          position: relative;
          top: 1px;
          transform: rotate(5deg) translateX(3px);
          transform-origin: right;
          z-index: 2;
        }
        #quill-winter-reindeer .leg-left .anim-part::before,
        #quill-winter-reindeer .leg-left .anim-part::after {
          content: '';
          display: block;
          position: absolute;
          z-index: 1;
        }
        #quill-winter-reindeer .leg-left .anim-part::before {
          height: 16px;
          width: 16px;
          border: 20px solid;
          border-radius: 30px;
          border-color: transparent #835f5b transparent transparent;
          transform: rotate(-45deg);
          top: -17px;
          left: 17px;
        }
        #quill-winter-reindeer .leg-left .anim-part .line {
          background-color: #835f5b;
          height: 25px;
          position: absolute;
          width: 20px;
          left: 51px;
          top: 7px;
          z-index: 2;
          transform: skew(-9deg);
        }
        #quill-winter-reindeer .leg-left .anim-part::after {
          background-color: #835f5b;
          height: 20px;
          left: 33px;
          top: -20px;
          width: 24px;
        }
        #quill-winter-reindeer .leg-left::after {
          background-color: #674a4a;
          height: 13px;
          left: 48px;
          top: 32px;
          transform: skew(-8deg);
          width: 20px;
          z-index: 2;
        }
        #quill-winter-reindeer .leg-right {
          position: relative;
          right: 10px;
        }
        #quill-winter-reindeer .leg-right::before {
          height: 30px;
          width: 38px;
          border: 20px solid;
          border-radius: 40px;
          border-color: #91655d transparent transparent transparent;
          transform: rotate(-15deg);
          z-index: 3;
          top: -29px;
          left: 21px;
        }
        #quill-winter-reindeer .leg-right .anim-part {
          position: absolute;
          left: 64px;
          bottom: 9px;
          transform: rotate(43deg);
          z-index: 2;
        }
        #quill-winter-reindeer .leg-right .anim-part .circle {
          animation: qdeer-leg-right .4s ease-out infinite alternate-reverse;
          width: 20px;
          height: 20px;
          background-color: #91655d;
          border-radius: 20px;
          transform: translateX(4px) rotate(4deg);
        }
        #quill-winter-reindeer .leg-right .anim-part .circle-last {
          border-radius: 20px 0 0 20px;
        }
        #quill-winter-reindeer .leg-right .anim-part .circle-last::before {
          content: '';
          display: block;
          border-bottom: 20px solid #674a4a;
          border-right: 2px solid transparent;
          height: 0;
          left: 15px;
          width: 11px;
          position: relative;
          z-index: 1;
        }
        #quill-winter-reindeer .presents {
          top: 3px;
          height: 45px;
          margin: 0 auto;
          position: relative;
          width: 110px;
        }
        #quill-winter-reindeer .presents::after {
          animation: qdeer-shadow .4s ease-out infinite alternate-reverse;
          background-color: #e7eff7;
          bottom: 0;
          border-radius: 7px;
          content: '';
          display: block;
          height: 7px;
          left: -22px;
          position: absolute;
          width: 170px;
        }
        html[data-doc-theme="dark"] #quill-winter-reindeer .presents::after,
        body[data-doc-theme="dark"] #quill-winter-reindeer .presents::after {
          background-color: rgba(148, 178, 210, 0.24);
        }
        #quill-winter-reindeer .present {
          border-radius: 4px;
          bottom: 3px;
          position: absolute;
          z-index: 1;
        }
        #quill-winter-reindeer .present::before,
        #quill-winter-reindeer .present::after {
          content: '';
          display: block;
          position: relative;
        }
        #quill-winter-reindeer .present::before {
          border-radius: 4px 4px 2px 2px;
          box-shadow: 0 2px 0 0 rgba(0, 0, 0, .04);
          right: 1px;
        }
        #quill-winter-reindeer .present-one {
          background-color: #fb5d5d;
          height: 45px;
          right: 32px;
          width: 45px;
          z-index: 2;
        }
        #quill-winter-reindeer .present-one::before {
          background-color: #fc7676;
          height: 12px;
          width: 47px;
        }
        #quill-winter-reindeer .present-two {
          background-color: #82dfe3;
          height: 30px;
          width: 30px;
        }
        #quill-winter-reindeer .present-two::before {
          background-color: #97e5e8;
          height: 10px;
          width: 32px;
        }
        #quill-winter-reindeer .present-two::after {
          background-color: #69b2cb;
          bottom: 10px;
          height: 100%;
          left: 7px;
          width: 5px;
        }
        #quill-winter-reindeer .present-two-right {
          right: 5px;
        }
        #quill-winter-reindeer .present-three {
          background-color: #ffb63c;
          height: 25px;
          left: 25px;
          margin: auto;
          width: 25px;
          z-index: 2;
        }
        #quill-winter-reindeer .present-three::before {
          background-color: #ffc056;
          height: 8px;
          width: 27px;
        }
        #quill-winter-reindeer .present-three::after {
          background-color: #fb5353;
          bottom: 8px;
          height: 100%;
          left: 13px;
          width: 5px;
        }
        @keyframes qdeer-tail {
          10% { transform: rotate(2deg); }
          20% { transform: rotate(-5deg); }
        }
        @keyframes qdeer-shadow {
          to { width: 185px; }
        }
        @keyframes qdeer-eyes {
          50% { transform: translate(3px, 2px); }
          60% { transform: translate(0, 0); }
          100% { transform: translate(0, 0); }
        }
        @keyframes qdeer-eaves {
          50% { transform: translateY(0); }
          60% { transform: translateY(-1px); }
          100% { transform: translateY(-1px); }
        }
        @keyframes qdeer-hoof-one {
          to { transform: translateX(2px) rotate(5deg); }
        }
        @keyframes qdeer-jump {
          to { transform: translateY(-2px) rotate(25deg); }
        }
        @keyframes qdeer-jump-two {
          to { transform: translateY(2px); }
        }
        @keyframes qdeer-rocking {
          to { transform: rotate(-1deg); }
        }
        @keyframes qdeer-ear-left {
          85% { transform: rotate(30deg); }
          100% { transform: rotate(-10deg); }
        }
        @keyframes qdeer-ear-right {
          85% { transform: rotate(160deg); }
          100% { transform: rotate(170deg); }
        }
        @keyframes qdeer-leg-right {
          to { transform: translateX(4px) rotate(2deg); }
        }
        @keyframes qdeer-leg-left {
          0% { transform: rotate(0deg) translateX(0px); }
          50% { transform: rotate(5deg) translateX(3px); }
        }
        /* Interactive states & cozy ambient glow */
        #quill-winter-reindeer .deer,
        #quill-winter-reindeer .nose,
        #quill-winter-reindeer .present {
          pointer-events: auto;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }
        #quill-winter-reindeer .nose::before {
          transition: box-shadow 0.25s ease, transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.22s ease;
        }
        html[data-doc-theme="dark"] #quill-winter-reindeer .nose::before,
        body[data-doc-theme="dark"] #quill-winter-reindeer .nose::before {
          animation: qdeer-nose-idle 3.6s ease-in-out infinite;
        }
        #quill-winter-reindeer .deer:hover .nose::before {
          box-shadow: 0 0 10px 3px rgba(251, 93, 93, 0.65), 0 0 22px 7px rgba(251, 93, 93, 0.28);
          filter: brightness(1.1);
        }
        #quill-winter-reindeer .nose:hover::before {
          transform: scale(1.16);
          box-shadow: 0 0 14px 5px rgba(251, 93, 93, 0.85), 0 0 28px 10px rgba(255, 110, 110, 0.4);
        }
        #quill-winter-reindeer .qdeer-stage.is-nose-bright .nose::before {
          animation: qdeer-nose-beacon 0.55s ease-in-out infinite alternate !important;
        }
        #quill-winter-reindeer .qdeer-stage.is-hop .deer {
          animation: qdeer-hop 0.54s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: center bottom;
        }
        #quill-winter-reindeer .qdeer-stage.is-hop .hoof-one {
          animation-duration: 0.14s !important;
        }
        #quill-winter-reindeer .qdeer-stage.is-party .rocking {
          animation-duration: 0.18s !important;
        }
        #quill-winter-reindeer .qdeer-stage.is-party .horns {
          animation-duration: 0.18s !important;
        }
        #quill-winter-reindeer .present {
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
          transform-origin: center bottom;
        }
        #quill-winter-reindeer .present:hover {
          transform: translateY(-2px) scale(1.04);
        }
        #quill-winter-reindeer .present.is-pop {
          animation: qdeer-present-pop 0.46s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        #quill-winter-reindeer .qdeer-sparkle {
          position: absolute;
          pointer-events: none;
          z-index: 10;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: qdeer-sparkle-fly 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        #quill-winter-reindeer .qdeer-sparkle.is-star {
          width: 8px;
          height: 8px;
          background: transparent !important;
          border-radius: 0;
          font-size: 11px;
          line-height: 1;
          text-align: center;
          animation: qdeer-sparkle-fly 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        #quill-winter-reindeer .qdeer-toast {
          position: absolute;
          top: -12px;
          left: 50%;
          transform: translate(-50%, 6px) scale(0.86);
          background: rgba(255, 255, 255, 0.94);
          color: #2b2420;
          border: 1px solid rgba(145, 101, 93, 0.25);
          border-radius: 999px;
          padding: 4px 10px;
          font-family: "Outfit", system-ui, -apple-system, sans-serif;
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.14);
          opacity: 0;
          pointer-events: none;
          z-index: 15;
          transition: opacity 0.22s ease, transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        html[data-doc-theme="dark"] #quill-winter-reindeer .qdeer-toast,
        body[data-doc-theme="dark"] #quill-winter-reindeer .qdeer-toast {
          background: rgba(34, 31, 29, 0.94);
          color: #f6efe9;
          border-color: rgba(255, 255, 255, 0.16);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42);
        }
        #quill-winter-reindeer .qdeer-toast.is-show {
          opacity: 1;
          transform: translate(-50%, -10px) scale(1);
        }
        @keyframes qdeer-nose-idle {
          0%, 100% { box-shadow: 0 0 6px 1px rgba(251, 93, 93, 0.35); }
          50% { box-shadow: 0 0 12px 4px rgba(251, 93, 93, 0.68), 0 0 22px 6px rgba(251, 93, 93, 0.24); }
        }
        @keyframes qdeer-nose-beacon {
          0% {
            box-shadow: 0 0 12px 4px rgba(251, 93, 93, 0.8), 0 0 24px 8px rgba(251, 93, 93, 0.42);
            filter: brightness(1.08);
          }
          100% {
            box-shadow: 0 0 18px 7px rgba(255, 110, 110, 0.95), 0 0 38px 14px rgba(251, 93, 93, 0.52);
            filter: brightness(1.22);
          }
        }
        @keyframes qdeer-hop {
          0% { transform: translateY(0) scale(1, 1); }
          22% { transform: translateY(2px) scale(1.05, 0.94); }
          48% { transform: translateY(-14px) scale(0.96, 1.06); }
          74% { transform: translateY(0) scale(1.03, 0.97); }
          100% { transform: translateY(0) scale(1, 1); }
        }
        @keyframes qdeer-present-pop {
          0% { transform: translateY(0) rotate(0deg) scale(1); }
          25% { transform: translateY(-8px) rotate(-6deg) scale(1.08); }
          55% { transform: translateY(-4px) rotate(5deg) scale(1.04); }
          80% { transform: translateY(0) rotate(-2deg) scale(1.01); }
          100% { transform: translateY(0) rotate(0deg) scale(1); }
        }
        @keyframes qdeer-sparkle-fly {
          0% { opacity: 1; transform: translate(0, 0) scale(0.7); }
          60% { opacity: 1; }
          100% { opacity: 0; transform: translate(var(--dx, 0px), var(--dy, -36px)) scale(1.15); }
        }
        @media (max-width: 1023px), print {
          #quill-winter-reindeer { display: none !important; }
        }
      `;
      document.head.appendChild(reindeerStyleEl);
    }

    if (!reindeerEl) {
      reindeerEl = document.createElement("div");
      reindeerEl.id = "quill-winter-reindeer";
      reindeerEl.setAttribute("aria-hidden", "true");
      reindeerEl.innerHTML = `
        <div class="qdeer-stage">
          <div class="deer">
            <div class="rocking">
              <div class="head">
                <div class="horns">
                  <div class="horn horn-left">
                    <div class="line line-one"></div>
                    <div class="line"></div>
                    <div class="line line-three"></div>
                  </div>
                  <div class="horn horn-right">
                    <div class="line line-one"></div>
                    <div class="line"></div>
                    <div class="line line-three"></div>
                  </div>
                </div>
                <div class="ears">
                  <div class="ear ear-left"></div>
                  <div class="ear ear-right"></div>
                </div>
                <div class="eyes">
                  <div class="eye eye-left"></div>
                  <div class="eye eye-right"></div>
                </div>
                <div class="nose"></div>
              </div>
              <div class="body">
                <div class="shadow"></div>
                <div class="hooves">
                  <div class="hoof-one">
                    <div class="line"></div>
                    <div class="anim-part">
                      <div class="circle">
                        <div class="circle">
                          <div class="circle">
                            <div class="circle">
                              <div class="circle circle-last"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="hoof-two">
                    <div class="line-one"></div>
                    <div class="line-two"></div>
                  </div>
                </div>
              </div>
              <div class="tail">
                <div class="circle">
                  <div class="circle">
                    <div class="circle">
                      <div class="circle">
                        <div class="circle"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="legs">
              <div class="leg-left">
                <div class="anim-part">
                  <div class="line"></div>
                </div>
              </div>
              <div class="leg-right">
                <div class="anim-part">
                  <div class="circle">
                    <div class="circle">
                      <div class="circle">
                        <div class="circle">
                          <div class="circle">
                            <div class="circle">
                              <div class="circle">
                                <div class="circle">
                                  <div class="circle circle-last"></div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="presents">
            <div class="present present-one"></div>
            <div class="present present-two"></div>
            <div class="present present-two present-two-right"></div>
            <div class="present present-three"></div>
          </div>
        </div>
      `;
      document.body.appendChild(reindeerEl);

      // Fun & cozy click interactions
      const stage = reindeerEl.querySelector(".qdeer-stage");
      const deerHit = reindeerEl.querySelector(".deer");
      const noseHit = reindeerEl.querySelector(".nose");
      const presents = reindeerEl.querySelectorAll(".present");
      const toastEl = document.createElement("div");
      toastEl.className = "qdeer-toast";
      stage.appendChild(toastEl);

      const phrases = [
        "*boop* ✨",
        "Snack break!",
        "Merry studying!",
        "Jingle bells ♪",
        "Rudolph approves",
        "Stay cozy!"
      ];
      let phraseIdx = 0;
      let toastTimer = null;
      let beaconTimer = null;
      let partyTimer = null;
      let comboCount = 0;
      let lastClickAt = 0;

      function showDeerToast(text) {
        if (!toastEl) return;
        toastEl.textContent = text;
        toastEl.classList.remove("is-show");
        void toastEl.offsetWidth;
        toastEl.classList.add("is-show");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 1900);
      }

      function burstSnowAt(clientX, clientY, count) {
        for (let i = 0; i < count; i++) {
          const f = createFlake(false);
          f.x = clientX + (Math.random() - 0.5) * 42;
          f.y = clientY + (Math.random() - 0.5) * 24;
          f.windVx = (Math.random() - 0.5) * 2.4;
          f.windVy = -1.0 - Math.random() * 1.4;
          flakes.push(f);
          if (flakes.length > 64) flakes.shift();
        }
      }

      function spawnSparkles(localX, localY, colors, count, useStars) {
        for (let i = 0; i < count; i++) {
          const sp = document.createElement("span");
          const isStar = useStars && i % 2 === 0;
          sp.className = isStar ? "qdeer-sparkle is-star" : "qdeer-sparkle";
          const color = colors[i % colors.length];
          if (isStar) {
            sp.textContent = i % 4 === 0 ? "✦" : "❄";
            sp.style.color = color;
          } else {
            sp.style.backgroundColor = color;
          }
          const angle = -Math.PI * (0.15 + Math.random() * 0.7);
          const dist = 24 + Math.random() * 34;
          sp.style.left = localX + "px";
          sp.style.top = localY + "px";
          sp.style.setProperty("--dx", Math.round(Math.cos(angle) * dist) + "px");
          sp.style.setProperty("--dy", Math.round(Math.sin(angle) * dist) + "px");
          stage.appendChild(sp);
          setTimeout(() => { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 950);
        }
      }

      function lightNoseBeacon(ms) {
        stage.classList.add("is-nose-bright");
        if (beaconTimer) clearTimeout(beaconTimer);
        beaconTimer = setTimeout(() => stage.classList.remove("is-nose-bright"), ms);
      }

      function triggerDeerCheer(isBoop) {
        const now = Date.now();
        comboCount = (now - lastClickAt < 750) ? comboCount + 1 : 1;
        lastClickAt = now;

        stage.classList.remove("is-hop");
        void stage.offsetWidth;
        stage.classList.add("is-hop");
        setTimeout(() => stage.classList.remove("is-hop"), 560);

        const rect = reindeerEl.getBoundingClientRect();
        const isParty = comboCount >= 3;
        lightNoseBeacon(isBoop ? 3400 : isParty ? 3800 : 2200);

        if (isParty) {
          comboCount = 0;
          stage.classList.add("is-party");
          if (partyTimer) clearTimeout(partyTimer);
          partyTimer = setTimeout(() => stage.classList.remove("is-party"), 2200);
          burstSnowAt(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, 10);
          spawnSparkles(118, 92, ["#ffb63c", "#fb5d5d", "#82dfe3", "#ffffff"], 10, true);
          showDeerToast("Ho ho ho! 🎄");
        } else if (isBoop) {
          burstSnowAt(rect.left + rect.width * 0.58, rect.top + rect.height * 0.38, 6);
          spawnSparkles(132, 86, ["#fb5d5d", "#ffd1d1", "#ffffff"], 6, true);
          showDeerToast("*boop* ✨");
        } else {
          burstSnowAt(rect.left + rect.width * 0.5, rect.top + rect.height * 0.42, 6);
          spawnSparkles(130, 128, ["#ffb63c", "#ffe29a", "#ffffff"], 6, false);
          showDeerToast(phrases[phraseIdx % phrases.length]);
          phraseIdx++;
        }
      }

      if (noseHit) {
        noseHit.addEventListener("click", (e) => {
          e.stopPropagation();
          triggerDeerCheer(true);
        });
      }
      if (deerHit) {
        deerHit.addEventListener("click", () => triggerDeerCheer(false));
      }
      presents.forEach((p) => {
        p.addEventListener("click", (e) => {
          e.stopPropagation();
          p.classList.remove("is-pop");
          void p.offsetWidth;
          p.classList.add("is-pop");
          setTimeout(() => p.classList.remove("is-pop"), 480);
          const pr = p.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          const scaleX = sr.width ? (stage.offsetWidth / sr.width) : 1;
          const localX = (pr.left + pr.width * 0.5 - sr.left) * scaleX;
          const localY = (pr.top - sr.top) * scaleX;
          spawnSparkles(localX, localY, ["#fb5d5d", "#82dfe3", "#ffb63c", "#ffffff"], 7, true);
          burstSnowAt(pr.left + pr.width * 0.5, pr.top, 4);
        });
      });

      if (typeof MutationObserver === "function") {
        const subjObs = new MutationObserver(() => updateReindeerVisibility());
        subjObs.observe(viewSubjects, { attributes: true, attributeFilter: ["class"] });
        const viewHomeworks = document.getElementById("view-homeworks");
        if (viewHomeworks) {
          const hwObs = new MutationObserver(() => updateReindeerVisibility());
          hwObs.observe(viewHomeworks, { attributes: true, attributeFilter: ["class"] });
        }
        const mainEl = document.querySelector(".main");
        if (mainEl) {
          const mainObs = new MutationObserver(() => updateReindeerVisibility());
          mainObs.observe(mainEl, { attributes: true, attributeFilter: ["data-current-page"] });
        }
      }
    }

    updateReindeerVisibility();
  }

  function isMobileEditor() {
    return Boolean(document.body && document.body.classList.contains("editor-page") && window.innerWidth <= 768);
  }

  function resize() {
    if (!canvas) return;
    dpr = 1; // 1x backing store cuts pixel fill cost by up to 4x on HiDPI screens
    width = window.innerWidth;
    height = window.innerHeight;
    if (isMobileEditor()) {
      canvas.style.display = "none";
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (isEnabled) canvas.style.display = "block";
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    if (ctx) ctx.setTransform(1, 0, 0, 1, 0, 0);

    const targetCount = width < 640 ? 26 : 48;
    if (flakes.length < targetCount) {
      while (flakes.length < targetCount) flakes.push(createFlake(true));
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
    lastSurfaceScan = 0;
    updateSnowmanVisibility();
    updateReindeerVisibility();
    updateHolidayDecorVisibility();
    updateCatVisibility();
  }

  function tick(now) {
    if (!isEnabled || document.hidden || !ctx || isMobileEditor()) {
      rafId = null;
      return;
    }

    const ts = now || performance.now();
    const delta = lastFrameTime ? ts - lastFrameTime : FRAME_INTERVAL_MS;
    if (delta < FRAME_INTERVAL_MS - 1) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    lastFrameTime = ts;
    // Normalize step relative to 60fps so speed is identical at 30fps on any refresh rate
    const stepScale = Math.min(delta / 16.667, 2.5);

    time += 0.008 * stepScale;
    const globalWind = Math.sin(time * 0.45) * 0.16 + Math.sin(time * 0.17) * 0.08;
    const dark = isDarkTheme();
    const spriteSet = dark ? sprites.dark : sprites.light;
    const pointerActive = (ts - lastPointerMove) < 1500;

    scanSurfaces(ts);
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.phase += f.swayFreq * stepScale;
      f.twinklePhase += 0.018 * stepScale;

      if (pointerActive) {
        const dx = f.x - pointerX;
        const dy = f.y - pointerY;
        const distSq = dx * dx + dy * dy;
        const radius = 155;
        if (distSq < radius * radius && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const t = 1 - dist / radius;
          const falloff = t * t; // Smooth aerodynamic falloff
          const nx = dx / dist;
          const ny = dy / dist;
          const depthFactor = 0.65 + f.tier * 0.35; // Foreground flakes react more strongly
          const speed = Math.hypot(pointerVx, pointerVy);

          // 1. Directional airflow wake (flakes glide along with cursor sweep)
          const wake = falloff * depthFactor;
          f.windVx += pointerVx * 0.055 * wake;
          f.windVy += pointerVy * 0.045 * wake;

          // 2. Gentle parting bow-wave + subtle swirl curl around the cursor
          const part = falloff * (0.09 + Math.min(speed, 16) * 0.018) * depthFactor;
          const curlSign = (f.phase % (Math.PI * 2)) > Math.PI ? 1 : -1;
          f.windVx += (nx * part) + (-ny * curlSign * falloff * Math.min(speed, 14) * 0.009);
          f.windVy += (ny * part * 0.72) + (nx * curlSign * falloff * Math.min(speed, 14) * 0.007);
        }
      }
      if (f.windVx !== 0 || f.windVy !== 0) {
        const drag = Math.pow(0.955, stepScale); // Soft gliding decay
        f.windVx *= drag;
        f.windVy *= drag;
        if (f.windVx > 6.5) f.windVx = 6.5;
        if (f.windVx < -6.5) f.windVx = -6.5;
        if (f.windVy > 5.0) f.windVy = 5.0;
        if (f.windVy < -5.0) f.windVy = -5.0;
        if (Math.abs(f.windVx) < 0.005) f.windVx = 0;
        if (Math.abs(f.windVy) < 0.005) f.windVy = 0;
      }

      f.x += (f.vx + globalWind + Math.sin(f.phase) * f.swayAmp + f.windVx) * stepScale;
      f.y += (f.vy + f.windVy) * stepScale;

      // Check gentle landing on tracked card top edges
      let landed = false;
      for (let s = 0; s < cachedSurfaces.length; s++) {
        const surf = cachedSurfaces[s];
        if (f.x >= surf.left && f.x <= surf.right && f.y >= surf.top - 5 && f.y <= surf.top + 2) {
          const state = getOrCreateDrift(surf.el, surf.width);
          depositSnow(state, (f.x - surf.left) / surf.width);
          flakes[i] = createFlake(false);
          landed = true;
          break;
        }
      }
      if (landed) continue;

      if (f.y > height + 14) {
        flakes[i] = createFlake(false);
        continue;
      }
      if (f.x < -14) f.x = width + 12;
      if (f.x > width + 14) f.x = -12;

      const sp = spriteSet[f.tier];
      const twinkle = 0.84 + 0.16 * Math.sin(f.twinklePhase);
      ctx.globalAlpha = f.alpha * twinkle;
      const drawSize = sp.half * 2 * f.scale;
      ctx.drawImage(sp.canvas, f.x - drawSize * 0.5, f.y - drawSize * 0.5, drawSize, drawSize);
    }
    pointerVx *= 0.82;
    pointerVy *= 0.82;
    ctx.globalAlpha = 1;
    redrawDirtyDrifts(dark);

    rafId = window.requestAnimationFrame(tick);
  }

  function startSnow() {
    if (!canvas) {
      buildSprites();
      canvas = document.createElement("canvas");
      canvas.id = "quill-winter-snow-canvas";
      canvas.setAttribute("aria-hidden", "true");
      const isEditorPage = document.body && document.body.classList.contains("editor-page");
      canvas.style.cssText =
        `position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:${isEditorPage ? 1 : 15};`;
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      resize();
    }
    canvas.style.display = "block";
    document.documentElement.classList.add("winter-snow-active");
    mountHolidayDecor();
    mountEditorSnowman();
    mountSubjectsReindeer();
    mountInteractiveCat();
    if (!rafId && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function stopSnow() {
    document.documentElement.classList.remove("winter-snow-active");
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (canvas) {
      canvas.style.display = "none";
      if (ctx) ctx.clearRect(0, 0, width, height);
    }
    updateSnowmanVisibility();
    updateReindeerVisibility();
    updateHolidayDecorVisibility();
    updateCatVisibility();
    stopPurr(true);
  }

  function toggleSnow() {
    isEnabled = !isEnabled;
    try {
      localStorage.setItem(STORAGE_KEY, isEnabled ? "1" : "0");
    } catch (e) {}
    if (isEnabled) startSnow();
    else stopSnow();
    return isEnabled;
  }

  window.QuillKitten = {
    status: () => Object.assign({}, loadKitten()),
    hungry: () => { if (!isKittenDev()) return null; const s = loadKitten(); s.fullness = 10; saveKitten(s, true); renderKittenHud(); return s; },
    full: () => { if (!isKittenDev()) return null; const s = loadKitten(); s.fullness = 100; saveKitten(s, true); renderKittenHud(); return s; },
    slim: () => { if (!isKittenDev()) return null; const s = loadKitten(); s.chonk = 0; saveKitten(s, true); renderKittenHud(); return s; },
    reset: () => {
      if (!isKittenDev()) return;
      try { localStorage.removeItem(kittenKey()); } catch (e) {}
      const fresh = defaultKittenState();
      kittenCache = fresh;
      const ref = getKittenDocRef();
      if (ref) ref.set(toFirestorePayload(fresh)).catch(() => {});
      renderKittenHud();
    }
  };

  window.QuillWinter = {
    toggle: toggleSnow,
    enable: () => { isEnabled = true; try { localStorage.setItem(STORAGE_KEY, "1"); } catch (e) {} startSnow(); },
    disable: () => { isEnabled = false; try { localStorage.setItem(STORAGE_KEY, "0"); } catch (e) {} stopSnow(); }
  };

  // Background Ambient Music (Looping + Navbar Mute Button)
  const BGM_SRC = "assets/winter-bgm.mp3";
  const BGM_MUTE_KEY = "quill_bgm_muted";
  const SOUND_MODE_KEY = "quill_sound_mode";
  const BGM_TIME_KEY = "quill_bgm_time";
  const BGM_HINT_KEY = "quill_bgm_hint_shown";
  const BGM_VOLUME = 0.22;
  let bgmAudio = null;
  let bgmBtn = null;
  let bgmHintEl = null;
  let bgmHintTimer = null;
  let bgmStyleEl = null;
  let bgmMuted = false;
  let purrMuted = false;
  let soundMode = "all"; // "all" | "sfx" | "mute"
  let bgmLastSave = 0;

  // Cat Purring Sound (looping 60s clip, plays while petting Mochi)
  const PURR_SRC = "assets/cat-purr.mp3";
  const PURR_VOLUME = 0.95;
  let purrAudio = null;
  let purrFadeTimer = null;

  function ensurePurrAudio() {
    if (!purrAudio) {
      purrAudio = new Audio(PURR_SRC);
      purrAudio.loop = true;
      purrAudio.preload = "none";
      purrAudio.volume = 0;
    }
    return purrAudio;
  }

  function startPurr() {
    if (purrMuted || !isEnabled) return;
    const audio = ensurePurrAudio();
    if (purrFadeTimer) {
      clearInterval(purrFadeTimer);
      purrFadeTimer = null;
    }
    if (audio.paused) {
      const p = audio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }
    purrFadeTimer = setInterval(() => {
      if (!purrAudio || purrMuted || !isEnabled) {
        clearInterval(purrFadeTimer);
        purrFadeTimer = null;
        return;
      }
      const next = Math.min(PURR_VOLUME, purrAudio.volume + 0.12);
      purrAudio.volume = next;
      if (next >= PURR_VOLUME) {
        clearInterval(purrFadeTimer);
        purrFadeTimer = null;
      }
    }, 35);
  }

  function stopPurr(immediate) {
    if (!purrAudio) return;
    if (purrFadeTimer) {
      clearInterval(purrFadeTimer);
      purrFadeTimer = null;
    }
    if (immediate) {
      purrAudio.volume = 0;
      purrAudio.pause();
      return;
    }
    purrFadeTimer = setInterval(() => {
      if (!purrAudio) {
        clearInterval(purrFadeTimer);
        purrFadeTimer = null;
        return;
      }
      const next = Math.max(0, purrAudio.volume - 0.1);
      purrAudio.volume = next;
      if (next <= 0) {
        purrAudio.pause();
        clearInterval(purrFadeTimer);
        purrFadeTimer = null;
      }
    }, 35);
  }

  function dismissBgmHint() {
    if (bgmHintTimer) {
      clearTimeout(bgmHintTimer);
      bgmHintTimer = null;
    }
    if (bgmHintEl) {
      bgmHintEl.classList.remove("is-visible");
      const el = bgmHintEl;
      bgmHintEl = null;
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }
  }

  function showBgmHintOnce() {
    try {
      if (localStorage.getItem(BGM_HINT_KEY) === "1") return;
    } catch (e) {}
    const anchor = document.getElementById("btn-global-prefs-toggle") || bgmBtn;
    if (!anchor || anchor.offsetParent === null) return;

    try {
      localStorage.setItem(BGM_HINT_KEY, "1");
    } catch (e) {}

    dismissBgmHint();
    const r = anchor.getBoundingClientRect();
    const hint = document.createElement("div");
    hint.className = "quill-bgm-hint";
    hint.setAttribute("role", "status");
    hint.textContent = "Mute sound from here";
    const rightOffset = Math.max(10, Math.round(window.innerWidth - r.right - 4));
    const arrowRight = Math.max(10, Math.round(r.width / 2 - 1));
    hint.style.top = Math.round(r.bottom + 10) + "px";
    hint.style.right = rightOffset + "px";
    hint.style.setProperty("--hint-arrow-right", arrowRight + "px");
    hint.addEventListener("click", dismissBgmHint);
    document.body.appendChild(hint);
    bgmHintEl = hint;

    requestAnimationFrame(() => {
      if (bgmHintEl) bgmHintEl.classList.add("is-visible");
    });
    bgmHintTimer = setTimeout(dismissBgmHint, 5500);
  }

  try {
    const savedMode = localStorage.getItem(SOUND_MODE_KEY);
    if (savedMode === "all" || savedMode === "sfx" || savedMode === "mute") {
      soundMode = savedMode;
    } else if (localStorage.getItem(BGM_MUTE_KEY) === "1") {
      soundMode = "mute";
    }
    bgmMuted = (soundMode === "sfx" || soundMode === "mute");
    purrMuted = (soundMode === "mute");
  } catch (e) {}

  function setSoundMode(mode) {
    const next = (mode === "sfx" || mode === "mute") ? mode : "all";
    soundMode = next;
    bgmMuted = (next === "sfx" || next === "mute");
    purrMuted = (next === "mute");
    try {
      localStorage.setItem(SOUND_MODE_KEY, next);
      localStorage.setItem(BGM_MUTE_KEY, bgmMuted ? "1" : "0");
    } catch (e) {}
    if (bgmMuted && bgmAudio) {
      bgmAudio.pause();
      saveBgmTime();
    } else if (!bgmMuted) {
      tryPlayBgm();
    }
    if (purrMuted) stopPurr(true);
    updateBgmButton();
  }

  function saveBgmTime() {
    if (!bgmAudio || !Number.isFinite(bgmAudio.currentTime)) return;
    try {
      localStorage.setItem(BGM_TIME_KEY, String(bgmAudio.currentTime));
    } catch (e) {}
  }

  function updateBgmButton() {
    if (!bgmBtn) return;
    const isPlaying = bgmAudio && !bgmAudio.paused && !bgmMuted;
    const icon = bgmBtn.querySelector("i");
    if (icon) {
      icon.className = bgmMuted ? "fi fi-rr-volume-mute" : (isPlaying ? "fi fi-rr-volume" : "fi fi-rr-volume-down");
    }
    bgmBtn.classList.toggle("is-muted", bgmMuted);
    bgmBtn.classList.toggle("is-playing", Boolean(isPlaying));
    const label = bgmMuted ? "Unmute background music" : (isPlaying ? "Mute background music" : "Play background music");
    bgmBtn.setAttribute("aria-label", label);
    bgmBtn.setAttribute("title", label);
    bgmBtn.setAttribute("aria-pressed", bgmMuted ? "true" : "false");
  }

  function tryPlayBgm() {
    if (!bgmAudio || bgmMuted) {
      updateBgmButton();
      return;
    }
    const playPromise = bgmAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then(() => {
        updateBgmButton();
      }).catch(() => {
        updateBgmButton();
      });
    } else {
      updateBgmButton();
    }
  }

  function toggleBgm() {
    if (!bgmAudio) return;
    if (bgmMuted) {
      bgmMuted = false;
      try { localStorage.setItem(BGM_MUTE_KEY, "0"); } catch (e) {}
      tryPlayBgm();
    } else if (bgmAudio.paused) {
      // Browser blocked autoplay earlier — user clicked to start it
      tryPlayBgm();
    } else {
      bgmMuted = true;
      try { localStorage.setItem(BGM_MUTE_KEY, "1"); } catch (e) {}
      bgmAudio.pause();
      stopPurr(true);
      saveBgmTime();
      updateBgmButton();
    }
  }

  function mountBackgroundMusic() {
    if (bgmAudio) return;

    if (!bgmStyleEl) {
      bgmStyleEl = document.createElement("style");
      bgmStyleEl.id = "quill-bgm-style";
      bgmStyleEl.textContent = `
        #btn-global-bgm-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          line-height: 1;
          cursor: pointer;
          transition: color 0.18s ease, background-color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
        }
        #btn-global-bgm-toggle i {
          font-size: 14px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        #btn-global-bgm-toggle.is-muted {
          opacity: 0.72;
        }
        #btn-global-bgm-toggle.is-playing {
          color: #d96b43;
        }
        html[data-doc-theme="dark"] #btn-global-bgm-toggle.is-playing,
        body[data-doc-theme="dark"] #btn-global-bgm-toggle.is-playing {
          color: #f0926c;
        }
        /* Compact circular button inside editor top bar */
        .editor-bar-right #btn-global-bgm-toggle {
          width: 34px;
          height: 34px;
          padding: 0;
          border-radius: 999px;
          border: 1px solid rgba(28, 25, 23, 0.12);
          background: rgba(255, 255, 255, 0.72);
          color: #3f3a35;
        }
        body.editor-page[data-doc-theme="dark"] .editor-bar-right #btn-global-bgm-toggle {
          border-color: rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.06);
          color: #d6d0c7;
        }
        .editor-bar-right #btn-global-bgm-toggle:hover {
          background: rgba(28, 25, 23, 0.06);
        }
        body.editor-page[data-doc-theme="dark"] .editor-bar-right #btn-global-bgm-toggle:hover {
          background: rgba(255, 255, 255, 0.12);
        }
        @media print {
          #btn-global-bgm-toggle,
          .quill-prefs-wrap { display: none !important; }
        }
        /* Compact Settings dropdown combining Sound + Dark Mode on all screen sizes */
        .quill-prefs-wrap {
          display: inline-flex;
          position: relative;
          flex-shrink: 0;
        }
        .quill-has-prefs #btn-global-bgm-toggle,
        .quill-has-prefs #btn-global-theme-toggle {
          display: none !important;
        }
        #btn-global-prefs-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          line-height: 1;
          cursor: pointer;
        }
        #btn-global-prefs-toggle i {
          width: 16px;
          height: 16px;
          font-size: 15px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transform: translateY(0.5px);
        }
        #btn-global-prefs-toggle i::before {
          display: block;
          line-height: 1;
        }
        #btn-global-prefs-toggle {
          position: relative;
        }
        #btn-global-prefs-toggle::after {
          content: "";
          position: absolute;
          top: 2px;
          right: 2px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #ef4444;
          border: 1.5px solid #f7f4ea;
          opacity: 0;
          transform: scale(0.5);
          pointer-events: none;
          transition: opacity 0.2s ease, transform 0.2s ease;
        }
        #btn-global-prefs-toggle.has-mochi-alert::after {
          opacity: 1;
          transform: scale(1);
        }
        html[data-doc-theme="dark"] #btn-global-prefs-toggle::after,
        body[data-doc-theme="dark"] #btn-global-prefs-toggle::after {
          border-color: #171614;
        }
        .quill-mochi-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #ef4444;
          display: none;
          flex-shrink: 0;
        }
        .quill-mochi-dot.is-visible {
          display: inline-block;
        }
        .quill-theme-group {
          position: relative;
        }
        .quill-theme-submenu {
          display: none;
          flex-direction: column;
          gap: 2px;
          position: absolute;
          top: -6px;
          right: calc(100% + 8px);
          min-width: 152px;
          padding: 6px;
          border-radius: 14px;
          background: #f7f4ea;
          border: 1px solid rgba(28, 25, 23, 0.12);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.14);
          z-index: 120;
        }
        /* Invisible hover bridge so moving the cursor across the 8px gap keeps it open */
        .quill-theme-submenu::after {
          content: "";
          position: absolute;
          top: 0;
          right: -12px;
          width: 14px;
          height: 100%;
        }
        .quill-theme-group.is-sub-open .quill-theme-submenu {
          display: flex;
        }
        .quill-theme-opt {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 6px 10px;
          border: none;
          border-radius: 9px;
          background: transparent;
          color: #6e665b;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .quill-theme-opt:hover {
          background: rgba(28, 25, 23, 0.06);
          color: #1f1d1a;
        }
        .quill-theme-opt.is-active {
          color: #d96b43;
          font-weight: 600;
        }
        .quill-theme-opt-left {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .quill-theme-opt i {
          font-size: 13px;
        }
        .quill-theme-check {
          font-size: 11px;
          opacity: 0;
        }
        .quill-theme-opt.is-active .quill-theme-check {
          opacity: 1;
        }
        html[data-doc-theme="dark"] .quill-theme-submenu,
        body[data-doc-theme="dark"] .quill-theme-submenu {
          background: #22201d;
          border-color: rgba(255, 255, 255, 0.12);
          box-shadow: 0 16px 36px rgba(0, 0, 0, 0.48);
        }
        html[data-doc-theme="dark"] .quill-theme-opt,
        body[data-doc-theme="dark"] .quill-theme-opt {
          color: #b9b1a4;
        }
        html[data-doc-theme="dark"] .quill-theme-opt:hover,
        body[data-doc-theme="dark"] .quill-theme-opt:hover {
          background: rgba(255, 255, 255, 0.08);
          color: #f3efe6;
        }
        html[data-doc-theme="dark"] .quill-theme-opt.is-active,
        body[data-doc-theme="dark"] .quill-theme-opt.is-active {
          color: #e5835c;
        }
        @media (max-width: 640px) {
          .quill-theme-submenu {
            position: static;
            right: auto;
            top: auto;
            min-width: 0;
            width: 100%;
            margin-top: 4px;
            padding: 4px 6px 4px 10px;
            border-radius: 10px;
            box-shadow: none;
            background: rgba(28, 25, 23, 0.04);
            border: 1px solid rgba(28, 25, 23, 0.08);
          }
          .quill-theme-submenu::after {
            display: none;
          }
          html[data-doc-theme="dark"] .quill-theme-submenu,
          body[data-doc-theme="dark"] .quill-theme-submenu {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(255, 255, 255, 0.08);
            box-shadow: none;
          }
          .quill-theme-opt {
            padding: 8px 10px;
          }
        }
        .quill-prefs-menu {
          transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), width 0.28s cubic-bezier(0.22, 1, 0.36, 1), padding 0.24s ease;
        }
        .quill-prefs-menu.is-mochi-expanded {
          width: min(332px, calc(100vw - 24px));
          padding: 0;
          overflow: hidden;
        }
        @media (max-width: 640px) {
          .quill-prefs-menu.is-mochi-expanded {
            position: fixed;
            top: calc(58px + env(safe-area-inset-top, 0px));
            left: 12px;
            right: 12px;
            width: auto;
            max-width: none;
            max-height: calc(100dvh - 76px - env(safe-area-inset-top, 0px));
            overflow-y: auto;
          }
          .quill-prefs-menu.is-mochi-expanded .qk-modal-card {
            max-height: none;
          }
        }
        .quill-prefs-main {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .quill-prefs-menu.is-mochi-expanded .quill-prefs-main {
          display: none;
        }
        .quill-prefs-mochi-slot {
          display: none;
          animation: qkExpandIn 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .quill-prefs-menu.is-mochi-expanded .quill-prefs-mochi-slot {
          display: block;
        }
        @keyframes qkExpandIn {
          from { opacity: 0; transform: translateY(6px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .quill-prefs-mochi-slot .qk-modal-card {
          width: 100%;
          max-width: none;
          max-height: calc(100vh - 96px);
          overflow-y: auto;
          padding: 16px 18px 14px;
          border: none;
          box-shadow: none;
          background: transparent;
          animation: none;
          border-radius: 16px;
        }
        .qk-back-btn {
          width: 28px;
          height: 28px;
          margin-left: -4px;
          border-radius: 50%;
          border: none;
          background: transparent;
          color: #7c7366;
          display: none;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .qk-back-btn:hover { background: rgba(28, 25, 23, 0.06); color: #1f1d1a; }
        .quill-prefs-mochi-slot .qk-back-btn { display: inline-flex; }
        .quill-prefs-mochi-slot .qk-modal-close { display: none; }
        html[data-doc-theme="dark"] .qk-back-btn:hover,
        body[data-doc-theme="dark"] .qk-back-btn:hover { background: rgba(255, 255, 255, 0.08); color: #f3efe6; }
        .quill-prefs-menu.is-mochi-expanded .qk-rings {
          gap: 16px;
          margin: 4px 0 14px;
        }
        .quill-prefs-menu.is-mochi-expanded .qk-ring,
        .quill-prefs-menu.is-mochi-expanded .qk-ring svg {
          width: 56px;
          height: 56px;
        }
        .quill-prefs-menu.is-mochi-expanded .qk-ring-item {
          min-width: 60px;
        }
        .quill-prefs-menu {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          min-width: 196px;
          padding: 6px;
          border-radius: 14px;
          background: #fdfcf8;
          border: 1px solid #e2dcd0;
          box-shadow: 0 14px 34px rgba(24, 20, 14, 0.16), 0 2px 8px rgba(24, 20, 14, 0.06);
          display: flex;
          flex-direction: column;
          gap: 2px;
          z-index: 1200;
          opacity: 0;
          transform: translateY(-6px) scale(0.96);
          transform-origin: top right;
          pointer-events: none;
          transition: opacity 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .quill-prefs-wrap.is-open .quill-prefs-menu {
          opacity: 1;
          transform: translateY(0) scale(1);
          pointer-events: auto;
        }
        .quill-prefs-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          min-height: 36px;
          padding: 8px 12px;
          border: none;
          border-radius: 10px;
          background: transparent;
          color: #1f1d1a;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 13px;
          font-weight: 600;
          line-height: 1;
          cursor: pointer;
          transition: background-color 0.14s ease;
        }
        .quill-prefs-item:hover {
          background: rgba(28, 25, 23, 0.06);
        }
        .quill-prefs-item-left {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          line-height: 1;
        }
        .quill-prefs-item-left i {
          width: 16px;
          height: 16px;
          font-size: 15px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .quill-prefs-item-left i::before {
          display: block;
          line-height: 1;
        }
        .quill-prefs-item-left span {
          display: inline-flex;
          align-items: center;
          line-height: 1;
        }
        .quill-prefs-state {
          display: inline-flex;
          align-items: center;
          font-size: 12px;
          font-weight: 600;
          line-height: 1;
          color: #7c7366;
        }
        .quill-prefs-state.is-on {
          color: #d96b43;
        }
        html[data-doc-theme="dark"] .quill-prefs-menu,
        body[data-doc-theme="dark"] .quill-prefs-menu {
          background: #22201d;
          border-color: #36322b;
          box-shadow: 0 16px 38px rgba(0, 0, 0, 0.5);
        }
        html[data-doc-theme="dark"] .quill-prefs-item,
        body[data-doc-theme="dark"] .quill-prefs-item {
          color: #f0ece3;
        }
        html[data-doc-theme="dark"] .quill-prefs-item:hover,
        body[data-doc-theme="dark"] .quill-prefs-item:hover {
          background: rgba(255, 255, 255, 0.06);
        }
        html[data-doc-theme="dark"] .quill-prefs-state,
        body[data-doc-theme="dark"] .quill-prefs-state {
          color: #9e9689;
        }
        html[data-doc-theme="dark"] .quill-prefs-state.is-on,
        body[data-doc-theme="dark"] .quill-prefs-state.is-on {
          color: #f0926c;
        }
        /* First-time subtle tooltip pointing to Sound / Settings button */
        .quill-bgm-hint {
          position: fixed;
          z-index: 1250;
          padding: 7px 11px;
          border-radius: 10px;
          background: #1f1d1a;
          color: #f7f4ea;
          font-family: "Inter", system-ui, sans-serif;
          font-size: 12px;
          font-weight: 500;
          line-height: 1.25;
          white-space: nowrap;
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.24);
          cursor: pointer;
          opacity: 0;
          transform: translateY(-4px);
          transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: auto;
        }
        .quill-bgm-hint.is-visible {
          opacity: 1;
          transform: translateY(0);
        }
        .quill-bgm-hint::before {
          content: "";
          position: absolute;
          top: -5px;
          right: var(--hint-arrow-right, 14px);
          width: 10px;
          height: 10px;
          background: inherit;
          transform: rotate(45deg);
          border-radius: 2px;
        }
        html[data-doc-theme="dark"] .quill-bgm-hint,
        body[data-doc-theme="dark"] .quill-bgm-hint {
          background: #f5f1e8;
          color: #1c1a17;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.48);
        }
        @media print {
          .quill-bgm-hint { display: none !important; }
        }
      `;
      document.head.appendChild(bgmStyleEl);
    }

    bgmAudio = document.createElement("audio");
    bgmAudio.id = "quill-winter-bgm";
    bgmAudio.src = BGM_SRC;
    bgmAudio.loop = true;
    bgmAudio.preload = "none";
    bgmAudio.volume = BGM_VOLUME;

    try {
      const savedTime = parseFloat(localStorage.getItem(BGM_TIME_KEY) || "0");
      if (Number.isFinite(savedTime) && savedTime > 0) {
        const applyTime = () => {
          if (bgmAudio.duration && savedTime < bgmAudio.duration) {
            bgmAudio.currentTime = savedTime;
          }
        };
        if (bgmAudio.readyState >= 1) applyTime();
        else bgmAudio.addEventListener("loadedmetadata", applyTime, { once: true });
      }
    } catch (e) {}

    bgmAudio.addEventListener("timeupdate", () => {
      const now = Date.now();
      if (now - bgmLastSave > 1500) {
        bgmLastSave = now;
        saveBgmTime();
      }
    });
    bgmAudio.addEventListener("play", () => {
      updateBgmButton();
      showBgmHintOnce();
    });
    bgmAudio.addEventListener("pause", updateBgmButton);
    window.addEventListener("pagehide", saveBgmTime);
    window.addEventListener("beforeunload", saveBgmTime);

    // Insert small speaker button into the navbar (matches theme toggle)
    bgmBtn = document.createElement("button");
    bgmBtn.type = "button";
    bgmBtn.id = "btn-global-bgm-toggle";
    bgmBtn.innerHTML = `<i class="fi fi-rr-volume"></i>`;
    bgmBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleBgm();
    });

    const themeBtn = document.getElementById("btn-global-theme-toggle");
    const editorRight = document.querySelector(".editor-bar-right");
    if (themeBtn && themeBtn.parentNode) {
      bgmBtn.className = "topbar-theme-btn";
      themeBtn.parentNode.insertBefore(bgmBtn, themeBtn);

      // Build compact Settings button combining Sound + Dark Mode on <= 540px
      const prefsWrap = document.createElement("div");
      prefsWrap.className = "quill-prefs-wrap";
      prefsWrap.innerHTML = `
        <button type="button" class="topbar-theme-btn" id="btn-global-prefs-toggle" aria-label="Display & sound settings" title="Settings" aria-expanded="false">
          <i class="fi fi-rr-settings"></i>
        </button>
        <div class="quill-prefs-menu" role="menu" aria-label="Settings">
          <div class="quill-prefs-main">
          <div class="quill-theme-group" id="quill-sound-group">
            <button type="button" class="quill-prefs-item" id="btn-prefs-sound" role="menuitem" aria-haspopup="true" aria-expanded="false">
              <span class="quill-prefs-item-left"><i class="fi fi-rr-volume" id="prefs-sound-icon"></i><span>Sound</span></span>
              <span class="quill-prefs-state" id="prefs-sound-state">All</span>
            </button>
            <div class="quill-theme-submenu" role="menu" aria-label="Sound mode">
              <button type="button" class="quill-theme-opt" data-sound-pref="all" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-volume"></i><span>All sounds</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
              <button type="button" class="quill-theme-opt" data-sound-pref="sfx" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-volume-down"></i><span>Mute music</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
              <button type="button" class="quill-theme-opt" data-sound-pref="mute" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-volume-mute"></i><span>Mute all</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
            </div>
          </div>
          <div class="quill-theme-group" id="quill-theme-group">
            <button type="button" class="quill-prefs-item" id="btn-prefs-theme" role="menuitem" aria-haspopup="true" aria-expanded="false">
              <span class="quill-prefs-item-left"><i class="fi fi-rr-moon" id="prefs-theme-icon"></i><span>Dark Mode</span></span>
              <span class="quill-prefs-state" id="prefs-theme-state">Auto</span>
            </button>
            <div class="quill-theme-submenu" role="menu" aria-label="Theme mode">
              <button type="button" class="quill-theme-opt" data-theme-pref="light" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-sun"></i><span>Light</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
              <button type="button" class="quill-theme-opt" data-theme-pref="dark" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-moon"></i><span>Dark</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
              <button type="button" class="quill-theme-opt" data-theme-pref="auto" role="menuitemradio">
                <span class="quill-theme-opt-left"><i class="fi fi-rr-laptop-mobile"></i><span>Auto (device)</span></span>
                <span class="quill-theme-check">✓</span>
              </button>
            </div>
          </div>
          <button type="button" class="quill-prefs-item" id="btn-prefs-mochi" role="menuitem">
            <span class="quill-prefs-item-left"><i class="fi fi-rr-paw"></i><span>${KITTEN_NAME}</span><span class="quill-mochi-dot" id="prefs-mochi-dot" aria-hidden="true"></span></span>
            <span class="quill-prefs-state" id="prefs-mochi-state">Lv 1</span>
          </button>
          </div>
          <div class="quill-prefs-mochi-slot" id="quill-prefs-mochi-slot"></div>
        </div>
      `;
      themeBtn.parentNode.classList.add("quill-has-prefs");
      themeBtn.parentNode.insertBefore(prefsWrap, themeBtn.nextSibling);

      const prefsBtn = prefsWrap.querySelector("#btn-global-prefs-toggle");
      const prefsSoundBtn = prefsWrap.querySelector("#btn-prefs-sound");
      const prefsThemeBtn = prefsWrap.querySelector("#btn-prefs-theme");
      const prefsSoundIcon = prefsWrap.querySelector("#prefs-sound-icon");
      const prefsSoundState = prefsWrap.querySelector("#prefs-sound-state");
      const prefsThemeIcon = prefsWrap.querySelector("#prefs-theme-icon");
      const prefsThemeState = prefsWrap.querySelector("#prefs-theme-state");

      const THEME_PREF_KEY = "quill_doc_reading_theme";
      const soundGroup = prefsWrap.querySelector("#quill-sound-group");
      const soundOpts = prefsWrap.querySelectorAll("[data-sound-pref]");
      const themeGroup = prefsWrap.querySelector("#quill-theme-group");
      const themeOpts = prefsWrap.querySelectorAll("[data-theme-pref]");
      const themeMql = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
      const getThemePref = () => {
        try {
          const v = localStorage.getItem(THEME_PREF_KEY);
          if (v === "light" || v === "dark" || v === "auto") return v;
        } catch (e) {}
        return "auto";
      };
      const applyThemePref = (pref) => {
        const mode = (pref === "light" || pref === "dark") ? pref : "auto";
        try { localStorage.setItem(THEME_PREF_KEY, mode); } catch (e) {}
        const resolved = mode === "auto"
          ? (themeMql && themeMql.matches ? "dark" : "light")
          : mode;
        document.documentElement.setAttribute("data-doc-theme", resolved);
        if (document.body) document.body.setAttribute("data-doc-theme", resolved);
        if (themeBtn) {
          const tIcon = themeBtn.querySelector("i");
          if (tIcon) tIcon.className = resolved === "dark" ? "fi fi-rr-sun" : "fi fi-rr-moon";
        }
        syncPrefsState();
      };
      if (themeMql) {
        const onSysTheme = () => {
          if (getThemePref() === "auto") applyThemePref("auto");
        };
        if (typeof themeMql.addEventListener === "function") themeMql.addEventListener("change", onSysTheme);
        else if (typeof themeMql.addListener === "function") themeMql.addListener(onSysTheme);
      }

      const syncPrefsState = () => {
        const pref = getThemePref();
        const dark = isDarkTheme();
        if (prefsSoundIcon) {
          prefsSoundIcon.className = soundMode === "mute"
            ? "fi fi-rr-volume-mute"
            : (soundMode === "sfx" ? "fi fi-rr-volume-down" : "fi fi-rr-volume");
        }
        if (prefsSoundState) {
          prefsSoundState.textContent = soundMode === "mute" ? "Muted" : (soundMode === "sfx" ? "No music" : "All");
          prefsSoundState.classList.toggle("is-on", soundMode !== "mute");
        }
        soundOpts.forEach((opt) => {
          const active = opt.getAttribute("data-sound-pref") === soundMode;
          opt.classList.toggle("is-active", active);
          opt.setAttribute("aria-checked", active ? "true" : "false");
        });
        if (prefsThemeIcon) {
          prefsThemeIcon.className = pref === "auto"
            ? "fi fi-rr-laptop-mobile"
            : (dark ? "fi fi-rr-moon" : "fi fi-rr-sun");
        }
        if (prefsThemeState) {
          prefsThemeState.textContent = pref === "auto" ? "Auto" : (pref === "dark" ? "Dark" : "Light");
          prefsThemeState.classList.toggle("is-on", pref === "dark" || pref === "auto");
        }
        themeOpts.forEach((opt) => {
          const active = opt.getAttribute("data-theme-pref") === pref;
          opt.classList.toggle("is-active", active);
          opt.setAttribute("aria-checked", active ? "true" : "false");
        });
      };

      const closeSubmenus = () => {
        if (soundGroup) soundGroup.classList.remove("is-sub-open");
        if (themeGroup) themeGroup.classList.remove("is-sub-open");
        if (prefsSoundBtn) prefsSoundBtn.setAttribute("aria-expanded", "false");
        if (prefsThemeBtn) prefsThemeBtn.setAttribute("aria-expanded", "false");
      };

      const prefsMenu = prefsWrap.querySelector(".quill-prefs-menu");
      const prefsMochiSlot = prefsWrap.querySelector("#quill-prefs-mochi-slot");
      const collapseMochiPanel = () => {
        if (prefsMenu) prefsMenu.classList.remove("is-mochi-expanded");
        const modalBackdrop = document.getElementById("qk-modal");
        const card = prefsMochiSlot ? prefsMochiSlot.querySelector(".qk-modal-card") : null;
        if (card && modalBackdrop && card.parentNode !== modalBackdrop) {
          modalBackdrop.appendChild(card);
        }
      };
      const expandMochiPanel = () => {
        const modalBackdrop = document.getElementById("qk-modal");
        const card = modalBackdrop ? modalBackdrop.querySelector(".qk-modal-card") : null;
        if (card && prefsMochiSlot && card.parentNode !== prefsMochiSlot) {
          prefsMochiSlot.appendChild(card);
          const backBtn = card.querySelector("#qk-prefs-back");
          if (backBtn && !backBtn.dataset.bound) {
            backBtn.dataset.bound = "1";
            backBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              collapseMochiPanel();
            });
          }
        }
        if (typeof renderKittenHud === "function") renderKittenHud();
        if (prefsMenu) prefsMenu.classList.add("is-mochi-expanded");
        if (prefsWrap) prefsWrap.classList.add("is-open");
        if (prefsBtn) prefsBtn.setAttribute("aria-expanded", "true");
        closeSubmenus();
      };
      window.QuillKittenOpen = () => {
        dismissBgmHint();
        syncPrefsState();
        expandMochiPanel();
      };

      const closePrefs = () => {
        prefsWrap.classList.remove("is-open");
        collapseMochiPanel();
        closeSubmenus();
        if (prefsBtn) prefsBtn.setAttribute("aria-expanded", "false");
      };

      if (prefsBtn) {
        prefsBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          dismissBgmHint();
          syncPrefsState();
          const willOpen = !prefsWrap.classList.contains("is-open");
          prefsWrap.classList.toggle("is-open", willOpen);
          if (!willOpen) {
            collapseMochiPanel();
            closeSubmenus();
          }
          prefsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });
      }
      const openSubmenu = (group, btn) => {
        closeSubmenus();
        if (group) group.classList.add("is-sub-open");
        if (btn) btn.setAttribute("aria-expanded", "true");
      };

      const allowHoverSubmenu = (e) => e.pointerType === "mouse" && window.innerWidth > 640;
      if (soundGroup) {
        soundGroup.addEventListener("pointerenter", (e) => {
          if (allowHoverSubmenu(e)) openSubmenu(soundGroup, prefsSoundBtn);
        });
        soundGroup.addEventListener("pointerleave", (e) => {
          if (allowHoverSubmenu(e)) closeSubmenus();
        });
      }
      if (themeGroup) {
        themeGroup.addEventListener("pointerenter", (e) => {
          if (allowHoverSubmenu(e)) openSubmenu(themeGroup, prefsThemeBtn);
        });
        themeGroup.addEventListener("pointerleave", (e) => {
          if (allowHoverSubmenu(e)) closeSubmenus();
        });
      }

      if (prefsSoundBtn) {
        prefsSoundBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!soundGroup) return;
          const willOpen = !soundGroup.classList.contains("is-sub-open");
          if (willOpen) openSubmenu(soundGroup, prefsSoundBtn);
          else closeSubmenus();
        });
      }
      soundOpts.forEach((opt) => {
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          const mode = opt.getAttribute("data-sound-pref") || "all";
          setSoundMode(mode);
          syncPrefsState();
          closeSubmenus();
        });
      });
      if (prefsThemeBtn) {
        prefsThemeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!themeGroup) return;
          const willOpen = !themeGroup.classList.contains("is-sub-open");
          if (willOpen) openSubmenu(themeGroup, prefsThemeBtn);
          else closeSubmenus();
        });
      }
      themeOpts.forEach((opt) => {
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          const mode = opt.getAttribute("data-theme-pref") || "auto";
          applyThemePref(mode);
          closeSubmenus();
        });
      });
      const prefsMochiBtn = prefsWrap.querySelector("#btn-prefs-mochi");
      if (prefsMochiBtn) {
        prefsMochiBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          expandMochiPanel();
        });
      }
      document.addEventListener("click", (e) => {
        if (prefsWrap.classList.contains("is-open") && !prefsWrap.contains(e.target)) {
          closePrefs();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closePrefs();
      });
      syncPrefsState();
    } else if (editorRight) {
      bgmBtn.className = "editor-bgm-btn";
      editorRight.insertBefore(bgmBtn, editorRight.firstChild);
    }

    updateBgmButton();
    if (!bgmMuted) {
      tryPlayBgm();
      const unlock = () => {
        if (!bgmMuted && bgmAudio && bgmAudio.paused) {
          tryPlayBgm();
        }
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
      };
      window.addEventListener("pointerdown", unlock, { passive: true });
      window.addEventListener("keydown", unlock, { passive: true });
    }
  }

  function boot() {
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", () => { lastSurfaceScan = 0; }, { passive: true });
    window.addEventListener("pointermove", (e) => {
      if (pointerX > -9000) {
        pointerVx = Math.max(-18, Math.min(18, e.clientX - pointerX));
        pointerVy = Math.max(-18, Math.min(18, e.clientY - pointerY));
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      lastPointerMove = performance.now();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && isEnabled && !rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    });
    if (!themeObserver && typeof MutationObserver !== "undefined") {
      themeObserver = new MutationObserver(() => {
        const dark = isDarkTheme();
        lastDriftDark = dark;
        mountedDrifts.forEach((el) => {
          const st = driftState.get(el);
          if (st) st.dirty = true;
        });
        redrawDirtyDrifts(dark);
      });
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-doc-theme"] });
      if (document.body) {
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ["data-doc-theme"] });
      }
    }
    if (isEnabled) startSnow();
    mountBackgroundMusic();
    startStudyTracker();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
