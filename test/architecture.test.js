import test from 'node:test';
import assert from 'node:assert/strict';
import { auditModules, auditProject } from '../scripts/check-architecture.mjs';

test('actual print runtime obeys ownership and dependency boundaries', async () => { assert.deepEqual(await auditProject(), []); });
test('domain cannot acquire platform I/O, packages or renderer imports', () => {
  for (const source of ["import {readFile} from 'node:fs'", "import QRCode from 'qrcode'", 'document.createElement()', "fetch('/api')", 'self.fetch()', "import('./render.js')"]) {
    assert.ok(auditModules({ 'src/core.js': source, 'src/render.js': '' }).length > 0, source);
  }
});
test('third party libraries stay with their image/document owners', () => {
  assert.deepEqual(auditModules({ 'src/qr-image.js': "import QRCode from 'qrcode'; import jsQR from 'jsqr'", 'src/document.js': "import {PDFDocument} from 'pdf-lib'" }), []);
  assert.ok(auditModules({ 'src/app.js': "import {PDFDocument} from 'pdf-lib'" }).length > 0);
  assert.match(auditModules({ 'src/qr-image.js': "import './document.js'", 'src/document.js': '' }).join(' '), /image cannot depend on document/);
});
test('new files, unresolved imports, re-exports and computed imports require explicit ownership', () => {
  assert.match(auditModules({ 'src/new.js': '' }).join(' '), /no declared owner/);
  for (const source of ["export * from 'node:fs'", 'import(name)', "import './missing.js'"]) assert.ok(auditModules({ 'src/core.js': source }).length > 0);
});
test('cycle detection is independent of valid per-edge layer permissions', () => {
  assert.match(auditModules({ 'src/a.js': "import './b.js'", 'src/b.js': "export * from './a.js'" }, { 'src/a.js': 'domain', 'src/b.js': 'domain' }).join(' '), /dependency cycle/);
});
test('data properties and strings do not count as platform API references', () => {
  assert.deepEqual(auditModules({ 'src/core.js': "const x = {document: 'window'}; x.process; export const title = x.document;" }), []);
});

test('poster compatibility re-exports do not authorize document I/O inside layout logic', () => {
  assert.deepEqual(auditModules({ 'src/render.js': "export {pdfBytes} from './document.js'", 'src/document.js': 'export const pdfBytes = () => {}' }), []);
  assert.match(auditModules({ 'src/render.js': "import {pdfBytes} from './document.js'", 'src/document.js': 'export const pdfBytes = () => {}' }).join(' '), /cannot perform document I\/O/);
});

test('domain cannot own browser image, file or canvas APIs', () => {
  for (const source of ['createImageBitmap(file)', 'new Image()', 'new ImageBitmap()', 'new FileReader()', 'new OffscreenCanvas(1, 1)', 'HTMLCanvasElement.prototype', 'new File([], "x")', 'new Blob([])']) {
    assert.match(auditModules({ 'src/core.js': source }).join(' '), /domain cannot reference platform identifier/, source);
  }
});
