import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { outputs, site } from './site-config.mjs';
const root = new URL('../dist/', import.meta.url), port = Number(process.env.PORT || site.defaultPort);
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const name = path === '/' ? 'index.html' : path.slice(1);
    // Preserve the existing local-server contract: the offline edition is opened as a file.
    if (!Object.hasOwn(outputs, name) || name === site.offlineFile) { res.writeHead(404); res.end('Not found'); return; }
    const body = await readFile(new URL(name, root));
    res.writeHead(200, { 'Content-Type': outputs[name], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); res.end(body);
  } catch { res.writeHead(500); res.end('Unable to read application file'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`${site.title} http://127.0.0.1:${server.address().port}`));
