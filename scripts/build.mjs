import { build } from 'esbuild';
import { mkdir, copyFile, readFile, writeFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await build({ entryPoints: [fileURLToPath(new URL('../src/app.js', import.meta.url))], bundle: true, platform: 'browser', format: 'esm', target: 'es2022', minify: true, legalComments: 'eof', outfile: fileURLToPath(new URL('../dist/app.js', import.meta.url)) });
await copyFile(new URL('../index.html', import.meta.url), new URL('../dist/index.html', import.meta.url));
await copyFile(new URL('../src/style.css', import.meta.url), new URL('../dist/style.css', import.meta.url));
const notices = ['YQSPay QR Print application license:\n' + await readFile(new URL('../LICENSE', import.meta.url), 'utf8'), '\nThird-party licenses for the bundled application.'];
for (const name of ['jsqr', 'qrcode', 'pdf-lib', '@pdf-lib/standard-fonts', '@pdf-lib/upng', 'pako', 'tslib', 'dijkstrajs']) {
  let dir = dirname(require.resolve(name)), pkg;
  for (let depth = 0; depth < 6; depth++, dir = dirname(dir)) {
    try { const candidate = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')); if (candidate.name === name) { pkg = candidate; break; } } catch { /* Walk to this dependency's package root. */ }
  }
  if (!pkg) throw new Error(`Cannot find license metadata for ${name}`);
  let license;
  const names = await readdir(dir);
  for (const filename of names.filter(filename => /^licen[cs]e(?:[.-].*)?$/i.test(filename))) {
    try { license = await readFile(join(dir, filename), 'utf8'); break; } catch { /* Package license filenames vary. */ }
  }
  if (!license) throw new Error(`Cannot find license for ${name}`);
  notices.push(`\n--- ${name} ${pkg.version} (${pkg.license}) ---\n${license}`);
}
await writeFile(new URL('../dist/THIRD-PARTY-LICENSES.txt', import.meta.url), notices.join('\n'));
const offlineBuild = await build({ entryPoints: [fileURLToPath(new URL('../src/app.js', import.meta.url))], bundle: true, platform: 'browser', format: 'iife', target: 'es2022', minify: true, legalComments: 'eof', write: false });
const script = offlineBuild.outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8');
const hash = text => 'sha256-' + createHash('sha256').update(text).digest('base64');
let offline = await readFile(new URL('../index.html', import.meta.url), 'utf8');
offline = offline.replace('<link rel="stylesheet" href="./style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="./app.js"></script>', '')
  .replace("script-src 'self'", `script-src '${hash(script)}'`)
  .replace("style-src 'self'", `style-src '${hash(css)}'`)
  .replace('</body>', () => `<script>${script}</script><script type="application/json" id="third-party-licenses">${JSON.stringify(notices.join('\n')).replaceAll('</script', '<\\/script')}</script></body>`);
await writeFile(new URL('../dist/yqspay-qr-print-offline.html', import.meta.url), offline);
console.log('Built web app, single-file offline edition and third-party notices in dist/.');
