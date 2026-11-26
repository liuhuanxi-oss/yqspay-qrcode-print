import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import assert from 'node:assert/strict';
import { geometry } from '../src/core.js';
const png = PNG.sync.read(await readFile(new URL('../artifacts/pdf-render.png', import.meta.url)));
const payloads = JSON.parse(await readFile(new URL('../artifacts/expected-qr.json', import.meta.url), 'utf8'));
const layout = geometry('a4', 2), sx = png.width / layout.width, sy = png.height / layout.height;
for (const [i, box] of layout.codes.entries()) {
  const x = Math.round(box.x * sx), y = Math.round(box.y * sy), width = Math.round(box.size * sx), height = Math.round(box.size * sy);
  const crop = new PNG({ width, height }); PNG.bitblt(png, crop, x, y, width, height, 0, 0);
  assert.equal(jsQR(new Uint8ClampedArray(crop.data), width, height)?.data, payloads[i]);
}
console.log('Both QR codes decoded from the exported PDF raster match the original uploaded contents.');
