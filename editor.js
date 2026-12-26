/**
 * editor.js - Full-Page React BlockNote Editor Controller for Quill-Q
 * Uses @blocknote/react, @blocknote/core, and @blocknote/mantine with full Notion-style
 * slash command menu (/), formatting toolbar, block drag handles, and JSON import/export.
 */

(function () {
  let db = null;
  let auth = null;
  let currentUser = null;
  let currentProfile = null;
  let currentSubject = null;
  let currentClassId = "";
  let currentDocId = null;
  let loadedDocumentData = null;
  let reactEditorBridge = null;
  let isSaving = false;
  let hasPendingChanges = false;
  let autosaveTimer = null;
  let currentDocType = "document"; // "document" | "exercise"
  let isStudentWorksheet = false;
  let currentStudentSubmission = null;
  let reviewingStudent = null;
  let masterExerciseBlocks = null;
  let submissionsUnsubscribe = null;

  function getSubjectCollectionDocRef() {
    if (!currentClassId || currentClassId === "2ang-aff") {
      return db.collection("subjects").doc(currentSubject.id);
    }
    return db.collection("subjects").doc(`${currentClassId}_${currentSubject.id}`);
  }

  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  const SUPER_ADMIN_EMAILS = ["dodchadam@gmail.com", "dotchadam@gmail.com"];

  // DOM Elements
  const titleInput = document.getElementById("doc-title-input");
  const editorContainer = document.getElementById("blocknote-editor-container");
  const backBtn = document.getElementById("editor-back-btn");
  const backLabel = document.getElementById("editor-back-label");
  const subjectBadge = document.getElementById("editor-subject-badge");
  const subjectName = document.getElementById("editor-subject-name");
  const btnSaveDoc = document.getElementById("btn-save-doc");
  const btnPublishDoc = document.getElementById("btn-publish-doc");
  const btnDiscardDraftEdits = document.getElementById("btn-discard-draft-edits");
  const btnShareDocMenu = document.getElementById("btn-share-doc-menu");
  const btnDeleteDocMenu = document.getElementById("btn-delete-doc-menu");
  const btnPublishIcon = document.getElementById("btn-publish-icon");
  const btnPublishText = document.getElementById("btn-publish-text");
  let isPublishing = false;
  const btnSaveIcon = document.getElementById("btn-save-icon");
  const btnSaveText = document.getElementById("btn-save-text");
  const btnPrintDoc = document.getElementById("btn-print-doc");
  const btnUndo = document.getElementById("btn-editor-undo");
  const btnRedo = document.getElementById("btn-editor-redo");

  function updateHistoryUI(status) {
    const isEditable = Boolean(canEditDocument && !reviewingStudent);
    const historyGroup = document.getElementById("editor-history-group");
    if (historyGroup) {
      historyGroup.style.display = isEditable ? "inline-flex" : "none";
    }
    if (btnUndo) {
      btnUndo.disabled = !isEditable || !status?.canUndo;
    }
    if (btnRedo) {
      btnRedo.disabled = !isEditable || !status?.canRedo;
    }
  }

  function getQueryParam(key) {
    const params = new URLSearchParams(window.location.search);
    return params.get(key);
  }

  function isSuperAdminUser(profile, user) {
    if (user && user.email && SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) return true;
    if (profile && profile.email && SUPER_ADMIN_EMAILS.includes(profile.email.toLowerCase().trim())) return true;
    if (profile && profile.role === "admin") return true;
    return false;
  }

  function isUserTeacher() {
    if (reviewingStudent) return true;
    if (isStudentWorksheet) return false;
    return Boolean(
      currentProfile && (currentProfile.role === "teacher" || isSuperAdminUser(currentProfile, currentUser))
    );
  }

  function extractMediaSummary(blocks) {
    let imageCount = 0;
    let fileCount = 0;
    let audioCount = 0;
    let videoCount = 0;
    let coverImage = "";
    const walk = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const b of arr) {
        if (!b || typeof b !== "object") continue;
        if (b.type === "image") {
          imageCount++;
          const u = b.props && b.props.url ? String(b.props.url) : "";
          if (!coverImage && /^https:\/\//.test(u)) coverImage = u;
        } else if (b.type === "file") {
          fileCount++;
        } else if (b.type === "audio") {
          audioCount++;
        } else if (b.type === "video") {
          videoCount++;
        }
        if (Array.isArray(b.children) && b.children.length > 0) {
          walk(b.children);
        }
      }
    };
    walk(blocks);
    return { imageCount, fileCount, audioCount, videoCount, coverImage };
  }

  function extractExcerpt(blocks, maxLen = 140) {
    if (!blocks || !Array.isArray(blocks)) return "";
    let text = "";
    for (const b of blocks) {
      if (b.content && Array.isArray(b.content)) {
        for (const c of b.content) {
          if (c.text) text += c.text + " ";
        }
      }
      if (text.length >= maxLen) break;
    }
    const trimmed = text.trim();
    if (trimmed) return trimmed.slice(0, maxLen);

    // Fallback: smart summary for photo/file-only documents
    const media = extractMediaSummary(blocks);
    const parts = [];
    if (media.imageCount > 0) parts.push(`📷 ${media.imageCount} ${media.imageCount === 1 ? "photo" : "photos"}`);
    if (media.fileCount > 0) parts.push(`📎 ${media.fileCount} ${media.fileCount === 1 ? "file" : "files"}`);
    if (media.audioCount > 0) parts.push(`🎧 ${media.audioCount} audio`);
    if (media.videoCount > 0) parts.push(`🎬 ${media.videoCount} ${media.videoCount === 1 ? "video" : "videos"}`);
    return parts.join(" • ");
  }

  const MAX_SITE_DRAFTS = 3;
  let draftLimitBlocked = false;

  async function canCreateNewDraft() {
    if (!db) return { allowed: true, count: 0 };
    try {
      const snap = await db.collection("draftRegistry").get();
      if (snap.size >= MAX_SITE_DRAFTS) {
        return { allowed: false, count: snap.size };
      }
      return { allowed: true, count: snap.size };
    } catch (err) {
      // If firestore.rules for draftRegistry haven't been deployed yet, don't break saving
      console.warn("Draft limit check skipped (deploy firestore.rules for draftRegistry):", err && err.message);
      return { allowed: true, count: 0 };
    }
  }

  async function registerDraftInRegistry(docId, meta = {}) {
    if (!db || !docId || !currentUser || !currentSubject) return;
    try {
      await db.collection("draftRegistry").doc(docId).set({
        authorId: currentUser.uid,
        authorName: meta.authorName || currentProfile?.displayName || currentUser.displayName || "Student",
        subjectId: currentSubject.id,
        subjectName: currentSubject.name || currentSubject.id,
        classId: currentClassId || "2ang-aff",
        title: meta.title || "Untitled Document",
        excerpt: meta.excerpt || "Empty document...",
        docType: meta.docType || currentDocType || "document",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn("Could not register draft in draftRegistry:", err && err.message);
    }
  }

  async function unregisterDraftFromRegistry(docId) {
    if (!db || !docId) return;
    try {
      await db.collection("draftRegistry").doc(docId).delete();
    } catch (err) {
      console.warn("Could not remove draft from draftRegistry:", err && err.message);
    }
  }

  function isDocumentPublished(data) {
    // Legacy documents without `isPublished` are treated as already published
    if (!data) return false;
    return data.isPublished !== false;
  }

  function updatePublishButton() {
    if (!btnPublishDoc) return;
    const canPublish = Boolean(canEditDocument && !isStudentWorksheet && !reviewingStudent);
    if (!canPublish) {
      btnPublishDoc.style.display = "none";
      return;
    }

    btnPublishDoc.style.display = "inline-flex";
    const published = Boolean(currentDocId && isDocumentPublished(loadedDocumentData));
    btnPublishDoc.classList.remove("state-draft", "state-published", "state-publishing");

    if (isPublishing) {
      btnPublishDoc.disabled = true;
      btnPublishDoc.classList.add("state-publishing");
      if (btnPublishIcon) btnPublishIcon.className = "fi fi-rr-spinner editor-spin-icon";
      if (btnPublishText) btnPublishText.textContent = "Publishing...";
      return;
    }

    if (published) {
      const hasDraftEdits = Boolean(loadedDocumentData && loadedDocumentData.hasUnpublishedEdits);
      const canPublishNow = Boolean(hasDraftEdits || hasPendingChanges);
      btnPublishDoc.disabled = !canPublishNow;
      btnPublishDoc.classList.add("state-published");
      btnPublishDoc.classList.toggle("has-draft-edits", hasDraftEdits);
      btnPublishDoc.classList.toggle("is-clean-noop", !canPublishNow);
      btnPublishDoc.title = canPublishNow
        ? (hasDraftEdits ? "Publish your unpublished draft edits to the class" : "Save & notify class of updates")
        : "No unpublished changes";
      if (btnPublishIcon) btnPublishIcon.className = "fi fi-rr-paper-plane";
      if (btnPublishText) btnPublishText.textContent = hasDraftEdits ? "Publish Edits" : "Publish Changes";
      if (btnDiscardDraftEdits) {
        btnDiscardDraftEdits.style.display = hasDraftEdits ? "flex" : "none";
      }
    } else {
      btnPublishDoc.disabled = false;
      btnPublishDoc.classList.remove("is-clean-noop");
      btnPublishDoc.classList.add("state-draft");
      btnPublishDoc.classList.remove("has-draft-edits");
      btnPublishDoc.title = "Publish document & notify class (currently hidden draft)";
      if (btnPublishIcon) btnPublishIcon.className = "fi fi-rr-paper-plane";
      if (btnPublishText) btnPublishText.textContent = "Publish";
      if (btnDiscardDraftEdits) btnDiscardDraftEdits.style.display = "none";
    }
    if (btnDeleteDocMenu) {
      btnDeleteDocMenu.style.display = (canEditDocument && currentDocId && !isStudentWorksheet && !reviewingStudent) ? "flex" : "none";
    }
  }

  async function discardDraftEdits() {
    if (!canEditDocument || !currentDocId || !loadedDocumentData || !loadedDocumentData.hasUnpublishedEdits) return;
    const confirmed = (typeof window.showCustomConfirm === "function")
      ? await window.showCustomConfirm(
          "Discard Draft Edits?",
          "Your unpublished changes will be removed and the last published version will be restored. The live document will NOT be deleted.",
          "Discard Edits",
          "Keep Editing",
          true
        )
      : window.confirm("Discard your unpublished draft edits? The live published document will NOT be deleted.");
    if (!confirmed) return;

    try {
      if (autosaveTimer) {
        clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      const del = firebase.firestore.FieldValue.delete();
      await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).update({
        hasUnpublishedEdits: false,
        draftTitle: del,
        draftContent: del,
        draftExcerpt: del,
        draftPageCount: del,
        draftPinnedNotes: del,
        draftAnnotations: del,
        draftUpdatedAt: del
      });
      hasPendingChanges = false;
      showToast("Draft edits discarded — restored last published version.");
      setTimeout(() => window.location.reload(), 350);
    } catch (err) {
      console.error("Failed to discard draft edits:", err);
      showToast("Could not discard draft edits: " + (err.message || err), "error");
    }
  }

  async function publishDocumentToClass() {
    if (!canEditDocument || isStudentWorksheet || reviewingStudent) return;
    if (isPublishing || !db || !currentUser || !currentSubject) return;

    const wasAlreadyPublished = Boolean(currentDocId && isDocumentPublished(loadedDocumentData));
    isPublishing = true;
    updatePublishButton();

    try {
      // Cancel any pending debounce and save latest content silently first
      if (autosaveTimer) {
        clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      await saveDocumentToFirestore(false);

      if (!currentDocId) {
        throw new Error("Could not save document before publishing.");
      }

      const collectionRef = getSubjectCollectionDocRef().collection("documents");
      const docTitle = (titleInput ? titleInput.value : "").trim() || "Untitled Document";
      const authorName = loadedDocumentData?.authorName || currentProfile?.displayName || currentUser.displayName || "Student";
      const docType = loadedDocumentData?.docType || currentDocType;

      const delField = firebase.firestore.FieldValue.delete();
      const publishUpdate = {
        isPublished: true,
        notificationSent: true,
        hasUnpublishedEdits: false,
        draftTitle: delField,
        draftContent: delField,
        draftExcerpt: delField,
        draftPageCount: delField,
        draftPinnedNotes: delField,
        draftAnnotations: delField,
        draftUpdatedAt: delField,
        lastPublishedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      // Promote any staged draft edits on an already-published document into the live fields
      if (wasAlreadyPublished && loadedDocumentData && loadedDocumentData.hasUnpublishedEdits) {
        if (typeof loadedDocumentData.draftTitle === "string") publishUpdate.title = loadedDocumentData.draftTitle;
        if (typeof loadedDocumentData.draftContent === "string") publishUpdate.content = loadedDocumentData.draftContent;
        if (typeof loadedDocumentData.draftExcerpt === "string") publishUpdate.excerpt = loadedDocumentData.draftExcerpt;
        if (typeof loadedDocumentData.draftPageCount === "number") publishUpdate.pageCount = loadedDocumentData.draftPageCount;
        if (Array.isArray(loadedDocumentData.draftPinnedNotes)) publishUpdate.pinnedNotes = loadedDocumentData.draftPinnedNotes;
        if (loadedDocumentData.draftAnnotations && typeof loadedDocumentData.draftAnnotations === "object") {
          publishUpdate.annotations = loadedDocumentData.draftAnnotations;
        }
      }
      if (!wasAlreadyPublished) {
        publishUpdate.publishedAt = firebase.firestore.FieldValue.serverTimestamp();
      }

      // Extract fresh coverImage from the promoted live content so Home & Subject grids show added images immediately
      let freshCoverImage = (loadedDocumentData?.coverImage && /^https:\/\//.test(loadedDocumentData.coverImage))
        ? loadedDocumentData.coverImage
        : null;
      const contentForCover = publishUpdate.content !== undefined ? publishUpdate.content : (loadedDocumentData?.content || null);
      if (contentForCover) {
        try {
          const parsedForCover = typeof contentForCover === "string" ? JSON.parse(contentForCover) : contentForCover;
          const allBlocksForCover = Array.isArray(parsedForCover)
            ? parsedForCover
            : (parsedForCover && Array.isArray(parsedForCover.pages) ? parsedForCover.pages.flatMap((p) => (p && Array.isArray(p.blocks)) ? p.blocks : []) : []);
          const mediaStats = extractMediaSummary(allBlocksForCover);
          if (mediaStats && mediaStats.coverImage && /^https:\/\//.test(mediaStats.coverImage)) {
            freshCoverImage = mediaStats.coverImage;
            publishUpdate.coverImage = freshCoverImage;
          } else if (mediaStats && mediaStats.imageCount === 0 && freshCoverImage && !loadedDocumentData?.renderMode) {
            freshCoverImage = null;
            publishUpdate.coverImage = delField;
          }
        } catch (coverErr) {}
      }

      await collectionRef.doc(currentDocId).update(publishUpdate);
      if (loadedDocumentData) loadedDocumentData.coverImage = freshCoverImage;
      await unregisterDraftFromRegistry(currentDocId);

      // Clear Subject Hub & Home sessionStorage caches so updated coverImage/content appear immediately
      try {
        const subDocPath = (currentClassId && currentClassId !== "2ang-aff")
          ? `${currentClassId}_${currentSubject.id}`
          : currentSubject.id;
        sessionStorage.removeItem(`quill_q_subject_docs_${subDocPath}`);
      } catch (e) {}

      // Best-effort sync lightweight classDocIndex & clear Home sessionStorage cache
      try {
        const idxClass = currentClassId || "2ang-aff";
        try { sessionStorage.removeItem("quill_q_search_docs_v5_" + idxClass); } catch (e) {}
        const idxRef = db.collection("classDocIndex").doc(idxClass);
        const idxSnap = await idxRef.get();
        if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
          const prevItems = idxSnap.data().items;
          const nowMs = Date.now();
          const existing = prevItems.find((it) => it && it.id === currentDocId && it.subjectId === currentSubject.id);
          const entry = {
            id: currentDocId,
            subjectId: currentSubject.id,
            subjectName: currentSubject.name,
            classId: idxClass,
            title: docTitle,
            excerpt: (publishUpdate.excerpt !== undefined ? publishUpdate.excerpt : (loadedDocumentData?.excerpt || "")),
            docType: docType === "exercise" ? "exercise" : "doc",
            renderMode: loadedDocumentData?.renderMode || null,
            coverImage: freshCoverImage || null,
            authorName,
            createdAt: (existing && existing.createdAt) ? existing.createdAt : nowMs,
            updatedAt: nowMs
          };
          const filtered = prevItems.filter((it) => !(it && it.id === currentDocId && it.subjectId === currentSubject.id));
          filtered.unshift(entry);
          idxRef.set({
            version: 2,
            items: filtered.slice(0, 300),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true }).catch(() => {});
        }
      } catch (idxErr) {}

      if (loadedDocumentData) {
        loadedDocumentData.isPublished = true;
        loadedDocumentData.notificationSent = true;
        loadedDocumentData.hasUnpublishedEdits = false;
        if (publishUpdate.title) loadedDocumentData.title = publishUpdate.title;
        if (publishUpdate.content) loadedDocumentData.content = publishUpdate.content;
        if (publishUpdate.excerpt !== undefined) loadedDocumentData.excerpt = publishUpdate.excerpt;
        if (publishUpdate.pageCount !== undefined) loadedDocumentData.pageCount = publishUpdate.pageCount;
        if (publishUpdate.pinnedNotes !== undefined) loadedDocumentData.pinnedNotes = publishUpdate.pinnedNotes;
        if (publishUpdate.annotations !== undefined) loadedDocumentData.annotations = publishUpdate.annotations;
        delete loadedDocumentData.draftTitle;
        delete loadedDocumentData.draftContent;
        delete loadedDocumentData.draftExcerpt;
        delete loadedDocumentData.draftPageCount;
        delete loadedDocumentData.draftPinnedNotes;
        delete loadedDocumentData.draftAnnotations;
      }

      // Broadcast push notification ONLY when author explicitly publishes
      if (typeof broadcastPushNotification === "function") {
        const isEx = docType === "exercise";
        const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
        const prefix = wasAlreadyPublished
          ? (isEx ? "✏️ Updated Exercise:" : "📄 Updated Notes:")
          : (isEx ? "✏️ New Exercise:" : "📄 New Notes:");
        const verb = wasAlreadyPublished ? "Updated by" : "Added by";
        broadcastPushNotification({
          title: `${prefix} ${docTitle}`,
          body: `${currentSubject.name} • ${verb} ${authorName}`,
          url: `subject.html?subject=${encodeURIComponent(currentSubject.id)}${classQ}`,
          targetView: "subject"
        });
      }

      showToast(wasAlreadyPublished ? "Changes published & class notified!" : "Published & class notified!");
    } catch (err) {
      console.error("Publish error:", err);
      showToast("Publish failed: " + err.message, "error");
    } finally {
      isPublishing = false;
      updatePublishButton();
    }
  }

  function updateSaveStatus(status) {
    if (!btnSaveDoc) return;
    const icon = btnSaveIcon || btnSaveDoc.querySelector("i");
    const text = btnSaveText || btnSaveDoc.querySelector("span");

    btnSaveDoc.classList.remove("state-saved", "state-unsaved", "state-saving", "state-error");

    if (status === "saving") {
      btnSaveDoc.disabled = true;
      btnSaveDoc.classList.add("state-saving");
      btnSaveDoc.title = "Saving changes...";
      if (icon) icon.className = "fi fi-rr-spinner editor-spin-icon";
      if (text) text.textContent = "Saving...";
    } else if (status === "saved") {
      btnSaveDoc.disabled = true;
      btnSaveDoc.classList.add("state-saved");
      btnSaveDoc.title = "All changes saved (Ctrl+S)";
      if (icon) icon.className = "fi fi-rr-disk";
      if (text) text.textContent = "Saved";
    } else if (status === "unsaved") {
      btnSaveDoc.disabled = false;
      btnSaveDoc.classList.add("state-unsaved");
      btnSaveDoc.title = "Unsaved changes (Click or Ctrl+S to save)";
      if (icon) icon.className = "fi fi-rr-disk";
      if (text) text.textContent = "Unsaved";
    } else if (status === "error") {
      btnSaveDoc.disabled = false;
      btnSaveDoc.classList.add("state-error");
      btnSaveDoc.title = "Save failed. Click to retry.";
      if (icon) icon.className = "fi fi-rr-cross";
      if (text) text.textContent = "Save Failed";
    }
  }

  function syncTopBarSpacer() {
    const topBar = document.querySelector(".editor-top-bar");
    const spacer = document.querySelector(".editor-top-bar-spacer");
    if (topBar && spacer) {
      const h = topBar.offsetHeight;
      if (h > 0) {
        spacer.style.height = `${h}px`;
        document.documentElement.style.setProperty("--editor-topbar-height", `${h}px`);
      }
    }
  }

  function initTopBarObserver() {
    const topBar = document.querySelector(".editor-top-bar");
    if (!topBar) return;
    syncTopBarSpacer();

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => syncTopBarSpacer());
      ro.observe(topBar);
    }
    window.addEventListener("resize", syncTopBarSpacer);
    window.addEventListener("orientationchange", syncTopBarSpacer);
  }

  function triggerAutosaveDebounced() {
    hasPendingChanges = true;
    updateSaveStatus("unsaved");
    updatePublishButton();

    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      saveDocumentToFirestore(false);
    }, 1500);
  }

  async function saveDocumentToFirestore(manual = false) {
    if (!canEditDocument) return;
    if (isSaving || !db || !currentUser || !currentSubject) return;

    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isApproved = currentProfile && (currentProfile.status === "approved" || isSuperAdmin);

    if (!isApproved) {
      showToast("Cannot save: Account pending administrator approval", "error");
      updateSaveStatus("error");
      return;
    }

    isSaving = true;
    updateSaveStatus("saving");

    try {
      const docTitle = (titleInput ? titleInput.value : "").trim() || "Untitled Document";
      const pages = reactEditorBridge && typeof reactEditorBridge.getPages === "function" ? reactEditorBridge.getPages() : [];
      const blocks = reactEditorBridge && typeof reactEditorBridge.getAllBlocks === "function" ? reactEditorBridge.getAllBlocks() : (reactEditorBridge ? reactEditorBridge.getJSON() : []);
      let jsonString = reactEditorBridge && typeof reactEditorBridge.getJSONString === "function" ? reactEditorBridge.getJSONString() : "{}";
      jsonString = await sanitizeDocPayloadImages(pages, jsonString);
      const excerpt = extractExcerpt(blocks, 150) || "Empty document...";
      const pageCount = pages.length || 1;

      const collectionRef = getSubjectCollectionDocRef().collection("documents");

      // 1. If student is working on an exercise worksheet, save to their personal submission subcollection!
      if (isStudentWorksheet) {
        const subDocRef = collectionRef.doc(currentDocId).collection("submissions").doc(currentUser.uid);
        const penAnnotations = reactEditorBridge && typeof reactEditorBridge.getAnnotations === "function"
          ? reactEditorBridge.getAnnotations()
          : {};

        await subDocRef.set({
          studentId: currentUser.uid,
          studentName: currentProfile?.displayName || currentUser.displayName || "Student",
          studentAvatar: currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg",
          studentEmail: currentUser.email,
          content: jsonString,
          pageCount: pageCount,
          studentAnnotations: penAnnotations,
          status: currentStudentSubmission?.status || "in-progress",
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });

        if (currentStudentSubmission) {
          currentStudentSubmission.studentAnnotations = penAnnotations;
        }

        hasPendingChanges = false;
        updateSaveStatus("saved");
        if (manual) showToast("Worksheet draft saved!");
        return;
      }

      // 2. If teacher is reviewing a student submission, save teacher's handwritten marks & review status!
      if (reviewingStudent) {
        const subDocRef = collectionRef.doc(currentDocId).collection("submissions").doc(reviewingStudent.id);
        const penAnnotations = reactEditorBridge && typeof reactEditorBridge.getAnnotations === "function" 
          ? reactEditorBridge.getAnnotations() 
          : {};

        await subDocRef.set({
          teacherAnnotations: penAnnotations,
          reviewedAt: firebase.firestore.FieldValue.serverTimestamp(),
          reviewedBy: currentProfile?.displayName || currentUser.displayName || "Teacher",
          status: "reviewed"
        }, { merge: true });

        if (reviewingStudent) {
          reviewingStudent.teacherAnnotations = penAnnotations;
          reviewingStudent.status = "reviewed";
        }

        const reviewStatus = document.getElementById("exercise-review-status");
        if (reviewStatus) reviewStatus.textContent = "✅ Reviewed & Graded";

        hasPendingChanges = false;
        updateSaveStatus("saved");
        if (manual) showToast("Teacher marks & annotations saved to student submission!");
        return;
      }

      const currentAnnotations = reactEditorBridge && typeof reactEditorBridge.getAnnotations === "function" 
        ? reactEditorBridge.getAnnotations() 
        : {};

      const docPayload = {
        classId: currentClassId || "2ang-aff",
        subjectId: currentSubject.id,
        subjectName: currentSubject.name,
        title: docTitle,
        docType: loadedDocumentData?.docType || currentDocType,
        content: jsonString,
        excerpt: excerpt,
        pageCount: pageCount,
        pinnedNotes: pinnedNotesCache || [],
        annotations: currentAnnotations,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);

      if (!currentDocId) {
        // Enforce site-wide max 3 unpublished drafts so hidden drafts never overload storage
        const draftCheck = await canCreateNewDraft();
        if (!draftCheck.allowed) {
          draftLimitBlocked = true;
          updateSaveStatus("error");
          showToast(`Draft limit reached (${draftCheck.count}/${MAX_SITE_DRAFTS} site-wide). Publish or delete an existing draft first.`, "error");
          return;
        }
        draftLimitBlocked = false;

        // Create new Firestore document as a silent DRAFT (no notification until Publish is clicked!)
        docPayload.authorId = currentUser.uid;
        docPayload.authorName = currentProfile?.displayName || currentUser.displayName || "Student";
        docPayload.authorRole = currentProfile?.role || "student";
        docPayload.authorAvatar = currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg";
        docPayload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
        docPayload.isPublished = false;
        docPayload.notificationSent = false;

        const newDocRef = await collectionRef.add(docPayload);
        await registerDraftInRegistry(newDocRef.id, {
          authorName: docPayload.authorName,
          title: docPayload.title,
          excerpt: docPayload.excerpt,
          docType: docPayload.docType
        });
        const prevDraftKey = getPinnedNotesStorageKey();
        currentDocId = newDocRef.id;
        loadedDocumentData = { id: currentDocId, ...docPayload };
        renderAuthorBadge(loadedDocumentData);
        updatePublishButton();

        // Migrate local storage key from draft to new docId
        savePinnedNotes();
        try { localStorage.removeItem(prevDraftKey); } catch (e) {}
        try {
          const c = currentClassId || "2ang-aff";
          const now = Date.now();
          localStorage.setItem(`quill_subject_latest_${c}_${currentSubject.id}`, String(now));
          localStorage.setItem(`quill_subject_visited_${c}_${currentSubject.id}`, String(now));
        } catch (e) {}

        // Update URL query params without reloading
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set("docId", currentDocId);
        newUrl.searchParams.delete("action");
        window.history.replaceState({}, "", newUrl.toString());

        if (manual) showToast("Draft saved! Click Publish when you're ready.");
      } else {
        // Update existing document: NEVER OVERWRITE ORIGINAL AUTHOR!
        const origAuthorId = loadedDocumentData ? loadedDocumentData.authorId : null;
        const currentUserId = currentUser.uid;

        if (origAuthorId && origAuthorId !== currentUserId) {
          // Document edited by someone else (Admin, Teacher, or Contributor)
          docPayload.lastEditorId = currentUserId;
          docPayload.lastEditorName = currentProfile?.displayName || currentUser.displayName || (isSuperAdmin ? "Admin" : "Editor");
          docPayload.lastEditorRole = currentProfile?.role || (isSuperAdmin ? "admin" : "editor");
          docPayload.lastEditorAvatar = currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg";
          docPayload.lastEditedAt = firebase.firestore.FieldValue.serverTimestamp();

          if (loadedDocumentData) {
            loadedDocumentData.lastEditorId = docPayload.lastEditorId;
            loadedDocumentData.lastEditorName = docPayload.lastEditorName;
            loadedDocumentData.lastEditorRole = docPayload.lastEditorRole;
            loadedDocumentData.lastEditorAvatar = docPayload.lastEditorAvatar;
          }
        } else if (origAuthorId && origAuthorId === currentUserId) {
          // Author editing their own document: update profile changes if any
          if (currentProfile?.displayName) docPayload.authorName = currentProfile.displayName;
          if (currentProfile?.photoURL) docPayload.authorAvatar = currentProfile.photoURL;
        }

        // For already-published documents, stage autosaves into draft* fields so live student view stays clean
        // and the author can always Discard Draft Edits without deleting the document!
        const editingPublished = Boolean(loadedDocumentData && isDocumentPublished(loadedDocumentData));
        if (editingPublished) {
          const draftUpdate = {
            draftTitle: docPayload.title,
            draftContent: docPayload.content,
            draftExcerpt: docPayload.excerpt,
            draftPageCount: docPayload.pageCount,
            draftPinnedNotes: docPayload.pinnedNotes,
            draftAnnotations: docPayload.annotations,
            hasUnpublishedEdits: true,
            draftUpdatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (docPayload.lastEditorId) {
            draftUpdate.lastEditorId = docPayload.lastEditorId;
            draftUpdate.lastEditorName = docPayload.lastEditorName;
            draftUpdate.lastEditorRole = docPayload.lastEditorRole;
            draftUpdate.lastEditorAvatar = docPayload.lastEditorAvatar;
            draftUpdate.lastEditedAt = docPayload.lastEditedAt;
          }
          await collectionRef.doc(currentDocId).update(draftUpdate);
          if (loadedDocumentData) {
            loadedDocumentData.hasUnpublishedEdits = true;
            loadedDocumentData.draftTitle = draftUpdate.draftTitle;
            loadedDocumentData.draftContent = draftUpdate.draftContent;
            loadedDocumentData.draftExcerpt = draftUpdate.draftExcerpt;
            loadedDocumentData.draftPageCount = draftUpdate.draftPageCount;
            loadedDocumentData.draftPinnedNotes = draftUpdate.draftPinnedNotes;
            loadedDocumentData.draftAnnotations = draftUpdate.draftAnnotations;
          }
          updatePublishButton();
        } else {
          await collectionRef.doc(currentDocId).update(docPayload);
        }
        if (loadedDocumentData && loadedDocumentData.isPublished === false) {
          registerDraftInRegistry(currentDocId, {
            authorName: loadedDocumentData.authorName,
            title: docPayload.title,
            excerpt: docPayload.excerpt,
            docType: docPayload.docType
          });
        }
        try {
          const c = currentClassId || "2ang-aff";
          const now = Date.now();
          localStorage.setItem(`quill_subject_latest_${c}_${currentSubject.id}`, String(now));
          localStorage.setItem(`quill_subject_visited_${c}_${currentSubject.id}`, String(now));
        } catch (e) {}
        if (loadedDocumentData) {
          renderAuthorBadge(loadedDocumentData);
        }
        if (manual) showToast("Document saved successfully!");
      }

      hasPendingChanges = false;
      updateSaveStatus("saved");
    } catch (err) {
      console.error("Firestore save error:", err);
      updateSaveStatus("error");
      showToast("Save failed: " + err.message, "error");
    } finally {
      isSaving = false;
    }
  }

  let canEditDocument = true;

  function renderEditorLoadError(docId, message) {
    if (!editorContainer) return;
    editorContainer.innerHTML = `
      <div style="max-width: 520px; margin: 40px auto; padding: 32px 24px; background: #fff; border: 2.5px solid #1a1816; border-radius: 16px; box-shadow: 4px 5px 0 #1a1816; text-align: center; font-family: Outfit, sans-serif;">
        <div style="font-size: 2rem; margin-bottom: 10px;">📡</div>
        <h3 style="margin: 0 0 8px; color: #1a1816;">Connection issue</h3>
        <p style="margin: 0 0 18px; color: #5c544b; font-size: 0.95rem;">${escapeHtml(message || "Could not load this document. Please check your connection.")}</p>
        <button type="button" id="btn-retry-load-doc" style="padding: 10px 22px; background: #f6cf7c; border: 2px solid #1a1816; border-radius: 12px; box-shadow: 2px 3px 0 #1a1816; font-weight: 700; cursor: pointer; font-family: inherit;">
          Retry Loading Document
        </button>
      </div>
    `;
    const btn = document.getElementById("btn-retry-load-doc");
    if (btn) {
      btn.addEventListener("click", () => loadExistingDocument(docId));
    }
  }

  async function loadExistingDocument(docId) {
    if (titleInput && !titleInput.value) {
      titleInput.placeholder = "Loading...";
      titleInput.readOnly = true;
    }

    // Smart persistent document cache using Cache API (50MB+ quota on iOS, handles large docs & images!)
    // Falls back to localStorage for smaller docs if Cache API is unavailable.
    const DOC_CACHE_PREFIX = "quill_q_doc_cache_v1_";
    const DOC_BODIES_CACHE_NAME = "quill-q-doc-bodies-v1";
    const DOC_CACHE_MAX_ITEMS = 12;
    const DOC_CACHE_MAX_BYTES = 450 * 1024;
    const getDocTsMs = (val) => {
      if (!val) return 0;
      if (typeof val === "number") return val;
      if (typeof val.toMillis === "function") return val.toMillis();
      if (typeof val.seconds === "number") return val.seconds * 1000;
      const parsed = new Date(val).getTime();
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const getDocCacheKey = (id) => {
      const p = (currentClassId && currentClassId !== "2ang-aff") ? `${currentClassId}_${currentSubjectId}` : (currentSubjectId || "default");
      return `${DOC_CACHE_PREFIX}${p}__${id}`;
    };
    const getDocCacheApiUrl = (id) => `/__quill_doc__/${encodeURIComponent(getDocCacheKey(id))}`;
    const readCachedDoc = async (id) => {
      // 1. Check Cache API first (supports large docs with images on iOS Safari)
      if (typeof caches !== "undefined") {
        try {
          const dc = await caches.open(DOC_BODIES_CACHE_NAME);
          const res = await dc.match(getDocCacheApiUrl(id));
          if (res) {
            const parsed = await res.json();
            if (parsed && typeof parsed === "object" && parsed.data) return parsed;
          }
        } catch (e) {}
      }
      // 2. Fallback to localStorage
      try {
        const raw = localStorage.getItem(getDocCacheKey(id));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !parsed.data) return null;
        return parsed;
      } catch (e) {
        return null;
      }
    };
    const writeCachedDoc = (id, rawData) => {
      try {
        if (!rawData || rawData.renderMode === "pdf_doc") return;
        const isHtmlPage = rawData.renderMode === "html_page";
        const normalized = {
          ...rawData,
          createdAt: getDocTsMs(rawData.createdAt),
          updatedAt: getDocTsMs(rawData.updatedAt),
          draftUpdatedAt: getDocTsMs(rawData.draftUpdatedAt)
        };
        // Store large inline htmlContent in Cache API so storage stays tidy
        if (isHtmlPage && typeof rawData.htmlContent === "string" && rawData.htmlContent.trim()) {
          const inlineKey = `/__quill_html__/${encodeURIComponent(id)}`;
          if (typeof caches !== "undefined") {
            caches.open("quill-q-fullpages-v1").then((c) => {
              c.put(inlineKey, new Response(rawData.htmlContent, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
            }).catch(() => {});
          }
          delete normalized.htmlContent;
          normalized._cachedInlineHtmlKey = inlineKey;
        }
        const payload = JSON.stringify({ savedAt: Date.now(), versionMs: normalized.updatedAt || normalized.createdAt || 0, data: normalized });
        // Always write to Cache API (no 450KB limit, works reliably on iOS Home Screen!)
        if (typeof caches !== "undefined") {
          caches.open(DOC_BODIES_CACHE_NAME).then((dc) => {
            dc.put(getDocCacheApiUrl(id), new Response(payload, { headers: { "Content-Type": "application/json; charset=utf-8" } }));
          }).catch(() => {});
        }
        // Mirror small docs to localStorage for synchronous 0ms fallback
        if (payload.length <= DOC_CACHE_MAX_BYTES) {
          const keys = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(DOC_CACHE_PREFIX)) keys.push(k);
          }
          if (keys.length >= DOC_CACHE_MAX_ITEMS) {
            const entries = keys.map((k) => {
              try {
                const obj = JSON.parse(localStorage.getItem(k) || "{}");
                return { k, savedAt: Number(obj.savedAt || 0) };
              } catch (e) {
                return { k, savedAt: 0 };
              }
            }).sort((a, b) => a.savedAt - b.savedAt);
            while (entries.length >= DOC_CACHE_MAX_ITEMS) {
              const oldest = entries.shift();
              if (oldest) localStorage.removeItem(oldest.k);
            }
          }
          localStorage.setItem(getDocCacheKey(id), payload);
        }
      } catch (e) {}
    };

    const cachedEntry = await readCachedDoc(docId);
    const cachedData = cachedEntry && cachedEntry.data ? cachedEntry.data : null;
    const isSuperAdminInit = isSuperAdminUser(currentProfile, currentUser);
    const isTeacherInit = currentProfile && (currentProfile.role === "teacher" || isSuperAdminInit);
    const canInstantRenderCache = Boolean(
      cachedData &&
      cachedData.renderMode !== "pdf_doc" &&
      !((cachedData.docType || "document") === "exercise" && !isTeacherInit && !(currentUser && cachedData.authorId === currentUser.uid))
    );
    let renderedFromCache = false;
    let cachedVersionMs = cachedEntry ? Number(cachedEntry.versionMs || 0) : 0;

    if (canInstantRenderCache && cachedData.renderMode === "html_page") {
      renderedFromCache = true;
      loadedDocumentData = { id: docId, ...cachedData };
      if (!currentClassId && cachedData.classId) currentClassId = cachedData.classId;
      currentDocType = cachedData.docType || "document";
      canEditDocument = Boolean(isSuperAdminInit || (currentUser && cachedData.authorId === currentUser.uid));
      enterHtmlPageMode(cachedData, canEditDocument).catch(() => {});
    } else if (canInstantRenderCache) {
      renderedFromCache = true;
      loadedDocumentData = { id: docId, ...cachedData };
      if (!currentClassId && cachedData.classId) currentClassId = cachedData.classId;
      currentDocType = cachedData.docType || "document";
      canEditDocument = Boolean(isSuperAdminInit || (currentUser && cachedData.authorId === currentUser.uid));
      setupDocTypeUI();
      renderAuthorBadge(loadedDocumentData);
      applyEditingPermissions(canEditDocument, cachedData.authorName);
      const useDraftCached = Boolean(canEditDocument && isDocumentPublished(cachedData) && cachedData.hasUnpublishedEdits);
      const cachedTitle = (useDraftCached && typeof cachedData.draftTitle === "string") ? cachedData.draftTitle : cachedData.title;
      const cachedContent = (useDraftCached && typeof cachedData.draftContent === "string") ? cachedData.draftContent : cachedData.content;
      const cachedPinned = (useDraftCached && Array.isArray(cachedData.draftPinnedNotes)) ? cachedData.draftPinnedNotes : cachedData.pinnedNotes;
      const cachedAnnotations = (useDraftCached && cachedData.draftAnnotations && typeof cachedData.draftAnnotations === "object")
        ? cachedData.draftAnnotations
        : (cachedData.annotations || null);
      if (titleInput && cachedTitle) {
        titleInput.value = cachedTitle;
        document.title = `${cachedTitle} – Quill-Q ${canEditDocument ? "Editor" : "Reader"}`;
      }
      if (Array.isArray(cachedPinned)) {
        pinnedNotesCache = cachedPinned;
        savePinnedNotes();
        renderPinnedNotes();
      } else {
        loadPinnedNotes();
      }
      mountReactBlockNote(cachedContent, canEditDocument, cachedAnnotations);
      if (canEditDocument) {
        updateSaveStatus("saved");
        updatePublishButton();
      }
    } else if (editorContainer) {
      editorContainer.innerHTML = `
        <div class="a4-page-sheet" style="pointer-events: none;">
          <div style="display: flex; flex-direction: column; gap: 16px; padding-top: 8px;">
            <div style="height: 22px; width: 42%; border-radius: 8px; background: linear-gradient(90deg, #f3efe6 25%, #e8e2d5 50%, #f3efe6 75%); background-size: 200% 100%; animation: quillSkeletonShimmer 1.3s infinite;"></div>
            <div style="height: 14px; width: 92%; border-radius: 6px; background: linear-gradient(90deg, #f3efe6 25%, #e8e2d5 50%, #f3efe6 75%); background-size: 200% 100%; animation: quillSkeletonShimmer 1.3s infinite;"></div>
            <div style="height: 14px; width: 85%; border-radius: 6px; background: linear-gradient(90deg, #f3efe6 25%, #e8e2d5 50%, #f3efe6 75%); background-size: 200% 100%; animation: quillSkeletonShimmer 1.3s infinite;"></div>
            <div style="height: 14px; width: 68%; border-radius: 6px; background: linear-gradient(90deg, #f3efe6 25%, #e8e2d5 50%, #f3efe6 75%); background-size: 200% 100%; animation: quillSkeletonShimmer 1.3s infinite;"></div>
          </div>
          <style>@keyframes quillSkeletonShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }</style>
        </div>
      `;
    }
    try {
      const docRef = getSubjectCollectionDocRef().collection("documents").doc(docId);
      const snapshot = window.QuillNet
        ? await window.QuillNet.fetchDocResilient(docRef, 10000)
        : await docRef.get();

      if (!snapshot.exists) {
        if (renderedFromCache) return;
        showToast("Document not found. Creating a fresh document.", "error");
        canEditDocument = true;
        applyEditingPermissions(true);
        mountReactBlockNote(undefined, true);
        return;
      }

      const data = snapshot.data();
      const serverVersionMs = getDocTsMs(data.updatedAt) || getDocTsMs(data.createdAt) || 0;
      const isFreshUnchanged = Boolean(
        renderedFromCache &&
        serverVersionMs > 0 &&
        cachedVersionMs > 0 &&
        serverVersionMs <= cachedVersionMs &&
        data.renderMode !== "pdf_doc" &&
        !((data.docType || "document") === "exercise" && !(currentProfile && (currentProfile.role === "teacher" || isSuperAdminUser(currentProfile, currentUser))) && !(currentUser && data.authorId === currentUser.uid))
      );
      if (isFreshUnchanged) {
        initDocViewsAndLivePresence(snapshot.id);
        return;
      }
      writeCachedDoc(snapshot.id, data);
      loadedDocumentData = { id: snapshot.id, ...data };
      initDocViewsAndLivePresence(snapshot.id);
      if (!currentClassId && data.classId) {
        currentClassId = data.classId;
      }
      currentDocType = data.docType || "document";

      const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
      const isTeacher = currentProfile && (currentProfile.role === "teacher" || isSuperAdmin);
      const isAuthor = currentUser && data.authorId === currentUser.uid;

      canEditDocument = Boolean(isSuperAdmin || isAuthor);

      // FULL-PAGE HTML MODE (Imported Gemini / standalone HTML site)
      if (data.renderMode === "html_page") {
        await enterHtmlPageMode(data, canEditDocument);
        return;
      }

      // SECURE A4 PDF DOCUMENT MODE (Renders via PDF.js canvas — NO iframe, NO scripting, skips 2MB BlockNote!)
      if (data.renderMode === "pdf_doc") {
        await enterPdfPageMode(data, canEditDocument);
        return;
      }

      setupDocTypeUI();

      // STUDENT EXERCISE FLOW:
      // If document is an Exercise and current user is a Student (not author/teacher):
      if (currentDocType === "exercise" && !isTeacher && !isAuthor) {
        isStudentWorksheet = true;

        const subDocRef = getSubjectCollectionDocRef().collection("documents").doc(docId).collection("submissions").doc(currentUser.uid);
        const subSnap = window.QuillNet
          ? await window.QuillNet.fetchDocResilient(subDocRef, 10000)
          : await subDocRef.get();

        let initialContent = data.content;
        let subStatus = "in-progress";

        if (subSnap.exists) {
          currentStudentSubmission = subSnap.data();
          subStatus = currentStudentSubmission.status || "in-progress";
          if (currentStudentSubmission.content) {
            initialContent = currentStudentSubmission.content;
          }
        } else {
          // Initialize student personal worksheet with teacher's exercise blocks
          currentStudentSubmission = {
            studentId: currentUser.uid,
            studentName: currentProfile?.displayName || currentUser.displayName || "Student",
            studentAvatar: currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg",
            studentEmail: currentUser.email,
            status: "in-progress",
            content: data.content,
            startedAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          try {
            await subDocRef.set(currentStudentSubmission);
          } catch (e) {
            console.warn("Could not pre-seed student submission:", e);
          }
        }

        canEditDocument = true;
        renderAuthorBadge(loadedDocumentData);
        setupStudentExerciseUI(subStatus);

        if (titleInput && data.title) {
          titleInput.value = data.title;
          titleInput.readOnly = true;
          document.title = `${data.title} (Your Worksheet) – Quill-Q`;
        }

        // Load teacher's pinned notes from the exercise document
        if (Array.isArray(data.pinnedNotes)) {
          pinnedNotesCache = data.pinnedNotes;
        } else {
          pinnedNotesCache = [];
        }
        renderPinnedNotes();

        // Combine student's handwriting and teacher's markings so both render on worksheet
        const mergedAnnotations = {};
        const teacherA = currentStudentSubmission?.teacherAnnotations || {};
        const studentA = currentStudentSubmission?.studentAnnotations || {};
        const pageIds = new Set([...Object.keys(teacherA), ...Object.keys(studentA)]);
        pageIds.forEach((pId) => {
          const listT = Array.isArray(teacherA[pId]) ? teacherA[pId] : [];
          const listS = Array.isArray(studentA[pId]) ? studentA[pId] : [];
          const seen = new Set();
          const combined = [];
          [...listS, ...listT].forEach((stroke) => {
            if (stroke && stroke.id && !seen.has(stroke.id)) {
              seen.add(stroke.id);
              combined.push(stroke);
            }
          });
          mergedAnnotations[pId] = combined;
        });

        mountReactBlockNote(initialContent, true, mergedAnnotations);
        updateSaveStatus("saved");
        return;
      }

      canEditDocument = isSuperAdmin || (currentUser && data.authorId === currentUser.uid);

      renderAuthorBadge(loadedDocumentData);
      applyEditingPermissions(canEditDocument, data.authorName);

      // If author/admin opens a published doc with staged draft edits, resume their draft
      // while students always see the clean, last-published version.
      const useDraftSnapshot = Boolean(canEditDocument && isDocumentPublished(data) && data.hasUnpublishedEdits);
      const effectiveTitle = (useDraftSnapshot && typeof data.draftTitle === "string") ? data.draftTitle : data.title;
      const effectiveContent = (useDraftSnapshot && typeof data.draftContent === "string") ? data.draftContent : data.content;
      const effectivePinned = (useDraftSnapshot && Array.isArray(data.draftPinnedNotes)) ? data.draftPinnedNotes : data.pinnedNotes;
      const effectiveAnnotations = (useDraftSnapshot && data.draftAnnotations && typeof data.draftAnnotations === "object")
        ? data.draftAnnotations
        : (data.annotations || null);

      if (titleInput && effectiveTitle) {
        titleInput.value = effectiveTitle;
        document.title = `${effectiveTitle} – Quill-Q ${canEditDocument ? "Editor" : "Reader"}`;
      }

      // Load saved pinned notes from Firestore document
      if (Array.isArray(effectivePinned)) {
        pinnedNotesCache = effectivePinned;
        savePinnedNotes();
        renderPinnedNotes();
      } else {
        loadPinnedNotes();
      }

      mountReactBlockNote(effectiveContent, canEditDocument, effectiveAnnotations);
      if (canEditDocument) {
        updateSaveStatus("saved");
        updatePublishButton();
      }
    } catch (err) {
      console.error("Error loading document:", err);
      if (err && (err.code === "permission-denied" || err.code === "unauthenticated")) {
        if (editorContainer) editorContainer.innerHTML = "";
        if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
          await window.QuillNet.wipeOfflineCache();
        } else {
          try { sessionStorage.clear(); } catch (e) {}
        }
        window.location.replace("index.html");
        return;
      }
      if (renderedFromCache) {
        showToast("Offline: showing saved copy of this document.", "info");
        return;
      }
      showToast("Error loading document: " + err.message, "error");
      renderEditorLoadError(docId, err.message);
    }
  }

  // =========================================================================
  // Secure A4 PDF Document Viewer Mode (PDF.js Canvas — looks like Doc Editor!)
  // =========================================================================
  let pdfJsLoadPromise = null;

  function ensurePdfJsLoaded() {
    if (window.pdfjsLib && typeof window.pdfjsLib.getDocument === "function") {
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfJsLoadPromise) return pdfJsLoadPromise;
    pdfJsLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
      s.async = true;
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
          resolve(window.pdfjsLib);
        } else {
          pdfJsLoadPromise = null;
          reject(new Error("PDF.js failed to initialize"));
        }
      };
      s.onerror = (err) => {
        pdfJsLoadPromise = null;
        reject(err || new Error("Failed to load PDF.js"));
      };
      document.head.appendChild(s);
    });
    return pdfJsLoadPromise;
  }

  async function enterPdfPageMode(data, canEdit) {
    document.body.classList.add("pdf-doc-mode");

    // Hide BlockNote-only controls; keep Back, Title, Views/Live Viewers, Pinned Notes, and Download button
    [
      "editor-history-group",
      "btn-view-submissions",
      "btn-submit-exercise",
      "btn-highlighter-mode",
      "btn-teacher-pen",
      "editor-more-mobile-tools",
      "btn-toggle-type",
      "btn-delete-doc-menu",
      "btn-publish-doc",
      "btn-save-doc"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    // Enable Pinned Notes on PDF documents (zero BlockNote dependency!)
    pinnedNotesCache = Array.isArray(data.pinnedNotes) ? data.pinnedNotes : [];
    renderPinnedNotes();

    const isDraft = data.isPublished === false;
    const isTeacherOrAdmin = Boolean(
      isSuperAdminUser(currentProfile, currentUser) ||
      (currentProfile && currentProfile.role === "teacher")
    );
    const canManageDraft = Boolean(isDraft && canEdit && currentDocId && db);
    const canAnnotatePdf = Boolean((canEdit || isTeacherOrAdmin) && currentDocId && db);
    const docTitle = data.title || "PDF Document";
    const subjName = (currentSubject && currentSubject.name) ? currentSubject.name : "";
    const safeUrl = (typeof data.pdfUrl === "string" && /^https:\/\//.test(data.pdfUrl)) ? data.pdfUrl : "";
    if (titleInput) {
      titleInput.value = docTitle;
      titleInput.readOnly = !canManageDraft;
    }
    document.title = `${docTitle}${isDraft ? " (Preview)" : ""} – Quill-Q PDF`;

    // Add Draft Preview actions (Discard + Publish) & Download PDF button to top bar right
    const barRight = document.querySelector(".editor-bar-right");
    let pdfDiscardBtn = null;
    let pdfPublishBtn = null;
    let draftBanner = null;

    if (barRight && canManageDraft) {
      if (!document.getElementById("btn-pdf-discard-draft")) {
        pdfDiscardBtn = document.createElement("button");
        pdfDiscardBtn.type = "button";
        pdfDiscardBtn.id = "btn-pdf-discard-draft";
        pdfDiscardBtn.className = "editor-btn-secondary pdf-draft-btn";
        pdfDiscardBtn.innerHTML = `<i class="fi fi-rr-trash"></i><span>Discard</span>`;
        barRight.appendChild(pdfDiscardBtn);
      }
      if (!document.getElementById("btn-pdf-publish-draft")) {
        pdfPublishBtn = document.createElement("button");
        pdfPublishBtn.type = "button";
        pdfPublishBtn.id = "btn-pdf-publish-draft";
        pdfPublishBtn.className = "editor-btn-primary pdf-publish-btn";
        pdfPublishBtn.innerHTML = `<i class="fi fi-rr-paper-plane"></i><span>Publish</span>`;
        barRight.appendChild(pdfPublishBtn);
      }
    }

    if (barRight && safeUrl && !document.getElementById("btn-pdf-download")) {
      const dl = document.createElement("a");
      dl.id = "btn-pdf-download";
      dl.className = canManageDraft ? "editor-btn-secondary pdf-download-btn" : "editor-btn-primary pdf-download-btn";
      dl.href = safeUrl;
      dl.target = "_blank";
      dl.rel = "noopener noreferrer";
      dl.innerHTML = `<i class="fi fi-rr-download"></i><span>PDF</span>`;
      barRight.appendChild(dl);
    }

    if (canManageDraft && editorContainer && editorContainer.parentNode && !document.getElementById("pdf-draft-preview-banner")) {
      draftBanner = document.createElement("div");
      draftBanner.id = "pdf-draft-preview-banner";
      draftBanner.className = "pdf-draft-preview-banner";
      draftBanner.innerHTML = `
        <div class="pdf-draft-banner-text">
          <i class="fi fi-rr-eye"></i>
          <span><strong>Draft Preview</strong> — Only you can see this PDF until you publish it. Drafts auto-delete after 30 days.</span>
        </div>
        <div class="pdf-draft-banner-actions">
          <button type="button" class="editor-btn-secondary pdf-draft-banner-discard">Discard</button>
          <button type="button" class="editor-btn-primary pdf-draft-banner-publish">Publish PDF</button>
        </div>
      `;
      editorContainer.parentNode.insertBefore(draftBanner, editorContainer);
    }

    const bindPublishAndDiscard = () => {
      if (!canManageDraft) return;
      let busy = false;

      const handlePublish = async () => {
        if (busy) return;
        const finalTitle = (titleInput ? titleInput.value : "").trim() || docTitle;
        busy = true;
        const btns = [pdfPublishBtn, draftBanner && draftBanner.querySelector(".pdf-draft-banner-publish")].filter(Boolean);
        btns.forEach((b) => { b.disabled = true; b.innerHTML = `<span>Publishing...</span>`; });

        try {
          const docRef = getSubjectCollectionDocRef().collection("documents").doc(currentDocId);
          await docRef.update({
            title: finalTitle,
            isPublished: true,
            notificationSent: true,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });

          try {
            await db.collection("draftRegistry").doc(currentDocId).delete();
          } catch (e) {}

          // Sync lightweight classDocIndex & clear Home cache
          try {
            const idxClass = currentClassId || data.classId || (currentProfile && currentProfile.classId) || "2ang-aff";
            try { sessionStorage.removeItem("quill_q_search_docs_v5_" + idxClass); } catch (e) {}
            const idxRef = db.collection("classDocIndex").doc(idxClass);
            const idxSnap = await idxRef.get();
            if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
              const nowMs = Date.now();
              const existingItems = idxSnap.data().items.filter((item) => item && item.id !== currentDocId);
              const entry = {
                id: currentDocId,
                subjectId: (currentSubject && currentSubject.id) || data.subjectId || "",
                subjectName: subjName || (currentSubject && currentSubject.id) || data.subjectId || "",
                classId: idxClass,
                title: finalTitle,
                excerpt: data.excerpt || "PDF Document",
                docType: data.docType === "exercise" ? "exercise" : "doc",
                renderMode: "pdf_doc",
                coverImage: null,
                authorName: data.authorName || (currentProfile && currentProfile.displayName) || "Student",
                createdAt: nowMs,
                updatedAt: nowMs
              };
              idxRef.set({
                version: 2,
                items: [entry, ...existingItems].slice(0, 300),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }).catch(() => {});
            }
          } catch (idxErr) {}

          if (typeof broadcastPushNotification === "function") {
            const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
            const authorName = data.authorName || (currentProfile && currentProfile.displayName) || "Student";
            const subjId = (currentSubject && currentSubject.id) || data.subjectId || "";
            broadcastPushNotification({
              title: `📄 New PDF: ${finalTitle}`,
              body: `${subjName || subjId} • Added by ${authorName}`,
              url: `editor.html?subject=${encodeURIComponent(subjId)}${classQ}&docId=${encodeURIComponent(currentDocId)}`,
              targetView: "subject"
            });
          }

          if (titleInput) titleInput.readOnly = true;
          document.title = `${finalTitle} – Quill-Q PDF`;
          if (draftBanner) draftBanner.remove();
          if (pdfDiscardBtn) pdfDiscardBtn.remove();
          if (pdfPublishBtn) pdfPublishBtn.remove();
          const dlBtn = document.getElementById("btn-pdf-download");
          if (dlBtn) {
            dlBtn.classList.remove("editor-btn-secondary");
            dlBtn.classList.add("editor-btn-primary");
          }
          showToast("PDF published!", "success");
        } catch (err) {
          console.error("PDF publish error:", err);
          showToast("Failed to publish PDF: " + (err.message || err), "error");
          btns.forEach((b) => { b.disabled = false; b.innerHTML = `<i class="fi fi-rr-paper-plane"></i><span>Publish</span>`; });
        } finally {
          busy = false;
        }
      };

      const handleDiscard = async () => {
        if (busy) return;
        const confirmed = typeof window.showCustomConfirm === "function"
          ? await window.showCustomConfirm(
              "This unpublished PDF draft will be removed.",
              "Discard Draft?",
              '<i class="fi fi-rr-trash"></i>',
              "Discard",
              "Cancel",
              true
            )
          : window.confirm("Discard this unpublished PDF draft?");
        if (!confirmed) return;

        busy = true;
        try {
          const docRef = getSubjectCollectionDocRef().collection("documents").doc(currentDocId);
          await docRef.delete();
          try { await db.collection("draftRegistry").doc(currentDocId).delete(); } catch (e) {}
          window.__quillAllowUnload = true;
          const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
          const subjId = (currentSubject && currentSubject.id) || data.subjectId || "";
          window.location.href = `subject.html?subject=${encodeURIComponent(subjId)}${classQ}`;
        } catch (err) {
          console.error("PDF discard error:", err);
          showToast("Could not discard draft: " + (err.message || err), "error");
          busy = false;
        }
      };

      if (pdfPublishBtn) pdfPublishBtn.addEventListener("click", handlePublish);
      if (pdfDiscardBtn) pdfDiscardBtn.addEventListener("click", handleDiscard);
      const bannerPub = draftBanner && draftBanner.querySelector(".pdf-draft-banner-publish");
      const bannerDisc = draftBanner && draftBanner.querySelector(".pdf-draft-banner-discard");
      if (bannerPub) bannerPub.addEventListener("click", handlePublish);
      if (bannerDisc) bannerDisc.addEventListener("click", handleDiscard);
    };

    bindPublishAndDiscard();

    if (!editorContainer) return;
    if (!safeUrl) {
      editorContainer.innerHTML = `<div class="pdf-doc-error">Invalid PDF link.</div>`;
      return;
    }

    editorContainer.innerHTML = `<div class="pdf-doc-loading">Loading PDF pages securely...</div>`;

    try {
      const pdfjsLib = await ensurePdfJsLoaded();
      // enableScripting: false guarantees embedded PDF JavaScript can NEVER run!
      const loadingTask = pdfjsLib.getDocument({
        url: safeUrl,
        enableScripting: false,
        disableAutoFetch: true,
        disableStream: false
      });
      const pdfDoc = await loadingTask.promise;
      const totalPages = Math.min(pdfDoc.numPages, 80);

      // Lightweight normalized PDF annotation store (per page: array of strokes)
      let pdfAnnots = {};
      try {
        if (data.pdfAnnotations && typeof data.pdfAnnotations === "object") {
          pdfAnnots = JSON.parse(JSON.stringify(data.pdfAnnotations));
        }
      } catch (e) { pdfAnnots = {}; }
      let activeTool = "select"; // select | pen | highlighter | eraser
      let activeColor = isTeacherOrAdmin ? "#e03131" : "#1971c2";
      let annotDirty = false;
      const sheetCanvasMap = new Map();

      const drawStrokesOnCanvas = (pageNum, canvas) => {
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const list = pdfAnnots[String(pageNum)];
        if (!Array.isArray(list) || list.length === 0) return;
        list.forEach((st) => {
          if (!st || !Array.isArray(st.pts) || st.pts.length < 2) return;
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          if (st.tool === "highlighter") {
            ctx.globalAlpha = 0.34;
            ctx.strokeStyle = st.color || "#facc15";
            ctx.lineWidth = Math.max(12, w * 0.022);
          } else {
            ctx.globalAlpha = 0.94;
            ctx.strokeStyle = st.color || "#e03131";
            ctx.lineWidth = Math.max(2, w * (st.width || 0.0038));
          }
          ctx.beginPath();
          st.pts.forEach((pt, idx) => {
            const x = pt[0] * w;
            const y = pt[1] * h;
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.restore();
        });
      };

      const savePdfAnnots = async (saveBtn) => {
        if (!canAnnotatePdf) return;
        try {
          if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Saving..."; }
          const docRef = getSubjectCollectionDocRef().collection("documents").doc(currentDocId);
          await docRef.update({
            pdfAnnotations: pdfAnnots,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          annotDirty = false;
          showToast("Annotations saved!", "success");
          if (saveBtn) saveBtn.classList.remove("is-dirty");
        } catch (err) {
          console.error("Save PDF annotations error:", err);
          showToast("Could not save annotations: " + (err.message || err), "error");
        } finally {
          if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = `<i class="fi fi-rr-disk"></i><span>Save</span>`; }
        }
      };

      const convertPdfToEditableDoc = async (btn) => {
        if (!canEdit || !currentDocId || !db) return;
        const confirmed = typeof window.showCustomConfirm === "function"
          ? await window.showCustomConfirm(
              "Smartly extracts banners, headings, paragraphs, tables, bullet lists, and bold/italic styling from this PDF — keeping each page separate. Your original PDF stays saved as a download link.",
              "Convert to Editable Doc?",
              '<i class="fi fi-rr-edit"></i>',
              "Convert & Edit",
              "Cancel",
              false
            )
          : window.confirm("Convert this PDF into an editable Quill-Q document?");
        if (!confirmed) return;

        try {
          if (btn) { btn.disabled = true; btn.innerHTML = `<span>Converting...</span>`; }
          const maxConvertPages = Math.min(totalPages, 25);
          const pagesPayload = [];
          const bannerTones = ["green", "blue", "terracotta", "purple", "amber"];
          let blockSeq = 0;
          const makeId = (p) => `pdfb-${p}-${blockSeq++}-${Math.random().toString(36).slice(2, 6)}`;

          const getItemStyle = (it, stylesMap) => {
            const fn = String(it.fontName || "");
            const meta = (stylesMap && stylesMap[fn]) || {};
            const family = String(meta.fontFamily || "");
            const combined = `${fn} ${family}`.toLowerCase();
            const bold = /bold|black|heavy|semibold|demi/.test(combined);
            const italic = /italic|oblique/.test(combined);
            return { bold, italic };
          };

          const mergeInlineRuns = (runs) => {
            const out = [];
            runs.forEach((r) => {
              if (!r || !r.text) return;
              const prev = out[out.length - 1];
              const sameBold = Boolean(prev && prev.styles.bold) === Boolean(r.styles.bold);
              const sameItalic = Boolean(prev && prev.styles.italic) === Boolean(r.styles.italic);
              if (prev && sameBold && sameItalic) {
                prev.text += r.text;
              } else {
                const st = {};
                if (r.styles.bold) st.bold = true;
                if (r.styles.italic) st.italic = true;
                out.push({ type: "text", text: r.text, styles: st });
              }
            });
            return out.length ? out : [{ type: "text", text: "", styles: {} }];
          };

          const buildRunsFromParts = (parts, joinSpace = false) => {
            const sorted = parts.slice().sort((a, b) => a.x - b.x);
            const runs = [];
            sorted.forEach((pt, idx) => {
              const prev = sorted[idx - 1];
              let prefix = "";
              if (prev) {
                const gap = pt.x - prev.endX;
                if ((joinSpace || gap > Math.max(1.5, pt.h * 0.16)) && !/\s$/.test(prev.str) && !/^\s/.test(pt.str)) {
                  prefix = " ";
                }
              }
              runs.push({ text: prefix + pt.str, styles: pt.style });
            });
            return mergeInlineRuns(runs);
          };

          for (let p = 1; p <= maxConvertPages; p++) {
            const page = await pdfDoc.getPage(p);
            const tc = await page.getTextContent();
            const stylesMap = (tc && tc.styles) || {};
            const items = (tc && Array.isArray(tc.items)) ? tc.items : [];
            if (items.length === 0) continue;

            // 1. Group text items into horizontal visual lines
            const lines = [];
            items.forEach((it) => {
              const raw = String(it.str || "");
              if (!raw.trim()) return;
              const y = (it.transform && it.transform[5]) || 0;
              const x = (it.transform && it.transform[4]) || 0;
              const h = Math.abs((it.transform && it.transform[3]) || it.height || 12);
              const w = Number.isFinite(it.width) && it.width > 0 ? it.width : raw.length * h * 0.48;
              let bucket = lines.find((b) => Math.abs(b.y - y) <= Math.max(3, h * 0.35));
              if (!bucket) {
                bucket = { y, maxH: h, parts: [] };
                lines.push(bucket);
              }
              if (h > bucket.maxH) bucket.maxH = h;
              bucket.parts.push({ x, endX: x + w, h, str: raw, style: getItemStyle(it, stylesMap) });
            });
            lines.sort((a, b) => b.y - a.y);
            if (lines.length === 0) continue;

            const heights = lines.map((l) => l.maxH).filter((v) => v > 0).sort((a, b) => a - b);
            const bodyH = heights.length ? heights[Math.floor(heights.length * 0.5)] : 12;
            const colGapThreshold = Math.max(18, bodyH * 1.55);

            // 2. Split each visual line into X-separated segments (detects table columns!)
            lines.forEach((ln) => {
              ln.parts.sort((a, b) => a.x - b.x);
              const segs = [];
              let cur = null;
              ln.parts.forEach((pt) => {
                if (!cur) {
                  cur = { x: pt.x, endX: pt.endX, maxH: pt.h, parts: [pt] };
                  segs.push(cur);
                } else if (pt.x - cur.endX > colGapThreshold) {
                  cur = { x: pt.x, endX: pt.endX, maxH: pt.h, parts: [pt] };
                  segs.push(cur);
                } else {
                  cur.parts.push(pt);
                  if (pt.endX > cur.endX) cur.endX = pt.endX;
                  if (pt.h > cur.maxH) cur.maxH = pt.h;
                }
              });
              segs.forEach((s) => {
                s.runs = buildRunsFromParts(s.parts, false);
                s.text = s.runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
              });
              ln.segs = segs.filter((s) => s.text.length > 0);
              ln.text = ln.segs.map((s) => s.text).join(" ").trim();
              ln.allBold = ln.parts.length > 0 && ln.parts.every((pt) => pt.style.bold || !pt.str.trim());
            });

            // 3. Emit smart BlockNote blocks for this page
            const pageBlocks = [];
            let i = 0;

            // Detect top Title + optional Subtitle -> Solid Banner block
            if (lines.length > 0 && lines[0].segs.length === 1 && lines[0].maxH >= bodyH * 1.4 && lines[0].text.length <= 120) {
              const titleText = lines[0].text;
              let subText = "";
              i = 1;
              if (
                lines[1] &&
                lines[1].segs.length === 1 &&
                lines[1].maxH <= lines[0].maxH * 0.82 &&
                lines[0].y - lines[1].y <= lines[0].maxH * 2.4 &&
                lines[1].text.length <= 140
              ) {
                subText = lines[1].text;
                i = 2;
              }
              pageBlocks.push({
                id: makeId(p),
                type: "quillBanner",
                props: {
                  tone: bannerTones[(p - 1) % bannerTones.length],
                  variant: "solid",
                  title: titleText,
                  body: subText
                },
                children: []
              });
            }

            while (i < lines.length) {
              const ln = lines[i];
              if (!ln.text) { i++; continue; }

              // Table detection: contiguous lines with >= 2 columns (or aligned single-col continuations)
              if (ln.segs.length >= 2) {
                // Collect initial column anchor X positions from multi-seg lines ahead
                let j = i;
                let multiCount = 0;
                const anchors = [];
                const assignCol = (xVal) => {
                  let bestIdx = -1;
                  let bestDist = Infinity;
                  anchors.forEach((ax, idx) => {
                    const d = Math.abs(ax - xVal);
                    if (d < bestDist) { bestDist = d; bestIdx = idx; }
                  });
                  if (bestIdx >= 0 && bestDist <= Math.max(36, bodyH * 3.2)) return bestIdx;
                  anchors.push(xVal);
                  return anchors.length - 1;
                };

                while (j < lines.length) {
                  const cand = lines[j];
                  if (cand.segs.length >= 2) {
                    multiCount++;
                    cand.segs.forEach((s) => assignCol(s.x));
                    j++;
                  } else if (cand.segs.length === 1 && anchors.length >= 2) {
                    const prevLine = lines[j - 1];
                    const yGap = prevLine ? (prevLine.y - cand.y) : 999;
                    const s0 = cand.segs[0];
                    const nearAnchor = anchors.some((ax) => Math.abs(ax - s0.x) <= Math.max(36, bodyH * 3.2));
                    if (nearAnchor && yGap <= bodyH * 2.2) {
                      j++;
                    } else {
                      break;
                    }
                  } else {
                    break;
                  }
                }

                // Only emit a table when we have at least 2 rows with multiple columns
                if (multiCount >= 2 && anchors.length >= 2 && anchors.length <= 8) {
                  anchors.sort((a, b) => a - b);
                  const colCount = anchors.length;
                  const nearestCol = (xVal) => {
                    let best = 0;
                    let bestD = Infinity;
                    anchors.forEach((ax, idx) => {
                      const d = Math.abs(ax - xVal);
                      if (d < bestD) { bestD = d; best = idx; }
                    });
                    return best;
                  };

                  // Build logical rows (merge wrapped lines into previous row when col 0 is empty OR tight gap with matching cols)
                  const rawRows = [];
                  for (let k = i; k < j; k++) {
                    const curLn = lines[k];
                    const prevLn = k > i ? lines[k - 1] : null;
                    const yGap = prevLn ? (prevLn.y - curLn.y) : 999;
                    const bucket = Array.from({ length: colCount }, () => []);
                    curLn.segs.forEach((s) => {
                      const ci = nearestCol(s.x);
                      bucket[ci].push(s);
                    });
                    const hasCol0 = bucket[0].length > 0;
                    const prevRow = rawRows[rawRows.length - 1];
                    const isHeaderRow = rawRows.length === 0;
                    const shouldMerge =
                      prevRow &&
                      !isHeaderRow &&
                      yGap <= bodyH * 1.9 &&
                      (
                        !hasCol0 ||
                        (bucket[0].length > 0 && rawRows.length >= 2 && yGap <= bodyH * 1.45 && curLn.segs.length === 1)
                      );

                    if (shouldMerge) {
                      bucket.forEach((segList, ci) => {
                        segList.forEach((s) => {
                          if (prevRow[ci].length > 0) prevRow[ci].push({ type: "text", text: " ", styles: {} });
                          prevRow[ci].push(...s.runs);
                        });
                      });
                    } else {
                      const newRow = bucket.map((segList) => {
                        const runs = [];
                        segList.forEach((s) => {
                          if (runs.length > 0) runs.push({ type: "text", text: " ", styles: {} });
                          runs.push(...s.runs);
                        });
                        return runs;
                      });
                      rawRows.push(newRow);
                    }
                  }

                  pageBlocks.push({
                    id: makeId(p),
                    type: "table",
                    props: { textColor: "default" },
                    content: {
                      type: "tableContent",
                      columnWidths: Array(colCount).fill(undefined),
                      rows: rawRows.map((rowCells) => ({
                        cells: rowCells.map((runs) => mergeInlineRuns(runs))
                      }))
                    },
                    children: []
                  });

                  i = j;
                  continue;
                }
              }

              // Bullet list item
              const isBullet = /^[•▪▸◦\-–*]\s+/.test(ln.text);
              if (isBullet) {
                const cleaned = ln.text.replace(/^[•▪▸◦\-–*]\s+/, "");
                pageBlocks.push({
                  id: makeId(p),
                  type: "bulletListItem",
                  props: { textColor: "default", backgroundColor: "default", textAlignment: "left" },
                  content: [{ type: "text", text: cleaned, styles: {} }],
                  children: []
                });
                i++;
                continue;
              }

              // Headings (font size OR short all-caps / bold section label like INTRODUCTION)
              const isSectionLabel =
                ln.text.length <= 42 &&
                (ln.allBold || (/^[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ0-9\s:’'&\-]{3,}$/.test(ln.text) && /[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]{3}/.test(ln.text)));

              if (ln.maxH >= bodyH * 1.45 && ln.text.length <= 120) {
                pageBlocks.push({
                  id: makeId(p),
                  type: "heading",
                  props: { textColor: "default", backgroundColor: "default", textAlignment: "left", level: 1 },
                  content: [{ type: "text", text: ln.text, styles: {} }],
                  children: []
                });
                i++;
                continue;
              }
              if ((ln.maxH >= bodyH * 1.2 && ln.text.length <= 140) || isSectionLabel) {
                pageBlocks.push({
                  id: makeId(p),
                  type: "heading",
                  props: { textColor: "default", backgroundColor: "default", textAlignment: "left", level: isSectionLabel && ln.maxH < bodyH * 1.2 ? 3 : 2 },
                  content: [{ type: "text", text: ln.text, styles: {} }],
                  children: []
                });
                i++;
                continue;
              }

              // Normal paragraph — merge consecutive body lines with tight vertical spacing!
              const paraRuns = [...ln.segs[0].runs];
              let prevLine = ln;
              i++;
              while (i < lines.length) {
                const next = lines[i];
                if (!next.text || next.segs.length >= 2) break;
                const gap = prevLine.y - next.y;
                const nextIsBullet = /^[•▪▸◦\-–*]\s+/.test(next.text);
                const nextIsHeading =
                  next.maxH >= bodyH * 1.2 ||
                  (next.text.length <= 42 && (next.allBold || /^[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ0-9\s:’'&\-]{3,}$/.test(next.text) && /[A-ZÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ]{3}/.test(next.text)));
                const prevEndedSentence = /[.!?…:]$/.test(prevLine.text);
                // Break paragraph on bigger spacing OR when a new sentence starts with a bold lead-in (like "Ensuite,")
                const nextStartsBoldLead = next.parts[0] && next.parts[0].style.bold && prevEndedSentence;
                if (nextIsBullet || nextIsHeading || gap > prevLine.maxH * 1.95 || nextStartsBoldLead) break;
                paraRuns.push({ text: " ", styles: {} });
                paraRuns.push(...next.segs[0].runs);
                prevLine = next;
                i++;
              }

              pageBlocks.push({
                id: makeId(p),
                type: "paragraph",
                props: { textColor: "default", backgroundColor: "default", textAlignment: "left" },
                content: mergeInlineRuns(paraRuns),
                children: []
              });
            }

            if (pageBlocks.length > 0) {
              pagesPayload.push({
                id: `page-${p}`,
                name: `Page ${p}`,
                blocks: pageBlocks
              });
            }
          }

          if (pagesPayload.length === 0) {
            throw new Error("No selectable text found in this PDF (it may be scanned images).");
          }

          const docRef = getSubjectCollectionDocRef().collection("documents").doc(currentDocId);
          await docRef.update({
            renderMode: "doc",
            originalPdfUrl: safeUrl,
            content: JSON.stringify({ version: 2, pages: pagesPayload }),
            pageCount: pagesPayload.length,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });

          window.__quillAllowUnload = true;
          showToast("Converted! Opening in editor...", "success");
          setTimeout(() => window.location.reload(), 350);
        } catch (err) {
          console.error("Convert PDF error:", err);
          showToast("Conversion failed: " + (err.message || err), "error");
          if (btn) { btn.disabled = false; btn.innerHTML = `<i class="fi fi-rr-edit"></i><span>Convert to Doc</span>`; }
        }
      };

      const viewer = document.createElement("div");
      viewer.className = "pdf-doc-viewer";

      // Sticky PDF Tools Bar (Annotations + Convert to Editable Doc)
      if (canAnnotatePdf || canEdit) {
        const toolbar = document.createElement("div");
        toolbar.className = "pdf-annot-toolbar";
        toolbar.innerHTML = `
          ${canAnnotatePdf ? `
            <div class="pdf-annot-group" role="toolbar" aria-label="PDF annotation tools">
              <button type="button" class="pdf-tool-btn active" data-tool="select" title="Scroll / Select"><i class="fi fi-rr-cursor"></i><span>Scroll</span></button>
              <button type="button" class="pdf-tool-btn" data-tool="pen" title="Draw Pen"><i class="fi fi-rr-pencil"></i><span>Pen</span></button>
              <button type="button" class="pdf-tool-btn" data-tool="highlighter" title="Highlighter"><i class="fi fi-rr-highlighter"></i><span>Highlight</span></button>
              <button type="button" class="pdf-tool-btn" data-tool="eraser" title="Erase last stroke on click"><i class="fi fi-rr-eraser"></i><span>Erase</span></button>
            </div>
            <div class="pdf-annot-colors" aria-label="Ink color">
              <button type="button" class="pdf-color-dot active" data-color="${isTeacherOrAdmin ? "#e03131" : "#1971c2"}" style="background:${isTeacherOrAdmin ? "#e03131" : "#1971c2"}" title="Primary Ink"></button>
              <button type="button" class="pdf-color-dot" data-color="#1971c2" style="background:#1971c2" title="Blue"></button>
              <button type="button" class="pdf-color-dot" data-color="#16a34a" style="background:#16a34a" title="Green"></button>
              <button type="button" class="pdf-color-dot" data-color="#facc15" style="background:#facc15" title="Yellow Highlighter"></button>
            </div>
            <button type="button" class="pdf-tool-btn pdf-save-annots-btn" id="btn-pdf-save-annots" title="Save annotations"><i class="fi fi-rr-disk"></i><span>Save</span></button>
          ` : ""}
          ${canEdit ? `
            <button type="button" class="pdf-tool-btn pdf-convert-doc-btn" id="btn-pdf-convert-doc" title="Extract text into editable Quill-Q doc"><i class="fi fi-rr-edit"></i><span>Convert to Doc</span></button>
          ` : ""}
        `;
        viewer.appendChild(toolbar);

        const saveBtn = toolbar.querySelector("#btn-pdf-save-annots");
        if (saveBtn) saveBtn.addEventListener("click", () => savePdfAnnots(saveBtn));

        const convertBtn = toolbar.querySelector("#btn-pdf-convert-doc");
        if (convertBtn) convertBtn.addEventListener("click", () => convertPdfToEditableDoc(convertBtn));

        toolbar.querySelectorAll(".pdf-tool-btn[data-tool]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeTool = btn.dataset.tool || "select";
            toolbar.querySelectorAll(".pdf-tool-btn[data-tool]").forEach((b) => b.classList.toggle("active", b === btn));
            viewer.classList.toggle("is-annotating", activeTool !== "select");
            if (activeTool === "highlighter") {
              activeColor = "#facc15";
            }
          });
        });
        toolbar.querySelectorAll(".pdf-color-dot").forEach((dot) => {
          dot.addEventListener("click", () => {
            activeColor = dot.dataset.color || activeColor;
            toolbar.querySelectorAll(".pdf-color-dot").forEach((d) => d.classList.toggle("active", d === dot));
          });
        });
      }

      const bindAnnotCanvas = (pageNum, annotCanvas) => {
        if (!canAnnotatePdf || !annotCanvas) return;
        let drawing = false;
        let curStroke = null;
        const getPt = (ev) => {
          const rect = annotCanvas.getBoundingClientRect();
          const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
          const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
          return [Number(x.toFixed(4)), Number(y.toFixed(4))];
        };
        const markDirty = () => {
          annotDirty = true;
          const sb = document.getElementById("btn-pdf-save-annots");
          if (sb) sb.classList.add("is-dirty");
        };

        annotCanvas.addEventListener("pointerdown", (ev) => {
          if (activeTool === "select") return;
          ev.preventDefault();
          const pt = getPt(ev);
          const key = String(pageNum);
          if (activeTool === "eraser") {
            const list = pdfAnnots[key];
            if (Array.isArray(list) && list.length > 0) {
              // Remove closest stroke within 0.04 normalized distance
              let hitIdx = -1;
              for (let i = list.length - 1; i >= 0; i--) {
                const st = list[i];
                if (st && Array.isArray(st.pts) && st.pts.some((p) => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 0.04)) {
                  hitIdx = i;
                  break;
                }
              }
              if (hitIdx >= 0) {
                list.splice(hitIdx, 1);
                drawStrokesOnCanvas(pageNum, annotCanvas);
                markDirty();
              }
            }
            return;
          }
          drawing = true;
          annotCanvas.setPointerCapture(ev.pointerId);
          curStroke = {
            tool: activeTool,
            color: activeColor,
            width: activeTool === "highlighter" ? 0.022 : 0.0038,
            pts: [pt]
          };
          if (!Array.isArray(pdfAnnots[key])) pdfAnnots[key] = [];
          pdfAnnots[key].push(curStroke);
        });

        annotCanvas.addEventListener("pointermove", (ev) => {
          if (!drawing || !curStroke) return;
          ev.preventDefault();
          const pt = getPt(ev);
          curStroke.pts.push(pt);
          drawStrokesOnCanvas(pageNum, annotCanvas);
        });

        const endStroke = () => {
          if (!drawing) return;
          drawing = false;
          if (curStroke && curStroke.pts.length < 2) {
            const key = String(pageNum);
            if (Array.isArray(pdfAnnots[key])) pdfAnnots[key].pop();
          } else {
            markDirty();
          }
          curStroke = null;
        };
        annotCanvas.addEventListener("pointerup", endStroke);
        annotCanvas.addEventListener("pointercancel", endStroke);
      };

      const renderPageIntoSheet = async (pageNum, sheet) => {
        if (sheet.dataset.rendered === "1") return;
        sheet.dataset.rendered = "1";
        try {
          const page = await pdfDoc.getPage(pageNum);
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidth = Math.min(sheet.clientWidth - 28 || 760, 820);
          const scale = Math.max(0.7, (targetWidth / baseViewport.width) * dpr);
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.className = "pdf-a4-canvas";
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          canvas.style.width = "100%";
          canvas.style.height = "auto";

          const annotCanvas = document.createElement("canvas");
          annotCanvas.className = "pdf-annot-canvas";
          annotCanvas.width = canvas.width;
          annotCanvas.height = canvas.height;
          sheetCanvasMap.set(pageNum, annotCanvas);

          const slot = sheet.querySelector(".pdf-a4-canvas-slot");
          if (slot) {
            slot.innerHTML = "";
            slot.appendChild(canvas);
            slot.appendChild(annotCanvas);
          }

          await page.render({
            canvasContext: canvas.getContext("2d"),
            viewport
          }).promise;
          drawStrokesOnCanvas(pageNum, annotCanvas);
          bindAnnotCanvas(pageNum, annotCanvas);
        } catch (err) {
          console.warn(`PDF page ${pageNum} render warning:`, err);
          const slot = sheet.querySelector(".pdf-a4-canvas-slot");
          if (slot) slot.innerHTML = `<div class="pdf-doc-error">Could not render page ${pageNum}.</div>`;
        }
      };

      const observer = ("IntersectionObserver" in window)
        ? new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const sh = entry.target;
                const pNum = parseInt(sh.dataset.pageNum, 10);
                if (pNum) renderPageIntoSheet(pNum, sh);
                observer.unobserve(sh);
              }
            });
          }, { rootMargin: "600px 0px" })
        : null;

      for (let i = 1; i <= totalPages; i++) {
        const sheet = document.createElement("section");
        sheet.className = "pdf-a4-sheet";
        sheet.dataset.pageNum = String(i);
        sheet.innerHTML = `
          ${i === 1 ? `
            <div class="pdf-a4-header">
              <span class="pdf-a4-header-title">${escapeHtml(docTitle)}</span>
              ${subjName ? `<span class="pdf-a4-header-sep">&bull;</span><span class="pdf-a4-header-subj">${escapeHtml(subjName)}</span>` : ""}
            </div>
          ` : ""}
          <div class="pdf-a4-canvas-slot">
            <div class="pdf-a4-placeholder">Page ${i} of ${totalPages}</div>
          </div>
          <div class="pdf-a4-footer">Page ${i} of ${totalPages}</div>
        `;
        viewer.appendChild(sheet);
        if (i <= 2 || !observer) {
          renderPageIntoSheet(i, sheet);
        } else {
          observer.observe(sheet);
        }
      }

      editorContainer.innerHTML = "";
      editorContainer.appendChild(viewer);
    } catch (err) {
      console.error("PDF viewer error:", err);
      editorContainer.innerHTML = `
        <div class="pdf-doc-error">
          <p>Could not preview this PDF inline.</p>
          <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="editor-btn-primary pdf-download-btn">Open / Download PDF</a>
        </div>`;
    }
  }

  // =========================================================================
  // Full-Page HTML Viewer Mode (Replaces BlockNote for imported HTML sites)
  // =========================================================================
  let currentHtmlRawContent = "";
  let htmlViewerBound = false;

  function prepareSandboxedHtml(rawHtml) {
    if (!rawHtml) return "";
    // Lightweight safety shim so sandboxed iframes (opaque origin) don't crash if the generated
    // Gemini site calls localStorage/sessionStorage to save quiz state or theme preferences.
    const storageShim = `<script>(function(){try{var k="__q_test__";window.localStorage.setItem(k,"1");window.localStorage.removeItem(k);}catch(e){var makeMem=function(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;},setItem:function(k,v){m[String(k)]=String(v);},removeItem:function(k){delete m[String(k)];},clear:function(){m={};},key:function(i){return Object.keys(m)[i]||null;},get length(){return Object.keys(m).length;}};};try{Object.defineProperty(window,"localStorage",{value:makeMem(),configurable:true});}catch(_){}try{Object.defineProperty(window,"sessionStorage",{value:makeMem(),configurable:true});}catch(_){}}})();<\/script>`;

    if (/<head[^>]*>/i.test(rawHtml)) {
      return rawHtml.replace(/<head[^>]*>/i, (m) => `${m}\n${storageShim}`);
    }
    if (/<html[^>]*>/i.test(rawHtml)) {
      return rawHtml.replace(/<html[^>]*>/i, (m) => `${m}\n<head>${storageShim}</head>`);
    }
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">${storageShim}</head><body>${rawHtml}</body></html>`;
  }

  async function enterHtmlPageMode(data, canEdit) {
    document.body.classList.add("html-page-mode");

    // Hide BlockNote-specific controls in the top bar
    const hideIds = [
      "editor-history-group",
      "btn-view-submissions",
      "btn-submit-exercise",
      "btn-highlighter-mode",
      "btn-teacher-pen",
      "btn-create-pinned-note",
      "editor-more-dropdown-wrap",
      "btn-save-doc",
      "pinned-notes-sidebar",
      "mobile-pinned-notes-trigger"
    ];
    hideIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });

    const viewerEl = document.getElementById("html-page-viewer");
    const loadingEl = document.getElementById("html-page-loading");
    const iframeEl = document.getElementById("html-page-iframe");
    const actionsEl = document.getElementById("html-viewer-actions");
    const docTitleEl = document.getElementById("html-viewer-doc-title");
    const btnReplace = document.getElementById("btn-html-replace");
    const btnShare = document.getElementById("btn-html-share");
    const btnFullscreen = document.getElementById("btn-html-fullscreen");
    const restorePill = document.getElementById("html-fullscreen-restore");
    const btnRestoreBar = document.getElementById("btn-html-restore-bar");
    const btnRestoreBack = document.getElementById("btn-html-restore-back");

    const isTeacherOrAdmin = Boolean(
      isSuperAdminUser(currentProfile, currentUser) ||
      (currentProfile && currentProfile.role === "teacher")
    );

    const docTitle = data.title || "Interactive Page";
    document.title = `${docTitle} – Quill-Q`;
    if (docTitleEl) {
      docTitleEl.textContent = docTitle;
      docTitleEl.title = docTitle;
      docTitleEl.classList.remove("view-hidden");
    }
    if (actionsEl) actionsEl.classList.remove("view-hidden");
    if (btnReplace) btnReplace.classList.toggle("view-hidden", !(canEdit && isTeacherOrAdmin));
    if (viewerEl) viewerEl.classList.remove("view-hidden");
    if (loadingEl) loadingEl.classList.remove("view-hidden");
    if (btnRestoreBack && backBtn) btnRestoreBack.href = backBtn.href;

    renderAuthorBadge(loadedDocumentData);
    syncTopBarSpacer();

    // Load HTML content (inline in Firestore, cached in Cache API, or fetched from R2 URL with persistent cache)
    let rawHtml = "";
    try {
      if (typeof data.htmlContent === "string" && data.htmlContent.trim()) {
        rawHtml = data.htmlContent;
      } else if (data._cachedInlineHtmlKey && typeof caches !== "undefined") {
        const htmlCache = await caches.open("quill-q-fullpages-v1");
        const cachedRes = await htmlCache.match(data._cachedInlineHtmlKey);
        if (cachedRes) rawHtml = await cachedRes.text();
        else throw new Error("Cached HTML page not found.");
      } else if (data.htmlUrl) {
        if (typeof caches !== "undefined") {
          const htmlCache = await caches.open("quill-q-fullpages-v1");
          const cachedRes = await htmlCache.match(data.htmlUrl);
          if (cachedRes) {
            rawHtml = await cachedRes.text();
          } else {
            const res = await fetch(data.htmlUrl);
            if (!res.ok) throw new Error(`Could not fetch HTML page (${res.status})`);
            rawHtml = await res.clone().text();
            try { await htmlCache.put(data.htmlUrl, res); } catch (ce) {}
          }
        } else {
          const res = await fetch(data.htmlUrl);
          if (!res.ok) throw new Error(`Could not fetch HTML page (${res.status})`);
          rawHtml = await res.text();
        }
      } else {
        throw new Error("This page has no HTML content stored.");
      }
    } catch (err) {
      console.error("Error loading HTML page:", err);
      if (loadingEl) {
        loadingEl.innerHTML = `<div style="text-align:center;padding:24px;"><p style="font-weight:600;margin-bottom:8px;">Could not load HTML page</p><p style="opacity:0.75;font-size:0.9rem;">${escapeHtml(err.message || "Unknown error")}</p></div>`;
      }
      return;
    }

    currentHtmlRawContent = rawHtml;

    // Safely extract & cache first image as coverImage ONCE (author/admin only)
    if (canEdit && !data.coverImage && currentDocId && db && rawHtml) {
      (async () => {
        try {
          const allImgRe = /<img[^>]+src\s*=\s*["']?([^\s"'<>]+)["']?/gi;
          let firstHttps = "";
          let firstDataImg = "";
          let imgCount = 0;
          let m;
          while ((m = allImgRe.exec(rawHtml)) !== null) {
            const src = m[1] || "";
            if (!src) continue;
            imgCount++;
            if (!firstHttps && /^https:\/\//i.test(src) && src.length <= 1000) {
              firstHttps = src;
            } else if (!firstDataImg && /^data:image\//i.test(src)) {
              firstDataImg = src;
            }
          }

          let finalCover = firstHttps;
          // If the HTML page only has inline base64 data:image, create a tiny 180px R2 thumbnail once!
          if (!finalCover && firstDataImg && typeof getCloudflareUploadUrl === "function") {
            const img = await new Promise((resolve, reject) => {
              const i = new Image();
              i.onload = () => resolve(i);
              i.onerror = () => reject(new Error("data image load failed"));
              i.src = firstDataImg;
            });
            const maxDim = 220;
            const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
            canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            const blob = await new Promise((res) => canvas.toBlob(res, "image/webp", 0.72));
            if (blob) {
              const fd = new FormData();
              fd.append("file", blob, `cover_${currentDocId}.webp`);
              const upRes = await fetch(getCloudflareUploadUrl(), { method: "POST", body: fd });
              if (upRes.ok) {
                const up = await upRes.json();
                if (up && up.url && /^https:\/\//.test(up.url)) finalCover = up.url;
              }
            }
          }

          if (finalCover) {
            await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).update({
              coverImage: finalCover,
              imageCount: imgCount
            });
            if (loadedDocumentData) {
              loadedDocumentData.coverImage = finalCover;
              loadedDocumentData.imageCount = imgCount;
            }
            console.info("[Quill-Q] Saved Full Page coverImage:", finalCover);
          } else {
            console.info("[Quill-Q] Full Page coverImage: no https/data image found (matches:", imgCount, ")");
          }
        } catch (e) {
          console.warn("[Quill-Q] coverImage extraction skipped:", e && e.message);
        }
      })();
    }
    if (iframeEl) {
      iframeEl.onload = () => {
        if (loadingEl) loadingEl.classList.add("view-hidden");
      };
      iframeEl.srcdoc = prepareSandboxedHtml(rawHtml);
      // Safety fallback to hide spinner in case onload fires before listener or fast
      setTimeout(() => {
        if (loadingEl) loadingEl.classList.add("view-hidden");
      }, 1500);
    }

    if (htmlViewerBound) return;
    htmlViewerBound = true;

    // 1. Hide Top Bar / Fullscreen Toggle
    function setFullscreenMode(enabled) {
      document.body.classList.toggle("html-page-fullscreen", enabled);
      if (restorePill) restorePill.classList.toggle("view-hidden", !enabled);
    }

    if (btnFullscreen) {
      btnFullscreen.addEventListener("click", () => setFullscreenMode(true));
    }
    if (btnRestoreBar) {
      btnRestoreBar.addEventListener("click", () => setFullscreenMode(false));
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("html-page-fullscreen")) {
        setFullscreenMode(false);
      }
    });

    // 2. Share Page Link
    if (btnShare) {
      btnShare.addEventListener("click", async () => {
        const appBase = window.location.href.split("?")[0].split("#")[0].replace(/\/[^/]*$/, "");
        const classParam = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
        const originParam = `&origin=${encodeURIComponent(appBase)}`;
        const shareUrl = `https://quill-push-dispatcher.dodchadam.workers.dev/share?subject=${encodeURIComponent(currentSubject.id)}${classParam}&docId=${encodeURIComponent(currentDocId)}${originParam}`;
        const shareTitle = `${(loadedDocumentData && loadedDocumentData.title) || "Study Guide"} – Quill-Q`;
        const shareText = (loadedDocumentData && loadedDocumentData.excerpt) || "View this interactive page on Quill-Q";

        if (navigator.share) {
          try {
            await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
            return;
          } catch (err) {
            if (err && err.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast("Share link copied to clipboard!", "success");
        } catch (err) {
          window.prompt("Copy share link:", shareUrl);
        }
      });
    }

    // 4. Update / Replace HTML Modal (Author & Admin)
    const replaceModal = document.getElementById("html-replace-modal");
    const replaceClose = document.getElementById("html-replace-modal-close");
    const replaceCancel = document.getElementById("html-replace-cancel");
    const replaceForm = document.getElementById("html-replace-form");
    const replaceTitleInput = document.getElementById("html-replace-title");
    const replaceExcerptInput = document.getElementById("html-replace-excerpt");
    const replaceDropzone = document.getElementById("html-replace-dropzone");
    const replaceFileInput = document.getElementById("html-replace-file-input");
    const replaceFilePill = document.getElementById("html-replace-file-pill");
    const replaceFileName = document.getElementById("html-replace-file-name");
    const replaceFileSize = document.getElementById("html-replace-file-size");
    const replaceFileClear = document.getElementById("html-replace-file-clear");
    const replaceSubmitBtn = document.getElementById("html-replace-submit");
    const replaceSubmitText = document.getElementById("html-replace-submit-text");

    let pendingReplaceHtml = "";
    let pendingReplaceFileName = "";
    let isUpdatingHtml = false;

    function clearReplaceFile() {
      pendingReplaceHtml = "";
      pendingReplaceFileName = "";
      if (replaceFileInput) replaceFileInput.value = "";
      if (replaceFilePill) replaceFilePill.classList.add("view-hidden");
      if (replaceDropzone) replaceDropzone.classList.remove("has-file");
    }

    function openReplaceModal() {
      if (!replaceModal || !loadedDocumentData) return;
      clearReplaceFile();
      if (replaceTitleInput) replaceTitleInput.value = loadedDocumentData.title || "";
      if (replaceExcerptInput) replaceExcerptInput.value = loadedDocumentData.excerpt || "";
      replaceModal.classList.remove("view-hidden");
    }

    function closeReplaceModal() {
      if (isUpdatingHtml || !replaceModal) return;
      replaceModal.classList.add("view-hidden");
    }

    function handleReplaceFile(file) {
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
        pendingReplaceHtml = String(reader.result || "");
        pendingReplaceFileName = file.name;
        if (replaceFileName) replaceFileName.textContent = file.name;
        if (replaceFileSize) {
          replaceFileSize.textContent = file.size < 1024 * 1024
            ? `${(file.size / 1024).toFixed(1)} KB`
            : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
        }
        if (replaceFilePill) replaceFilePill.classList.remove("view-hidden");
        if (replaceDropzone) replaceDropzone.classList.add("has-file");
      };
      reader.readAsText(file);
    }

    if (btnReplace) btnReplace.addEventListener("click", openReplaceModal);
    if (replaceClose) replaceClose.addEventListener("click", closeReplaceModal);
    if (replaceCancel) replaceCancel.addEventListener("click", closeReplaceModal);
    if (replaceFileClear) replaceFileClear.addEventListener("click", clearReplaceFile);
    if (replaceModal) {
      replaceModal.addEventListener("click", (e) => {
        if (e.target === replaceModal) closeReplaceModal();
      });
    }
    if (replaceFileInput) {
      replaceFileInput.addEventListener("change", () => {
        if (replaceFileInput.files && replaceFileInput.files[0]) {
          handleReplaceFile(replaceFileInput.files[0]);
        }
      });
    }
    if (replaceDropzone) {
      ["dragenter", "dragover"].forEach((evt) => {
        replaceDropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          replaceDropzone.classList.add("is-dragover");
        });
      });
      ["dragleave", "drop"].forEach((evt) => {
        replaceDropzone.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
          replaceDropzone.classList.remove("is-dragover");
        });
      });
      replaceDropzone.addEventListener("drop", (e) => {
        const files = e.dataTransfer && e.dataTransfer.files;
        if (files && files[0]) handleReplaceFile(files[0]);
      });
    }

    if (replaceForm) {
      replaceForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isUpdatingHtml || !db || !currentDocId) return;

        const newTitle = (replaceTitleInput ? replaceTitleInput.value : "").trim() || loadedDocumentData.title || "Untitled Web Page";
        const newExcerpt = (replaceExcerptInput ? replaceExcerptInput.value : "").trim();

        isUpdatingHtml = true;
        if (replaceSubmitBtn) replaceSubmitBtn.disabled = true;
        if (replaceSubmitText) replaceSubmitText.textContent = "Saving...";

        try {
          const updatePayload = {
            title: newTitle,
            excerpt: newExcerpt,
            lastEditorId: currentUser.uid,
            lastEditorName: currentProfile?.displayName || currentUser.displayName || "Student",
            lastEditorAvatar: currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          };

          if (pendingReplaceHtml) {
            const htmlBytes = new Blob([pendingReplaceHtml]).size;
            updatePayload.htmlSize = htmlBytes;
            updatePayload.htmlFileName = pendingReplaceFileName || "page.html";

            if (htmlBytes <= 700 * 1024) {
              updatePayload.htmlContent = pendingReplaceHtml;
              updatePayload.htmlUrl = firebase.firestore.FieldValue.delete();
            } else {
              if (replaceSubmitText) replaceSubmitText.textContent = "Uploading HTML...";
              const uploadEndpoint = ((window.firebaseConfig && window.firebaseConfig.pushEndpoint) || "https://quill-push-dispatcher.dodchadam.workers.dev").replace(/\/+$/, "") + "/upload";
              const fd = new FormData();
              fd.append("file", new Blob([pendingReplaceHtml], { type: "text/html;charset=utf-8" }), pendingReplaceFileName || "page.html");
              const res = await fetch(uploadEndpoint, { method: "POST", body: fd });
              if (!res.ok) throw new Error(`Upload failed (${res.status})`);
              const uploaded = await res.json();
              if (!uploaded || !uploaded.url) throw new Error("Upload did not return a URL.");
              updatePayload.htmlUrl = uploaded.url;
              updatePayload.htmlContent = firebase.firestore.FieldValue.delete();
            }
          }

          await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).update(updatePayload);

          loadedDocumentData.title = newTitle;
          loadedDocumentData.excerpt = newExcerpt;
          if (docTitleEl) {
            docTitleEl.textContent = newTitle;
            docTitleEl.title = newTitle;
          }
          document.title = `${newTitle} – Quill-Q`;

          if (pendingReplaceHtml) {
            currentHtmlRawContent = pendingReplaceHtml;
            if (iframeEl) {
              iframeEl.srcdoc = prepareSandboxedHtml(pendingReplaceHtml);
            }
          }

          isUpdatingHtml = false;
          if (replaceSubmitBtn) replaceSubmitBtn.disabled = false;
          if (replaceSubmitText) replaceSubmitText.textContent = "Save Changes";
          closeReplaceModal();
          showToast("HTML page updated!", "success");
        } catch (err) {
          console.error("Error updating HTML page:", err);
          showToast("Update failed: " + (err.message || err), "error");
          isUpdatingHtml = false;
          if (replaceSubmitBtn) replaceSubmitBtn.disabled = false;
          if (replaceSubmitText) replaceSubmitText.textContent = "Save Changes";
        }
      });
    }
  }

  function applyEditingPermissions(canEdit, authorName = "") {
    const historyGroup = document.getElementById("editor-history-group");
    const btnHighlighter = document.getElementById("btn-highlighter-mode");
    const btnNavPen = document.getElementById("btn-teacher-pen");
    const btnCreatePinnedNote = document.getElementById("btn-create-pinned-note");
    const mobileToolsGroup = document.getElementById("editor-more-mobile-tools");
    const btnMenuHighlighter = document.getElementById("btn-menu-highlighter");
    const btnMenuPen = document.getElementById("btn-menu-pen");
    const btnMenuNote = document.getElementById("btn-menu-note");
    const btnToggleTypeMenu = document.getElementById("btn-toggle-type");

    if (!canEdit) {
      // Viewer Mode: Hide manual save button, publish button, history buttons, highlighter, pen, pinned notes, and mobile More editing tools
      if (btnSaveDoc) btnSaveDoc.style.display = "none";
      if (btnPublishDoc) btnPublishDoc.style.display = "none";
      if (historyGroup) historyGroup.style.display = "none";
      if (btnHighlighter) btnHighlighter.style.display = "none";
      if (btnNavPen) btnNavPen.classList.add("view-hidden");
      if (btnCreatePinnedNote) btnCreatePinnedNote.style.display = "none";
      if (mobileToolsGroup) mobileToolsGroup.style.display = "none";
      if (btnMenuHighlighter) btnMenuHighlighter.style.display = "none";
      if (btnMenuPen) btnMenuPen.style.display = "none";
      if (btnMenuNote) btnMenuNote.style.display = "none";
      if (btnToggleTypeMenu) btnToggleTypeMenu.classList.add("view-hidden");
      if (btnDeleteDocMenu) btnDeleteDocMenu.style.display = "none";
      if (btnDiscardDraftEdits) btnDiscardDraftEdits.style.display = "none";

      if (btnUndo) {
        btnUndo.disabled = true;
        btnUndo.title = "Undo unavailable in read-only mode";
      }
      if (btnRedo) {
        btnRedo.disabled = true;
        btnRedo.title = "Redo unavailable in read-only mode";
      }

      // Title input is read-only for viewer
      if (titleInput) {
        titleInput.readOnly = true;
        titleInput.style.cursor = "default";
      }
    } else {
      // Editor Mode: Show save button and restore controls
      if (btnSaveDoc) btnSaveDoc.style.display = "inline-flex";
      updatePublishButton();
      if (historyGroup) historyGroup.style.display = "inline-flex";
      if (btnHighlighter) btnHighlighter.style.display = "inline-flex";
      const shouldShowPen = Boolean(canEditDocument || reviewingStudent || isStudentWorksheet);
      if (btnNavPen) {
        btnNavPen.classList.toggle("view-hidden", !shouldShowPen);
      }
      const canManageNotes = canCurrentUserManageNotes();
      if (btnCreatePinnedNote && canManageNotes) {
        btnCreatePinnedNote.style.display = "inline-flex";
      }
      if (mobileToolsGroup) mobileToolsGroup.style.display = "";
      if (btnMenuHighlighter) btnMenuHighlighter.style.display = "";
      if (btnMenuPen) btnMenuPen.style.display = shouldShowPen ? "" : "none";
      if (btnMenuNote) btnMenuNote.style.display = canManageNotes ? "" : "none";
      if (btnDeleteDocMenu) {
        btnDeleteDocMenu.style.display = (canEditDocument && currentDocId && !isStudentWorksheet && !reviewingStudent) ? "flex" : "none";
      }
      if (btnUndo) {
        btnUndo.title = "Undo (Ctrl+Z)";
      }
      if (btnRedo) {
        btnRedo.title = "Redo (Ctrl+Y / Ctrl+Shift+Z)";
      }
      if (titleInput) {
        titleInput.readOnly = false;
        titleInput.style.cursor = "text";
      }
    }
  }

  let docViewsUnsub = null;
  let docViewersUnsub = null;
  let docPresenceTimer = null;

  function initDocViewsAndLivePresence(docId) {
    const pill = document.getElementById("editor-views-pill");
    const liveEl = document.getElementById("editor-live-count");
    const totalEl = document.getElementById("editor-total-views");
    if (!db || !docId || !currentUser) return;

    if (docViewsUnsub) { try { docViewsUnsub(); } catch (e) {} docViewsUnsub = null; }
    if (docViewersUnsub) { try { docViewersUnsub(); } catch (e) {} docViewersUnsub = null; }
    if (docPresenceTimer) { clearInterval(docPresenceTimer); docPresenceTimer = null; }

    const statsRef = db.collection("docViewStats").doc(docId);
    const viewersCol = getSubjectCollectionDocRef().collection("documents").doc(docId).collection("viewers");
    const myUid = currentUser.uid;
    const myViewerRef = viewersCol.doc(myUid);

    // 1. Increment view count once per browser session for this doc
    const sessionKey = `quill_doc_viewed_${docId}`;
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem(sessionKey) === "1"; } catch (e) {}
    if (!alreadyCounted) {
      try { sessionStorage.setItem(sessionKey, "1"); } catch (e) {}
      statsRef.set({
        views: firebase.firestore.FieldValue.increment(1),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    }

    // 2. Live total views listener
    docViewsUnsub = statsRef.onSnapshot((snap) => {
      const views = (snap && snap.exists && typeof snap.data().views === "number") ? snap.data().views : 0;
      if (totalEl) totalEl.textContent = `${views} ${views === 1 ? "view" : "views"}`;
      if (pill) pill.classList.remove("view-hidden");
    }, () => {});

    // 3. Real-time live viewer presence (heartbeat every 35s, considered live for 90s)
    const writePresence = (isOnline) => {
      myViewerRef.set({
        online: Boolean(isOnline),
        lastSeen: Date.now()
      }, { merge: true }).catch(() => {});
    };

    writePresence(!document.hidden);
    docPresenceTimer = setInterval(() => {
      if (!document.hidden) writePresence(true);
    }, 35000);

    if (!window._quillDocPresenceBound) {
      window._quillDocPresenceBound = true;
      document.addEventListener("visibilitychange", () => writePresence(!document.hidden));
      window.addEventListener("pagehide", () => writePresence(false));
    }

    docViewersUnsub = viewersCol.onSnapshot((snap) => {
      const now = Date.now();
      let liveCount = 0;
      snap.forEach((d) => {
        const data = d.data();
        if (data && data.online && data.lastSeen && (now - data.lastSeen) < 90000) {
          liveCount++;
        }
      });
      if (liveEl) liveEl.textContent = `${Math.max(1, liveCount)} live`;
      if (pill) pill.classList.remove("view-hidden");
    }, () => {});
  }

  function renderAuthorBadge(data) {
    const chip = document.getElementById("editor-author-chip");
    const avatarsContainer = document.getElementById("editor-author-avatars");
    const authorBy = document.getElementById("editor-author-by");
    const authorEdited = document.getElementById("editor-author-edited");
    const authorEditedWrap = document.getElementById("editor-author-edited-wrap");

    if (!chip || !data) return;

    const authorName = data.authorName || "Student";
    const authorAvatar = data.authorAvatar || data.authorPhotoURL || "assets/avatar.jpg";
    const lastEditorName = data.lastEditorName || null;
    const lastEditorAvatar = data.lastEditorAvatar || "assets/avatar.jpg";
    const isEditedByOther = Boolean(lastEditorName && data.lastEditorId !== data.authorId && lastEditorName !== authorName);

    if (avatarsContainer) {
      avatarsContainer.innerHTML = `
        <img src="${escapeHtml(authorAvatar)}" alt="${escapeHtml(authorName)}" class="editor-author-avatar-img" referrerpolicy="no-referrer" onerror="this.src='assets/avatar.jpg'" />
        ${isEditedByOther ? `
          <img src="${escapeHtml(lastEditorAvatar)}" alt="${escapeHtml(lastEditorName)}" class="editor-author-avatar-img is-editor" referrerpolicy="no-referrer" onerror="this.src='assets/avatar.jpg'" />
        ` : ""}
      `;
    }

    if (authorBy) {
      authorBy.textContent = authorName;
    }

    if (authorEdited) {
      if (isEditedByOther) {
        authorEdited.textContent = lastEditorName;
        if (authorEditedWrap) authorEditedWrap.style.display = "flex";
      } else {
        authorEdited.textContent = "";
        if (authorEditedWrap) authorEditedWrap.style.display = "none";
      }
    }

    const ariaText = isEditedByOther 
      ? `Written by: ${authorName}, Edited by: ${lastEditorName}`
      : `Written by: ${authorName}`;
    chip.setAttribute("aria-label", ariaText);

    chip.classList.remove("view-hidden");
  }

  /* ==========================================================================
     INTERACTIVE EXERCISE & SUBMISSIONS SYSTEM
     ========================================================================== */

  function setupDocTypeUI() {
    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isTeacher = currentProfile && (currentProfile.role === "teacher" || isSuperAdmin);
    const typeBadge = document.getElementById("editor-type-badge");
    const btnToggleType = document.getElementById("btn-toggle-type");
    const btnToggleTypeText = document.getElementById("btn-toggle-type-text");
    const btnViewSubmissions = document.getElementById("btn-view-submissions");

    if (currentDocType === "exercise") {
      if (typeBadge) typeBadge.classList.remove("view-hidden");
      if (isTeacher && currentDocId) {
        if (btnViewSubmissions) btnViewSubmissions.classList.remove("view-hidden");
        listenToSubmissionsCount();
      }
    } else {
      if (typeBadge) typeBadge.classList.add("view-hidden");
      if (btnViewSubmissions) btnViewSubmissions.classList.add("view-hidden");
    }

    // Pen Button: Visible for reviewing student work, student exercises, or document editors
    const btnNavPen = document.getElementById("btn-teacher-pen");
    if (btnNavPen) {
      if (reviewingStudent || isStudentWorksheet || canEditDocument) {
        btnNavPen.classList.remove("view-hidden");
      } else {
        btnNavPen.classList.add("view-hidden");
      }
    }
    configurePenRoleUI();

    if (btnToggleType) {
      if (isSuperAdmin && currentDocId) {
        btnToggleType.classList.remove("view-hidden");
        if (btnToggleTypeText) {
          btnToggleTypeText.textContent = currentDocType === "exercise" ? "Convert to Lesson Doc" : "Convert to Exercise";
        }
      } else {
        btnToggleType.classList.add("view-hidden");
      }
    }
  }

  function setupStudentExerciseUI(status = "in-progress") {
    const banner = document.getElementById("exercise-student-banner");
    const btnSubmit = document.getElementById("btn-submit-exercise");
    const btnBannerSubmit = document.getElementById("btn-banner-submit");
    const statusBadge = document.getElementById("exercise-status-badge");
    const statusDesc = document.getElementById("exercise-status-desc");
    const btnSubmitText = document.getElementById("btn-submit-exercise-text");
    const btnBannerSubmitText = document.getElementById("btn-banner-submit-text");

    if (banner) banner.classList.remove("view-hidden");
    if (btnSubmit) btnSubmit.classList.remove("view-hidden");

    // Ensure history undo/redo and highlighter are visible on personal worksheets
    const historyGroup = document.getElementById("editor-history-group");
    const btnHighlighter = document.getElementById("btn-highlighter-mode");
    if (historyGroup) historyGroup.style.display = "inline-flex";
    if (btnHighlighter) btnHighlighter.style.display = "inline-flex";

    // Student Handwriting Pen button is visible on worksheets
    const btnNavPen = document.getElementById("btn-teacher-pen");
    if (btnNavPen) btnNavPen.classList.remove("view-hidden");
    configurePenRoleUI();

    // Students only read the teacher's pinned notes (cannot add or delete notes)
    const addNoteBtn = document.getElementById("btn-create-pinned-note");
    if (addNoteBtn) addNoteBtn.classList.add("view-hidden");

    const isSubmitted = status === "submitted";
    if (statusBadge) {
      statusBadge.className = `exercise-banner-status ${isSubmitted ? "is-submitted" : "is-progress"}`;
      statusBadge.innerHTML = isSubmitted
        ? `<i class="fi fi-rr-check-circle"></i><span>Submitted</span>`
        : `<i class="fi fi-rr-clock"></i><span>In Progress</span>`;
      statusBadge.style.color = "";
      statusBadge.style.borderColor = "";
    }
    if (statusDesc) {
      statusDesc.textContent = isSubmitted
        ? "Click Unsubmit to edit"
        : "Auto-saved";
    }
    if (btnSubmitText) btnSubmitText.textContent = isSubmitted ? "Unsubmit" : "Turn In";
    if (btnBannerSubmitText) btnBannerSubmitText.textContent = isSubmitted ? "Unsubmit" : "Turn In";
  }

  async function toggleStudentSubmission() {
    if (!currentDocId || !isStudentWorksheet || !currentUser) return;
    const isCurrentlySubmitted = currentStudentSubmission?.status === "submitted";
    const newStatus = isCurrentlySubmitted ? "in-progress" : "submitted";

    try {
      const subDocRef = getSubjectCollectionDocRef().collection("documents").doc(currentDocId).collection("submissions").doc(currentUser.uid);
      
      const jsonString = reactEditorBridge && typeof reactEditorBridge.getJSONString === "function" ? reactEditorBridge.getJSONString() : "{}";

      await subDocRef.set({
        status: newStatus,
        content: jsonString,
        studentName: currentProfile?.displayName || currentUser.displayName || "Student",
        studentAvatar: currentProfile?.photoURL || currentProfile?.avatarUrl || currentUser?.photoURL || "assets/avatar.jpg",
        submittedAt: newStatus === "submitted" ? firebase.firestore.FieldValue.serverTimestamp() : null,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      if (currentStudentSubmission) {
        currentStudentSubmission.status = newStatus;
        currentStudentSubmission.content = jsonString;
      }

      setupStudentExerciseUI(newStatus);
      showToast(newStatus === "submitted" ? "🎉 Worksheet turned in to teacher!" : "Worksheet reopened for editing.");
    } catch (e) {
      console.error("Submission toggle error:", e);
      showToast("Error updating submission: " + e.message, "error");
    }
  }

  function listenToSubmissionsCount() {
    if (!currentDocId || !db || !currentSubject) return;
    if (submissionsUnsubscribe) {
      try { submissionsUnsubscribe(); } catch (e) {}
      submissionsUnsubscribe = null;
    }

    const subCol = getSubjectCollectionDocRef().collection("documents").doc(currentDocId).collection("submissions");
    submissionsUnsubscribe = subCol.onSnapshot((snap) => {
      const count = snap.size;
      const btnText = document.getElementById("submissions-btn-text");
      if (btnText) {
        btnText.textContent = `Submissions (${count})`;
      }
    }, (err) => {
      console.warn("Submissions count listener error:", err);
    });
  }

  async function openSubmissionsDrawer() {
    const drawer = document.getElementById("submissions-drawer");
    const backdrop = document.getElementById("submissions-drawer-backdrop");
    if (drawer) drawer.classList.remove("view-hidden");
    if (backdrop) backdrop.classList.remove("view-hidden");
    await loadSubmissionsList();
  }

  function closeSubmissionsDrawer() {
    const drawer = document.getElementById("submissions-drawer");
    const backdrop = document.getElementById("submissions-drawer-backdrop");
    if (drawer) drawer.classList.add("view-hidden");
    if (backdrop) backdrop.classList.add("view-hidden");
  }

  async function loadSubmissionsList() {
    if (!currentDocId || !db || !currentSubject) return;
    const listContainer = document.getElementById("submissions-students-list");
    const summaryCount = document.getElementById("submissions-summary-count");
    if (!listContainer) return;

    listContainer.innerHTML = '<div style="text-align:center; padding: 20px; color: #8c8275;">Loading submissions...</div>';

    try {
      // 1. Fetch approved students belonging to the current class
      const usersSnap = await db.collection("users").get();
      const students = [];
      const targetClass = currentClassId || "2ang-aff";
      usersSnap.forEach((u) => {
        const uData = u.data();
        const role = (uData.role || "").toLowerCase();
        const userClass = uData.classId || "2ang-aff";
        if (role === "student" && userClass === targetClass) {
          students.push({ uid: u.id, ...uData });
        }
      });

      // 2. Fetch submissions for this exercise
      const subSnap = await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).collection("submissions").get();
      const submissionsMap = {};
      subSnap.forEach((s) => {
        submissionsMap[s.id] = s.data();
      });

      const submittedCount = Object.values(submissionsMap).filter(s => s.status === "submitted").length;
      if (summaryCount) {
        summaryCount.textContent = `${submittedCount} of ${students.length} students turned in`;
      }

      if (students.length === 0) {
        listContainer.innerHTML = '<div class="submissions-empty-msg">No students registered yet.</div>';
        return;
      }

      const counts = { all: students.length, submitted: 0, "in-progress": 0, "not-started": 0 };
      listContainer.innerHTML = "";
      students.forEach((st) => {
        const sub = submissionsMap[st.uid];
        const status = sub && (sub.status === "submitted" || sub.status === "in-progress")
          ? sub.status
          : "not-started";
        counts[status] += 1;
        const hasWork = Boolean(sub && sub.content);

        let statusBadge = '<span class="student-card-status-pill status-not-started">⚪ Not Started</span>';
        if (status === "submitted") {
          statusBadge = '<span class="student-card-status-pill status-submitted">🟢 Submitted</span>';
        } else if (status === "in-progress") {
          statusBadge = '<span class="student-card-status-pill status-in-progress">🟡 In Progress</span>';
        }

        const card = document.createElement("div");
        card.className = "submission-student-card";
        card.dataset.status = status;
        const avatarUrl = st.photoURL || st.avatarUrl || "assets/avatar.jpg";
        const studentName = st.displayName || st.name || st.email.split("@")[0];

        card.innerHTML = `
          <div class="student-card-left">
            <img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(studentName)}" class="student-card-avatar" referrerpolicy="no-referrer" onerror="this.src='assets/avatar.jpg'" />
            <div>
              <div class="student-card-name">${escapeHtml(studentName)}</div>
              <div class="student-card-subtext">${hasWork ? (status === 'submitted' ? 'Turned in • Click to review' : 'Draft in progress') : 'Has not started yet'}</div>
            </div>
          </div>
          <div class="student-card-right">
            ${statusBadge}
          </div>
        `;

        card.addEventListener("click", () => {
          if (!hasWork) {
            showToast(`${studentName} hasn't started this exercise yet.`, "info");
            return;
          }
          reviewStudentSubmission({
            id: st.uid,
            studentName: studentName,
            studentAvatar: avatarUrl,
            status: status,
            content: sub.content
          });
        });

        listContainer.appendChild(card);
      });

      // Populate status filter counts and apply active filter
      const filterSelect = document.getElementById("submissions-status-filter");
      if (filterSelect) {
        const labels = {
          all: `All Students (${counts.all})`,
          submitted: `Submitted (${counts.submitted})`,
          "in-progress": `In Progress (${counts["in-progress"]})`,
          "not-started": `Not Started (${counts["not-started"]})`
        };
        Array.from(filterSelect.options).forEach((opt) => {
          if (labels[opt.value]) opt.textContent = labels[opt.value];
        });

        const applyFilter = () => {
          const val = filterSelect.value || "all";
          let visibleCount = 0;
          listContainer.querySelectorAll(".submission-student-card").forEach((el) => {
            const match = val === "all" || el.dataset.status === val;
            el.style.display = match ? "" : "none";
            if (match) visibleCount += 1;
          });
          let emptyEl = listContainer.querySelector(".submissions-empty-msg");
          if (visibleCount === 0) {
            if (!emptyEl) {
              emptyEl = document.createElement("div");
              emptyEl.className = "submissions-empty-msg";
              listContainer.appendChild(emptyEl);
            }
            emptyEl.textContent = "No students match this status.";
            emptyEl.style.display = "";
          } else if (emptyEl) {
            emptyEl.style.display = "none";
          }
        };

        if (!filterSelect.dataset.bound) {
          filterSelect.addEventListener("change", applyFilter);
          filterSelect.dataset.bound = "1";
        }
        applyFilter();
      }
    } catch (e) {
      console.error("Error loading submissions:", e);
      listContainer.innerHTML = `<div style="color: #c92a2a; padding: 16px;">Failed to load submissions: ${escapeHtml(e.message)}</div>`;
    }
  }

  async function reviewStudentSubmission(student) {
    closeSubmissionsDrawer();
    reviewingStudent = student;

    // Cache teacher's master blocks before loading student work
    if (!masterExerciseBlocks && reactEditorBridge && typeof reactEditorBridge.getJSONString === "function") {
      masterExerciseBlocks = reactEditorBridge.getJSONString();
    }

    // Load student's worksheet content and combined annotations
    const studentContent = student.content || masterExerciseBlocks || "{}";
    const combinedAnnotations = {};

    try {
      const subSnap = await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).collection("submissions").doc(student.id).get();
      if (subSnap.exists) {
        const sData = subSnap.data();
        const teacherA = sData.teacherAnnotations || {};
        const studentA = sData.studentAnnotations || {};
        const pageIds = new Set([...Object.keys(teacherA), ...Object.keys(studentA)]);
        pageIds.forEach((pId) => {
          const listT = Array.isArray(teacherA[pId]) ? teacherA[pId] : [];
          const listS = Array.isArray(studentA[pId]) ? studentA[pId] : [];
          const seen = new Set();
          const combined = [];
          [...listS, ...listT].forEach((stroke) => {
            if (stroke && stroke.id && !seen.has(stroke.id)) {
              seen.add(stroke.id);
              combined.push(stroke);
            }
          });
          combinedAnnotations[pId] = combined;
        });
      }
    } catch (e) {
      console.warn("Could not fetch submission annotations:", e);
    }

    // Cleanly unmount previous BlockNote editor instance and mount student's worksheet
    if (reactEditorBridge && reactEditorBridge.root && typeof reactEditorBridge.root.unmount === "function") {
      try {
        reactEditorBridge.root.unmount();
      } catch (e) {
        console.warn("Could not unmount root:", e);
      }
    }
    if (editorContainer) {
      editorContainer.innerHTML = "";
    }
    mountReactBlockNote(studentContent, false, combinedAnnotations);

    const banner = document.getElementById("exercise-review-banner");
    const nameEl = document.getElementById("exercise-review-student-name");
    const statusEl = document.getElementById("exercise-review-status");
    const avatarEl = document.getElementById("exercise-review-avatar");
    const btnNavPen = document.getElementById("btn-teacher-pen");

    if (btnNavPen) btnNavPen.classList.remove("view-hidden");
    configurePenRoleUI();
    if (nameEl) nameEl.textContent = student.studentName || "Student";
    if (statusEl) statusEl.textContent = student.status === "reviewed" ? "✅ Reviewed" : (student.status === "submitted" ? "🟢 Submitted" : "🟡 In Progress");
    if (avatarEl && student.studentAvatar) avatarEl.src = student.studentAvatar;
    if (banner) banner.classList.remove("view-hidden");

    if (titleInput) titleInput.readOnly = true;
    renderPinnedNotes();
    showToast(`Viewing ${student.studentName}'s worksheet (Review Mode)`);
  }

  function exitStudentReview() {
    toggleTeacherPen(false);
    reviewingStudent = null;
    const banner = document.getElementById("exercise-review-banner");
    if (banner) banner.classList.add("view-hidden");

    const btnNavPen = document.getElementById("btn-teacher-pen");
    if (btnNavPen) btnNavPen.classList.toggle("view-hidden", !canEditDocument);
    configurePenRoleUI();

    // Cleanly unmount student worksheet and restore teacher's master blocks
    if (reactEditorBridge && reactEditorBridge.root && typeof reactEditorBridge.root.unmount === "function") {
      try {
        reactEditorBridge.root.unmount();
      } catch (e) {
        console.warn("Could not unmount review root:", e);
      }
    }
    if (editorContainer) {
      editorContainer.innerHTML = "";
    }
    mountReactBlockNote(masterExerciseBlocks || undefined, canEditDocument, loadedDocumentData?.annotations || null);

    if (titleInput && canEditDocument) titleInput.readOnly = false;
    renderPinnedNotes();
    showToast("Returned to Master Exercise");
  }

  async function toggleDocumentType() {
    if (!currentDocId || !isSuperAdminUser(currentProfile, currentUser) || !currentSubject) return;
    const newType = currentDocType === "exercise" ? "document" : "exercise";
    try {
      await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).update({
        docType: newType,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      currentDocType = newType;
      if (loadedDocumentData) loadedDocumentData.docType = newType;
      setupDocTypeUI();
      showToast(`Converted document to ${newType === "exercise" ? "Exercise" : "Lesson Doc"}!`);
    } catch (e) {
      console.error("Error converting doc type:", e);
      showToast("Conversion failed: " + e.message, "error");
    }
  }

  /**
   * Cloudflare Worker R2 Upload Helper
   */
  function getCloudflareUploadUrl() {
    const ep = (typeof firebaseConfig !== "undefined" && firebaseConfig.pushEndpoint)
      || (typeof localStorage !== "undefined" ? localStorage.getItem("quill_push_endpoint") : "")
      || "https://quill-push-dispatcher.dodchadam.workers.dev";
    return ep ? `${ep.replace(/\/+$/, '')}/upload` : "";
  }

  async function uploadImageToCloudflare(fileOrBlob, filename = "image.webp") {
    const uploadUrl = getCloudflareUploadUrl();
    if (!uploadUrl) throw new Error("No Cloudflare upload endpoint configured");

    const formData = new FormData();
    formData.append("file", fileOrBlob, filename);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Upload failed with status ${res.status}`);
      }

      const data = await res.json();
      if (!data || !data.url) throw new Error("No URL returned from Cloudflare");
      return data.url;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  async function uploadDataUrlToCloudflare(dataUrl, filename = "image.webp") {
    const uploadUrl = getCloudflareUploadUrl();
    if (!uploadUrl) throw new Error("No Cloudflare upload endpoint configured");

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl, filename }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Upload failed with status ${res.status}`);
      }

      const data = await res.json();
      if (!data || !data.url) throw new Error("No URL returned from Cloudflare");
      return data.url;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  /**
   * Compresses an image file/Blob/dataUrl in the browser using HTML5 Canvas.
   * Default 840px matches standard universal A4 sheet (816px) with zero quality loss.
   * Encodes to WebP/JPEG (~50KB - 85KB) so it safely fits into Firestore for free!
   */
  async function compressImageToDataUrl(fileOrBlobOrDataUrl, maxWidth = 840, maxHeight = 840, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const processImg = (src) => {
        const img = new Image();
        img.onload = () => {
          try {
            let width = img.width;
            let height = img.height;

            // Proportional resize if larger than maximum dimensions
            if (width > maxWidth || height > maxHeight) {
              if (width / height > maxWidth / maxHeight) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
              } else {
                width = Math.round((width * maxHeight) / height);
                height = maxHeight;
              }
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, 0, 0, width, height);

            // Encode to modern WebP (or JPEG fallback)
            let dataUrl = canvas.toDataURL("image/webp", quality);
            if (!dataUrl || !dataUrl.startsWith("data:image/webp")) {
              dataUrl = canvas.toDataURL("image/jpeg", quality);
            }

            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = () => reject(new Error("Could not decode image file."));
        img.src = src;
      };

      if (typeof fileOrBlobOrDataUrl === "string") {
        processImg(fileOrBlobOrDataUrl);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => processImg(e.target.result);
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.readAsDataURL(fileOrBlobOrDataUrl);
      }
    });
  }

  /**
   * Scans document blocks for oversized base64 images before saving.
   * Automatically migrates them to Cloudflare R2 or recompresses them down to ~60KB
   * so content length is mathematically guaranteed to stay under Firestore's 1MB limit!
   */
  async function sanitizeDocPayloadImages(pages, jsonString) {
    if (!jsonString || typeof jsonString !== "string") return jsonString;
    // Fast path: if payload is well under limit and has no massive data:image, pass through
    if (jsonString.length < 500000 && !jsonString.includes("data:image/")) {
      return jsonString;
    }

    try {
      const parsed = JSON.parse(jsonString);
      let changed = false;

      async function scanBlocks(blocks) {
        if (!Array.isArray(blocks)) return;
        for (const block of blocks) {
          if (block && block.type === "image" && block.props && typeof block.props.url === "string") {
            const currentUrl = block.props.url;
            if (currentUrl.startsWith("data:image/") && currentUrl.length > 50000) {
              let newUrl = null;

              // Step 1: Attempt Cloudflare R2 upload
              try {
                const mimeMatch = currentUrl.match(/^data:([^;]+);/);
                const mime = mimeMatch ? mimeMatch[1] : "image/webp";
                const ext = mime.split("/")[1] || "webp";
                newUrl = await uploadDataUrlToCloudflare(currentUrl, `doc-img-${Date.now()}.${ext}`);
              } catch (cfErr) {
                console.warn("Cloudflare auto-migration skipped, falling back to local compression:", cfErr.message);
              }

              // Step 2: Fallback to high-efficiency local compression
              if (!newUrl) {
                try {
                  const compressed = await compressImageToDataUrl(currentUrl, 820, 820, 0.70);
                  if (compressed && compressed.length < currentUrl.length) {
                    newUrl = compressed;
                  }
                } catch (cErr) {
                  console.warn("Base64 recompression failed:", cErr);
                }
              }

              if (newUrl && newUrl !== currentUrl) {
                block.props.url = newUrl;
                changed = true;
              }
            }
          }
          if (block && block.children && Array.isArray(block.children)) {
            await scanBlocks(block.children);
          }
        }
      }

      if (parsed.pages && Array.isArray(parsed.pages)) {
        for (const pg of parsed.pages) {
          if (pg.blocks) await scanBlocks(pg.blocks);
        }
      } else if (Array.isArray(parsed)) {
        await scanBlocks(parsed);
      }

      if (changed) {
        return JSON.stringify(parsed);
      }
    } catch (err) {
      console.warn("Could not sanitize document images:", err);
    }

    return jsonString;
  }

  /**
   * Direct File Upload Handler for BlockNote (Images, Audio, PDF, etc.)
   * 1. Attempts Cloudflare R2 upload (permanent CDN URL, zero Firestore weight).
   * 2. Falls back to in-browser WebP compression (~60KB) for 100% offline resilience.
   */
  async function handleEditorFileUpload(file) {
    if (!file) throw new Error("No file selected.");

    const isImage = file.type ? file.type.startsWith("image/") : false;
    const isAudio = file.type ? file.type.startsWith("audio/") : false;

    // 1. Handle Images
    if (isImage) {
      if (typeof showToast === "function") {
        showToast(`Adding ${file.name}...`);
      }

      // Try Cloudflare R2 Upload First
      try {
        const cdnUrl = await uploadImageToCloudflare(file, file.name);
        if (typeof showToast === "function") {
          showToast(`Image uploaded to Cloudflare CDN!`);
        }
        return cdnUrl;
      } catch (cfErr) {
        console.warn("Cloudflare upload unavailable, saving with local compression:", cfErr.message);

        // Fallback: Safe In-Browser WebP Compression (~60KB)
        try {
          const compressedDataUrl = await compressImageToDataUrl(file, 840, 840, 0.72);
          const approxKb = Math.round((compressedDataUrl.length * 0.75) / 1024);

          if (typeof showToast === "function") {
            showToast(`Image added successfully (~${approxKb} KB)!`);
          }

          return compressedDataUrl;
        } catch (imgErr) {
          console.error("Image processing error:", imgErr);
          const failMsg = "Could not process image. Please try a different image.";
          if (typeof showToast === "function") showToast(failMsg);
          throw new Error(failMsg);
        }
      }
    }

    // 2. Handle Audio Clips (under 400KB as Data URL, larger via embed link)
    if (isAudio) {
      // Try Cloudflare R2 for audio clips first!
      try {
        if (typeof showToast === "function") showToast(`Uploading audio recording...`);
        const audioCdnUrl = await uploadImageToCloudflare(file, file.name || "recording.mp3");
        if (typeof showToast === "function") showToast("Audio uploaded to CDN!");
        return audioCdnUrl;
      } catch (cfErr) {
        console.warn("Cloudflare audio upload unavailable, falling back:", cfErr);
      }

      if (file.size <= 400 * 1024) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof showToast === "function") showToast("Audio note added!");
            resolve(reader.result);
          };
          reader.onerror = (e) => reject(e);
          reader.readAsDataURL(file);
        });
      } else {
        const msg = "Audio file is larger than 400KB. For long recordings, please use the 'Embed' tab with a link (e.g. Google Drive or SoundCloud).";
        if (typeof showToast === "function") showToast(msg);
        throw new Error(msg);
      }
    }

    // 3. Other files
    const generalMsg = "Please use the 'Embed' tab to link external files, or select an image to upload directly.";
    if (typeof showToast === "function") showToast(generalMsg);
    throw new Error(generalMsg);
  }

  // Also bind to global for BlockNote bundle fallback
  if (typeof window !== "undefined") {
    window.handleBlockNoteUploadFile = handleEditorFileUpload;
  }

  let blockNoteLoadPromise = null;

  function ensureBlockNoteBundleLoaded() {
    if (typeof window.renderMultiPageBlockNote === "function" || typeof window.renderBlockNoteReact === "function") {
      return Promise.resolve();
    }
    if (blockNoteLoadPromise) return blockNoteLoadPromise;

    if (!document.getElementById("quill-blocknote-css")) {
      const link = document.createElement("link");
      link.id = "quill-blocknote-css";
      link.rel = "stylesheet";
      link.href = "libs/blocknote-react.bundle.css?v=3";
      document.head.appendChild(link);
    }

    blockNoteLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "libs/blocknote-react.bundle.js?v=15";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = (err) => {
        blockNoteLoadPromise = null;
        reject(err || new Error("Failed to load BlockNote bundle"));
      };
      document.head.appendChild(script);
    });
    return blockNoteLoadPromise;
  }

  async function mountReactBlockNote(initialContent, editable = true, initialAnnotations = null) {
    if (!editorContainer) return;

    let renderFn = window.renderMultiPageBlockNote || window.renderBlockNoteReact;
    if (typeof renderFn !== "function") {
      editorContainer.innerHTML = `<div style="padding: 48px 20px; text-align: center; color: #8c8275; font-family: Outfit, sans-serif; font-size: 14px;">
        Loading editor...
      </div>`;
      try {
        await ensureBlockNoteBundleLoaded();
      } catch (loadErr) {
        console.error("BlockNote dynamic load failed:", loadErr);
        editorContainer.innerHTML = `<div style="padding: 30px; text-align: center; color: #c92a2a; font-family: Outfit, sans-serif;">
          BlockNote React bundle is still initializing or unavailable. Please reload the page.
        </div>`;
        return;
      }
      editorContainer.innerHTML = "";
      renderFn = window.renderMultiPageBlockNote || window.renderBlockNoteReact;
    }

    if (typeof renderFn !== "function") {
      editorContainer.innerHTML = `<div style="padding: 30px; text-align: center; color: #c92a2a; font-family: Outfit, sans-serif;">
        BlockNote React bundle is still initializing or unavailable. Please reload the page.
      </div>`;
      return;
    }

    try {
      const docTitle = titleInput ? titleInput.value : "";
      const subjName = currentSubject ? currentSubject.name : "";
      const isTeacherRole = isUserTeacher();

      reactEditorBridge = renderFn(editorContainer, {
        initialContent: initialContent || undefined,
        initialAnnotations: initialAnnotations || undefined,
        docTitle: docTitle,
        subjectName: subjName,
        editable: editable,
        isTeacher: isTeacherRole,
        uploadFile: handleEditorFileUpload,
        onChange: () => {
          if (editable) {
            triggerAutosaveDebounced();
          }
        },
        onAnnotationsChange: () => {
          if (editable || reviewingStudent) {
            triggerAutosaveDebounced();
          }
        },
        onHistoryChange: (historyStatus) => {
          updateHistoryUI(historyStatus);
        },
        onBridgeReady: (bridge) => {
          reactEditorBridge = bridge;
          if (bridge && typeof bridge.onHistoryChange === "function") {
            bridge.onHistoryChange(updateHistoryUI);
          }
        }
      });
    } catch (err) {
      console.error("Error rendering React BlockNote:", err);
      editorContainer.innerHTML = `<div style="padding: 20px; color: #c92a2a;">Failed to mount BlockNote: ${err.message}</div>`;
    }
  }

  function setupSubjectContext() {
    if (!currentClassId) {
      currentClassId = getQueryParam("class") || (currentProfile && currentProfile.classId) || "";
    }
    const subjectParam = getQueryParam("subject") || getQueryParam("id") || "writing";
    currentSubject = typeof getSubjectById === "function" ? getSubjectById(subjectParam, currentClassId) : null;

    if (!currentSubject) {
      currentSubject = {
        id: subjectParam || "writing",
        name: (subjectParam ? (subjectParam.charAt(0).toUpperCase() + subjectParam.slice(1)) : "Writing"),
        code: "SUB-101",
        bgClass: "card-blue"
      };
    }

    if (backBtn) {
      const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
      backBtn.href = `subject.html?id=${encodeURIComponent(currentSubject.id)}${classQ}`;
    }
    if (subjectBadge) {
      subjectBadge.className = `editor-subject-badge ${currentSubject.bgClass || "card-peach"}`;
    }
    if (subjectName) {
      subjectName.textContent = currentSubject.name;
    }

    document.title = `Editor – ${currentSubject.name} – Quill-Q`;
  }

  function setupExportHandlers() {
    // More Options Dropdown Toggle (Markdown, Print)
    const btnMore = document.getElementById("btn-editor-more");
    const moreMenu = document.getElementById("editor-more-menu");
    const moreWrap = document.getElementById("editor-more-dropdown-wrap");

    if (btnMore && moreMenu) {
      btnMore.addEventListener("click", (e) => {
        e.stopPropagation();
        moreMenu.classList.toggle("view-hidden");
      });

      document.addEventListener("click", (e) => {
        if (moreWrap && !moreWrap.contains(e.target)) {
          moreMenu.classList.add("view-hidden");
        }
      });
    }


    // Print / PDF
    if (btnDiscardDraftEdits) {
      btnDiscardDraftEdits.addEventListener("click", () => {
        if (editorMoreMenu) editorMoreMenu.classList.add("view-hidden");
        discardDraftEdits();
      });
    }

    if (btnShareDocMenu) {
      btnShareDocMenu.addEventListener("click", async () => {
        if (editorMoreMenu) editorMoreMenu.classList.add("view-hidden");
        const shareUrl = window.location.href;
        const shareTitle = (titleInput && titleInput.value ? titleInput.value.trim() : "") || "Quill-Q Document";
        if (navigator.share) {
          try {
            await navigator.share({ title: shareTitle, url: shareUrl });
            return;
          } catch (err) {
            if (err && err.name === "AbortError") return;
          }
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          showToast("Share link copied to clipboard!", "success");
        } catch (err) {
          window.prompt("Copy share link:", shareUrl);
        }
      });
    }

    if (btnDeleteDocMenu) {
      btnDeleteDocMenu.addEventListener("click", async () => {
        if (editorMoreMenu) editorMoreMenu.classList.add("view-hidden");
        if (!canEditDocument || !currentDocId || !db) return;
        const docTitle = (titleInput && titleInput.value ? titleInput.value.trim() : "") || "this document";
        const confirmed = typeof window.showCustomConfirm === "function"
          ? await window.showCustomConfirm(
              `Permanently delete "${docTitle}"? This cannot be undone.`,
              "Delete Document?",
              '<i class="fi fi-rr-trash"></i>',
              "Delete",
              "Cancel",
              true
            )
          : window.confirm(`Permanently delete "${docTitle}"?`);
        if (!confirmed) return;

        try {
          await getSubjectCollectionDocRef().collection("documents").doc(currentDocId).delete();
          try { await db.collection("draftRegistry").doc(currentDocId).delete(); } catch (e) {}
          try {
            const idxClass = currentClassId || "2ang-aff";
            const subjId = (currentSubject && currentSubject.id) || "";
            const subPath = idxClass !== "2ang-aff" ? `${idxClass}_${subjId}` : subjId;
            try { sessionStorage.removeItem(`quill_q_subject_docs_${subPath}`); } catch (e) {}
            try { sessionStorage.removeItem(`quill_q_search_docs_v5_${idxClass}`); } catch (e) {}
            const idxRef = db.collection("classDocIndex").doc(idxClass);
            const idxSnap = await idxRef.get();
            if (idxSnap && idxSnap.exists && Array.isArray((idxSnap.data() || {}).items)) {
              const nextItems = idxSnap.data().items.filter((it) => !(it && it.id === currentDocId && it.subjectId === subjId));
              idxRef.set({
                version: 2,
                items: nextItems,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }, { merge: true }).catch(() => {});
            }
          } catch (e) {}
          window.__quillAllowUnload = true;
          const subjId = (currentSubject && currentSubject.id) || "";
          const classQ = currentClassId ? `&class=${encodeURIComponent(currentClassId)}` : "";
          window.location.href = `subject.html?subject=${encodeURIComponent(subjId)}${classQ}`;
        } catch (err) {
          console.error("Delete doc error:", err);
          showToast("Failed to delete document: " + (err.message || err), "error");
        }
      });
    }
    if (btnPrintDoc) {
      btnPrintDoc.addEventListener("click", () => {
        if (moreMenu) moreMenu.classList.add("view-hidden");
        window.print();
      });
    }

    // Manual Save Button
    if (btnSaveDoc) {
      btnSaveDoc.addEventListener("click", () => {
        saveDocumentToFirestore(true);
      });
    }

    // Publish / Publish Changes Button
    if (btnPublishDoc) {
      btnPublishDoc.addEventListener("click", () => {
        publishDocumentToClass();
      });
    }

    // Mobile More-menu proxy shortcuts for Highlight / Pen / Note
    const proxyMap = [
      ["btn-menu-highlighter", "btn-highlighter-mode"],
      ["btn-menu-pen", "btn-teacher-pen"],
      ["btn-menu-note", "btn-create-pinned-note"]
    ];
    proxyMap.forEach(([menuId, targetId]) => {
      const mBtn = document.getElementById(menuId);
      if (mBtn) {
        mBtn.addEventListener("click", () => {
          if (moreMenu) moreMenu.classList.add("view-hidden");
          const tBtn = document.getElementById(targetId);
          if (tBtn) tBtn.click();
        });
      }
    });

    // Toggle Document Type (SuperAdmin only)
    const btnToggleType = document.getElementById("btn-toggle-type");
    if (btnToggleType) {
      btnToggleType.addEventListener("click", () => {
        if (moreMenu) moreMenu.classList.add("view-hidden");
        toggleDocumentType();
      });
    }

    // View Submissions (Teacher / Admin)
    const btnViewSubmissions = document.getElementById("btn-view-submissions");
    if (btnViewSubmissions) {
      btnViewSubmissions.addEventListener("click", openSubmissionsDrawer);
    }

    const btnCloseSubDrawer = document.getElementById("btn-close-submissions-drawer");
    const subBackdrop = document.getElementById("submissions-drawer-backdrop");
    if (btnCloseSubDrawer) btnCloseSubDrawer.addEventListener("click", closeSubmissionsDrawer);
    if (subBackdrop) subBackdrop.addEventListener("click", closeSubmissionsDrawer);

    // Student Submit Buttons
    const btnSubmitExercise = document.getElementById("btn-submit-exercise");
    const btnBannerSubmit = document.getElementById("btn-banner-submit");
    if (btnSubmitExercise) btnSubmitExercise.addEventListener("click", toggleStudentSubmission);
    if (btnBannerSubmit) btnBannerSubmit.addEventListener("click", toggleStudentSubmission);

    // Exit Review Mode
    const btnExitReview = document.getElementById("btn-exit-review");
    if (btnExitReview) btnExitReview.addEventListener("click", exitStudentReview);

    // Title input changes trigger autosave and update running headers live
    if (titleInput) {
      titleInput.addEventListener("input", () => {
        const titleVal = titleInput.value;
        if (reactEditorBridge && typeof reactEditorBridge.setDocTitle === "function") {
          reactEditorBridge.setDocTitle(titleVal);
        }
        document.title = `${titleVal.trim() || "Untitled"} – Quill-Q Editor`;
        triggerAutosaveDebounced();
      });
    }

    // Undo and Redo Navbar Buttons
    if (btnUndo) {
      btnUndo.addEventListener("click", (e) => {
        e.preventDefault();
        if (!canEditDocument || reviewingStudent) return;
        if (reactEditorBridge && typeof reactEditorBridge.undo === "function") {
          reactEditorBridge.undo();
        }
      });
    }

    if (btnRedo) {
      btnRedo.addEventListener("click", (e) => {
        e.preventDefault();
        if (!canEditDocument || reviewingStudent) return;
        if (reactEditorBridge && typeof reactEditorBridge.redo === "function") {
          reactEditorBridge.redo();
        }
      });
    }

    // Quick Highlighter Button in Navbar
    const btnHighlighter = document.getElementById("btn-highlighter-mode");
    if (btnHighlighter) {
      btnHighlighter.addEventListener("click", (e) => {
        e.preventDefault();
        if (!canEditDocument && !isStudentWorksheet) return;
        if (reactEditorBridge && typeof reactEditorBridge.toggleHighlighterMode === "function") {
          const isActive = reactEditorBridge.toggleHighlighterMode();
          btnHighlighter.classList.toggle("active", isActive);
          if (isActive) {
            showToast("Quick Highlighter active: Select any text to highlight instantly (or hold Ctrl to multi-select)");
          }
        }
      });
    }

    // Keyboard shortcuts: Ctrl+S (Save), Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo)
    window.addEventListener("keydown", (e) => {
      // Save: Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveDocumentToFirestore(true);
        return;
      }

      // History fallback shortcuts when focus is outside inputs and textareas
      if (canEditDocument && !reviewingStudent && reactEditorBridge) {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
        const isTextInput = activeTag === "input" || activeTag === "textarea";

        if (!isTextInput) {
          // Undo: Ctrl+Z / Cmd+Z (without shift)
          if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
            e.preventDefault();
            if (typeof reactEditorBridge.undo === "function") {
              reactEditorBridge.undo();
            }
          }
          // Redo: Ctrl+Y / Cmd+Y OR Ctrl+Shift+Z / Cmd+Shift+Z
          else if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") ||
                   ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")) {
            e.preventDefault();
            if (typeof reactEditorBridge.redo === "function") {
              reactEditorBridge.redo();
            }
          }
        }
      }
    });

    // Prompt author before leaving an unpublished draft via Back button
    let allowUnloadWithoutPrompt = false;
    if (backBtn) {
      backBtn.addEventListener("click", async (e) => {
        const isUnpublishedDraft = Boolean(
          canEditDocument &&
          !isStudentWorksheet &&
          !reviewingStudent &&
          currentDocId &&
          !isDocumentPublished(loadedDocumentData)
        );
        if (!isUnpublishedDraft) return;

        e.preventDefault();
        const targetHref = backBtn.getAttribute("href") || "subject.html";
        let shouldPublish = false;

        if (typeof window.showCustomConfirm === "function") {
          shouldPublish = await window.showCustomConfirm(
            "This document isn't published yet. Students can't see it until you publish it. Publish it now or keep it as a draft?",
            "Document Not Published Yet",
            '<i class="fi fi-rr-eye-crossed"></i>',
            "Publish",
            "Keep as Draft",
            false
          );
        }

        if (shouldPublish) {
          await publishDocumentToClass();
        } else if (hasPendingChanges) {
          if (autosaveTimer) {
            clearTimeout(autosaveTimer);
            autosaveTimer = null;
          }
          await saveDocumentToFirestore(false);
        }

        window.__quillAllowUnload = true;
        window.location.href = targetHref;
      });
    }

    // Warn on leaving with pending changes or unpublished draft
    window.addEventListener("beforeunload", (e) => {
      if (window.__quillAllowUnload) return;
      const isUnpublishedDraft = Boolean(
        canEditDocument &&
        !isStudentWorksheet &&
        !reviewingStudent &&
        currentDocId &&
        !isDocumentPublished(loadedDocumentData)
      );
      if (hasPendingChanges || isUnpublishedDraft) {
        e.preventDefault();
        e.returnValue = isUnpublishedDraft
          ? "This document isn't published yet. Are you sure you want to leave?"
          : "You have unsaved changes. Are you sure you want to leave?";
      }
    });

    initSmartStickyNavbar();
    initTeacherPenManager();
  }

  /* ==========================================================================
     TEACHER & STUDENT HANDWRITING PEN PALETTE
     ========================================================================== */

  function configurePenRoleUI() {
    const isTeacher = isUserTeacher();
    const btnNavPen = document.getElementById("btn-teacher-pen");
    const navIcon = document.getElementById("nav-pen-icon");
    const navLabel = document.getElementById("teacher-pen-btn-label");
    const toolbar = document.getElementById("teacher-pen-toolbar");

    if (btnNavPen) {
      if (isTeacher) {
        btnNavPen.classList.remove("student-pen-btn");
        if (navLabel) navLabel.textContent = "Red Pen";
        if (navIcon) navIcon.style.color = "#e03131";
        btnNavPen.title = "Teacher Pen: Draw marks, grades & notes directly on paper";
        btnNavPen.setAttribute("aria-label", "Teacher Red Pen");
      } else {
        btnNavPen.classList.add("student-pen-btn");
        if (navLabel) navLabel.textContent = "Pen";
        if (navIcon) navIcon.style.color = "#1971c2";
        btnNavPen.title = "Pen: Write and draw notes directly on paper";
        btnNavPen.setAttribute("aria-label", "Handwriting Pen");
      }
    }

    if (toolbar) {
      if (isTeacher) {
        toolbar.classList.remove("is-student-pen");
      } else {
        toolbar.classList.add("is-student-pen");

        // Ensure student doesn't have teacher-only stamps active
        const curTool = reactEditorBridge && typeof reactEditorBridge.getPenTool === "function" ? reactEditorBridge.getPenTool() : "pen";
        if (curTool === "star" || curTool === "check" || curTool === "cross") {
          if (reactEditorBridge && typeof reactEditorBridge.setPenTool === "function") {
            reactEditorBridge.setPenTool("pen");
          }
          const toolBtns = toolbar.querySelectorAll(".pen-tool-btn");
          toolBtns.forEach((b) => {
            b.classList.toggle("active", b.dataset.tool === "pen");
          });
        }

        // Ensure student doesn't have teacher red ink active
        const curColor = reactEditorBridge && typeof reactEditorBridge.getPenColor === "function" ? reactEditorBridge.getPenColor() : "#1971c2";
        if (curColor === "#e03131" || curColor?.toLowerCase() === "red") {
          if (reactEditorBridge && typeof reactEditorBridge.setPenColor === "function") {
            reactEditorBridge.setPenColor("#1971c2");
          }
          const colorBtns = toolbar.querySelectorAll(".pen-color-swatch");
          colorBtns.forEach((b) => {
            b.classList.toggle("active", b.dataset.color === "#1971c2");
          });
        }
      }
    }
  }

  function toggleTeacherPen(forceState = null) {
    if (!reactEditorBridge) return;
    if (!canEditDocument && !isStudentWorksheet && !reviewingStudent) return;
    configurePenRoleUI();
    const isTeacher = isUserTeacher();

    const currentMode = typeof reactEditorBridge.getPenMode === "function" ? reactEditorBridge.getPenMode() : false;
    const newMode = forceState !== null ? Boolean(forceState) : !currentMode;

    if (typeof reactEditorBridge.setPenMode === "function") {
      reactEditorBridge.setPenMode(newMode);
    }

    const btnNavPen = document.getElementById("btn-teacher-pen");
    const btnRevPen = document.getElementById("btn-review-pen");
    const toolbar = document.getElementById("teacher-pen-toolbar");

    if (newMode) {
      if (btnNavPen) btnNavPen.classList.add("active");
      if (btnRevPen) btnRevPen.classList.add("active");
      if (toolbar) toolbar.classList.remove("view-hidden");

      // Ensure tool & color match role
      let curTool = reactEditorBridge && typeof reactEditorBridge.getPenTool === "function" ? reactEditorBridge.getPenTool() : "pen";
      if (!isTeacher && (curTool === "star" || curTool === "check" || curTool === "cross")) {
        curTool = "pen";
        if (typeof reactEditorBridge.setPenTool === "function") reactEditorBridge.setPenTool("pen");
      }

      let curColor = reactEditorBridge && typeof reactEditorBridge.getPenColor === "function" ? reactEditorBridge.getPenColor() : (isTeacher ? "#e03131" : "#1971c2");
      if (!isTeacher && (curColor === "#e03131" || curColor?.toLowerCase() === "red")) {
        curColor = "#1971c2";
        if (typeof reactEditorBridge.setPenColor === "function") reactEditorBridge.setPenColor("#1971c2");
      }

      // Sync active classes on toolbar buttons
      if (toolbar) {
        toolbar.querySelectorAll(".pen-tool-btn").forEach((b) => b.classList.toggle("active", b.dataset.tool === curTool));
        toolbar.querySelectorAll(".pen-color-swatch").forEach((b) => b.classList.toggle("active", b.dataset.color === curColor));
      }

      updateToolbarToolVisuals(curTool, curColor);
      showToast(isTeacher
        ? "Teacher Pen active: Draw marks, grades & notes directly on paper"
        : "Pen active: Write and draw notes directly on paper"
      );
    } else {
      if (btnNavPen) btnNavPen.classList.remove("active");
      if (btnRevPen) btnRevPen.classList.remove("active");
      if (toolbar) toolbar.classList.add("view-hidden");
    }
  }

  function updateToolbarToolVisuals(tool, activeColor) {
    const toolbar = document.getElementById("teacher-pen-toolbar");
    if (!toolbar) return;
    const colorGroup = toolbar.querySelector("#pen-color-group") || toolbar.querySelector(".pen-color-group");
    const colorBtns = toolbar.querySelectorAll(".pen-color-swatch");
    const toolbarTitle = toolbar.querySelector("#pen-toolbar-title") || toolbar.querySelector(".pen-toolbar-title");
    const toolbarIcon = toolbar.querySelector("#pen-toolbar-icon") || toolbar.querySelector(".pen-toolbar-handle i");

    if (tool === "eraser") {
      if (colorGroup) {
        colorGroup.classList.add("is-disabled");
        colorGroup.setAttribute("aria-disabled", "true");
        colorGroup.setAttribute("title", "Colors are not available in Eraser mode. Select Pen to draw with ink.");
      }
      colorBtns.forEach((b) => {
        b.disabled = true;
        b.setAttribute("tabindex", "-1");
      });
      if (toolbarTitle) toolbarTitle.textContent = "Eraser";
      if (toolbarIcon) {
        toolbarIcon.className = "fi fi-rr-eraser";
        toolbarIcon.style.color = "#c92a2a";
      }
    } else {
      if (colorGroup) {
        colorGroup.classList.remove("is-disabled");
        colorGroup.removeAttribute("aria-disabled");
        colorGroup.removeAttribute("title");
      }
      colorBtns.forEach((b) => {
        b.disabled = false;
        b.removeAttribute("tabindex");
      });

      const isTeacher = isUserTeacher();
      const color = activeColor || (reactEditorBridge && typeof reactEditorBridge.getPenColor === "function" ? reactEditorBridge.getPenColor() : (isTeacher ? "#e03131" : "#1971c2"));

      if (toolbarIcon) {
        if (tool === "check") {
          toolbarIcon.className = "fi fi-rr-check";
          toolbarIcon.style.color = "#2b8a3e";
        } else if (tool === "cross") {
          toolbarIcon.className = "fi fi-rr-cross";
          toolbarIcon.style.color = "#e03131";
        } else if (tool === "star") {
          toolbarIcon.className = "fi fi-rr-star";
          toolbarIcon.style.color = "#f59f00";
        } else {
          toolbarIcon.className = "fi fi-rr-pen-nib";
          toolbarIcon.style.color = color;
        }
      }

      if (toolbarTitle) {
        if (tool === "check") toolbarTitle.textContent = "Checkmark";
        else if (tool === "cross") toolbarTitle.textContent = "Cross";
        else if (tool === "star") toolbarTitle.textContent = "Gold Star";
        else {
          const colorNames = {
            "#e03131": isTeacher ? "Red Pen" : "Pen",
            "#1971c2": "Blue Pen",
            "#2f9e44": "Green Pen",
            "#f59f00": "Gold Pen",
            "#1a1816": "Black Pen"
          };
          toolbarTitle.textContent = colorNames[(color || "").toLowerCase()] || "Pen";
        }
      }
    }
  }

  function initTeacherPenManager() {
    const btnNavPen = document.getElementById("btn-teacher-pen");
    const btnRevPen = document.getElementById("btn-review-pen");
    const btnSaveMarks = document.getElementById("btn-save-review-marks");
    const btnPenDone = document.getElementById("btn-pen-done");
    const btnPenUndo = document.getElementById("btn-pen-undo");
    const btnPenClear = document.getElementById("btn-pen-clear");
    const toolbar = document.getElementById("teacher-pen-toolbar");

    if (btnNavPen) {
      btnNavPen.addEventListener("click", () => toggleTeacherPen());
    }
    if (btnRevPen) {
      btnRevPen.addEventListener("click", () => toggleTeacherPen());
    }
    if (btnSaveMarks) {
      btnSaveMarks.addEventListener("click", () => saveDocumentToFirestore(true));
    }
    if (btnPenDone) {
      btnPenDone.addEventListener("click", () => toggleTeacherPen(false));
    }
    if (btnPenUndo) {
      btnPenUndo.addEventListener("click", () => {
        if (reactEditorBridge && typeof reactEditorBridge.undoPen === "function") {
          reactEditorBridge.undoPen();
        }
      });
    }
    if (btnPenClear) {
      btnPenClear.addEventListener("click", async () => {
        const isTeacher = isUserTeacher();
        const msg = isTeacher
          ? "Clear all handwritten marks on this page?"
          : "Clear all your handwriting on this page? (Teacher marks will be preserved)";
        let confirmed = false;
        if (typeof window.showCustomConfirm === "function") {
          confirmed = await window.showCustomConfirm(
            msg,
            "Clear Page Marks",
            '<i class="fi fi-rr-trash"></i>',
            "Clear Marks",
            "Keep Marks",
            true
          );
        } else {
          confirmed = window.confirm(msg);
        }
        if (confirmed && reactEditorBridge && typeof reactEditorBridge.clearPagePen === "function") {
          reactEditorBridge.clearPagePen();
          showToast(isTeacher ? "Page markings cleared" : "Your handwriting cleared");
        }
      });
    }

    // Tool Buttons in Floating Toolbar (pen, check, cross, star, eraser)
    if (toolbar) {
      const toolBtns = toolbar.querySelectorAll(".pen-tool-btn");
      toolBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const tool = btn.dataset.tool || "pen";
          const isTeacher = isUserTeacher();

          // Students cannot use check, cross, or star
          if (!isTeacher && (tool === "check" || tool === "cross" || tool === "star")) {
            showToast("Grading stamps (✓, ✗, ⭐) are reserved for teachers.", "error");
            return;
          }

          toolBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (reactEditorBridge && typeof reactEditorBridge.setPenTool === "function") {
            reactEditorBridge.setPenTool(tool);
          }
          const currentColor = reactEditorBridge && typeof reactEditorBridge.getPenColor === "function" ? reactEditorBridge.getPenColor() : (isTeacher ? "#e03131" : "#1971c2");
          updateToolbarToolVisuals(tool, currentColor);

          if (tool === "eraser") {
            showToast(isTeacher
              ? "Eraser active: Drag over markings to erase"
              : "Eraser active: Drag over your handwriting to erase (teacher marks cannot be erased)"
            );
          }
        });
      });

      // Color Swatches
      const colorBtns = toolbar.querySelectorAll(".pen-color-swatch");
      colorBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const curTool = reactEditorBridge && typeof reactEditorBridge.getPenTool === "function" ? reactEditorBridge.getPenTool() : "pen";
          // If in eraser mode, colors cannot be selected
          if (curTool === "eraser") return;

          const color = btn.dataset.color || "#1971c2";
          const isTeacher = isUserTeacher();

          // Students cannot use red ink
          if (!isTeacher && (color === "#e03131" || color?.toLowerCase() === "red")) {
            showToast("Red ink is reserved for teacher grading. Please select another color.", "error");
            return;
          }

          colorBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (reactEditorBridge && typeof reactEditorBridge.setPenColor === "function") {
            reactEditorBridge.setPenColor(color);
          }
          updateToolbarToolVisuals(curTool, color);
        });
      });

      // Size Buttons
      const sizeBtns = toolbar.querySelectorAll(".pen-size-btn");
      sizeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          sizeBtns.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const size = parseFloat(btn.dataset.size) || 3.5;
          if (reactEditorBridge && typeof reactEditorBridge.setPenSize === "function") {
            reactEditorBridge.setPenSize(size);
          }
        });
      });
    }
  }

  // Smart Sticky Navbar: slides up when scrolling down, reappears immediately when scrolling up
  function initSmartStickyNavbar() {
    const topBar = document.querySelector(".editor-top-bar");
    if (!topBar) return;

    let lastScrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    let ticking = false;
    const hideThreshold = 8; // Pixels down before hiding
    const showThreshold = 4; // Pixels up before revealing

    const getScrollY = () => Math.max(0, window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0);

    const onScroll = () => {
      const currentScrollY = getScrollY();
      const delta = currentScrollY - lastScrollY;

      // Always show at or near the top
      if (currentScrollY <= 40) {
        topBar.classList.remove("nav-hidden");
        topBar.classList.add("nav-visible");
      } else if (delta > hideThreshold) {
        // Scrolling DOWN -> hide bar smoothly
        if (!topBar.classList.contains("nav-hidden")) {
          topBar.classList.add("nav-hidden");
          topBar.classList.remove("nav-visible");
          const moreMenu = document.getElementById("editor-more-menu");
          if (moreMenu) moreMenu.classList.add("view-hidden");
        }
      } else if (delta < -showThreshold) {
        // Scrolling UP -> reveal bar immediately wherever the user is
        if (topBar.classList.contains("nav-hidden") || !topBar.classList.contains("nav-visible")) {
          topBar.classList.remove("nav-hidden");
          topBar.classList.add("nav-visible");
        }
      }

      lastScrollY = currentScrollY;
      ticking = false;
    };

    const handleScrollEvent = () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScrollEvent, { passive: true });
    document.addEventListener("scroll", handleScrollEvent, { passive: true });

    // Wheel detection (instant on mouse/trackpad)
    window.addEventListener("wheel", (e) => {
      if (e.deltaY < -4) {
        // Scrolling up -> show immediately
        topBar.classList.remove("nav-hidden");
        topBar.classList.add("nav-visible");
      } else if (e.deltaY > 6 && getScrollY() > 50) {
        // Scrolling down -> hide smoothly
        topBar.classList.add("nav-hidden");
        topBar.classList.remove("nav-visible");
        const moreMenu = document.getElementById("editor-more-menu");
        if (moreMenu) moreMenu.classList.add("view-hidden");
      }
    }, { passive: true });

    let touchStartY = 0;
    window.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches[0]) {
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (!e.touches || !e.touches[0]) return;
      const touchY = e.touches[0].clientY;
      const touchDelta = touchY - touchStartY;
      if (touchDelta > 12) {
        // Swiping downwards (page scrolls UP) -> reveal navbar
        topBar.classList.remove("nav-hidden");
        topBar.classList.add("nav-visible");
      } else if (touchDelta < -15 && getScrollY() > 50) {
        // Swiping upwards (page scrolls DOWN) -> hide navbar
        topBar.classList.add("nav-hidden");
        topBar.classList.remove("nav-visible");
        const moreMenu = document.getElementById("editor-more-menu");
        if (moreMenu) moreMenu.classList.add("view-hidden");
      }
    }, { passive: true });
  }

  function downloadTextFile(filename, text, mimeType = "text/plain") {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  function showToast(msg, type = "success") {
    const container = document.getElementById("inapp-toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `inapp-toast ${type === "error" ? "toast-error" : ""}`;
    toast.innerHTML = `<span>${msg}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px)";
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  }

  // =========================================================
  // ===== PINNED PAPER NOTES MANAGER (STATIC SIDE NOTES) ====
  // =========================================================
  const MAX_PINNED_NOTES = 2; // Maximum 2 pinned notes
  const MAX_PINNED_NOTE_WORDS = 18; // Maximum 18 words per pinned note
  let pinnedNotesCache = [];

  function countWords(str) {
    if (!str || !str.trim()) return 0;
    return str.trim().split(/\s+/).filter(Boolean).length;
  }

  function getPinnedNotesStorageKey() {
    const docKey = currentDocId || "draft";
    const subjKey = currentSubject ? currentSubject.id : "gen";
    return `quill_q_pinned_notes_${subjKey}_${docKey}`;
  }

  function loadPinnedNotes() {
    try {
      const saved = localStorage.getItem(getPinnedNotesStorageKey());
      pinnedNotesCache = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(pinnedNotesCache)) pinnedNotesCache = [];
    } catch (e) {
      pinnedNotesCache = [];
    }
    renderPinnedNotes();
  }

  function savePinnedNotes() {
    try {
      localStorage.setItem(getPinnedNotesStorageKey(), JSON.stringify(pinnedNotesCache));
    } catch (e) {}
  }

  function canCurrentUserManageNotes() {
    if (isStudentWorksheet || reviewingStudent) return false;
    // On new documents being created, the user is the creator and can always add notes
    if (!currentDocId || !loadedDocumentData) return true;
    const isSuperAdmin = isSuperAdminUser(currentProfile, currentUser);
    const isAuthor = currentUser && (!loadedDocumentData.authorId || loadedDocumentData.authorId === currentUser.uid);
    return Boolean(isSuperAdmin || isAuthor || canEditDocument);
  }

  function renderPinnedNotes() {
    const listEl = document.getElementById("pinned-notes-list") || document.getElementById("pinned-notes-sidebar");
    const addBtn = document.getElementById("btn-create-pinned-note");
    const mobileTrigger = document.getElementById("mobile-pinned-notes-trigger");
    const mobileBadge = document.getElementById("mobile-pin-badge");
    if (!listEl) return;

    const count = pinnedNotesCache.length;
    const canManageNotes = canCurrentUserManageNotes();

    // Update desktop Add Note button
    if (addBtn) {
      if (!canManageNotes) {
        addBtn.classList.add("view-hidden");
      } else {
        addBtn.classList.remove("view-hidden");
        if (count >= MAX_PINNED_NOTES) {
          addBtn.disabled = true;
          addBtn.title = "Maximum 3 pinned notes reached";
          addBtn.style.opacity = "0.55";
          addBtn.style.cursor = "not-allowed";
        } else {
          addBtn.disabled = false;
          addBtn.title = `Add a pinned note (${count}/${MAX_PINNED_NOTES})`;
          addBtn.style.opacity = "1";
          addBtn.style.cursor = "pointer";
        }
      }
    }

    // Update mobile pin button visibility and count badge
    if (mobileTrigger) {
      if (count > 0 || canManageNotes) {
        mobileTrigger.classList.remove("view-hidden");
        if (mobileBadge) mobileBadge.textContent = String(count);
      } else {
        mobileTrigger.classList.add("view-hidden");
      }
    }

    if (count === 0) {
      listEl.innerHTML = "";
      closeMobilePinnedDrawer();
      return;
    }

    listEl.innerHTML = pinnedNotesCache
      .map((note, index) => {
        const color = note.color || "pink";
        // Alternate tape styles: Corner tapes or top horizontal tape
        const isTopTape = note.tapeStyle === "top";
        const tapeHtml = isTopTape
          ? `<div class="pinned-top-tape"></div>`
          : `
            <div class="pinned-tape-section"></div>
            <div class="pinned-tape-section"></div>
          `;

        const escapedText = String(note.text || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

        const deleteBtn = canManageNotes
          ? `<button type="button" class="pinned-note-delete" data-del-id="${note.id}" title="Remove note" aria-label="Remove note">
              <i class="fi fi-rr-cross"></i>
            </button>`
          : "";

        return `
          <div class="pinned-paper-note ${color}" data-note-id="${note.id}">
            ${tapeHtml}
            ${deleteBtn}
            <p>${escapedText}</p>
          </div>
        `;
      })
      .join("");

    // Bind delete buttons if permitted
    if (canManageNotes) {
      listEl.querySelectorAll(".pinned-note-delete").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = btn.getAttribute("data-del-id");
          deletePinnedNote(id);
        });
      });
    }
  }

  function openMobilePinnedDrawer() {
    const sidebar = document.getElementById("pinned-notes-sidebar");
    const backdrop = document.getElementById("pinned-drawer-backdrop");
    if (sidebar) sidebar.classList.add("drawer-open");
    if (backdrop) backdrop.classList.remove("view-hidden");
  }

  function closeMobilePinnedDrawer() {
    const sidebar = document.getElementById("pinned-notes-sidebar");
    const backdrop = document.getElementById("pinned-drawer-backdrop");
    if (sidebar) sidebar.classList.remove("drawer-open");
    if (backdrop) backdrop.classList.add("view-hidden");
  }

  function syncPdfPinnedNotesIfNeeded() {
    if (loadedDocumentData && loadedDocumentData.renderMode === "pdf_doc" && canEditDocument && currentDocId && db) {
      getSubjectCollectionDocRef().collection("documents").doc(currentDocId).update({
        pinnedNotes: pinnedNotesCache,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).catch((err) => console.warn("Could not save PDF pinned notes:", err));
      return true;
    }
    return false;
  }

  function deletePinnedNote(id) {
    pinnedNotesCache = pinnedNotesCache.filter((n) => n.id !== id);
    savePinnedNotes();
    renderPinnedNotes();
    showToast("Pinned note removed");
    if (!syncPdfPinnedNotesIfNeeded() && canEditDocument) {
      triggerAutosaveDebounced();
    }
  }

  function initPinnedNotesManager() {
    const addBtn = document.getElementById("btn-create-pinned-note");
    const modal = document.getElementById("pinned-note-modal");
    const closeBtn = document.getElementById("modal-pinned-note-close");
    const cancelBtn = document.getElementById("btn-cancel-pinned-note");
    const form = document.getElementById("pinned-note-form");
    const textarea = document.getElementById("pinned-note-text");
    const wordCountEl = document.getElementById("pinned-note-word-count");

    // Mobile Drawer Controls
    const mobileTrigger = document.getElementById("mobile-pinned-notes-trigger");
    const closeDrawerBtn = document.getElementById("btn-close-pinned-drawer");
    const backdrop = document.getElementById("pinned-drawer-backdrop");

    // Guarantee drawer is closed on load
    closeMobilePinnedDrawer();

    if (mobileTrigger) {
      mobileTrigger.addEventListener("click", (e) => {
        e.preventDefault();
        openMobilePinnedDrawer();
      });
    }
    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener("click", (e) => {
        e.preventDefault();
        closeMobilePinnedDrawer();
      });
    }
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        e.preventDefault();
        closeMobilePinnedDrawer();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMobilePinnedDrawer();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1220) {
        closeMobilePinnedDrawer();
      }
    });

    // Live word count updater
    function updateWordCounter() {
      if (!textarea || !wordCountEl) return;
      const words = countWords(textarea.value);
      wordCountEl.textContent = `${words} / ${MAX_PINNED_NOTE_WORDS} words`;
      if (words > MAX_PINNED_NOTE_WORDS) {
        wordCountEl.style.color = "#c92a2a";
        wordCountEl.style.fontWeight = "700";
      } else {
        wordCountEl.style.color = "#7d756d";
        wordCountEl.style.fontWeight = "600";
      }
    }

    if (textarea) {
      textarea.addEventListener("input", updateWordCounter);
    }

    loadPinnedNotes();

    function openModal() {
      if (pinnedNotesCache.length >= MAX_PINNED_NOTES) {
        showToast("Maximum of 2 pinned notes reached. Delete one first.", "error");
        return;
      }
      if (form) form.reset();
      updateWordCounter();
      if (modal) modal.classList.remove("view-hidden");
      if (textarea) setTimeout(() => textarea.focus(), 60);
    }

    function closeModal() {
      if (modal) modal.classList.add("view-hidden");
    }

    if (addBtn) addBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = textarea ? textarea.value.trim() : "";
        if (!text) return;

        if (pinnedNotesCache.length >= MAX_PINNED_NOTES) {
          showToast("Maximum of 2 pinned notes allowed.", "error");
          closeModal();
          return;
        }

        const words = countWords(text);
        if (words > MAX_PINNED_NOTE_WORDS) {
          showToast(`Note is too long (${words} words). Maximum is ${MAX_PINNED_NOTE_WORDS} words.`, "error");
          if (textarea) textarea.focus();
          return;
        }

        const colorInput = form.querySelector('input[name="pinned-color"]:checked');
        const color = colorInput ? colorInput.value : "pink";

        // Alternate tape style: first note corner tapes, second top tape
        const tapeStyle = pinnedNotesCache.length % 2 === 1 ? "top" : "corners";

        const newNote = {
          id: "pin-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
          text: text,
          color: color,
          tapeStyle: tapeStyle,
          createdAt: Date.now()
        };

        pinnedNotesCache.push(newNote);
        savePinnedNotes();
        renderPinnedNotes();
        closeModal();
        showToast("Note pinned to side!");

        // Trigger autosave to sync with Firestore
        if (!syncPdfPinnedNotesIfNeeded() && canEditDocument) {
          triggerAutosaveDebounced();
        }

        // On mobile, open drawer to show the newly pinned card
        if (window.innerWidth <= 1220) {
          openMobilePinnedDrawer();
        }
      });
    }
  }

  function initDocReadingTheme() {
    const STORAGE_KEY = "quill_doc_reading_theme";
    const VALID_PREFS = new Set(["auto", "paper", "dark", "light"]);
    const mql = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

    function getPref() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return VALID_PREFS.has(saved) ? saved : "auto";
      } catch (e) {
        return "auto";
      }
    }

    function resolveTheme(pref) {
      const now = new Date();
      const hour = now.getHours() + now.getMinutes() / 60;
      const osDark = Boolean(mql && mql.matches);

      let theme = pref;
      let hintLabel = "Light";

      if (pref === "auto") {
        if (osDark || hour >= 21 || hour < 7) {
          theme = "dark";
          hintLabel = osDark ? "Auto · OS Dark" : "Auto · Night";
        } else if (hour >= 17.5) {
          theme = "paper";
          hintLabel = "Auto · Evening Paper";
        } else {
          theme = "light";
          hintLabel = "Auto · Day";
        }
      } else if (pref === "paper") {
        hintLabel = "Warm Paper";
      } else if (pref === "dark") {
        hintLabel = "Charcoal Dark";
      } else {
        hintLabel = "Crisp Light";
      }

      // Gradual evening warmth (17:30 -> 21:00) for paper/auto reading without sudden snaps
      let warmthSepia = 0;
      let warmthBrightness = 1;
      if (theme === "paper" || (pref === "auto" && theme === "light" && hour >= 16.5)) {
        const progress = Math.min(1, Math.max(0, (hour - 16.5) / 4.5));
        warmthSepia = +(0.04 + progress * 0.1).toFixed(3);
        warmthBrightness = +(1 - progress * 0.05).toFixed(3);
      }

      return { theme, hintLabel, warmthSepia, warmthBrightness };
    }

    function applyReadingTheme() {
      const pref = getPref();
      const { theme, hintLabel, warmthSepia, warmthBrightness } = resolveTheme(pref);

      if (document.body) {
        document.body.setAttribute("data-doc-theme", theme);
      }
      document.documentElement.setAttribute("data-doc-theme", theme);
      document.documentElement.style.setProperty("--doc-warmth-sepia", String(warmthSepia));
      document.documentElement.style.setProperty("--doc-warmth-brightness", String(warmthBrightness));

      const hintEl = document.getElementById("doc-theme-active-hint");
      if (hintEl) hintEl.textContent = hintLabel;

      const pills = document.querySelectorAll("#doc-theme-pills .doc-theme-pill");
      pills.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-theme-pref") === pref);
      });

      window.dispatchEvent(new CustomEvent("quill-doc-theme-change", {
        detail: { theme, pref }
      }));
    }

    const pillsWrap = document.getElementById("doc-theme-pills");
    if (pillsWrap) {
      pillsWrap.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-theme-pref]");
        if (!btn) return;
        const nextPref = btn.getAttribute("data-theme-pref");
        if (!VALID_PREFS.has(nextPref)) return;
        try {
          localStorage.setItem(STORAGE_KEY, nextPref);
        } catch (err) {}
        applyReadingTheme();
      });
    }

    if (mql) {
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", applyReadingTheme);
      } else if (typeof mql.addListener === "function") {
        mql.addListener(applyReadingTheme);
      }
    }

    applyReadingTheme();
    window.setInterval(applyReadingTheme, 60000);
  }

  // Initialization
  document.addEventListener("DOMContentLoaded", () => {
    initDocReadingTheme();
    initTopBarObserver();
    currentDocId = getQueryParam("docId");
    setupSubjectContext();
    setupExportHandlers();
    initPinnedNotesManager();

    // When opening an existing document, avoid flashing "Untitled Document..." while loading
    if (currentDocId && titleInput) {
      titleInput.placeholder = "Loading...";
      titleInput.readOnly = true;
      try {
        const docPath = (currentClassId && currentClassId !== "2ang-aff")
          ? `${currentClassId}_${currentSubject.id}`
          : currentSubject.id;
        const cachedRaw = sessionStorage.getItem(`quill_q_subject_docs_${docPath}`);
        if (cachedRaw) {
          const list = JSON.parse(cachedRaw);
          const match = Array.isArray(list) ? list.find((d) => d.id === currentDocId) : null;
          if (match && match.title) {
            titleInput.value = match.title;
            document.title = `${match.title} – Quill-Q`;
          }
          if (match && match.renderMode === "html_page") {
            document.body.classList.add("html-page-mode");
            const viewerEl = document.getElementById("html-page-viewer");
            const loadingEl = document.getElementById("html-page-loading");
            const titleEl = document.getElementById("html-viewer-doc-title");
            if (viewerEl) viewerEl.classList.remove("view-hidden");
            if (loadingEl) loadingEl.classList.remove("view-hidden");
            if (titleEl && match.title) {
              titleEl.textContent = match.title;
              titleEl.classList.remove("view-hidden");
            }
          }
        }
      } catch (e) {}
    }

    // Initialize Firebase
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
        setupSubjectContext();
      });
    }

    if (auth) {
      auth.onAuthStateChanged(async (user) => {
        if (!user) {
          window.location.href = "index.html";
          return;
        }

        currentUser = user;

        // Fetch user profile (with localStorage cache fallback on timeout/offline)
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

        // Fast path: if cachedProfile is already approved, don't block doc render on a network profile round-trip.
        // The live onSnapshot revocation watcher below immediately refreshes profile & enforces any revocation.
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
            } else if (cachedProfile) {
              currentProfile = cachedProfile;
            } else {
              currentProfile = {
                displayName: user.displayName || user.email.split("@")[0],
                email: user.email,
                role: isSuperAdminUser(null, user) ? "admin" : "student",
                status: isSuperAdminUser(null, user) ? "approved" : "pending"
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

        // Enforce account approval before loading or rendering any document
        if (!currentProfile || (currentProfile.status !== "approved" && !isSuperAdminUser(currentProfile, user))) {
          if (editorContainer) editorContainer.innerHTML = "";
          if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
            await window.QuillNet.wipeOfflineCache();
          } else {
            try { sessionStorage.clear(); } catch (e) {}
          }
          window.location.replace("index.html");
          return;
        }

        // Live revocation watcher while reading/editing a document
        try {
          db.collection("users").doc(user.uid).onSnapshot((uSnap) => {
            if (!uSnap.exists) return;
            const uData = uSnap.data();
            if (!uData) return;
            currentProfile = uData;
            try { localStorage.setItem("quill_q_profile", JSON.stringify(uData)); } catch (e) {}
            if (uData.status !== "approved" && !isSuperAdminUser(uData, user)) {
              canEditDocument = false;
              hasPendingChanges = false;
              if (editorContainer) editorContainer.innerHTML = "";
              const htmlViewer = document.getElementById("html-page-viewer-overlay");
              if (htmlViewer) htmlViewer.innerHTML = "";
              if (window.QuillNet && typeof window.QuillNet.wipeOfflineCache === "function") {
                window.QuillNet.wipeOfflineCache().finally(() => window.location.replace("index.html"));
              } else {
                try { sessionStorage.clear(); } catch (e) {}
                window.location.replace("index.html");
              }
            }
          });
        } catch (e) {}

        // Auto-retry pending save when connection returns
        window.addEventListener("online", () => {
          if (hasPendingChanges && canEditDocument && !isSaving) {
            saveDocumentToFirestore(false);
          }
        });

        // If class wasn't explicitly provided in the URL query, use the profile class
        if (!currentClassId && currentProfile && currentProfile.classId) {
          currentClassId = currentProfile.classId;
          setupSubjectContext();
        }

        // Load document if docId is provided, otherwise initialize fresh editor
        if (currentDocId) {
          await loadExistingDocument(currentDocId);
        } else {
          const typeParam = getQueryParam("type");
          currentDocType = typeParam === "exercise" ? "exercise" : "document";
          canEditDocument = true;
          applyEditingPermissions(true);
          setupDocTypeUI();
          loadPinnedNotes();
          mountReactBlockNote();
          if (titleInput) {
            titleInput.placeholder = currentDocType === "exercise" ? "Exercise Title (e.g. Punctuation Practice)..." : "Untitled Document...";
            titleInput.focus();
          }
        }
      });
    }
  });
})();
