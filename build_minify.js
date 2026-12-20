const fs = require('fs');

function minifyCss(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const calcs = [];
  css = css.replace(/calc\([^)]+\)/g, (m) => {
    calcs.push(m);
    return `__CALC_${calcs.length - 1}__`;
  });
  css = css.replace(/\s*([\{\}:;,>~])\s*/g, '$1');
  css = css.replace(/\s+/g, ' ');
  css = css.replace(/;\}/g, '}');
  calcs.forEach((c, i) => {
    const norm = c.replace(/\s*([+-])\s*/g, ' $1 ').replace(/\s+/g, ' ');
    css = css.replace(`__CALC_${i}__`, norm);
  });
  return css.trim();
}

function minifyJs(js) {
  js = js.replace(/\/\*[\s\S]*?\*\//g, '');
  const lines = js.split(/\r?\n/).filter((l) => !l.trim().startsWith('//'));
  return lines.join('\n').replace(/\n\s*\n/g, '\n').trim();
}

if (fs.existsSync('styles.css')) {
  const rawCss = fs.readFileSync('styles.css', 'utf8');
  const minCss = minifyCss(rawCss);
  fs.writeFileSync('styles.min.css', minCss, 'utf8');
  const openB = (minCss.match(/\{/g) || []).length;
  const closeB = (minCss.match(/\}/g) || []).length;
  console.log(`styles.min.css: ${(minCss.length / 1024).toFixed(1)} KB (braces: ${openB}/${closeB})`);
}

if (fs.existsSync('app.js')) {
  const rawJs = fs.readFileSync('app.js', 'utf8');
  const minJs = minifyJs(rawJs);
  fs.writeFileSync('app.min.js', minJs, 'utf8');
  console.log(`app.min.js: ${(minJs.length / 1024).toFixed(1)} KB`);
}
