/**
 * Quill-Q Safe LaTeX & AI-Symbol Renderer (Read-Only Document View)
 *
 * Automatically renders LaTeX expressions copied from AI tools (ChatGPT, Gemini,
 * Claude, Perplexity, Wikipedia, academic papers) inside read-only BlockNote
 * documents WITHOUT modifying saved Firestore JSON or interfering with editing.
 *
 * Supported formats:
 *   1. Display math: $$ ... $$ and \[ ... \]
 *   2. Inline math:  \( ... \) and $ ... $ (with currency guards)
 *   3. Bare / stripped AI LaTeX text commands (when source drops $ delimiters):
 *      \text{...}, \textrm{...}, \textsf{...}, \textup{...},
 *      \textbf{...}, \textit{...}, \emph{...}, \texttt{...}
 *   4. Bare / stripped AI LaTeX math commands:
 *      \frac{...}{...}, \dfrac{...}{...}, \tfrac{...}{...},
 *      \sqrt{...}, \sqrt[...]{...}, \mathrm{...}, \mathbf{...},
 *      \mathit{...}, \mathcal{...}, \mathbb{...}, \overline{...},
 *      \underline{...}, \hat{...}, \tilde{...}, \vec{...}, \bar{...}, \dot{...}
 */
(function () {
  "use strict";

  const SKIP_TAGS = new Set([
    "CODE",
    "PRE",
    "SCRIPT",
    "STYLE",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "NOSCRIPT",
    "SVG",
    "MATH"
  ]);

  const TEXT_CMDS = {
    text: "normal",
    textrm: "normal",
    textsf: "normal",
    textup: "normal",
    textbf: "bold",
    textit: "italic",
    emph: "italic",
    texttt: "mono"
  };

  const TWO_ARG_MATH_CMDS = new Set(["frac", "dfrac", "tfrac"]);
  const ONE_ARG_MATH_CMDS = new Set([
    "mathrm",
    "mathbf",
    "mathit",
    "mathcal",
    "mathbb",
    "overline",
    "underline",
    "hat",
    "tilde",
    "vec",
    "bar",
    "dot"
  ]);

  /**
   * Read a balanced {...} group starting at index `start` (where str[start] === '{').
   * Returns { content, end } where `end` is index right after closing '}', or null.
   */
  function readBalancedGroup(str, start, openCh, closeCh) {
    if (str[start] !== openCh) return null;
    let depth = 0;
    for (let i = start; i < str.length; i++) {
      const ch = str[i];
      if (ch === "\\" && i + 1 < str.length) {
        i++; // skip escaped brace
        continue;
      }
      if (ch === openCh) depth++;
      else if (ch === closeCh) {
        depth--;
        if (depth === 0) {
          return {
            content: str.slice(start + 1, i),
            end: i + 1
          };
        }
      }
    }
    return null;
  }

  /**
   * Heuristic to avoid turning prices like "$5 and $10" or "$19.99" into math.
   */
  function looksLikeInlineMath(inner, text, openIdx, closeIdx) {
    if (!inner || !inner.trim()) return false;
    // Standard LaTeX rule: no whitespace right after opening $ or before closing $
    if (/^\s/.test(inner) || /\s$/.test(inner)) return false;
    // Don't span across newlines
    if (/[\r\n]/.test(inner)) return false;
    // Guard against escaped dollar or digit immediately before/after delimiters
    const charBefore = openIdx > 0 ? text[openIdx - 1] : "";
    const charAfter = closeIdx + 1 < text.length ? text[closeIdx + 1] : "";
    if (charBefore === "\\" || charAfter === "$") return false;
    if (/\d/.test(charAfter)) return false;
    // Guard against plain currency like "$100" / "$19.99" / "$5,000"
    if (/^[\d.,]+$/.test(inner.trim())) return false;
    // Guard against two prose prices like "$5 and $10" (contains spaces with no math chars)
    if (/\s/.test(inner) && !/[\\^_{}=+\-*/<>±×÷≈≠≤≥∑∫√∞]/.test(inner)) {
      return false;
    }
    return true;
  }

  /**
   * Quick pre-check to skip scanning plain text nodes with no potential LaTeX.
   */
  function mightContainLatex(str) {
    return str.indexOf("\\") !== -1 || str.indexOf("$") !== -1;
  }

  /**
   * Tokenize a string into plain text and LaTeX/math segments.
   * Each token:
   *   { type: 'text', value }
   *   { type: 'math', value, display: boolean }
   *   { type: 'latex-text', value, style: 'normal'|'bold'|'italic'|'mono' }
   */
  function tokenizeText(str) {
    if (!mightContainLatex(str)) return null;

    const tokens = [];
    let buf = "";
    let i = 0;
    let foundAny = false;

    const flushBuf = () => {
      if (buf) {
        tokens.push({ type: "text", value: buf });
        buf = "";
      }
    };

    while (i < str.length) {
      const ch = str[i];

      // 1. Display math: $$ ... $$
      if (ch === "$" && str[i + 1] === "$" && (i === 0 || str[i - 1] !== "\\")) {
        const close = str.indexOf("$$", i + 2);
        if (close !== -1) {
          const inner = str.slice(i + 2, close);
          if (inner.trim()) {
            flushBuf();
            tokens.push({ type: "math", value: inner.trim(), display: true });
            foundAny = true;
            i = close + 2;
            continue;
          }
        }
      }

      // 2. Display math: \[ ... \]
      if (ch === "\\" && str[i + 1] === "[") {
        const close = str.indexOf("\\]", i + 2);
        if (close !== -1) {
          const inner = str.slice(i + 2, close);
          if (inner.trim()) {
            flushBuf();
            tokens.push({ type: "math", value: inner.trim(), display: true });
            foundAny = true;
            i = close + 2;
            continue;
          }
        }
      }

      // 3. Inline math: \( ... \)
      if (ch === "\\" && str[i + 1] === "(") {
        const close = str.indexOf("\\)", i + 2);
        if (close !== -1) {
          const inner = str.slice(i + 2, close);
          if (inner.trim()) {
            flushBuf();
            tokens.push({ type: "math", value: inner.trim(), display: false });
            foundAny = true;
            i = close + 2;
            continue;
          }
        }
      }

      // 4. Inline math: $ ... $
      if (ch === "$" && str[i + 1] !== "$" && (i === 0 || str[i - 1] !== "\\")) {
        const close = str.indexOf("$", i + 1);
        if (close !== -1 && str[close - 1] !== "\\") {
          const inner = str.slice(i + 1, close);
          if (looksLikeInlineMath(inner, str, i, close)) {
            flushBuf();
            tokens.push({ type: "math", value: inner, display: false });
            foundAny = true;
            i = close + 1;
            continue;
          }
        }
      }

      // 5. Bare / stripped AI LaTeX commands: \text{...}, \frac{...}{...}, \sqrt{...}, etc.
      if (ch === "\\") {
        const match = str.slice(i + 1).match(/^([a-zA-Z]+)/);
        if (match) {
          const cmd = match[1];
          const afterCmd = i + 1 + cmd.length;

          // Skip optional whitespace between command and '{'
          let argStart = afterCmd;
          while (argStart < str.length && str[argStart] === " ") argStart++;

          if (Object.prototype.hasOwnProperty.call(TEXT_CMDS, cmd) && str[argStart] === "{") {
            const grp = readBalancedGroup(str, argStart, "{", "}");
            if (grp) {
              flushBuf();
              tokens.push({
                type: "latex-text",
                value: grp.content,
                style: TEXT_CMDS[cmd]
              });
              foundAny = true;
              i = grp.end;
              continue;
            }
          }

          if (TWO_ARG_MATH_CMDS.has(cmd) && str[argStart] === "{") {
            const g1 = readBalancedGroup(str, argStart, "{", "}");
            if (g1) {
              let g2Start = g1.end;
              while (g2Start < str.length && str[g2Start] === " ") g2Start++;
              const g2 = readBalancedGroup(str, g2Start, "{", "}");
              if (g2) {
                flushBuf();
                tokens.push({
                  type: "math",
                  value: str.slice(i, g2.end),
                  display: false
                });
                foundAny = true;
                i = g2.end;
                continue;
              }
            }
          }

          if (cmd === "sqrt") {
            let cur = argStart;
            let ok = false;
            if (str[cur] === "[") {
              const opt = readBalancedGroup(str, cur, "[", "]");
              if (opt) {
                cur = opt.end;
                while (cur < str.length && str[cur] === " ") cur++;
                ok = true;
              }
            }
            if (str[cur] === "{") {
              const grp = readBalancedGroup(str, cur, "{", "}");
              if (grp) {
                flushBuf();
                tokens.push({
                  type: "math",
                  value: str.slice(i, grp.end),
                  display: false
                });
                foundAny = true;
                i = grp.end;
                continue;
              }
            }
            if (ok) {
              // Malformed \sqrt[ without {, fall through
            }
          }

          if (ONE_ARG_MATH_CMDS.has(cmd) && str[argStart] === "{") {
            const grp = readBalancedGroup(str, argStart, "{", "}");
            if (grp) {
              flushBuf();
              tokens.push({
                type: "math",
                value: str.slice(i, grp.end),
                display: false
              });
              foundAny = true;
              i = grp.end;
              continue;
            }
          }
        }
      }

      buf += ch;
      i++;
    }

    if (!foundAny) return null;
    flushBuf();
    return tokens;
  }

  /**
   * Build a DOM node for a single math or latex-text token.
   */
  function createTokenNode(token) {
    if (token.type === "text") {
      return document.createTextNode(token.value);
    }

    if (token.type === "latex-text") {
      const span = document.createElement("span");
      span.className = `quill-latex-text quill-latex-text--${token.style}`;
      span.setAttribute("data-quill-math", "1");
      span.setAttribute("title", token.value);
      span.textContent = token.value;
      return span;
    }

    if (token.type === "math") {
      const el = document.createElement("span");
      el.className = token.display ? "quill-math-display" : "quill-math-inline";
      el.setAttribute("data-quill-math", "1");
      el.setAttribute("data-latex", token.value);
      el.setAttribute("contenteditable", "false");

      if (window.katex && typeof window.katex.render === "function") {
        try {
          window.katex.render(token.value, el, {
            displayMode: Boolean(token.display),
            throwOnError: false,
            strict: "ignore",
            trust: false
          });
          return el;
        } catch (err) {
          el.textContent = token.display ? `$$${token.value}$$` : `$${token.value}$`;
          return el;
        }
      }

      // KaTeX not loaded yet — leave untouched so retry can render it
      return null;
    }

    return document.createTextNode(token.value || "");
  }

  /**
   * Check whether the user's active caret/selection is currently inside `node`.
   */
  function isNodeInSelection(node) {
    if (typeof window === "undefined" || typeof window.getSelection !== "function") {
      return false;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    if (sel.anchorNode === node || sel.focusNode === node) return true;
    const parent = node.parentElement;
    if (parent && sel.containsNode) {
      try {
        return sel.containsNode(node, true);
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  /**
   * Render LaTeX inside a single BlockNote editor element (both read-only and edit mode).
   * Skips any text node that currently holds the active typing cursor.
   */
  function renderElement(rootEl) {
    if (!rootEl || typeof document === "undefined") return 0;

    const katexReady = Boolean(window.katex && typeof window.katex.render === "function");
    const isEditable = rootEl.getAttribute("contenteditable") === "true";

    const walker = document.createTreeWalker(
      rootEl,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
          if (parent.closest("[data-quill-math], .katex, code, pre")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (!mightContainLatex(node.nodeValue || "")) {
            return NodeFilter.FILTER_SKIP;
          }
          if (isEditable && isNodeInSelection(node)) {
            return NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const targets = [];
    let current;
    while ((current = walker.nextNode())) {
      targets.push(current);
    }

    let renderedCount = 0;
    let needsKatexRetry = false;

    for (let t = 0; t < targets.length; t++) {
      const textNode = targets[t];
      const text = textNode.nodeValue || "";
      const tokens = tokenizeText(text);
      if (!tokens) continue;

      const hasMathToken = tokens.some((tok) => tok.type === "math");
      if (hasMathToken && !katexReady) {
        needsKatexRetry = true;
        continue;
      }

      const frag = document.createDocumentFragment();
      let failed = false;
      for (let k = 0; k < tokens.length; k++) {
        const node = createTokenNode(tokens[k]);
        if (!node) {
          failed = true;
          break;
        }
        frag.appendChild(node);
      }

      if (!failed && textNode.parentNode) {
        textNode.parentNode.replaceChild(frag, textNode);
        renderedCount++;
      }
    }

    if (needsKatexRetry) {
      scheduleKatexRetry();
    }

    return renderedCount;
  }

  let retryTimer = null;
  let retryAttempts = 0;
  function scheduleKatexRetry() {
    if (retryTimer || retryAttempts >= 12) return;
    retryAttempts++;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      if (window.katex && typeof window.katex.render === "function") {
        retryAttempts = 0;
        renderAll();
      } else {
        scheduleKatexRetry();
      }
    }, 350);
  }

  /**
   * Render LaTeX inside all BlockNote editors on the page (both read-only and edit mode).
   */
  function renderAll() {
    if (typeof document === "undefined") return 0;
    const editors = document.querySelectorAll(".bn-editor");
    let total = 0;
    editors.forEach((ed) => {
      total += renderElement(ed);
    });
    return total;
  }

  /**
   * Unwrap simple \text{...} / \textrm{...} / \textsf{...} / \textup{...}
   * on paste into Edit Mode so AI-copied text doesn't enter broken.
   */
  function unwrapPlainLatexText(str) {
    const tokens = tokenizeText(str);
    if (!tokens) return null;
    let changed = false;
    const out = tokens
      .map((tok) => {
        if (tok.type === "latex-text" && tok.style === "normal") {
          changed = true;
          return tok.value;
        }
        if (tok.type === "text") return tok.value;
        // Preserve math and styled latex commands untouched
        if (tok.type === "math") {
          return tok.display ? `$$${tok.value}$$` : `$${tok.value}$`;
        }
        return tok.value;
      })
      .join("");
    return changed ? out : null;
  }

  function handlePaste(e) {
    if (!e || !e.clipboardData) return;
    const target = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (!target || !target.closest('.bn-editor[contenteditable="true"]')) return;

    // Only rewrite pure text pastes (skip files/images/rich HTML tables)
    if (e.clipboardData.files && e.clipboardData.files.length > 0) return;
    const html = e.clipboardData.getData("text/html") || "";
    const plain = e.clipboardData.getData("text/plain") || "";
    if (!plain || !/\\text(?:rm|sf|up)?\s*\{/.test(plain)) return;
    // If HTML contains structured blocks (tables/images), leave default paste alone
    if (html && /<(table|img|pre|code|h[1-6])\b/i.test(html)) return;

    const cleaned = unwrapPlainLatexText(plain);
    if (cleaned === null || cleaned === plain) return;

    e.preventDefault();
    e.stopPropagation();
    document.execCommand("insertText", false, cleaned);
  }

  let observer = null;
  let debounceTimer = null;
  function startObserver() {
    if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
    const target = document.getElementById("blocknote-editor-container") || document.body;
    if (!target || observer) return;

    observer = new MutationObserver((mutations) => {
      // Ignore mutations caused by our own KaTeX/math insertions
      let hasExternal = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (!el || !el.closest("[data-quill-math], .katex")) {
          hasExternal = true;
          break;
        }
      }
      if (!hasExternal) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(renderAll, 150);
    });

    observer.observe(target, { childList: true, subtree: true });
  }

  if (typeof window !== "undefined") {
    window.QuillLatexMath = {
      renderAll,
      renderElement,
      tokenizeText
    };

    const init = () => {
      renderAll();
      startObserver();
      document.addEventListener("paste", handlePaste, true);
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
    window.addEventListener("load", () => {
      renderAll();
    });
  } else if (typeof module !== "undefined" && module.exports) {
    module.exports = { tokenizeText };
  }
})();
