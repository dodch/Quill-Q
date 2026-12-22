const fs = require('fs');
const zlib = require('zlib');
const esbuild = require('esbuild');

async function build() {
  console.log('Building tree-shaken Firebase Modular v10 bundle...');
  await esbuild.build({
    entryPoints: ['src/firebase-modular-shim.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    legalComments: 'none',
    outfile: 'libs/firebase-modular.bundle.js',
    define: {
      'process.env.NODE_ENV': '"production"'
    }
  });
  const buf = fs.readFileSync('libs/firebase-modular.bundle.js');
  const gz = zlib.gzipSync(buf, { level: 9 });
  console.log(`libs/firebase-modular.bundle.js: ${(buf.length / 1024).toFixed(1)} KB raw (${(gz.length / 1024).toFixed(1)} KB gzip)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
