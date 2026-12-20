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
  let holidayDecorEl = null;
  let holidayStyleEl = null;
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

  function updateHolidayDecorVisibility() {
    if (!holidayDecorEl) return;
    const show = isEnabled && !isMobileEditor() && !isHtmlPageViewerOpen();
    holidayDecorEl.style.display = show ? "block" : "none";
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
        }
        .quill-bulb-a { animation: quillBulbTwinkle 3.4s ease-in-out infinite; }
        .quill-bulb-b { animation: quillBulbTwinkle 4.1s ease-in-out infinite 0.9s; }
        .quill-bulb-c { animation: quillBulbTwinkle 3.7s ease-in-out infinite 1.8s; }
        .quill-bulb-d { animation: quillBulbTwinkle 4.5s ease-in-out infinite 2.5s; }
        .quill-bulb-halo {
          opacity: 0.28;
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
    updateHolidayDecorVisibility();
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
        if (distSq < 8100 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const push = (1 - dist / 90) * 0.22;
          f.windVx += (dx / dist) * push + pointerVx * 0.015;
          f.windVy += (dy / dist) * push * 0.5 + pointerVy * 0.01;
        }
      }
      if (f.windVx !== 0 || f.windVy !== 0) {
        f.windVx *= 0.9;
        f.windVy *= 0.9;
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
    updateHolidayDecorVisibility();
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

  window.QuillWinter = {
    toggle: toggleSnow,
    enable: () => { isEnabled = true; try { localStorage.setItem(STORAGE_KEY, "1"); } catch (e) {} startSnow(); },
    disable: () => { isEnabled = false; try { localStorage.setItem(STORAGE_KEY, "0"); } catch (e) {} stopSnow(); }
  };

  // Background Ambient Music (Looping + Navbar Mute Button)
  const BGM_SRC = "assets/winter-bgm.mp3";
  const BGM_MUTE_KEY = "quill_bgm_muted";
  const BGM_TIME_KEY = "quill_bgm_time";
  const BGM_HINT_KEY = "quill_bgm_hint_shown";
  const BGM_VOLUME = 0.22;
  let bgmAudio = null;
  let bgmBtn = null;
  let bgmHintEl = null;
  let bgmHintTimer = null;
  let bgmStyleEl = null;
  let bgmMuted = false;
  let bgmLastSave = 0;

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
    if (localStorage.getItem(BGM_MUTE_KEY) === "1") bgmMuted = true;
  } catch (e) {}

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
    bgmAudio.preload = "auto";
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
          <button type="button" class="quill-prefs-item" id="btn-prefs-sound" role="menuitem">
            <span class="quill-prefs-item-left"><i class="fi fi-rr-volume" id="prefs-sound-icon"></i><span>Sound</span></span>
            <span class="quill-prefs-state" id="prefs-sound-state">On</span>
          </button>
          <button type="button" class="quill-prefs-item" id="btn-prefs-theme" role="menuitem">
            <span class="quill-prefs-item-left"><i class="fi fi-rr-moon" id="prefs-theme-icon"></i><span>Dark Mode</span></span>
            <span class="quill-prefs-state" id="prefs-theme-state">Off</span>
          </button>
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

      const syncPrefsState = () => {
        const dark = isDarkTheme();
        const soundOn = !bgmMuted;
        if (prefsSoundIcon) prefsSoundIcon.className = soundOn ? "fi fi-rr-volume" : "fi fi-rr-volume-mute";
        if (prefsSoundState) {
          prefsSoundState.textContent = soundOn ? "On" : "Muted";
          prefsSoundState.classList.toggle("is-on", soundOn);
        }
        if (prefsThemeIcon) prefsThemeIcon.className = dark ? "fi fi-rr-sun" : "fi fi-rr-moon";
        if (prefsThemeState) {
          prefsThemeState.textContent = dark ? "On" : "Off";
          prefsThemeState.classList.toggle("is-on", dark);
        }
      };

      const closePrefs = () => {
        prefsWrap.classList.remove("is-open");
        if (prefsBtn) prefsBtn.setAttribute("aria-expanded", "false");
      };

      if (prefsBtn) {
        prefsBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          dismissBgmHint();
          syncPrefsState();
          const willOpen = !prefsWrap.classList.contains("is-open");
          prefsWrap.classList.toggle("is-open", willOpen);
          prefsBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });
      }
      if (prefsSoundBtn) {
        prefsSoundBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleBgm();
          syncPrefsState();
        });
      }
      if (prefsThemeBtn) {
        prefsThemeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          themeBtn.click();
          setTimeout(syncPrefsState, 0);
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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
