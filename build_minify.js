const fs = require('fs');
const esbuild = require('esbuild');

if (fs.existsSync('styles.css')) {
  const rawCss = fs.readFileSync('styles.css', 'utf8');
  const result = esbuild.transformSync(rawCss, {
    loader: 'css',
    minify: true,
    legalComments: 'none'
  });
  fs.writeFileSync('styles.min.css', result.code, 'utf8');
  const openB = (result.code.match(/\{/g) || []).length;
  const closeB = (result.code.match(/\}/g) || []).length;
  const rawKb = (Buffer.byteLength(rawCss, 'utf8') / 1024).toFixed(1);
  const minKb = (Buffer.byteLength(result.code, 'utf8') / 1024).toFixed(1);
  console.log(`styles.min.css: ${rawKb} KB -> ${minKb} KB (braces: ${openB}/${closeB})`);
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
