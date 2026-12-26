/**
 * subject.js - Unified Subject Hub Controller for Quill-Q
 * Handles subject metadata rendering, real-time Firestore sync, client-side filtering,
 * and navigation to the BlockNote full-page editor.
 */

(function () {
  let db = null;
  let auth = null;
  let currentUser = null;
  let currentProfile = null;
  let currentSubjectId = "writing";
  let currentClassId = "";
  const MAX_SITE_DRAFTS = 3;
  const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000; // Auto-delete unused drafts after 30 days

  function getTimestampMs(val) {
    if (!val) return 0;
    if (typeof val === "number") return val;
    if (typeof val.toMillis === "function") return val.toMillis();
    if (typeof val.seconds === "number") return val.seconds * 1000;
    const ms = new Date(val).getTime();
    return Number.isFinite(ms) ? ms : 0;
  }

  function isDraftExpired(draft) {
    if (!draft || draft.isPublished !== false) return false;
    const ts = getTimestampMs(draft.updatedAt || draft.createdAt);
    return ts > 0 && (Date.now() - ts) >= DRAFT_TTL_MS;
  }

  async function purgeExpiredDraft(draft) {
    if (!db || !draft || !draft.id) return false;
    const isAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isOwner = currentUser && draft.authorId === currentUser.uid;
    if (!isAdmin && !isOwner) return false;
    const draftPath = getDraftSubjectDocPath(draft.subjectId, draft.classId);
    try {
      await db.collection("subjects").doc(draftPath).collection("documents").doc(draft.id).delete();
      try { await db.collection("draftRegistry").doc(draft.id).delete(); } catch (e) {}
      allDocumentsCache = allDocumentsCache.filter((d) => d.id !== draft.id);
      return true;
    } catch (err) {
      console.warn("Could not auto-delete expired draft:", draft.id, err && err.message);
      return false;
    }
  }
  let documentsUnsubscribe = null;
  let allDocumentsCache = [];
  let isDocsLoading = true;
  const docViewCountsMap = new Map();
  const publishedDocIds = new Set();

  async function hydrateSubjectDocViewCounts(docs) {
    if (!db || !Array.isArray(docs) || docs.length === 0) return;
    let changed = false;
    await Promise.all(
      docs.map(async (d) => {
        if (!d || !d.id || docViewCountsMap.has(d.id)) return;
        try {
          const snap = await db.collection("docViewStats").doc(d.id).get();
          const v = (snap && snap.exists && typeof snap.data().views === "number") ? snap.data().views : 0;
          docViewCountsMap.set(d.id, v);
          const el = document.querySelector(`.doc-card-views[data-views-for="${d.id}"] .doc-card-views-num`);
          if (el) el.textContent = String(v);
          changed = true;
        } catch (e) {}
      })
    );
    return changed;
  }

  function getSubjectDocPath() {
    return (currentClassId && currentClassId !== "2ang-aff")
      ? `${currentClassId}_${currentSubjectId}`
      : currentSubjectId;
  }

  function getDraftSubjectDocPath(subjectId, classId) {
    if (!subjectId) return getSubjectDocPath();
    const c = classId || currentClassId || "2ang-aff";
    if (subjectId.includes("_") || c === "2ang-aff") return subjectId;
    return `${c}_${subjectId}`;
  }

  async function fetchAllSiteDrafts() {
    const byId = new Map();

    // 1. Include all unpublished drafts already loaded in current subject
    allDocumentsCache.forEach((d) => {
      if (d && d.isPublished === false) {
        byId.set(d.id, {
          id: d.id,
          title: d.title || "Untitled Document",
          excerpt: d.excerpt || "Empty document...",
          docType: d.docType || "document",
          subjectId: d.subjectId || currentSubjectId,
          subjectName: d.subjectName || (typeof getSubjectById === "function" ? (getSubjectById(currentSubjectId)?.name || currentSubjectId) : currentSubjectId),
          classId: d.classId || currentClassId || "2ang-aff",
          authorId: d.authorId || "",
          authorName: d.authorName || "",
          createdAt: d.createdAt || d.updatedAt || null,
          updatedAt: d.updatedAt || d.createdAt || null
        });
      }
    });

    // 2. Merge drafts across ALL subjects from /draftRegistry
    if (db) {
      try {
        const snap = await db.collection("draftRegistry").get();
        snap.forEach((docSnap) => {
          const data = docSnap.data() || {};
          if (!byId.has(docSnap.id)) {
            byId.set(docSnap.id, {
              id: docSnap.id,
              title: data.title || "Untitled Document",
              excerpt: data.excerpt || "Unpublished draft...",
              docType: data.docType || "document",
              subjectId: data.subjectId || currentSubjectId,
              subjectName: data.subjectName || data.subjectId || "Other Subject",
              classId: data.classId || currentClassId || "2ang-aff",
              authorId: data.authorId || "",
              authorName: data.authorName || "",
              createdAt: data.createdAt || data.updatedAt || null,
              updatedAt: data.updatedAt || data.createdAt || null
            });
          } else {
            // Ensure current metadata is kept
            const existing = byId.get(docSnap.id);
            if (!existing.subjectName && data.subjectName) existing.subjectName = data.subjectName;
          }
        });
      } catch (err) {
        console.warn("Could not read draftRegistry:", err && err.message);
      }
    }

    const drafts = [];
    const expiredToPurge = [];
    Array.from(byId.values()).forEach((d) => {
      if (isDraftExpired({ ...d, isPublished: false })) {
        expiredToPurge.push(d);
      } else {
        drafts.push(d);
      }
    });

    if (expiredToPurge.length > 0) {
      Promise.allSettled(expiredToPurge.map(purgeExpiredDraft)).then((results) => {
        if (results.some((r) => r.status === "fulfilled" && r.value)) {
          filterAndRenderDocs();
        }
      });
    }

    drafts.sort((a, b) => {
      const tA = getTimestampMs(a.updatedAt || a.createdAt);
      const tB = getTimestampMs(b.updatedAt || b.createdAt);
      return tB - tA;
    });
    return drafts;
  }

  function ensureDraftLimitModal() {
    let modal = document.getElementById("draft-limit-modal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "draft-limit-modal";
    modal.className = "task-modal-backdrop view-hidden";
    modal.style.zIndex = "99998";
    modal.innerHTML = `
      <div class="task-modal-card draft-limit-card" role="dialog" aria-modal="true" aria-labelledby="draft-limit-title">
        <div class="draft-limit-header">
          <div>
            <h3 class="draft-limit-title" id="draft-limit-title">Manage Your Drafts</h3>
            <p class="draft-limit-subtitle" id="draft-limit-subtitle"></p>
          </div>
          <button type="button" class="draft-limit-close" id="draft-limit-close" aria-label="Close">&times;</button>
        </div>
        <div class="draft-limit-list" id="draft-limit-list"></div>
        <div class="task-modal-actions draft-limit-actions">
          <button type="button" class="task-btn-cancel" id="draft-limit-cancel">Close</button>
          <button type="button" class="task-btn-save" id="draft-limit-continue" disabled>
            <i class="fi fi-sr-add"></i>
            <span>Create New Document</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => modal.classList.add("view-hidden");
    modal.querySelector("#draft-limit-close").addEventListener("click", closeModal);
    modal.querySelector("#draft-limit-cancel").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("view-hidden")) {
        closeModal();
      }
    });
    return modal;
  }

  function openDraftLimitModal(initialDrafts, targetHref) {
    const modal = ensureDraftLimitModal();
    const listEl = modal.querySelector("#draft-limit-list");
    const subtitleEl = modal.querySelector("#draft-limit-subtitle");
    const titleEl = modal.querySelector("#draft-limit-title");
    const continueBtn = modal.querySelector("#draft-limit-continue");
    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);

    let drafts = initialDrafts.slice();

    const renderList = () => {
      const overLimit = drafts.length >= MAX_SITE_DRAFTS;
      if (titleEl) {
        titleEl.textContent = overLimit
          ? `Draft Limit Reached (${drafts.length}/${MAX_SITE_DRAFTS})`
          : `Drafts (${drafts.length}/${MAX_SITE_DRAFTS})`;
      }
      if (subtitleEl) {
        subtitleEl.textContent = overLimit
          ? `Max ${MAX_SITE_DRAFTS} unpublished drafts allowed across the site. Unused drafts auto-delete after 30 days.`
          : `You now have space to create a new document! Unused drafts auto-delete after 30 days.`;
      }
      if (continueBtn) {
        continueBtn.disabled = overLimit;
        continueBtn.onclick = () => {
          if (drafts.length >= MAX_SITE_DRAFTS) return;
          modal.classList.add("view-hidden");
          window.location.href = targetHref;
        };
      }

      if (drafts.length === 0) {
        listEl.innerHTML = `<div class="draft-limit-empty">All clear! No unpublished drafts left.</div>`;
        return;
      }

      listEl.innerHTML = "";
      drafts.forEach((d) => {
        const isEx = d.docType === "exercise";
        const cParam = d.classId ? `&class=${encodeURIComponent(d.classId)}` : "";
        const viewHref = `editor.html?subject=${encodeURIComponent(d.subjectId)}${cParam}&docId=${encodeURIComponent(d.id)}`;
        const canDelete = isSuperAdmin || (currentUser && d.authorId === currentUser.uid);

        const ts = getTimestampMs(d.updatedAt || d.createdAt);
        const daysLeft = ts > 0 ? Math.max(0, Math.ceil((DRAFT_TTL_MS - (Date.now() - ts)) / (24 * 60 * 60 * 1000))) : 30;
        const row = document.createElement("div");
        row.className = "draft-limit-item";
        row.innerHTML = `
          <div class="draft-limit-item-info">
            <div class="draft-limit-item-meta">
              <span class="doc-card-badge doc-badge-draft"><i class="fi fi-rr-eye-crossed"></i><span>Draft</span></span>
              <span class="draft-limit-item-subject">${escapeHtml(d.subjectName || d.subjectId || "")}</span>
              <span class="draft-limit-item-type">${isEx ? "Exercise" : "Notes"} &bull; Expires in ${daysLeft}d</span>
            </div>
            <div class="draft-limit-item-title">${escapeHtml(d.title || "Untitled Document")}</div>
            <div class="draft-limit-item-excerpt">${escapeHtml(d.excerpt || "Empty document...")}</div>
          </div>
          <div class="draft-limit-item-actions">
            <a href="${viewHref}" class="draft-btn-see" title="Open draft to view, edit, or publish">
              <i class="fi fi-rr-eye"></i>
              <span>See</span>
            </a>
            ${canDelete ? `
              <button type="button" class="draft-btn-delete" title="Delete draft permanently">
                <i class="fi fi-rr-trash"></i>
                <span>Delete</span>
              </button>
            ` : ""}
          </div>
        `;

        const delBtn = row.querySelector(".draft-btn-delete");
        if (delBtn) {
          delBtn.addEventListener("click", async () => {
            const draftTitle = d.title || "Untitled Document";
            const confirmed = typeof window.showCustomConfirm === "function"
              ? await window.showCustomConfirm(
                  `Permanently delete the draft "${draftTitle}"? This action cannot be undone.`,
                  "Delete Draft?",
                  '<i class="fi fi-rr-trash"></i>',
                  "Delete",
                  "Cancel",
                  true
                )
              : window.confirm(`Permanently delete the draft "${draftTitle}"?`);
            if (!confirmed) return;

            const removedDraft = drafts.find((item) => item.id === d.id);
            const removedCacheDoc = allDocumentsCache.find((item) => item.id === d.id);
            const draftPath = getDraftSubjectDocPath(d.subjectId, d.classId);

            // Optimistically remove immediately & delay Firestore delete with Undo countdown
            drafts = drafts.filter((item) => item.id !== d.id);
            allDocumentsCache = allDocumentsCache.filter((item) => item.id !== d.id);
            filterAndRenderDocs();
            renderList();

            if (typeof window.showUndoDeleteToast === "function") {
              window.showUndoDeleteToast({
                message: `Deleted "${draftTitle}"`,
                durationMs: 6000,
                onUndo: () => {
                  if (removedDraft && !drafts.some((item) => item.id === removedDraft.id)) {
                    drafts.unshift(removedDraft);
                  }
                  if (removedCacheDoc && !allDocumentsCache.some((item) => item.id === removedCacheDoc.id)) {
                    allDocumentsCache.unshift(removedCacheDoc);
                  }
                  filterAndRenderDocs();
                  renderList();
                  showToast("Draft restored!");
                },
                onCommit: async () => {
                  try {
                    await db.collection("subjects").doc(draftPath).collection("documents").doc(d.id).delete();
                    try {
                      await db.collection("draftRegistry").doc(d.id).delete();
                    } catch (regErr) {}
                  } catch (err) {
                    console.error("Failed to delete draft:", err);
                    if (removedDraft && !drafts.some((item) => item.id === removedDraft.id)) {
                      drafts.unshift(removedDraft);
                    }
                    if (removedCacheDoc && !allDocumentsCache.some((item) => item.id === removedCacheDoc.id)) {
                      allDocumentsCache.unshift(removedCacheDoc);
                    }
                    filterAndRenderDocs();
                    renderList();
                    showToast("Failed to delete draft: " + err.message, "error");
                  }
                }
              });
            } else {
              delBtn.disabled = true;
              delBtn.innerHTML = `<i class="fi fi-rr-spinner editor-spin-icon"></i><span>Deleting...</span>`;
              try {
                await db.collection("subjects").doc(draftPath).collection("documents").doc(d.id).delete();
                try {
                  await db.collection("draftRegistry").doc(d.id).delete();
                } catch (regErr) {}
                showToast("Draft deleted!");
              } catch (err) {
                console.error("Failed to delete draft:", err);
                showToast("Failed to delete draft: " + err.message, "error");
                if (removedDraft) drafts.unshift(removedDraft);
                if (removedCacheDoc) allDocumentsCache.unshift(removedCacheDoc);
                filterAndRenderDocs();
                renderList();
              }
            }
          });
        }

        listEl.appendChild(row);
      });
    };

    renderList();
    modal.classList.remove("view-hidden");
  }

  async function tryNavigateToCreate(targetHref) {
    const drafts = await fetchAllSiteDrafts();
    if (drafts.length >= MAX_SITE_DRAFTS) {
      openDraftLimitModal(drafts, targetHref);
      return false;
    }
    window.location.href = targetHref;
    return true;
  }
  let isFirstDocsSnapshot = true;
  let docsLoadWatchdog = null;
  let docsSnapshotReceived = false;

  const SUPER_ADMIN_EMAILS = ["dodchadam@gmail.com", "dotchadam@gmail.com"];

  // DOM Elements
  const heroCard = document.getElementById("subject-hero-card");
  const heroIcon = document.getElementById("subject-hero-icon");
  const heroCode = document.getElementById("subject-code-pill");
  const heroTitle = document.getElementById("subject-hero-title");
  const heroDesc = document.getElementById("subject-hero-desc");
  const heroProf = document.getElementById("subject-prof-name");
  const heroRoom = document.getElementById("subject-room-name");
  const heroSchedule = document.getElementById("subject-schedule-name");
  const subjectSelect = document.getElementById("subject-select");
  const classSelect = document.getElementById("subject-class-select");
  const btnCreateDoc = document.getElementById("btn-create-document");
  const btnCreateLabel = document.getElementById("btn-create-label");
  const tabBtnDocs = document.getElementById("tab-btn-docs");
  const tabBtnExercises = document.getElementById("tab-btn-exercises");
  const tabCountDocs = document.getElementById("tab-count-docs");
  const tabCountExercises = document.getElementById("tab-count-exercises");
  const docsGrid = document.getElementById("docs-grid");
  const searchInput = document.getElementById("docs-search-input");
  const topbarSearchBtn = document.getElementById("subject-topbar-search-btn");
  const navAvatar = document.getElementById("nav-user-avatar");
  const navName = document.getElementById("nav-user-name");
  const navRole = document.getElementById("nav-user-role");

  // Instantly hydrate navbar avatar from cached profile to prevent flicker
  if (navAvatar) {
    try {
      const cachedProf = JSON.parse(localStorage.getItem("quill_q_profile") || "null");
      const cachedUrl = cachedProf && (cachedProf.photoURL || cachedProf.avatarUrl);
      if (cachedUrl) {
        navAvatar.src = cachedUrl;
        navAvatar.referrerPolicy = "no-referrer";
      }
    } catch (e) {}
  }

  // Wire unified navbar search button & Ctrl+K shortcut to open global Omni-Search
  const openGlobalSearch = () => {
    window.location.href = "index.html?search=1";
  };
  if (topbarSearchBtn) {
    topbarSearchBtn.addEventListener("click", openGlobalSearch);
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openGlobalSearch();
    }
  });

  // Hide top navbar on scroll down, reveal on scroll up (mobile <= 900px)
  const subjectTopBar = document.querySelector(".subject-shared-topbar");
  if (subjectTopBar) {
    let lastScrollY = window.scrollY || window.pageYOffset || 0;
    let ticking = false;
    const onSubjectScroll = () => {
      if (window.innerWidth > 900) {
        subjectTopBar.classList.remove("nav-hidden");
        ticking = false;
        return;
      }
      const currentY = window.scrollY || window.pageYOffset || 0;
      const diff = currentY - lastScrollY;
      if (diff > 8 && currentY > 60) {
        subjectTopBar.classList.add("nav-hidden");
      } else if (diff < -8 || currentY <= 15) {
        subjectTopBar.classList.remove("nav-hidden");
      }
      lastScrollY = Math.max(0, currentY);
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(onSubjectScroll);
        ticking = true;
      }
    }, { passive: true });
  }

  let activeTab = "docs"; // "docs" | "exercises"

  function isSuperAdminUser(profile, user) {
    if (user && user.email && SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) return true;
    if (profile && profile.email && SUPER_ADMIN_EMAILS.includes(profile.email.toLowerCase().trim())) return true;
    if (profile && profile.role === "admin") return true;
    return false;
  }

  function canImportHtmlPages() {
    if (isSuperAdminUser(currentProfile, currentUser)) return true;
    if (currentProfile && currentProfile.role === "teacher") return true;
    return false;
  }

  function getQueryParam(key) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
  }

  function formatTimeAgo(timestamp) {
    if (!timestamp) return "Recently";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffSecs = Math.floor((now - date) / 1000);

    if (diffSecs < 60) return "Just now";
    if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
    if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
    if (diffSecs < 604800) return `${Math.floor(diffSecs / 86400)}d ago`;

    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function initClassDropdown() {
    if (!classSelect || !window.AcademicRegistry) return;
    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isTeacher = currentProfile && currentProfile.role === "teacher";
    const switcherDivider = document.getElementById("subject-switcher-divider");
    if (!isSuperAdmin && !isTeacher) {
      classSelect.style.display = "none";
      if (switcherDivider) switcherDivider.style.display = "none";
      return;
    }

    const allClasses = window.AcademicRegistry.getAllClasses() || [];
    const teaching = (currentProfile && Array.isArray(currentProfile.teachingClasses)) ? currentProfile.teachingClasses : [];
    const available = (isSuperAdmin || teaching.length === 0)
      ? allClasses
      : allClasses.filter((c) => teaching.includes(c.id));
    const classesToRender = available.length ? available : allClasses;

    if (classesToRender.length <= 1) {
      classSelect.style.display = "none";
      if (switcherDivider) switcherDivider.style.display = "none";
      return;
    }

    const activeClass = currentClassId || (currentProfile && currentProfile.classId) || (classesToRender[0] && classesToRender[0].id) || "2ang-aff";
    classSelect.innerHTML = "";
    classesToRender.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.shortName || c.name;
      if (c.id === activeClass) opt.selected = true;
      classSelect.appendChild(opt);
    });
    classSelect.value = activeClass;
    classSelect.style.display = "";
    if (switcherDivider) switcherDivider.style.display = "";

    if (!classSelect.dataset.bound) {
      classSelect.dataset.bound = "true";
      classSelect.addEventListener("change", (e) => {
        switchClass(e.target.value);
      });
    }
  }

  function switchClass(newClassId) {
    if (!newClassId || newClassId === currentClassId) return;
    currentClassId = newClassId;

    const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
      ? window.AcademicRegistry.getSubjectsForClass(currentClassId)
      : [];
    if (subjects.length > 0 && !subjects.some((s) => s.id === currentSubjectId)) {
      currentSubjectId = subjects[0].id;
    }

    const url = new URL(window.location.href);
    url.searchParams.set("class", currentClassId);
    url.searchParams.set("id", currentSubjectId);
    window.history.replaceState({}, "", url.toString());

    initSubjectDropdown();
    renderSubjectHero(currentSubjectId);
    bindDocumentsListener();
  }

  function initSubjectDropdown() {
    if (!subjectSelect) return;
    const targetClass = currentClassId || (currentProfile ? currentProfile.classId : "2ang-aff") || "2ang-aff";
    const subjects = (window.AcademicRegistry && typeof window.AcademicRegistry.getSubjectsForClass === "function")
      ? window.AcademicRegistry.getSubjectsForClass(targetClass)
      : (typeof getAllSubjects === "function" ? getAllSubjects() : []);

    subjectSelect.innerHTML = "";

    subjects.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name;
      if (s.id === currentSubjectId) opt.selected = true;
      subjectSelect.appendChild(opt);
    });

    if (!subjectSelect.dataset.bound) {
      subjectSelect.dataset.bound = "true";
      subjectSelect.addEventListener("change", (e) => {
        switchSubject(e.target.value);
      });
    }
  }

  function renderSubjectHero(subjectId) {
    const targetClass = currentClassId || (currentProfile ? currentProfile.classId : "2ang-aff") || "2ang-aff";
    const subject = (typeof getSubjectById === "function")
      ? getSubjectById(subjectId, targetClass)
      : ((window.AcademicRegistry && window.AcademicRegistry.findSubjectById) ? window.AcademicRegistry.findSubjectById(subjectId, targetClass) : null);
    if (!subject) return;

    currentSubjectId = subject.id;
    document.title = `${subject.name} – Quill-Q Document Library`;

    // Mark subject as visited so red dot is dismissed
    try {
      const c = currentClassId || (currentProfile ? currentProfile.classId : "2ang-aff") || "2ang-aff";
      localStorage.setItem(`quill_subject_visited_${c}_${subject.id}`, String(Date.now()));
    } catch (e) {}

    const headerTitle = document.getElementById("subject-header-title");
    if (headerTitle) headerTitle.textContent = subject.name;

    // Apply color class if present
    if (heroCard) {
      heroCard.className = `subject-hero-card ${subject.bgClass || "card-peach"}`;
    }

    if (heroTitle) heroTitle.textContent = subject.name;
    if (heroDesc) heroDesc.textContent = subject.description;

    if (heroIcon && typeof getSubjectIconSvg === "function") {
      heroIcon.innerHTML = getSubjectIconSvg(subject.icon);
    }

    updateCreateBtn();

    if (subjectSelect) {
      subjectSelect.value = currentSubjectId;
    }
  }

  function updateCreateBtn() {
    const isExercise = activeTab === "exercises";
    const classParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
    const editorHref = `editor.html?subject=${encodeURIComponent(currentSubjectId)}${classParam}&action=new&type=${isExercise ? "exercise" : "doc"}`;
    const allowHtmlImport = canImportHtmlPages();

    const menuItemDoc = document.getElementById("menu-item-create-doc");
    const menuItemImport = document.getElementById("menu-item-import-html");
    const menuItemTitle = document.getElementById("menu-item-create-title");
    const menuItemSub = document.getElementById("menu-item-create-sub");
    const menuItemIcon = document.getElementById("menu-item-create-icon");
    const chevron = btnCreateDoc ? btnCreateDoc.querySelector(".create-btn-chevron") : null;

    if (btnCreateDoc) {
      btnCreateDoc.dataset.editorHref = editorHref;
    }
    if (btnCreateLabel) {
      btnCreateLabel.textContent = "Create";
    }
    if (chevron) {
      chevron.style.display = "";
    }
    if (menuItemImport) {
      menuItemImport.classList.toggle("view-hidden", !allowHtmlImport);
    }

    if (menuItemDoc) menuItemDoc.href = editorHref;
    if (menuItemTitle) menuItemTitle.textContent = isExercise ? "Create Exercise" : "Create Document";
    if (menuItemSub) menuItemSub.textContent = isExercise ? "Interactive worksheet in editor" : "Write in the Quill-Q editor";
    if (menuItemIcon) menuItemIcon.className = isExercise ? "fi fi-rr-edit" : "fi fi-rr-file-edit";

    if (searchInput) {
      searchInput.placeholder = isExercise 
        ? "Search exercises, practice worksheets, tasks..." 
        : "Search lesson notes, summaries, topics...";
    }
  }

  function syncSubjectTabIndicator(instant = false) {
    const bar = document.getElementById("subject-section-tabs");
    if (!bar) return;
    let ind = bar.querySelector(".subject-tab-indicator");
    if (!ind) {
      ind = document.createElement("span");
      ind.className = "subject-tab-indicator";
      ind.setAttribute("aria-hidden", "true");
      bar.appendChild(ind);
      bar.classList.add("has-sliding-indicator");
    }
    const activeBtn = bar.querySelector(".subject-tab-btn.active");
    if (!activeBtn) return;
    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    if (instant) {
      ind.style.transition = "none";
      ind.style.transform = `translateX(${x}px)`;
      ind.style.width = `${w}px`;
      ind.getBoundingClientRect();
      ind.style.transition = "";
    } else {
      ind.style.transform = `translateX(${x}px)`;
      ind.style.width = `${w}px`;
    }
  }

  function switchTab(newTab) {
    if (activeTab === newTab) return;
    activeTab = newTab;
    if (tabBtnDocs) {
      tabBtnDocs.classList.toggle("active", activeTab === "docs");
      tabBtnDocs.setAttribute("aria-selected", activeTab === "docs");
    }
    if (tabBtnExercises) {
      tabBtnExercises.classList.toggle("active", activeTab === "exercises");
      tabBtnExercises.setAttribute("aria-selected", activeTab === "exercises");
    }
    syncSubjectTabIndicator(false);
    updateCreateBtn();
    filterAndRenderDocs();
  }

  window.addEventListener("resize", () => syncSubjectTabIndicator(true));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncSubjectTabIndicator(true)).catch(() => {});
  }
  requestAnimationFrame(() => syncSubjectTabIndicator(true));

  function switchSubject(newSubjectId) {
    if (newSubjectId === currentSubjectId) return;

    // Update URL query parameter without full reload
    const url = new URL(window.location.href);
    url.searchParams.set("id", newSubjectId);
    if (currentClassId) {
      url.searchParams.set("class", currentClassId);
    }
    window.history.replaceState({}, "", url.toString());

    renderSubjectHero(newSubjectId);
    bindDocumentsListener();
  }

  const DOCS_CHUNK_SIZE = 12;
  let docsVisibleLimit = DOCS_CHUNK_SIZE;
  let lastFilteredDocsList = [];

  function renderDocsShowMoreBtn(hiddenCount) {
    if (!docsGrid || !docsGrid.parentElement) return;
    let btnWrap = docsGrid.parentElement.querySelector(".roster-show-more-wrap");
    if (hiddenCount <= 0) {
      if (btnWrap) btnWrap.remove();
      return;
    }
    if (!btnWrap) {
      btnWrap = document.createElement("div");
      btnWrap.className = "roster-show-more-wrap";
      btnWrap.innerHTML = `<button type="button" class="roster-show-more-btn" id="btn-docs-show-more"></button>`;
      docsGrid.insertAdjacentElement("afterend", btnWrap);
      btnWrap.querySelector("button").addEventListener("click", () => {
        docsVisibleLimit += DOCS_CHUNK_SIZE;
        renderDocumentCards(lastFilteredDocsList, true);
      });
    }
    const nextBatch = Math.min(DOCS_CHUNK_SIZE, hiddenCount);
    const btn = btnWrap.querySelector("button");
    if (btn) btn.textContent = `Show ${nextBatch} more (${hiddenCount} left)`;
  }

  function renderDocumentCards(docs, appendOnly = false) {
    if (!docsGrid) return;
    if (!appendOnly) {
      docsVisibleLimit = DOCS_CHUNK_SIZE;
      docsGrid.innerHTML = "";
      docsGrid.classList.remove("is-soft-fade");
      void docsGrid.offsetWidth;
      docsGrid.classList.add("is-soft-fade");
    }
    lastFilteredDocsList = Array.isArray(docs) ? docs : [];
    const classParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";

    if (!lastFilteredDocsList.length) {
      renderDocsShowMoreBtn(0);
      const isSearch = searchInput && searchInput.value.trim().length > 0;
      const isExerciseTab = activeTab === "exercises";
      docsGrid.innerHTML = `
        <div class="docs-empty-state">
          <div class="docs-empty-icon" style="${isExerciseTab ? 'background: #f0e6ff;' : ''}">
            <i class="fi ${isExerciseTab ? 'fi-rr-edit' : 'fi-rr-document'}" style="${isExerciseTab ? 'color: #7934c9;' : ''}"></i>
          </div>
          <h2 class="docs-empty-title">
            ${isSearch ? "No matching results found" : (isExerciseTab ? "No exercises yet for this subject" : "No lesson documents yet")}
          </h2>
          <p class="docs-empty-desc">
            ${isSearch ? "Try searching with different keywords." : (isExerciseTab ? "Create interactive worksheets and practice tasks for students to answer!" : "Be the first to capture lecture notes, study guides, and summaries!")}
          </p>
          ${!isSearch ? `
            <a href="editor.html?subject=${encodeURIComponent(currentSubjectId)}${classParam}&action=new&type=${isExerciseTab ? 'exercise' : 'doc'}" class="btn-create-doc" style="margin-top: 8px;">
              <i class="fi fi-sr-add"></i>
              <span>${isExerciseTab ? 'Create First Exercise' : 'Create First Document'}</span>
            </a>
          ` : ""}
        </div>
      `;
      return;
    }

    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const existingCount = appendOnly ? docsGrid.querySelectorAll(".doc-card").length : 0;
    const docsToRender = lastFilteredDocsList.slice(existingCount, docsVisibleLimit);

    docsToRender.forEach((doc, index) => {
      const card = document.createElement("article");
      card.className = "doc-card";
      card.tabIndex = 0;

      const title = doc.title || "Untitled Document";
      let excerpt = doc.excerpt || "Empty document...";
      let previewImg = (doc.coverImage && /^https:\/\//.test(doc.coverImage)) ? doc.coverImage : "";
      let imgCount = Number(doc.imageCount || 0);

      // Detect embedded images/files on ANY doc that doesn't already have coverImage
      const wasEmptyExcerpt = !excerpt || excerpt === "Empty document...";
      if (!previewImg && doc.renderMode === "html_page" && doc.htmlContent && typeof doc.htmlContent === "string") {
        const imgRe = /<img[^>]+src=["'](https:\/\/[^"']+)["']/gi;
        let m;
        while ((m = imgRe.exec(doc.htmlContent)) !== null) {
          imgCount++;
          if (!previewImg) previewImg = m[1];
        }
      } else if (!previewImg && doc.content) {
        try {
          const parsed = typeof doc.content === "string" ? JSON.parse(doc.content) : doc.content;
          const allBlocks = Array.isArray(parsed)
            ? parsed
            : (parsed && Array.isArray(parsed.pages) ? parsed.pages.flatMap((p) => p.blocks || []) : []);
          let fCount = 0;
          const walk = (arr) => {
            if (!Array.isArray(arr)) return;
            for (const b of arr) {
              if (!b || typeof b !== "object") continue;
              if (b.type === "image") {
                imgCount++;
                const u = b.props && b.props.url ? String(b.props.url) : "";
                if (!previewImg && /^https:\/\//.test(u)) previewImg = u;
              } else if (b.type === "file") {
                fCount++;
              }
              if (Array.isArray(b.children)) walk(b.children);
            }
          };
          walk(allBlocks);
          if (wasEmptyExcerpt) {
            const parts = [];
            if (imgCount > 0) parts.push(`📷 ${imgCount} ${imgCount === 1 ? "photo" : "photos"}`);
            if (fCount > 0) parts.push(`📎 ${fCount} ${fCount === 1 ? "file" : "files"}`);
            if (parts.length > 0) excerpt = parts.join(" • ");
          }
        } catch (e) {}
      }
      const isExercise = doc.docType === "exercise";
      const isDraft = doc.isPublished === false;
      const isHtmlPage = doc.renderMode === "html_page";
      const isPdfDoc = doc.renderMode === "pdf_doc";
      const badgeClass = isPdfDoc
        ? "doc-badge-pdf"
        : (isHtmlPage
          ? (isExercise ? "doc-badge-html doc-badge-exercise" : "doc-badge-html")
          : (isExercise ? "doc-badge-exercise" : ""));
      const badgeIcon = isPdfDoc
        ? "fi-rr-file-pdf"
        : (isHtmlPage
          ? "fi-rr-globe"
          : (isExercise ? "fi-rr-edit" : "fi-rr-document"));
      const badgeLabel = isPdfDoc
        ? "PDF"
        : (isHtmlPage
          ? (isExercise ? "Interactive Exercise" : "Full Page")
          : (isExercise ? "Exercise" : "Notes"));
      if (isDraft) {
        card.classList.add("is-draft-card");
      }
      const draftDaysLeft = isDraft
        ? (() => {
            const ts = getTimestampMs(doc.updatedAt || doc.createdAt);
            return ts > 0 ? Math.max(0, Math.ceil((DRAFT_TTL_MS - (Date.now() - ts)) / (24 * 60 * 60 * 1000))) : 30;
          })()
        : null;
      const authorName = doc.authorName || "Student";
      const authorRole = doc.authorRole || "Student";
      const authorAvatar = doc.authorAvatar || doc.authorPhotoURL || "assets/avatar.jpg";
      const lastEditorName = doc.lastEditorName || null;
      const lastEditorAvatar = doc.lastEditorAvatar || "assets/avatar.jpg";
      const isEditedByOther = Boolean(lastEditorName && doc.lastEditorId !== doc.authorId && lastEditorName !== authorName);
      const timeAgo = formatTimeAgo(doc.createdAt || doc.updatedAt);
      const canDelete = isSuperAdmin || (currentUser && doc.authorId === currentUser.uid);

      if (previewImg && !isDraft) {
        card.classList.add("has-cover-image");
      }
      const bgIconTone = isPdfDoc ? "is-pdf" : (isHtmlPage ? "is-html" : (isExercise ? "is-exercise" : "is-doc"));
      card.innerHTML = `
        ${previewImg && !isDraft ? `
          <div class="doc-card-cover-bg" aria-hidden="true">
            <img src="${escapeHtml(previewImg)}" alt="" loading="lazy" decoding="async" />
          </div>
        ` : `
          <div class="doc-card-bg-icon ${bgIconTone}" aria-hidden="true">
            <i class="fi ${badgeIcon}"></i>
          </div>
        `}
        <div class="doc-card-top">
          <div class="doc-card-badges-group">
            ${isDraft ? `
              <span class="doc-card-badge doc-badge-draft" title="Hidden from students until published • Auto-deletes in ${draftDaysLeft} ${draftDaysLeft === 1 ? "day" : "days"}">
                <i class="fi fi-rr-eye-crossed"></i>
                <span>Draft &bull; ${draftDaysLeft}d left</span>
              </span>
            ` : ""}
          </div>
          <div class="doc-card-actions">
            ${!isDraft ? `
              <button type="button" class="doc-btn-icon doc-btn-share" data-doc-id="${doc.id}" title="Share Document" aria-label="Share document">
                <i class="fi fi-rr-share"></i>
              </button>
            ` : ""}
            ${canDelete ? `
              <button class="doc-btn-icon doc-btn-delete" data-doc-id="${doc.id}" title="Delete Document" aria-label="Delete document">
                <i class="fi fi-rr-trash"></i>
              </button>
            ` : ""}
          </div>
        </div>

        <h3 class="doc-card-title"><span class="doc-card-title-inner">${escapeHtml(title)}</span></h3>
        <p class="doc-card-excerpt">${escapeHtml(excerpt)}</p>

        ${isDraft ? `
          <div class="doc-card-footer doc-card-footer-draft">
            <span class="doc-draft-private-note">
              <i class="fi fi-rr-lock"></i>
              <span>Private draft &bull; ${timeAgo}</span>
            </span>
          </div>
        ` : `
          <div class="doc-card-footer">
            <div class="doc-card-author">
              <div class="doc-card-avatars-wrap">
                <img src="${escapeHtml(authorAvatar)}" alt="${escapeHtml(authorName)}" class="doc-card-avatar doc-avatar-author" title="Author: ${escapeHtml(authorName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.src='assets/avatar.jpg'" />
                ${isEditedByOther ? `
                  <img src="${escapeHtml(lastEditorAvatar)}" alt="${escapeHtml(lastEditorName)}" class="doc-card-avatar doc-avatar-editor" title="Edited by: ${escapeHtml(lastEditorName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.src='assets/avatar.jpg'" />
                ` : ""}
              </div>
              <div class="doc-card-meta">
                <div class="doc-card-author-row">
                  <span class="doc-card-author-name">${escapeHtml(authorName)}</span>
                </div>
                <span class="doc-card-time">${timeAgo}</span>
              </div>
            </div>
            <span class="doc-card-views" data-views-for="${doc.id}" title="Total views">
              <i class="fi fi-rr-eye"></i>
              <span class="doc-card-views-num">${docViewCountsMap.has(doc.id) ? docViewCountsMap.get(doc.id) : "0"}</span>
            </span>
          </div>
        `}
      `;

      // Entire card clicks open the editor (unless clicking share or delete)
      card.addEventListener("click", (e) => {
        if (e.target.closest(".doc-btn-delete, .doc-btn-share")) return;
        window.location.href = `editor.html?subject=${encodeURIComponent(currentSubjectId)}${classParam}&docId=${encodeURIComponent(doc.id)}`;
      });

      // Handle share with rich link preview URL
      const shareBtn = card.querySelector(".doc-btn-share");
      if (shareBtn) {
        shareBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          const appBase = window.location.href.split("?")[0].split("#")[0].replace(/\/[^/]*$/, "");
          const originParam = `&origin=${encodeURIComponent(appBase)}`;
          const shareUrl = `https://quill-push-dispatcher.dodchadam.workers.dev/share?subject=${encodeURIComponent(currentSubjectId)}${classParam}&docId=${encodeURIComponent(doc.id)}${originParam}`;

          if (navigator.share) {
            try {
              await navigator.share({
                title: `${title} – Quill-Q`,
                text: excerpt,
                url: shareUrl
              });
              return;
            } catch (err) {
              if (err && err.name === "AbortError") return;
            }
          }

          try {
            await navigator.clipboard.writeText(shareUrl);
            if (typeof showToast === "function") {
              showToast("Share link copied to clipboard!", "success");
            }
          } catch (err) {
            window.prompt("Copy share link:", shareUrl);
          }
        });
      }

      // Handle delete
      const delBtn = card.querySelector(".doc-btn-delete");
      if (delBtn) {
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          deleteDocument(doc.id, title);
        });
      }

      docsGrid.appendChild(card);
    });

    const remaining = Math.max(0, lastFilteredDocsList.length - docsVisibleLimit);
    renderDocsShowMoreBtn(remaining);
    hydrateSubjectDocViewCounts(docsToRender);

    // Gently slide only author names & mobile overflowing title last lines
    const applyCardTextSlides = () => {
      if (!docsGrid) return;
      docsGrid.querySelectorAll(".doc-card-author-name").forEach((el) => {
        const parent = el.parentElement;
        if (!parent) return;
        const overflow = el.scrollWidth - parent.clientWidth;
        if (overflow > 4) {
          el.style.setProperty("--slide-dist", `-${Math.ceil(overflow + 4)}px`);
          el.classList.add("is-marquee");
        } else {
          el.classList.remove("is-marquee");
        }
      });

      const isSmallScreen = window.innerWidth <= 640;
      docsGrid.querySelectorAll(".doc-card-title").forEach((titleEl) => {
        const inner = titleEl.querySelector(".doc-card-title-inner");
        if (!inner) return;
        const fullText = (inner.dataset.fullTitle || inner.textContent || "").trim();
        inner.dataset.fullTitle = fullText;
        if (!fullText) return;

        titleEl.classList.remove("is-title-sliding", "is-title-last-slide");
        inner.textContent = fullText;
        if (!isSmallScreen) return;

        const cs = window.getComputedStyle(titleEl);
        const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 15) * 1.3;
        const maxLines = 3;
        const maxAllowed = Math.ceil(lh * maxLines);

        titleEl.style.setProperty("display", "block", "important");
        titleEl.style.setProperty("-webkit-line-clamp", "unset", "important");
        titleEl.style.setProperty("line-clamp", "unset", "important");
        titleEl.style.setProperty("max-height", "none", "important");
        const fullH = Math.ceil(inner.getBoundingClientRect().height);

        if (fullH <= maxAllowed + 3) {
          titleEl.style.removeProperty("display");
          titleEl.style.removeProperty("-webkit-line-clamp");
          titleEl.style.removeProperty("line-clamp");
          titleEl.style.removeProperty("max-height");
          return;
        }

        const words = fullText.split(/\s+/);
        const staticLimitH = Math.ceil(lh * (maxLines - 1)) + 3;
        let lo = 1;
        let hi = words.length - 1;
        let splitIdx = 1;
        while (lo <= hi) {
          const mid = Math.floor((lo + hi) / 2);
          inner.textContent = words.slice(0, mid).join(" ");
          if (Math.ceil(inner.getBoundingClientRect().height) <= staticLimitH) {
            splitIdx = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }

        const staticPart = words.slice(0, splitIdx).join(" ");
        const tailPart = words.slice(splitIdx).join(" ");
        inner.innerHTML = `<span class="doc-title-static">${escapeHtml(staticPart)}</span><span class="doc-title-last-wrap"><span class="doc-title-last-track"><span class="doc-title-last-copy">${escapeHtml(tailPart)}</span></span></span>`;

        const wrap = inner.querySelector(".doc-title-last-wrap");
        const track = inner.querySelector(".doc-title-last-track");
        const copy = inner.querySelector(".doc-title-last-copy");
        if (wrap && track && copy) {
          const overflowX = Math.ceil(copy.scrollWidth - wrap.clientWidth);
          if (overflowX > 4) {
            const durSec = Math.max(4.5, Math.min(14, overflowX / 24 + 3));
            track.style.setProperty("--marquee-dur", `${durSec.toFixed(1)}s`);
            track.style.setProperty("--marquee-shift", `-${overflowX + 10}px`);
            titleEl.classList.add("is-title-last-slide");
          } else {
            inner.textContent = fullText;
          }
        }

        titleEl.style.removeProperty("display");
        titleEl.style.removeProperty("-webkit-line-clamp");
        titleEl.style.removeProperty("line-clamp");
        titleEl.style.removeProperty("max-height");
      });
    };

    requestAnimationFrame(applyCardTextSlides);
    window.__applyCardTextSlides = applyCardTextSlides;
    if (!window.__cardTextSlideResizeBound) {
      window.__cardTextSlideResizeBound = true;
      let slideResizeTimer = null;
      window.addEventListener("resize", () => {
        clearTimeout(slideResizeTimer);
        slideResizeTimer = setTimeout(() => {
          if (typeof window.__applyCardTextSlides === "function") window.__applyCardTextSlides();
        }, 120);
      });
    }
  }

  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  async function deleteDocument(docId, docTitle) {
    let confirmed = false;
    if (typeof window.showCustomConfirm === "function") {
      confirmed = await window.showCustomConfirm(
        `Are you sure you want to delete "${docTitle}"? All lecture notes and pages in this document will be permanently removed.`,
        "Delete Document?",
        '<i class="fi fi-rr-trash"></i>',
        "Delete Document",
        "Keep Document",
        true
      );
    } else {
      confirmed = window.confirm(`Are you sure you want to delete "${docTitle}"? This cannot be undone.`);
    }

    if (!confirmed) return;
    if (!db) return;

    const docPath = getSubjectDocPath();
    const removedDoc = allDocumentsCache.find((d) => d.id === docId);

    // Hide immediately and give a 6-second Undo countdown before deleting from Firestore
    allDocumentsCache = allDocumentsCache.filter((d) => d.id !== docId);
    filterAndRenderDocs();

    if (typeof window.showUndoDeleteToast === "function") {
      window.showUndoDeleteToast({
        message: `Deleted "${docTitle}"`,
        durationMs: 6000,
        onUndo: () => {
          if (removedDoc && !allDocumentsCache.some((d) => d.id === removedDoc.id)) {
            allDocumentsCache.unshift(removedDoc);
          }
          filterAndRenderDocs();
          showToast("Document restored!");
        },
        onCommit: async () => {
          try {
            await db.collection("subjects").doc(docPath).collection("documents").doc(docId).delete();
            try {
              await db.collection("draftRegistry").doc(docId).delete();
            } catch (regErr) {}
            try {
              const idxClass = currentClassId || "2ang-aff";
              try { sessionStorage.removeItem("quill_q_search_docs_v5_" + idxClass); } catch (e) {}
              const idxRef = db.collection("classDocIndex").doc(idxClass);
              const idxSnap = await idxRef.get();
              if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
                const nextItems = idxSnap.data().items.filter((it) => !(it && it.id === docId && it.subjectId === currentSubjectId));
                idxRef.set({
                  version: 2,
                  items: nextItems,
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }).catch(() => {});
              }
            } catch (idxErr) {}
          } catch (err) {
            console.error("Error deleting document:", err);
            if (removedDoc && !allDocumentsCache.some((d) => d.id === removedDoc.id)) {
              allDocumentsCache.unshift(removedDoc);
            }
            filterAndRenderDocs();
            showToast("Failed to delete document: " + err.message, "error");
          }
        }
      });
    } else {
      try {
        await db.collection("subjects").doc(docPath).collection("documents").doc(docId).delete();
        try {
          await db.collection("draftRegistry").doc(docId).delete();
        } catch (regErr) {}
        try {
          const idxClass = currentClassId || "2ang-aff";
          try { sessionStorage.removeItem("quill_q_search_docs_v5_" + idxClass); } catch (e) {}
          const idxRef = db.collection("classDocIndex").doc(idxClass);
          const idxSnap = await idxRef.get();
          if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
            const nextItems = idxSnap.data().items.filter((it) => !(it && it.id === docId && it.subjectId === currentSubjectId));
            idxRef.set({
              version: 2,
              items: nextItems,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => {});
          }
        } catch (idxErr) {}
        showToast("Document deleted successfully");
      } catch (err) {
        console.error("Error deleting document:", err);
        if (removedDoc) allDocumentsCache.unshift(removedDoc);
        filterAndRenderDocs();
        showToast("Failed to delete document: " + err.message, "error");
      }
    }
  }

  function getSubjectDocsCacheKey(docPath) {
    return `quill_q_subject_docs_${docPath}`;
  }

  function renderDocsErrorState(message) {
    if (!docsGrid) return;
    docsGrid.innerHTML = `
      <div class="docs-empty-state">
        <div class="docs-empty-icon" style="background: #ffe3e3;">
          <i class="fi fi-rr-wifi-slash" style="color: #c92a2a;"></i>
        </div>
        <h2 class="docs-empty-title">Connection issue</h2>
        <p class="docs-empty-desc">${escapeHtml(message || "Could not reach Quill-Q server. Please check your internet connection.")}</p>
        <button type="button" class="btn-create-doc" id="btn-retry-docs" style="margin-top: 10px; cursor: pointer;">
          <i class="fi fi-rr-refresh"></i>
          <span>Retry Connection</span>
        </button>
      </div>
    `;
    const retryBtn = document.getElementById("btn-retry-docs");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        bindDocumentsListener();
      });
    }
  }

  function processDocsSnapshot(snapshot, docPath) {
    docsSnapshotReceived = true;
    if (docsLoadWatchdog) {
      clearTimeout(docsLoadWatchdog);
      docsLoadWatchdog = null;
    }

    // Detect newly PUBLISHED documents/exercises (ignore unpublished drafts!)
    if (!isFirstDocsSnapshot && typeof snapshot.docChanges === "function") {
      snapshot.docChanges().forEach((change) => {
        const docId = change.doc.id;
        const docData = change.doc.data();
        const isNowPublished = docData && docData.isPublished !== false;
        const wasAlreadyKnownPublished = publishedDocIds.has(docId);

        const justPublished =
          (change.type === "added" && isNowPublished) ||
          (change.type === "modified" && isNowPublished && !wasAlreadyKnownPublished);

        if (isNowPublished) {
          publishedDocIds.add(docId);
        }

        if (justPublished) {
          if (docData && docData.authorId !== (currentUser ? currentUser.uid : null)) {
            const isEx = docData.docType === "exercise";
            const author = docData.authorName || "Classmate";
            const title = docData.title || "Untitled";
            
            // Audio Chime
            try {
              const ctx = new (window.AudioContext || window.webkitAudioContext)();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(587.33, ctx.currentTime);
              osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
              gain.gain.setValueAtTime(0.08, ctx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(ctx.currentTime);
              osc.stop(ctx.currentTime + 0.5);
            } catch (e) {}

            // In-app Toast alert
            const toastContainer = document.getElementById("inapp-toast-container");
            if (toastContainer) {
              const toast = document.createElement("div");
              toast.className = `inapp-toast ${isEx ? 'toast-exercise' : 'toast-doc'}`;
              toast.setAttribute("role", "alert");
              toast.innerHTML = `
                <div class="inapp-toast-icon-wrap">
                  <i class="fi ${isEx ? 'fi-rr-edit' : 'fi-rr-document'}"></i>
                </div>
                <div class="inapp-toast-body">
                  <div class="inapp-toast-header">
                    <span class="inapp-toast-badge">${isEx ? 'New Exercise' : 'New Notes'}</span>
                  </div>
                  <div class="inapp-toast-title">${escapeHtml(title)}</div>
                  <div class="inapp-toast-desc">${escapeHtml(docData.excerpt || "Added to subject")}</div>
                  <div class="inapp-toast-meta">By ${escapeHtml(author)}</div>
                </div>
                <button type="button" class="inapp-toast-close" aria-label="Dismiss">&times;</button>
              `;
              toast.addEventListener("click", (e) => {
                if (e.target.closest(".inapp-toast-close")) return;
                const cParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
                window.location.href = `editor.html?subject=${encodeURIComponent(currentSubjectId)}${cParam}&docId=${encodeURIComponent(change.doc.id)}`;
              });
              const closeBtn = toast.querySelector(".inapp-toast-close");
              if (closeBtn) {
                closeBtn.addEventListener("click", (e) => {
                  e.stopPropagation();
                  toast.remove();
                });
              }
              setTimeout(() => { if (toast.parentNode) toast.remove(); }, 6500);
              toastContainer.appendChild(toast);
            }

            // Browser/System notification
            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              try {
                new Notification(isEx ? `✏️ New Exercise: ${title}` : `📄 New Notes: ${title}`, {
                  body: `By ${author}\n${docData.excerpt || ""}`,
                  icon: "assets/icon-192.png",
                  badge: "assets/favicon-32x32-light.png",
                  tag: "subject-doc-" + change.doc.id
                });
              } catch (e) {}
            }
          }
        }
      });
    }
    isFirstDocsSnapshot = false;

    const docs = [];
    snapshot.forEach((d) => {
      const data = d.data();
      if (data && data.isPublished !== false) {
        publishedDocIds.add(d.id);
      }
      docs.push({ id: d.id, ...data });
    });

    // On iOS (where Firestore persistence is disabled), an offline snapshot arrives empty with fromCache: true.
    // Don't wipe valid localStorage-cached docs with an empty offline snapshot!
    const isOfflineEmptySnap = docs.length === 0 && (
      (snapshot.metadata && snapshot.metadata.fromCache) ||
      (typeof navigator !== "undefined" && navigator.onLine === false)
    );
    if (isOfflineEmptySnap && allDocumentsCache.length > 0) {
      isDocsLoading = false;
      filterAndRenderDocs();
      return;
    }

    // Sort by createdAt descending (editing a doc should not bump its date or position)
    docs.sort((a, b) => {
      const rawA = a.createdAt || a.updatedAt;
      const rawB = b.createdAt || b.updatedAt;
      const tA = rawA ? (rawA.toMillis ? rawA.toMillis() : new Date(rawA).getTime()) : 0;
      const tB = rawB ? (rawB.toMillis ? rawB.toMillis() : new Date(rawB).getTime()) : 0;
      return tB - tA;
    });

    allDocumentsCache = docs;
    isDocsLoading = false;
    try {
      const lightweight = docs.map((d) => ({
        id: d.id,
        title: d.title,
        excerpt: d.excerpt,
        docType: d.docType,
        isPublished: d.isPublished !== false,
        renderMode: d.renderMode || null,
        coverImage: d.coverImage || null,
        imageCount: d.imageCount || 0,
        authorId: d.authorId,
        authorName: d.authorName,
        authorRole: d.authorRole,
        authorAvatar: d.authorAvatar,
        lastEditorId: d.lastEditorId,
        lastEditorName: d.lastEditorName,
        lastEditorAvatar: d.lastEditorAvatar,
        updatedAt: d.updatedAt && d.updatedAt.toMillis ? d.updatedAt.toMillis() : d.updatedAt,
        createdAt: d.createdAt && d.createdAt.toMillis ? d.createdAt.toMillis() : d.createdAt
      }));
      const cacheStr = JSON.stringify(lightweight);
      try { localStorage.setItem(getSubjectDocsCacheKey(docPath), cacheStr); } catch (e) {}
      try { sessionStorage.setItem(getSubjectDocsCacheKey(docPath), cacheStr); } catch (e) {}
    } catch (e) {}
    filterAndRenderDocs();
  }

  function bindDocumentsListener() {
    if (documentsUnsubscribe) {
      try { documentsUnsubscribe(); } catch (e) {}
      documentsUnsubscribe = null;
    }
    if (docsLoadWatchdog) {
      clearTimeout(docsLoadWatchdog);
      docsLoadWatchdog = null;
    }

    isFirstDocsSnapshot = true;
    docsSnapshotReceived = false;

    if (!db || !currentUser) return;

    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isApproved = currentProfile && (currentProfile.status === "approved" || isSuperAdmin);

    if (!isApproved) {
      if (docsGrid) {
        docsGrid.innerHTML = `
          <div class="docs-empty-state">
            <div class="docs-empty-icon" style="background: #ffe3e3;">
              <i class="fi fi-rr-lock" style="color: #c92a2a;"></i>
            </div>
            <h2 class="docs-empty-title">Pending Administrator Approval</h2>
            <p class="docs-empty-desc">
              Your account is currently waiting for admin approval. Once approved, you will have access to all subject documents and rich text editors.
            </p>
          </div>
        `;
      }
      return;
    }

    const docPath = (currentClassId && currentClassId !== "2ang-aff")
      ? `${currentClassId}_${currentSubjectId}`
      : currentSubjectId;

    // 0ms instant render from persistent localStorage / sessionStorage cache (works offline & across restarts)
    let renderedFromCache = false;
    try {
      const cacheKey = getSubjectDocsCacheKey(docPath);
      const cachedRaw = localStorage.getItem(cacheKey) || sessionStorage.getItem(cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          allDocumentsCache = parsed;
          isDocsLoading = false;
          filterAndRenderDocs();
          renderedFromCache = true;
        }
      }
    } catch (e) {}

    // Offline-ready fallback: read from GlobalOmniSearch's persistent class index (quill_q_search_docs_v5_*)
    // so ANY subject in the class shows its docs immediately offline even if never opened individually!
    if (!renderedFromCache) {
      try {
        const idxClass = currentClassId || "2ang-aff";
        const idxKey = `quill_q_search_docs_v5_${idxClass}`;
        const rawIdx = localStorage.getItem(idxKey) || sessionStorage.getItem(idxKey);
        if (rawIdx) {
          const parsedIdx = JSON.parse(rawIdx);
          const idxItems = parsedIdx && Array.isArray(parsedIdx.items) ? parsedIdx.items : [];
          const fastDocs = idxItems
            .filter((entry) => entry && entry.id && (entry.subjectId === currentSubjectId || entry.subjectId === docPath))
            .map((entry) => ({ ...entry, isPublished: entry.isPublished !== false }));
          if (fastDocs.length > 0) {
            allDocumentsCache = fastDocs;
            isDocsLoading = false;
            filterAndRenderDocs();
            renderedFromCache = true;
          }
        }
      } catch (e) {}
    }

    // Fast 1-read classDocIndex bootstrap when no local cache exists yet (shows grid instantly before full sync)
    if (!renderedFromCache && db) {
      const idxClass = currentClassId || "2ang-aff";
      db.collection("classDocIndex").doc(idxClass).get().then((idxSnap) => {
        if (docsSnapshotReceived || renderedFromCache || !idxSnap || !idxSnap.exists) return;
        const idxData = idxSnap.data() || {};
        const idxItems = Array.isArray(idxData.items) ? idxData.items : (idxData.docs && typeof idxData.docs === "object" ? Object.values(idxData.docs) : null);
        if (!idxItems) return;
        const fastDocs = [];
        idxItems.forEach((entry) => {
          if (!entry || !entry.id) return;
          const entrySubj = entry.subjectId || "";
          if (entrySubj === currentSubjectId || entrySubj === docPath) {
            fastDocs.push({ ...entry, isPublished: entry.isPublished !== false });
          }
        });
        if (fastDocs.length > 0 && !docsSnapshotReceived) {
          allDocumentsCache = fastDocs;
          isDocsLoading = false;
          renderedFromCache = true;
          filterAndRenderDocs();
        }
      }).catch(() => {});
    }

    // Show shimmer skeleton cards only if no cached docs were rendered
    if (!renderedFromCache && docsGrid) {
      isDocsLoading = true;
      const titleVariants = ["", " is-mid", " is-short"];
      docsGrid.setAttribute("aria-busy", "true");
      docsGrid.innerHTML = Array.from({ length: 6 }, (_, i) => `
        <div class="doc-card doc-card-skeleton" aria-hidden="true">
          <div class="doc-card-top">
            <span class="doc-skel doc-skel-badge${i % 2 === 1 ? " is-wide" : ""}"></span>
            <span class="doc-skel doc-skel-pill"></span>
          </div>
          <div class="doc-skel-body">
            <div class="doc-skel doc-skel-title${titleVariants[i % titleVariants.length]}"></div>
            <div class="doc-skel doc-skel-line"></div>
            <div class="doc-skel doc-skel-line is-short"></div>
          </div>
          <div class="doc-skel-footer">
            <div class="doc-skel-author">
              <span class="doc-skel doc-skel-avatar"></span>
              <span class="doc-skel doc-skel-meta"></span>
            </div>
            <span class="doc-skel doc-skel-date"></span>
          </div>
        </div>
      `).join("");
    }

    const docRef = db.collection("subjects").doc(docPath).collection("documents");

    // Watchdog: if onSnapshot stalls (e.g. Safari WebChannel / sleep / slow network), fall back to one-shot .get()
    docsLoadWatchdog = setTimeout(async () => {
      if (docsSnapshotReceived) return;
      try {
        const fallbackSnap = window.QuillNet
          ? await window.QuillNet.withTimeout(docRef.get({ source: "server" }), 7000, "Documents fetch")
          : await docRef.get();
        if (!docsSnapshotReceived && fallbackSnap) {
          processDocsSnapshot(fallbackSnap, docPath);
        }
      } catch (fallbackErr) {
        console.warn("Subject docs watchdog fallback failed:", fallbackErr);
        if (!docsSnapshotReceived && !renderedFromCache) {
          renderDocsErrorState("Connection timed out while fetching documents. Tap Retry to reconnect.");
        }
      }
    }, 8000);

    documentsUnsubscribe = docRef.onSnapshot(
      (snapshot) => {
        processDocsSnapshot(snapshot, docPath);
      },
      (error) => {
        if (docsLoadWatchdog) {
          clearTimeout(docsLoadWatchdog);
          docsLoadWatchdog = null;
        }
        console.error("Firestore document listener error:", error);
        if (error && (error.code === "permission-denied" || error.code === "unauthenticated")) {
          allDocumentsCache = [];
          isDocsLoading = false;
          if (docsGrid) docsGrid.innerHTML = "";
          if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
            window.QuillNet.wipeOfflineCache().finally(() => window.location.replace("index.html"));
          } else {
            try { sessionStorage.clear(); } catch (e) {}
            window.location.replace("index.html");
          }
          return;
        }
        if (!renderedFromCache) {
          renderDocsErrorState(error.message);
        }
      }
    );
  }

  function canViewDraftDoc(doc) {
    if (!doc || doc.isPublished !== false) return true;
    if (isDraftExpired(doc)) {
      purgeExpiredDraft(doc).catch(() => {});
      return false;
    }
    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isTeacher = currentProfile && (currentProfile.role === "teacher" || isSuperAdmin);
    const isAuthor = currentUser && doc.authorId === currentUser.uid;
    return Boolean(isSuperAdmin || isTeacher || isAuthor);
  }

  function filterAndRenderDocs() {
    // Keep the loading skeleton intact while initial Firestore fetch is still in flight
    if (isDocsLoading) return;
    // 0. Hide unpublished drafts from students (authors/teachers/admins still see them)
    const visibleDocs = allDocumentsCache.filter(canViewDraftDoc);

    // 1. Update live counters for both tabs
    const docsList = visibleDocs.filter((d) => (d.docType || "document") !== "exercise");
    const exercisesList = visibleDocs.filter((d) => (d.docType || "document") === "exercise");

    if (tabCountDocs) {
      tabCountDocs.textContent = docsList.length;
      tabCountDocs.classList.toggle("has-items", docsList.length > 0);
    }
    if (tabCountExercises) {
      tabCountExercises.textContent = exercisesList.length;
      tabCountExercises.classList.toggle("has-items", exercisesList.length > 0);
    }
    syncSubjectTabIndicator(false);

    // 2. Select target list based on active tab & always pin drafts to the top
    const rawTarget = activeTab === "exercises" ? exercisesList : docsList;
    const targetList = rawTarget.slice().sort((a, b) => {
      const aDraft = a && a.isPublished === false ? 1 : 0;
      const bDraft = b && b.isPublished === false ? 1 : 0;
      if (aDraft !== bDraft) return bDraft - aDraft;
      return getTimestampMs(b.updatedAt || b.createdAt) - getTimestampMs(a.updatedAt || a.createdAt);
    });

    // 3. Search query filtering
    const q = searchInput ? searchInput.value.toLowerCase().trim() : "";
    if (!q) {
      renderDocumentCards(targetList);
      return;
    }

    const filtered = targetList.filter((doc) => {
      const titleMatch = (doc.title || "").toLowerCase().includes(q);
      const excerptMatch = (doc.excerpt || "").toLowerCase().includes(q);
      const authorMatch = (doc.authorName || "").toLowerCase().includes(q);
      return titleMatch || excerptMatch || authorMatch;
    });

    renderDocumentCards(filtered);
  }

  function showToast(msg, type = "success") {
    const container = document.getElementById("inapp-toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `inapp-toast ${type === "error" ? "toast-error" : ""}`;
    toast.innerHTML = `<span>${escapeHtml(msg)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px)";
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  }

  // Live search filtering
  if (searchInput) {
    searchInput.addEventListener("input", filterAndRenderDocs);
  }

  function initSubjectReadingTheme() {
    const STORAGE_KEY = "quill_doc_reading_theme";
    const VALID_PREFS = new Set(["auto", "paper", "dark", "light"]);
    const mql = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

    function applyTheme() {
      let pref = "auto";
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (VALID_PREFS.has(saved)) pref = saved;
      } catch (e) {}

      const now = new Date();
      const hour = now.getHours() + now.getMinutes() / 60;
      const osDark = Boolean(mql && mql.matches);

      let theme = pref;
      if (pref === "auto") {
        if (osDark || hour >= 21 || hour < 7) {
          theme = "dark";
        } else if (hour >= 17.5) {
          theme = "paper";
        } else {
          theme = "light";
        }
      }

      let warmthSepia = 0;
      let warmthBrightness = 1;
      if (theme === "paper" || (pref === "auto" && theme === "light" && hour >= 16.5)) {
        const progress = Math.min(1, Math.max(0, (hour - 16.5) / 4.5));
        warmthSepia = +(0.04 + progress * 0.1).toFixed(3);
        warmthBrightness = +(1 - progress * 0.05).toFixed(3);
      }

      if (document.body) {
        document.body.setAttribute("data-doc-theme", theme);
      }
      document.documentElement.setAttribute("data-doc-theme", theme);
      const themeIcon = document.getElementById("global-theme-icon");
      if (themeIcon) {
        themeIcon.className = theme === "dark" ? "fi fi-rr-sun" : "fi fi-rr-moon";
      }
      document.documentElement.style.setProperty("--doc-warmth-sepia", String(warmthSepia));
      document.documentElement.style.setProperty("--doc-warmth-brightness", String(warmthBrightness));
    }

    const themeToggleBtn = document.getElementById("btn-global-theme-toggle");
    if (themeToggleBtn && !themeToggleBtn.dataset.bound) {
      themeToggleBtn.dataset.bound = "true";
      themeToggleBtn.addEventListener("click", () => {
        const isDark = document.body.getAttribute("data-doc-theme") === "dark";
        const next = isDark ? "light" : "dark";
        try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
        applyTheme();
      });
    }

    if (mql) {
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", applyTheme);
      } else if (typeof mql.addListener === "function") {
        mql.addListener(applyTheme);
      }
    }
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) applyTheme();
    });

    applyTheme();
    window.setInterval(applyTheme, 60000);
  }

  // =========================================================================
  // Full-Page HTML Import (Gemini "Download code" / Standalone HTML sites)
  // =========================================================================
  function parseHtmlMetadata(htmlText, fallbackFilename) {
    let title = "";
    let excerpt = "";
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, "text/html");
      const titleEl = doc.querySelector("title");
      if (titleEl && titleEl.textContent) {
        title = titleEl.textContent.trim().replace(/\s+/g, " ");
      }
      if (!title) {
        const h1 = doc.querySelector("h1");
        if (h1 && h1.textContent) {
          title = h1.textContent.trim().replace(/\s+/g, " ");
        }
      }
      const metaDesc = doc.querySelector('meta[name="description"]');
      if (metaDesc && metaDesc.getAttribute("content")) {
        excerpt = metaDesc.getAttribute("content").trim().replace(/\s+/g, " ");
      }
      if (!excerpt) {
        const paragraphs = doc.querySelectorAll("p, h2");
        for (const p of paragraphs) {
          const txt = (p.textContent || "").trim().replace(/\s+/g, " ");
          if (txt.length >= 24) {
            excerpt = txt;
            break;
          }
        }
      }
    } catch (e) {}

    if (!title && fallbackFilename) {
      title = fallbackFilename.replace(/\.(html?|txt)$/i, "").replace(/[-_]+/g, " ").trim();
    }
    return {
      title: title.slice(0, 140),
      excerpt: excerpt.slice(0, 180)
    };
  }

  function formatByteSize(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function initHtmlImportModal() {
    const createMenuWrap = document.getElementById("create-menu-wrap");
    const createMenu = document.getElementById("create-action-menu");
    const btnOpen = document.getElementById("menu-item-import-html");
    const modal = document.getElementById("html-import-modal");
    const btnClose = document.getElementById("html-import-modal-close");
    const btnCancel = document.getElementById("html-import-cancel");
    const form = document.getElementById("html-import-form");
    const tabFile = document.getElementById("html-tab-file");
    const tabPaste = document.getElementById("html-tab-paste");
    const paneFile = document.getElementById("html-pane-file");
    const panePaste = document.getElementById("html-pane-paste");
    const dropzone = document.getElementById("html-dropzone");
    const fileInput = document.getElementById("html-file-input");
    const filePill = document.getElementById("html-file-pill");
    const filePillName = document.getElementById("html-file-pill-name");
    const filePillSize = document.getElementById("html-file-pill-size");
    const filePillClear = document.getElementById("html-file-pill-clear");
    const codeTextarea = document.getElementById("html-code-textarea");
    const titleInput = document.getElementById("html-import-title");
    const excerptInput = document.getElementById("html-import-excerpt");
    const typeSelect = document.getElementById("html-import-type");
    const submitBtn = document.getElementById("html-import-submit");
    const submitText = document.getElementById("html-import-submit-text");

    if (!modal || !form) return;

    function toggleCreateMenu(forceOpen) {
      if (!createMenu || !btnCreateDoc) return;
      const shouldOpen = typeof forceOpen === "boolean"
        ? forceOpen
        : createMenu.classList.contains("view-hidden");
      createMenu.classList.toggle("view-hidden", !shouldOpen);
      btnCreateDoc.setAttribute("aria-expanded", String(shouldOpen));
      btnCreateDoc.classList.toggle("is-menu-open", shouldOpen);
    }

    if (btnCreateDoc && createMenu) {
      btnCreateDoc.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleCreateMenu();
      });

      const menuItemCreateDoc = document.getElementById("menu-item-create-doc");
      if (menuItemCreateDoc) {
        menuItemCreateDoc.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleCreateMenu(false);
          await tryNavigateToCreate(menuItemCreateDoc.href);
        });
      }

      document.addEventListener("click", (e) => {
        if (createMenuWrap && !createMenuWrap.contains(e.target) && !e.target.closest("#create-action-menu")) {
          toggleCreateMenu(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !createMenu.classList.contains("view-hidden")) {
          toggleCreateMenu(false);
        }
      });
    }

    let importMode = "file"; // "file" | "paste"
    let loadedFileHtml = "";
    let loadedFileName = "";
    let isPublishing = false;

    function setMode(mode) {
      importMode = mode;
      const isFile = mode === "file";
      if (tabFile) {
        tabFile.classList.toggle("active", isFile);
        tabFile.setAttribute("aria-selected", String(isFile));
      }
      if (tabPaste) {
        tabPaste.classList.toggle("active", !isFile);
        tabPaste.setAttribute("aria-selected", String(!isFile));
      }
      if (paneFile) paneFile.classList.toggle("view-hidden", !isFile);
      if (panePaste) panePaste.classList.toggle("view-hidden", isFile);
    }

    function clearSelectedFile() {
      loadedFileHtml = "";
      loadedFileName = "";
      if (fileInput) fileInput.value = "";
      if (filePill) filePill.classList.add("view-hidden");
      if (dropzone) dropzone.classList.remove("has-file");
    }

    function openModal() {
      if (!canImportHtmlPages()) {
        showToast("Only teachers and administrators can import full HTML pages.", "error");
        return;
      }
      clearSelectedFile();
      if (codeTextarea) codeTextarea.value = "";
      if (titleInput) titleInput.value = "";
      if (excerptInput) excerptInput.value = "";
      if (typeSelect) typeSelect.value = activeTab === "exercises" ? "exercise" : "document";
      setMode("file");
      modal.classList.remove("view-hidden");
    }

    function closeModal() {
      if (isPublishing) return;
      modal.classList.add("view-hidden");
    }

    function handleHtmlFile(file) {
      if (!file) return;
      const isHtml = /\.html?$/i.test(file.name) || (file.type && file.type.includes("html"));
      if (!isHtml) {
        showToast("Please select an .html or .htm file.", "error");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast("HTML file is too large (max 10 MB).", "error");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        loadedFileHtml = String(reader.result || "");
        loadedFileName = file.name;
        if (filePillName) filePillName.textContent = file.name;
        if (filePillSize) filePillSize.textContent = formatByteSize(file.size);
        if (filePill) filePill.classList.remove("view-hidden");
        if (dropzone) dropzone.classList.add("has-file");

        const meta = parseHtmlMetadata(loadedFileHtml, file.name);
        if (titleInput && !titleInput.value.trim() && meta.title) {
          titleInput.value = meta.title;
        }
        if (excerptInput && !excerptInput.value.trim() && meta.excerpt) {
          excerptInput.value = meta.excerpt;
        }
      };
      reader.onerror = () => {
        showToast("Could not read the selected file.", "error");
      };
      reader.readAsText(file);
    }

    if (btnOpen) {
      btnOpen.addEventListener("click", () => {
        toggleCreateMenu(false);
        openModal();
      });
    }
    if (btnClose) btnClose.addEventListener("click", closeModal);
    if (btnCancel) btnCancel.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("view-hidden")) {
        closeModal();
      }
    });

    if (tabFile) tabFile.addEventListener("click", () => setMode("file"));
    if (tabPaste) tabPaste.addEventListener("click", () => setMode("paste"));
    if (filePillClear) filePillClear.addEventListener("click", clearSelectedFile);

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        if (fileInput.files && fileInput.files[0]) {
          handleHtmlFile(fileInput.files[0]);
        }
      });
    }

    if (dropzone) {
      ["dragenter", "dragover"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach((evt) => {
        dropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (files && files[0]) {
          handleHtmlFile(files[0]);
        }
      });
    }

    if (codeTextarea) {
      codeTextarea.addEventListener("paste", () => {
        setTimeout(() => {
          const val = codeTextarea.value.trim();
          if (!val) return;
          const meta = parseHtmlMetadata(val, "");
          if (titleInput && !titleInput.value.trim() && meta.title) {
            titleInput.value = meta.title;
          }
          if (excerptInput && !excerptInput.value.trim() && meta.excerpt) {
            excerptInput.value = meta.excerpt;
          }
        }, 30);
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isPublishing || !db || !currentUser) return;

      const rawHtml = (importMode === "file" ? loadedFileHtml : (codeTextarea ? codeTextarea.value : "")).trim();
      if (!rawHtml) {
        showToast(importMode === "file" ? "Please upload an .html file first." : "Please paste your HTML code first.", "error");
        return;
      }

      const title = (titleInput ? titleInput.value : "").trim() || "Untitled Web Page";
      const parsedMeta = parseHtmlMetadata(rawHtml, loadedFileName);
      const excerpt = (excerptInput ? excerptInput.value : "").trim() || parsedMeta.excerpt || "Interactive full-page HTML study guide.";
      const docType = (typeSelect ? typeSelect.value : "document") === "exercise" ? "exercise" : "document";

      isPublishing = true;
      if (submitBtn) submitBtn.disabled = true;
      if (submitText) submitText.textContent = "Publishing...";

      try {
        const htmlBytes = new Blob([rawHtml]).size;
        let htmlContent = null;
        let htmlUrl = null;

        // Store directly in Firestore when <= 700 KB (fast & offline-ready), else upload to R2
        if (htmlBytes <= 700 * 1024) {
          htmlContent = rawHtml;
        } else {
          if (submitText) submitText.textContent = "Uploading large HTML...";
          const uploadEndpoint = ((window.firebaseConfig && window.firebaseConfig.pushEndpoint) || "https://quill-push-dispatcher.dodchadam.workers.dev").replace(/\/+$/, "") + "/upload";
          const htmlBlob = new Blob([rawHtml], { type: "text/html;charset=utf-8" });
          const fd = new FormData();
          fd.append("file", htmlBlob, loadedFileName || "page.html");
          const res = await fetch(uploadEndpoint, { method: "POST", body: fd });
          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(errJson.error || `Upload failed (${res.status})`);
          }
          const uploaded = await res.json();
          if (!uploaded || !uploaded.url) {
            throw new Error("Upload did not return a file URL.");
          }
          htmlUrl = uploaded.url;
        }

        const docPath = (currentClassId && currentClassId !== "2ang-aff")
          ? `${currentClassId}_${currentSubjectId}`
          : currentSubjectId;

        const payload = {
          title,
          excerpt,
          docType,
          renderMode: "html_page",
          htmlSize: htmlBytes,
          htmlFileName: loadedFileName || "page.html",
          subjectId: currentSubjectId,
          classId: currentClassId || (currentProfile ? currentProfile.classId : "2ang-aff") || "2ang-aff",
          authorId: currentUser.uid,
          authorName: currentProfile?.displayName || currentUser.displayName || "Student",
          authorRole: currentProfile?.role || "student",
          authorAvatar: currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg",
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        if (htmlContent !== null) {
          payload.htmlContent = htmlContent;
        } else if (htmlUrl) {
          payload.htmlUrl = htmlUrl;
        }

        const newDocRef = await db.collection("subjects").doc(docPath).collection("documents").add(payload);

        // Best-effort sync lightweight classDocIndex & clear Home sessionStorage cache
        try {
          const idxClass = payload.classId || "2ang-aff";
          try { sessionStorage.removeItem("quill_q_search_docs_v5_" + idxClass); } catch (e) {}
          const idxRef = db.collection("classDocIndex").doc(idxClass);
          const idxSnap = await idxRef.get();
          if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
            const subObj = typeof getSubjectById === "function" ? getSubjectById(currentSubjectId, idxClass) : null;
            const nowMs = Date.now();
            const entry = {
              id: newDocRef.id,
              subjectId: currentSubjectId,
              subjectName: (subObj && subObj.name) || currentSubjectId,
              classId: idxClass,
              title,
              excerpt: payload.excerpt || "",
              docType: docType === "exercise" ? "exercise" : "doc",
              renderMode: "html_page",
              coverImage: null,
              authorName: payload.authorName || "Faculty",
              createdAt: nowMs,
              updatedAt: nowMs
            };
            const nextItems = [entry, ...idxSnap.data().items].slice(0, 300);
            idxRef.set({
              version: 2,
              items: nextItems,
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => {});
          }
        } catch (idxErr) {}

        // Broadcast background push notification to class devices
        if (typeof broadcastPushNotification === "function") {
          const isEx = docType === "exercise";
          const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
          const subObj = typeof getSubjectById === "function" ? getSubjectById(currentSubjectId, currentClassId) : null;
          const subName = (subObj && subObj.name) || currentSubjectId;
          broadcastPushNotification({
            title: isEx ? `🌐 New Interactive Exercise: ${title}` : `🌐 New Study Guide: ${title}`,
            body: `${subName} • Added by ${payload.authorName}`,
            url: `editor.html?subject=${encodeURIComponent(currentSubjectId)}${classQ}&docId=${encodeURIComponent(newDocRef.id)}`,
            targetView: "subject"
          });
        }

        isPublishing = false;
        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = "Publish Full Page";
        closeModal();

        const classParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
        window.location.href = `editor.html?subject=${encodeURIComponent(currentSubjectId)}${classParam}&docId=${encodeURIComponent(newDocRef.id)}`;
      } catch (err) {
        console.error("Failed to publish HTML page:", err);
        showToast("Failed to publish page: " + (err.message || err), "error");
        isPublishing = false;
        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = "Publish Full Page";
      }
    });
  }

  // Initialization lifecycle
  document.addEventListener("DOMContentLoaded", () => {
    initSubjectReadingTheme();
    initHtmlImportModal();
    // Bind Tab Switching Events
    if (tabBtnDocs) {
      tabBtnDocs.addEventListener("click", () => switchTab("docs"));
    }
    if (tabBtnExercises) {
      tabBtnExercises.addEventListener("click", () => switchTab("exercises"));
    }

    // 1. Determine class and subject from query parameters
    currentClassId = getQueryParam("class") || "";
    const querySub = getQueryParam("id") || getQueryParam("subject");
    if (querySub) {
      const resolvedSub = typeof getSubjectById === "function" ? getSubjectById(querySub, currentClassId) : null;
      currentSubjectId = resolvedSub ? resolvedSub.id : querySub;
    }

    initSubjectDropdown();
    renderSubjectHero(currentSubjectId);

    // 2. Initialize Firebase
    if (typeof initFirebase === "function") {
      const fb = initFirebase();
      auth = fb.auth;
      db = fb.db;
      if (window.AcademicRegistry && typeof window.AcademicRegistry.bindFirestoreAcademicStructure === "function") {
        window.AcademicRegistry.bindFirestoreAcademicStructure(db);
      }
    }

    if (window.AcademicRegistry && typeof window.AcademicRegistry.onAcademicStructureChange === "function") {
      window.AcademicRegistry.onAcademicStructureChange(() => {
        const prevSubjectId = currentSubjectId;
        if (querySub && typeof getSubjectById === "function") {
          const resolved = getSubjectById(querySub, currentClassId);
          if (resolved) currentSubjectId = resolved.id;
        }
        initClassDropdown();
        initSubjectDropdown();
        renderSubjectHero(currentSubjectId);
        if (currentUser && currentSubjectId !== prevSubjectId) {
          bindDocumentsListener();
        }
      });
    }

    // 3. Auth state listener
    if (auth) {
      auth.onAuthStateChanged(async (user) => {
        if (!user) {
          // Not signed in -> return to main index dashboard
          window.location.href = "index.html";
          return;
        }

        currentUser = user;

        // Live revocation watcher while browsing Subject Hub
        try {
          db.collection("users").doc(user.uid).onSnapshot((uSnap) => {
            if (!uSnap.exists) return;
            const uData = uSnap.data();
            if (!uData) return;
            currentProfile = uData;
            try { localStorage.setItem("quill_q_profile", JSON.stringify(uData)); } catch (e) {}
            if (uData.status !== "approved" && !isSuperAdminUser(uData, user)) {
              if (documentsUnsubscribe) { try { documentsUnsubscribe(); } catch (e) {} }
              allDocumentsCache = [];
          isDocsLoading = false;
              if (docsGrid) docsGrid.innerHTML = "";
              if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
                window.QuillNet.wipeOfflineCache().finally(() => window.location.replace("index.html"));
              } else {
                try { sessionStorage.clear(); } catch (e) {}
                window.location.replace("index.html");
              }
            }
          });
        } catch (e) {}

        // Fetch User Profile from Firestore (with localStorage cache fallback so network blips don't mark user pending)
        let cachedProfile = null;
        try {
          const raw = localStorage.getItem("quill_q_profile");
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && (!parsed.uid || parsed.uid === user.uid)) {
              cachedProfile = parsed;
            }
          }
        } catch (e) {}

        // Fast path: if cachedProfile is already approved, don't block subject grid render on a profile round-trip.
        // The live onSnapshot revocation watcher above immediately refreshes profile & enforces any revocation.
        const hasApprovedCachedProfile = Boolean(
          cachedProfile && (cachedProfile.status === "approved" || isSuperAdminUser(cachedProfile, user))
        );
        if (hasApprovedCachedProfile) {
          currentProfile = cachedProfile;
        } else {
          try {
            const userRef = db.collection("users").doc(user.uid);
            const userDoc = window.QuillNet
              ? await window.QuillNet.fetchDocResilient(userRef, 8000)
              : await userRef.get();
            if (userDoc.exists) {
              currentProfile = userDoc.data();
              try { localStorage.setItem("quill_q_profile", JSON.stringify(currentProfile)); } catch (e) {}
              if (currentProfile.status !== "approved" && !isSuperAdminUser(currentProfile, user)) {
                if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
                  await window.QuillNet.wipeOfflineCache();
                } else {
                  try { sessionStorage.clear(); } catch (e) {}
                }
                window.location.replace("index.html");
                return;
              }
            } else if (cachedProfile) {
              currentProfile = cachedProfile;
            } else {
              currentProfile = {
                displayName: user.displayName || user.email.split("@")[0],
                email: user.email,
                role: "student",
                status: "pending"
              };
            }
          } catch (e) {
            console.warn("Could not load user profile:", e);
            currentProfile = cachedProfile || {
              email: user.email,
              role: isSuperAdminUser(null, user) ? "admin" : "student",
              status: isSuperAdminUser(null, user) ? "approved" : "pending"
            };
          }
        }

        // Auto-recover connection when network comes back online
        window.addEventListener("online", () => {
          if (currentUser && !docsSnapshotReceived) {
            bindDocumentsListener();
          }
        });

        // If class wasn't explicitly provided in the URL query, use the user's profile class
        if (!currentClassId && currentProfile) {
          currentClassId = currentProfile.classId || (Array.isArray(currentProfile.teachingClasses) && currentProfile.teachingClasses[0]) || "";
        }
        initClassDropdown();
        initSubjectDropdown();
        renderSubjectHero(currentSubjectId);

        // Update nav bar user info
        if (navName) navName.textContent = currentProfile.displayName || user.displayName || "Student";
        if (navRole) navRole.textContent = currentProfile.role || "Student";
        if (navAvatar) {
          const avatarUrl = currentProfile?.photoURL || currentProfile?.avatarUrl || user.photoURL || "assets/avatar.jpg";
          navAvatar.src = avatarUrl;
          navAvatar.referrerPolicy = "no-referrer";
          navAvatar.onerror = () => { navAvatar.src = "assets/avatar.jpg"; };
        }

        // Bind real-time documents listener
        bindDocumentsListener();
        if (typeof initPdfImportModal === "function") initPdfImportModal();
      });
    }
  });

  let pdfImportModalBound = false;
  function initPdfImportModal() {
    if (pdfImportModalBound) return;
    const menuBtn = document.getElementById("menu-item-import-pdf");
    const createMenu = document.getElementById("create-action-menu");
    const modal = document.getElementById("pdf-import-modal");
    const closeBtn = document.getElementById("btn-close-pdf-import");
    const cancelBtn = document.getElementById("btn-cancel-pdf-import");
    const form = document.getElementById("pdf-import-form");
    const titleInput = document.getElementById("pdf-import-title");
    const fileInput = document.getElementById("pdf-import-file");
    const dropzone = document.getElementById("pdf-dropzone");
    const dropLabel = document.getElementById("pdf-dropzone-label");
    const dropMeta = document.getElementById("pdf-dropzone-meta");
    const statusEl = document.getElementById("pdf-import-status");
    const submitBtn = document.getElementById("btn-submit-pdf-import");
    const submitText = document.getElementById("btn-submit-pdf-text");
    if (!menuBtn || !modal || !form) return;
    pdfImportModalBound = true;
    let selectedPdfFile = null;

    const MAX_PDF_BYTES = 5 * 1024 * 1024;
    const PDF_DAILY_LIMIT = 3;
    const QUOTA_KEY = "quill_q_pdf_doc_uploads_v1";
    const UPLOAD_ENDPOINT = "https://quill-push-dispatcher.dodchadam.workers.dev/upload";

    const getRecentUploads = () => {
      try {
        const arr = JSON.parse(localStorage.getItem(QUOTA_KEY) || "[]");
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        return Array.isArray(arr) ? arr.filter((t) => typeof t === "number" && t >= cutoff) : [];
      } catch (e) {
        return [];
      }
    };

    const resetDropzone = () => {
      selectedPdfFile = null;
      if (dropzone) dropzone.classList.remove("is-dragover", "has-file");
      if (dropLabel) dropLabel.innerHTML = `<strong>Drop your PDF here</strong>, or click to browse`;
      if (dropMeta) dropMeta.textContent = "Max 5 MB • 3 PDFs / 24h";
    };

    const setPickedFile = (f) => {
      if (!f) {
        resetDropzone();
        return;
      }
      selectedPdfFile = f;
      if (dropzone) dropzone.classList.add("has-file");
      if (dropLabel) dropLabel.textContent = f.name;
      if (dropMeta) dropMeta.textContent = `${(f.size / (1024 * 1024)).toFixed(2)} MB • Click or drop to replace`;
      if (titleInput && !titleInput.value.trim()) {
        titleInput.value = f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 120);
      }
    };

    const closeModal = () => {
      modal.classList.add("view-hidden");
      form.reset();
      resetDropzone();
      if (statusEl) statusEl.textContent = "";
      if (submitBtn) submitBtn.disabled = false;
      if (submitText) submitText.textContent = "Upload & Preview";
    };

    menuBtn.addEventListener("click", () => {
      if (createMenu) createMenu.classList.add("view-hidden");
      modal.classList.remove("view-hidden");
      if (statusEl) {
        const isAdmin = isSuperAdminUser(currentProfile, currentUser);
        const used = getRecentUploads().length;
        statusEl.textContent = isAdmin
          ? "Admin: unlimited PDF uploads (max 5 MB each)."
          : `${Math.max(0, PDF_DAILY_LIMIT - used)} of ${PDF_DAILY_LIMIT} PDF uploads left today.`;
      }
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const f = fileInput.files && fileInput.files[0];
        setPickedFile(f || null);
      });
    }

    if (dropzone) {
      const prevent = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      };
      ["dragenter", "dragover"].forEach((evt) => {
        dropzone.addEventListener(evt, (ev) => {
          prevent(ev);
          dropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "dragend"].forEach((evt) => {
        dropzone.addEventListener(evt, (ev) => {
          prevent(ev);
          dropzone.classList.remove("is-dragover");
        });
      });
      dropzone.addEventListener("drop", (ev) => {
        prevent(ev);
        dropzone.classList.remove("is-dragover");
        const dropped = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (dropped) setPickedFile(dropped);
      });
      dropzone.addEventListener("keydown", (ev) => {
        if ((ev.key === "Enter" || ev.key === " ") && fileInput) {
          ev.preventDefault();
          fileInput.click();
        }
      });
    }

    let uploading = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (uploading || !db || !currentUser) return;
      const title = (titleInput ? titleInput.value : "").trim();
      const file = selectedPdfFile || (fileInput && fileInput.files ? fileInput.files[0] : null);
      if (!title || !file) {
        showToast("Please enter a title and select a PDF file.", "error");
        return;
      }

      const isAdmin = isSuperAdminUser(currentProfile, currentUser);
      const recent = getRecentUploads();
      if (!isAdmin && recent.length >= PDF_DAILY_LIMIT) {
        showToast("Daily limit reached (3 PDFs per 24 hours). Try again later.", "error");
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        showToast("PDF is too large. Maximum allowed size is 5 MB.", "error");
        return;
      }

      // Security: verify real PDF magic bytes (%PDF-) before uploading!
      try {
        const headBuf = await file.slice(0, 5).arrayBuffer();
        const h = new Uint8Array(headBuf);
        const validSig = h.length === 5 && h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46 && h[4] === 0x2D;
        if (!validSig) {
          showToast("Invalid file: not a real PDF document.", "error");
          return;
        }
      } catch (sigErr) {
        showToast("Could not read PDF file.", "error");
        return;
      }

      uploading = true;
      if (submitBtn) submitBtn.disabled = true;
      if (submitText) submitText.textContent = "Uploading...";
      if (statusEl) statusEl.textContent = `Uploading ${(file.size / (1024 * 1024)).toFixed(2)} MB securely for preview...`;

      try {
        const fd = new FormData();
        fd.append("file", file, file.name);
        const res = await fetch(UPLOAD_ENDPOINT, { method: "POST", body: fd });
        const json = await res.json();
        if (!res.ok || !json || !json.url || !/^https:\/\//.test(json.url)) {
          throw new Error((json && json.error) || "Upload failed");
        }

        const docPath = getSubjectDocPath();
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        const docType = activeTab === "exercises" ? "exercise" : "doc";
        const payload = {
          title,
          excerpt: `PDF Document • ${sizeMb} MB`,
          docType,
          renderMode: "pdf_doc",
          pdfUrl: json.url,
          pdfSize: file.size,
          pdfFileName: file.name,
          isPublished: false,
          notificationSent: false,
          subjectId: currentSubjectId,
          classId: currentClassId || (currentProfile ? currentProfile.classId : "2ang-aff") || "2ang-aff",
          authorId: currentUser.uid,
          authorName: (currentProfile && currentProfile.displayName) || currentUser.displayName || "Student",
          authorRole: (currentProfile && currentProfile.role) || "student",
          authorAvatar: (currentProfile && (currentProfile.photoURL || currentProfile.avatarUrl)) || currentUser.photoURL || "assets/avatar.jpg",
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const newDocRef = await db.collection("subjects").doc(docPath).collection("documents").add(payload);

        if (!isAdmin) {
          recent.push(Date.now());
          try { localStorage.setItem(QUOTA_KEY, JSON.stringify(recent)); } catch (e) {}
        }

        // Register as unpublished draft in /draftRegistry (published only after preview!)
        try {
          const subObj = typeof getSubjectById === "function" ? getSubjectById(currentSubjectId, payload.classId) : null;
          await db.collection("draftRegistry").doc(newDocRef.id).set({
            id: newDocRef.id,
            title,
            excerpt: payload.excerpt,
            docType: payload.docType,
            renderMode: "pdf_doc",
            subjectId: currentSubjectId,
            subjectName: (subObj && subObj.name) || currentSubjectId,
            classId: payload.classId,
            authorId: payload.authorId,
            authorName: payload.authorName,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        } catch (drErr) {}

        closeModal();
        const classParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
        window.location.href = `editor.html?subject=${encodeURIComponent(currentSubjectId)}${classParam}&docId=${encodeURIComponent(newDocRef.id)}`;
      } catch (err) {
        console.error("PDF import error:", err);
        showToast("PDF upload failed: " + (err.message || err), "error");
        if (statusEl) statusEl.textContent = "Upload failed. Please try again.";
      } finally {
        uploading = false;
        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = "Upload & Preview";
      }
    });
  }
})();
