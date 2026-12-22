/**
 * custom-dialog.js - Shared Custom Popup (Alert & Confirm Dialogs) for Quill-Q
 * Provides bespoke hand-drawn modals matching Quill-Q design system across all pages.
 */

(function () {
  let dialogResolveFn = null;

  function ensureModalInDOM() {
    let modal = document.getElementById("custom-dialog-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "task-modal-backdrop view-hidden";
      modal.id = "custom-dialog-modal";
      modal.style.zIndex = "99999";
      modal.innerHTML = `
        <div class="task-modal-card custom-dialog-card" role="alertdialog" aria-modal="true">
          <div class="custom-dialog-body">
            <div class="custom-dialog-icon" id="custom-dialog-icon">ℹ️</div>
            <div class="custom-dialog-text-wrap">
              <h4 class="custom-dialog-title" id="custom-dialog-title">Notice</h4>
              <p class="custom-dialog-message" id="custom-dialog-message"></p>
            </div>
          </div>
          <div class="task-modal-actions custom-dialog-actions" id="custom-dialog-actions">
            <button type="button" class="task-btn-cancel" id="custom-dialog-cancel" style="display:none;">Cancel</button>
            <button type="button" class="task-btn-save" id="custom-dialog-confirm">
              <span id="custom-dialog-confirm-text">OK</span>
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      bindModalEvents(modal);
    }
    return modal;
  }

  function bindModalEvents(modal) {
    const cancelBtn = modal.querySelector("#custom-dialog-cancel");
    const confirmBtn = modal.querySelector("#custom-dialog-confirm");

    if (confirmBtn) {
      confirmBtn.addEventListener("click", () => {
        if (dialogResolveFn) dialogResolveFn(true);
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        if (dialogResolveFn) dialogResolveFn(false);
      });
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        if (dialogResolveFn) dialogResolveFn(false);
      }
    });

    // Keyboard support: Escape cancels, Enter confirms
    window.addEventListener("keydown", (e) => {
      if (modal.classList.contains("view-hidden")) return;

      if (e.key === "Escape") {
        e.preventDefault();
        if (dialogResolveFn) dialogResolveFn(false);
      } else if (e.key === "Enter" && !e.shiftKey) {
        // Prevent accidental triggers if typing in another input
        if (document.activeElement && document.activeElement.tagName === "INPUT") return;
        e.preventDefault();
        if (dialogResolveFn) dialogResolveFn(true);
      }
    });
  }

  function showCustomAlert(message, title = "Notice", iconHtml = '<i class="fi fi-rr-info"></i>') {
    return new Promise((resolve) => {
      const modal = ensureModalInDOM();
      const iconEl = modal.querySelector("#custom-dialog-icon");
      const titleEl = modal.querySelector("#custom-dialog-title");
      const msgEl = modal.querySelector("#custom-dialog-message");
      const cancelBtn = modal.querySelector("#custom-dialog-cancel");
      const confirmBtn = modal.querySelector("#custom-dialog-confirm");
      const confirmText = modal.querySelector("#custom-dialog-confirm-text");

      if (iconEl) iconEl.innerHTML = iconHtml;
      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (confirmText) confirmText.textContent = "OK";
      if (confirmBtn) {
        confirmBtn.classList.remove("btn-danger");
        confirmBtn.className = "task-btn-save";
      }
      if (cancelBtn) cancelBtn.style.display = "none";

      dialogResolveFn = () => {
        modal.classList.add("view-hidden");
        dialogResolveFn = null;
        resolve(true);
      };

      modal.classList.remove("view-hidden");
      if (confirmBtn) confirmBtn.focus();
    });
  }

  function showCustomConfirm(
    message,
    title = "Are you sure?",
    iconHtml = '<i class="fi fi-rr-interrogation"></i>',
    confirmBtnLabel = "Confirm",
    cancelBtnLabel = "Cancel",
    isDanger = false
  ) {
    return new Promise((resolve) => {
      const modal = ensureModalInDOM();
      const iconEl = modal.querySelector("#custom-dialog-icon");
      const titleEl = modal.querySelector("#custom-dialog-title");
      const msgEl = modal.querySelector("#custom-dialog-message");
      const cancelBtn = modal.querySelector("#custom-dialog-cancel");
      const confirmBtn = modal.querySelector("#custom-dialog-confirm");
      const confirmText = modal.querySelector("#custom-dialog-confirm-text");

      if (iconEl) iconEl.innerHTML = iconHtml;
      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (confirmText) confirmText.textContent = confirmBtnLabel;
      if (confirmBtn) {
        confirmBtn.className = isDanger ? "task-btn-save btn-danger" : "task-btn-save";
      }
      if (cancelBtn) {
        cancelBtn.textContent = cancelBtnLabel;
        cancelBtn.style.display = "inline-flex";
      }

      dialogResolveFn = (result) => {
        modal.classList.add("view-hidden");
        dialogResolveFn = null;
        resolve(!!result);
      };

      modal.classList.remove("view-hidden");
      if (confirmBtn) confirmBtn.focus();
    });
  }

  // Bind existing modal in DOM if loaded statically
  document.addEventListener("DOMContentLoaded", () => {
    const existing = document.getElementById("custom-dialog-modal");
    if (existing) {
      bindModalEvents(existing);
    }
  });

  // Intercept window.alert
  window.alert = function (msg) {
    return showCustomAlert(String(msg || ""), "Notice", '<i class="fi fi-rr-info"></i>');
  };

  /**
   * Reusable bottom-center Undo Delete Toast with a live countdown timer & progress bar.
   * Delays the actual destructive `onCommit()` until the timer finishes (or page unloads).
   *
   * Options:
   *   message:    string  (e.g. 'Deleted "Untitled Document"')
   *   durationMs: number  (default 6000)
   *   onCommit:   () => Promise<void> | void
   *   onUndo:     () => void
   */
  let activeUndoDelete = null;

  function finalizeActiveUndoDelete() {
    if (!activeUndoDelete) return;
    const pending = activeUndoDelete;
    activeUndoDelete = null;
    if (pending.timeoutId) clearTimeout(pending.timeoutId);
    if (pending.intervalId) clearInterval(pending.intervalId);
    if (pending.el && pending.el.parentNode) pending.el.remove();
    if (typeof pending.onCommit === "function") {
      try {
        Promise.resolve(pending.onCommit()).catch((err) => {
          console.error("Deferred delete failed:", err);
        });
      } catch (err) {
        console.error("Deferred delete failed:", err);
      }
    }
  }

  function showUndoDeleteToast(options = {}) {
    const {
      message = "Item deleted",
      durationMs = 6000,
      onCommit,
      onUndo
    } = options;

    // Commit any previously queued deletion before starting a new countdown
    if (activeUndoDelete) {
      finalizeActiveUndoDelete();
    }

    const totalSec = Math.max(1, Math.ceil(durationMs / 1000));
    const el = document.createElement("div");
    el.className = "quill-undo-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");

    const row = document.createElement("div");
    row.className = "quill-undo-toast-row";

    const msgWrap = document.createElement("div");
    msgWrap.className = "quill-undo-toast-msg-wrap";

    const icon = document.createElement("i");
    icon.className = "fi fi-rr-trash quill-undo-toast-icon";

    const msg = document.createElement("span");
    msg.className = "quill-undo-toast-msg";
    msg.textContent = message;

    const timerBadge = document.createElement("span");
    timerBadge.className = "quill-undo-toast-timer";
    timerBadge.textContent = `${totalSec}s`;

    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "quill-undo-toast-btn";
    undoBtn.textContent = "Undo";

    const progressTrack = document.createElement("div");
    progressTrack.className = "quill-undo-toast-track";

    const progressBar = document.createElement("div");
    progressBar.className = "quill-undo-toast-bar";
    progressBar.style.transitionDuration = `${durationMs}ms`;

    msgWrap.appendChild(icon);
    msgWrap.appendChild(msg);
    row.appendChild(msgWrap);
    row.appendChild(timerBadge);
    row.appendChild(undoBtn);
    progressTrack.appendChild(progressBar);
    el.appendChild(row);
    el.appendChild(progressTrack);
    document.body.appendChild(el);

    // Kick off smooth CSS progress shrink on next frame
    requestAnimationFrame(() => {
      el.classList.add("is-visible");
      requestAnimationFrame(() => {
        progressBar.style.transform = "scaleX(0)";
      });
    });

    const endTime = Date.now() + durationMs;
    const intervalId = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      timerBadge.textContent = `${remaining}s`;
    }, 200);

    const timeoutId = setTimeout(() => {
      finalizeActiveUndoDelete();
    }, durationMs);

    activeUndoDelete = { el, intervalId, timeoutId, onCommit, onUndo };

    undoBtn.addEventListener("click", () => {
      if (!activeUndoDelete || activeUndoDelete.el !== el) return;
      const pending = activeUndoDelete;
      activeUndoDelete = null;
      clearTimeout(pending.timeoutId);
      clearInterval(pending.intervalId);
      el.classList.remove("is-visible");
      setTimeout(() => { if (el.parentNode) el.remove(); }, 220);
      if (typeof pending.onUndo === "function") {
        pending.onUndo();
      }
    });
  }

  // Ensure pending delete isn't lost if user closes/navigates away during countdown
  window.addEventListener("pagehide", () => {
    if (activeUndoDelete) {
      finalizeActiveUndoDelete();
    }
  });

  // Expose to window
  window.showCustomAlert = showCustomAlert;
  window.showCustomConfirm = showCustomConfirm;
  window.showUndoDeleteToast = showUndoDeleteToast;
})();
