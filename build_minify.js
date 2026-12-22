const fs = require('fs');
const esbuild = require('esbuild');

// ---------------------------------------------------------------------------
// Balanced-brace CSS rule parser & safe per-page tree-shaker
// ---------------------------------------------------------------------------
function parseCssRules(str) {
  const out = [];
  let i = 0;
  const n = str.length;
  while (i < n) {
    while (i < n && /\s/.test(str[i])) i++;
    if (i >= n) break;
    if (str[i] === '/' && str[i + 1] === '*') {
      const end = str.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    const start = i;
    let inStr = null;
    while (i < n) {
      const ch = str[i];
      if (inStr) {
        if (ch === '\\') { i += 2; continue; }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'") {
        inStr = ch;
      } else if (ch === '/' && str[i + 1] === '*') {
        const end = str.indexOf('*/', i + 2);
        i = end === -1 ? n : end + 2;
        continue;
      } else if (ch === '{' || ch === ';') {
        break;
      }
      i++;
    }
    if (i >= n) break;
    const header = str.slice(start, i).trim();
    if (str[i] === ';') {
      out.push({ type: 'stmt', raw: str.slice(start, i + 1) });
      i++;
      continue;
    }
    let depth = 1;
    const bodyStart = i + 1;
    i++;
    inStr = null;
    while (i < n && depth > 0) {
      const ch = str[i];
      if (inStr) {
        if (ch === '\\') { i += 2; continue; }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'") {
        inStr = ch;
      } else if (ch === '/' && str[i + 1] === '*') {
        const end = str.indexOf('*/', i + 2);
        i = end === -1 ? n : end + 2;
        continue;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
      }
      i++;
    }
    const body = str.slice(bodyStart, i - 1);
    out.push({ type: 'block', header, body });
  }
  return out;
}

function splitSelectors(header) {
  const out = [];
  let buf = '';
  let parenDepth = 0;
  let bracketDepth = 0;
  let inStr = null;
  for (let i = 0; i < header.length; i++) {
    const ch = header[i];
    if (inStr) {
      buf += ch;
      if (ch === '\\' && i + 1 < header.length) { buf += header[++i]; continue; }
      if (ch === inStr) inStr = null;
    } else if (ch === '"' || ch === "'") {
      inStr = ch;
      buf += ch;
    } else if (ch === '(') {
      parenDepth++;
      buf += ch;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      buf += ch;
    } else if (ch === '[') {
      bracketDepth++;
      buf += ch;
    } else if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      buf += ch;
    } else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      const trimmed = buf.trim();
      if (trimmed) out.push(trimmed);
      buf = '';
    } else {
      buf += ch;
    }
  }
  const tail = buf.trim();
  if (tail) out.push(tail);
  return out;
}

