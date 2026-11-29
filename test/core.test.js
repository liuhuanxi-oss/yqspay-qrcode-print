import test from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { papers, themes, PRINT_DPI, layouts, codeLabels, textFields, geometry, validateConfig, validatePayload, pngWithDpi } from '../src/core.js';
const valid = () => ({ paper: 'card', theme: 'green', store: '好邻里便利店', subtitle: '感谢光临', footer: '谢谢', count: 1, branding: true });
test('all paper dimensions match 300 DPI pixel geometry and physical PDF sizes', () => {
  for (const key of Object.keys(papers)) {
    for (const count of [1, 2]) {
      const r = geometry(key, count); assert.equal(r.codes.length, count);
      assert.ok(Math.abs(r.width / 300 * 25.4 - r.widthMm) < .05);
      assert.ok(Math.abs(r.pdfWidth / 72 * 25.4 - r.widthMm) < .00001);
      for (const code of r.codes) { assert.ok(code.x >= 0 && code.y >= 0 && code.x + code.size <= r.width && code.y + code.size < r.height * .82); }
    }
  }
  assert.deepEqual([geometry('a4', 1).width, geometry('a4', 1).height], [2480, 3508]);
});
test('ASCII QR content is returned without trimming or URL rewriting', () => {
  const payload = ' https://example.invalid/scan?a=001&b=A%2BB ';
  assert.equal(validatePayload(payload), payload);
  for (const bad of ['', null, '中文码', 'x\n', 'a'.repeat(2001)]) assert.throws(() => validatePayload(bad));
});
test('invalid print options and oversized or multiline text fail explicitly', () => {
  for (const [key, value] of [['paper', '__proto__'], ['theme', 'unknown'], ['count', 3], ['store', ''], ['store', '店'.repeat(25)], ['subtitle', '请\n付款'], ['footer', 'a'.repeat(41)]]) { const c = valid(); c[key] = value; assert.throws(() => validateConfig(c)); }
  assert.equal(validateConfig(valid()).store, '好邻里便利店');
});
test('PNG metadata declares 300 DPI, preserves pixels, and does not accumulate density chunks', async () => {
  const raw = await QRCode.toBuffer('https://example.invalid/payment?order=001', { width: 400 });
  const stamped = pngWithDpi(new Uint8Array(raw));
  const parsed = PNG.sync.read(Buffer.from(stamped)); assert.equal(parsed.width, 400);
  assert.equal(jsQR(new Uint8ClampedArray(parsed.data), parsed.width, parsed.height).data, 'https://example.invalid/payment?order=001');
  const twice = pngWithDpi(stamped); assert.deepEqual(twice, stamped);
  let offset = 8, count = 0;
  while (offset + 12 <= twice.length) { const view = new DataView(twice.buffer, twice.byteOffset + offset); const n = view.getUint32(0); if (String.fromCharCode(...twice.subarray(offset + 4, offset + 8)) === 'pHYs') { assert.equal(view.getUint32(8), 11811); assert.equal(view.getUint32(12), 11811); assert.equal(twice[offset + 16], 1); count++; } offset += n + 12; }
  assert.equal(count, 1); assert.throws(() => pngWithDpi(new Uint8Array([1, 2])));
});

test('canonical print specification preserves public choices, strict count types and immutable text rules', () => {
  assert.equal(PRINT_DPI, 300);
  assert.deepEqual(Object.keys(papers), ['card', 'a5', 'a4']);
  assert.deepEqual(layouts, { 1: '单码台卡', 2: '双码台卡' });
  assert.deepEqual(codeLabels, ['微信收款', '支付宝收款', '扫码付款']);
  assert.deepEqual(Object.fromEntries(Object.entries(textFields).map(([key, spec]) => [key, spec.max])), { store: 24, subtitle: 36, footer: 40 });
  assert.throws(() => { textFields.store.max = 200; }, TypeError);
  assert.throws(() => { codeLabels.push('unreviewed'); }, TypeError);
  assert.throws(() => geometry('card', '1'));
  assert.throws(() => validateConfig({ ...valid(), count: '1' }));
});

test('text validation keeps original error precedence when several fields are invalid', () => {
  assert.throws(() => validateConfig({ ...valid(), store: '', subtitle: 'x'.repeat(37) }), /提示语最多 36/);
});

test('paper and theme records cannot mutate the shared print specification', () => {
  const before = geometry('card', 1);
  for (const spec of [...Object.values(papers), ...Object.values(themes)]) assert.equal(Object.isFrozen(spec), true);
  assert.throws(() => { papers.card.widthMm = 200; }, TypeError);
  assert.throws(() => { themes.green.accent = '#000000'; }, TypeError);
  assert.deepEqual(geometry('card', 1), before);
  const local = geometry('card', 1); local.widthMm = 200;
  assert.deepEqual(geometry('card', 1), before, 'derived geometry belongs to its caller');
});
