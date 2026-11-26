import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const root = new URL('../dist/', import.meta.url), port = Number(process.env.PORT || 4320);
const allowed = new Set(['/index.html', '/app.js', '/style.css', '/THIRD-PARTY-LICENSES.txt']);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', txt: 'text/plain' };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname, target = path === '/' ? '/index.html' : path;
    if (!allowed.has(target)) { res.writeHead(404); res.end('Not found'); return; }
    const body = await readFile(new URL('.' + target, root));
    res.writeHead(200, { 'Content-Type': types[target.split('.').pop()] + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); res.end(body);
  } catch { res.writeHead(500); res.end('Unable to read application file'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`有钱收收款码台卡制作器 http://127.0.0.1:${port}`));