function stripNotPseudoAndAttrs(sel) {
  let out = '';
  let i = 0;
  const n = sel.length;
  while (i < n) {
    if (sel[i] === '[') {
      let inStr = null;
      i++;
      while (i < n) {
        const ch = sel[i];
        if (inStr) {
          if (ch === '\\') { i += 2; continue; }
          if (ch === inStr) inStr = null;
        } else if (ch === '"' || ch === "'") {
          inStr = ch;
        } else if (ch === ']') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (sel.slice(i, i + 5) === ':not(') {
      i += 5;
      let depth = 1;
      while (i < n && depth > 0) {
        if (sel[i] === '(') depth++;
        else if (sel[i] === ')') depth--;
        i++;
      }
      continue;
    }
    out += sel[i];
    i++;
  }
  // Remove remaining pseudo-elements and pseudo-classes (keeping tokens inside :is(...)/:where(...) as space)
  return out.replace(/::?[a-zA-Z-]+/g, ' ');
}

function tokenizeFiles(files) {
  const tokens = new Set();
  const prefixes = new Set();
  const rawParts = [];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    const txt = fs.readFileSync(f, 'utf8');
    rawParts.push(txt);
    const matches = txt.match(/[a-zA-Z_-][a-zA-Z0-9_-]*/g) || [];
    for (const m of matches) tokens.add(m);
    if (f.endsWith('.js') || f.endsWith('.jsx')) {
      for (const pm of txt.matchAll(/([a-zA-Z_-]+-)\$\{/g)) prefixes.add(pm[1]);
      for (const sm of txt.matchAll(/["'`]([a-zA-Z0-9_-]+-)["'`]\s*\+/g)) prefixes.add(sm[1]);
    }
  }
  return { tokens, prefixes: [...prefixes], rawText: rawParts.join('\n') };
}

const EDITOR_VENDOR_RE = /^(bn-|mantine-|katex|ProseMirror|cm-|tippy-)/;
const NEVER_FOREIGN_RE = /^(is-|has-|state-|status-|toast-|inapp-toast|custom-dialog|card-|pill-|badge-|role-|tint-|topbar-|mp-|member-profile|roster-show-more|active$|open$|show$|selected$|disabled$|loading$|view-hidden$|fade-out$|hidden$|visible$|dark$|light$)/;

function shouldExcludeForPage(sel, targetPage, ownMeta, sharedTokens, winterCreated) {
  const cleaned = stripNotPseudoAndAttrs(sel);
  const classIds = cleaned.match(/[.#][a-zA-Z_-][a-zA-Z0-9_-]*/g) || [];
  if (classIds.length === 0) return false;
  const target = ownMeta[targetPage];
  for (const ci of classIds) {
    const tok = ci.slice(1);
    if (target.tokens.has(tok)) continue;
    if (target.prefixes.some((p) => tok.startsWith(p))) continue;
    if (sharedTokens.has(tok) || winterCreated.has(tok) || NEVER_FOREIGN_RE.test(tok)) continue;
    if (targetPage !== 'editor' && EDITOR_VENDOR_RE.test(tok)) return true;
    for (const [otherPage, meta] of Object.entries(ownMeta)) {
      if (otherPage === targetPage) continue;
      if (meta.tokens.has(tok)) return true;
    }
  }
  return false;
}

function filterRulesForPage(rules, targetPage, ownMeta, sharedTokens, winterCreated, deferredKeyframes) {
  const kept = [];
  for (const r of rules) {
    if (r.type === 'stmt') {
      kept.push(r.raw);
      continue;
    }
    if (r.header.startsWith('@font-face')) {
      kept.push(r.header + '{' + r.body + '}');
      continue;
    }
    if (r.header.startsWith('@keyframes') || r.header.startsWith('@-webkit-keyframes')) {
      deferredKeyframes.push(r);
      continue;
    }
    if (r.header.startsWith('@media') || r.header.startsWith('@supports') || r.header.startsWith('@layer')) {
      const inner = filterRulesForPage(parseCssRules(r.body), targetPage, ownMeta, sharedTokens, winterCreated, deferredKeyframes);
      if (inner.length) kept.push(r.header + '{' + inner.join('') + '}');
      continue;
    }
    const sels = splitSelectors(r.header);
    const matching = sels.filter((s) => !shouldExcludeForPage(s, targetPage, ownMeta, sharedTokens, winterCreated));
    if (matching.length) kept.push(matching.join(',') + '{' + r.body + '}');
  }
  return kept;
}

function buildPageCss(parsedRules, rawCssKb, outFile, targetPage, ownMeta, sharedTokens, winterCreated, sharedRawText, winterRawText) {
  const deferredKeyframes = [];
  const keptRules = filterRulesForPage(parsedRules, targetPage, ownMeta, sharedTokens, winterCreated, deferredKeyframes);
  const keptBodyText = keptRules.join('\n');
  const searchCorpus = keptBodyText + '\n' + ownMeta[targetPage].rawText + '\n' + sharedRawText + '\n' + winterRawText;

  const keptKeyframes = [];
  for (const kf of deferredKeyframes) {
    const m = kf.header.match(/@(?:-webkit-)?keyframes\s+([a-zA-Z0-9_-]+)/);
    const kfName = m ? m[1] : '';
    if (!kfName) continue;
    const refRe = new RegExp(`(^|[^a-zA-Z0-9_-])${kfName}([^a-zA-Z0-9_-]|$)`);
    if (refRe.test(searchCorpus)) {
      keptKeyframes.push(kf.header + '{' + kf.body + '}');
    }
  }

  const finalRaw = keptKeyframes.join('\n') + '\n' + keptBodyText;
  const result = esbuild.transformSync(finalRaw, {
    loader: 'css',
    minify: true,
    legalComments: 'none'
  });
  fs.writeFileSync(outFile, result.code, 'utf8');
  const openB = (result.code.match(/\{/g) || []).length;
  const closeB = (result.code.match(/\}/g) || []).length;
  const minKb = (Buffer.byteLength(result.code, 'utf8') / 1024).toFixed(1);
  console.log(`${outFile}: ${rawCssKb} KB -> ${minKb} KB (braces: ${openB}/${closeB})`);
}

if (fs.existsSync('styles.css')) {
  const rawCss = fs.readFileSync('styles.css', 'utf8');
  const rawKb = (Buffer.byteLength(rawCss, 'utf8') / 1024).toFixed(1);
  const result = esbuild.transformSync(rawCss, {
    loader: 'css',
    minify: true,
    legalComments: 'none'
  });
  fs.writeFileSync('styles.min.css', result.code, 'utf8');
  const openB = (result.code.match(/\{/g) || []).length;
  const closeB = (result.code.match(/\}/g) || []).length;
  const minKb = (Buffer.byteLength(result.code, 'utf8') / 1024).toFixed(1);
  console.log(`styles.min.css: ${rawKb} KB -> ${minKb} KB (braces: ${openB}/${closeB})`);

  const parsedRules = parseCssRules(rawCss);
  const sharedFiles = ['custom-dialog.js', 'academic-config.js', 'subjects-config.js', 'profile-manager.js', 'firebase-config.js'];
  const sharedMeta = tokenizeFiles(sharedFiles);

  const winterRawText = fs.existsSync('winter-snow.js') ? fs.readFileSync('winter-snow.js', 'utf8') : '';
  const winterCreated = new Set();
  for (const mm of winterRawText.matchAll(/(?:className\s*=\s*["'`]|classList\.(?:add|toggle|remove)\(["'`]|id\s*=\s*["'`]|class=["'`])([a-zA-Z0-9_\s-]+)/g)) {
    for (const w of mm[1].split(/\s+/)) if (w) winterCreated.add(w);
  }

  const pageOwnFiles = {
    home: ['index.html', 'app.js'],
    subject: ['subject.html', 'subject.js'],
    editor: ['editor.html', 'editor.js', 'src/blocknote-entry.jsx', 'latex-math.js'],
    admin: ['admin.html', 'admin.js']
  };
  const ownMeta = {};
  for (const [p, files] of Object.entries(pageOwnFiles)) {
    ownMeta[p] = tokenizeFiles(files);
  }

  const pageBundles = [
    ['styles.home.min.css', 'home'],
    ['styles.subject.min.css', 'subject'],
    ['styles.editor.min.css', 'editor'],
    ['styles.admin.min.css', 'admin']
  ];
  for (const [outFile, targetPage] of pageBundles) {
    buildPageCss(parsedRules, rawKb, outFile, targetPage, ownMeta, sharedMeta.tokens, winterCreated, sharedMeta.rawText, winterRawText);
  }
}

const jsTargets = [
  ['app.js', 'app.min.js'],
  ['winter-snow.js', 'winter-snow.min.js'],
  ['editor.js', 'editor.min.js'],
  ['subject.js', 'subject.min.js'],
  ['admin.js', 'admin.min.js']
];

for (const [src, dest] of jsTargets) {
  if (!fs.existsSync(src)) continue;
  const rawJs = fs.readFileSync(src, 'utf8');
  const result = esbuild.transformSync(rawJs, {
    loader: 'js',
    minify: true,
    target: 'es2020',
    legalComments: 'none'
  });
  fs.writeFileSync(dest, result.code, 'utf8');
  const rawKb = (Buffer.byteLength(rawJs, 'utf8') / 1024).toFixed(1);
  const minKb = (Buffer.byteLength(result.code, 'utf8') / 1024).toFixed(1);
  console.log(`${dest}: ${rawKb} KB -> ${minKb} KB`);
}
