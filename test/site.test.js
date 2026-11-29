import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// Independent public/distribution baseline, deliberately not derived from the manifest.
const served = {
  'index.html': 'text/html; charset=utf-8',
  'app.js': 'text/javascript; charset=utf-8',
  'style.css': 'text/css; charset=utf-8',
  'THIRD-PARTY-LICENSES.txt': 'text/plain; charset=utf-8'
};
const expected = [...Object.keys(served), 'yqspay-qr-print-offline.html'].sort();
const dist = name => new URL('../dist/' + name, import.meta.url);
function build() {
  const child = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr || child.stdout);
}

test('QR distribution is clean and reproducible; HTTP preserves existing public contracts', { timeout: 60000 }, async () => {
  await mkdir(dist(''), { recursive: true });
  await writeFile(dist('obsolete.js'), 'obsolete synthetic build');
  await writeFile(dist('.env'), 'SYNTHETIC_TEST_ONLY=true');
  build();
  assert.deepEqual((await readdir(dist(''))).sort(), expected, 'rebuild must not publish obsolete or private output');
  const first = Object.fromEntries(await Promise.all(expected.map(async name => [name, await readFile(dist(name))])));
  build();
  for (const name of expected) assert.deepEqual(await readFile(dist(name)), first[name], `${name} must be reproducible`);
  assert.deepEqual(await readFile(dist('index.html')), await readFile(new URL('../index.html', import.meta.url)));
  assert.deepEqual(await readFile(dist('style.css')), await readFile(new URL('../src/style.css', import.meta.url)));
  for (const name of ['jsqr', 'qrcode', 'pdf-lib']) assert.match(first['THIRD-PARTY-LICENSES.txt'].toString(), new RegExp(name));
  const offline = first['yqspay-qr-print-offline.html'].toString();
  assert.ok(!offline.includes('src="./app.js"') && !offline.includes('href="./style.css"'));
  assert.match(offline, /sha256-/);

  const child = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = '';
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server readiness timeout: ${logs}`)), 15000);
    child.stdout.on('data', data => {
      logs += data;
      const match = logs.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
    child.stderr.on('data', data => { logs += data; });
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`server exited ${code}: ${logs}`)); });
  });
  try {
    const base = await ready;
    for (const [name, type] of Object.entries(served)) {
      const response = await fetch(`${base}/${name}`);
      assert.equal(response.status, 200, name);
      assert.equal(response.headers.get('content-type'), type);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), first[name]);
    }
    const response = await fetch(base);
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), first['index.html']);
    for (const path of ['/.env', '/obsolete.js', '/src/app.js', '/package.json', '/yqspay-qr-print-offline.html']) {
      assert.equal((await fetch(base + path)).status, 404, path);
    }
  } finally {
    if (child.exitCode === null && child.signalCode === null) { const closed = once(child, 'exit'); child.kill(); await closed; }
  }
});
