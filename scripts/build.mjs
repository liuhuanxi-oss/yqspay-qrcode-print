import { build } from 'esbuild';
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await build({ entryPoints: [fileURLToPath(new URL('../src/app.js', import.meta.url))], bundle: true, platform: 'browser', format: 'esm', target: 'es2022', minify: true, legalComments: 'eof', outfile: fileURLToPath(new URL('../dist/app.js', import.meta.url)) });
await copyFile(new URL('../index.html', import.meta.url), new URL('../dist/index.html', import.meta.url));
await copyFile(new URL('../src/style.css', import.meta.url), new URL('../dist/style.css', import.meta.url));
const notices = ['Third-party licenses for the bundled YQSPay QR Print application.'];
for (const name of ['jsqr', 'qrcode', 'pdf-lib', '@pdf-lib/standard-fonts', '@pdf-lib/upng', 'pako', 'tslib', 'dijkstrajs']) {
  let dir = dirname(require.resolve(name)), pkg;
  for (let depth = 0; depth < 6; depth++, dir = dirname(dir)) {
    try { const candidate = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')); if (candidate.name === name) { pkg = candidate; break; } } catch { /* Walk to this dependency's package root. */ }
  }
  if (!pkg) throw new Error(`Cannot find license metadata for ${name}`);
  let license;
  for (const filename of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENSE-MIT.txt', 'LICENSE-MIT']) {
    try { license = await readFile(join(dir, filename), 'utf8'); break; } catch { /* Package license filenames vary. */ }
  }
  if (!license) throw new Error(`Cannot find license for ${name}`);
  notices.push(`\n--- ${name} ${pkg.version} (${pkg.license}) ---\n${license}`);
}
await writeFile(new URL('../dist/THIRD-PARTY-LICENSES.txt', import.meta.url), notices.join('\n'));
console.log('Built local-only app and third-party notices in dist/.');
