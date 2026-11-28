import test from 'node:test';
import assert from 'node:assert/strict';
import * as legacy from '../src/render.js';
import * as image from '../src/qr-image.js';
import * as document from '../src/document.js';

test('existing render module exports retain exact function identity after responsibility migration', () => {
  assert.deepEqual(Object.keys(legacy).sort(), ['decode', 'recognizeFile', 'qrCanvas', 'renderCard', 'pdfBytes', 'pngBytes'].sort());
  for (const name of ['decode', 'recognizeFile', 'qrCanvas']) assert.equal(legacy[name], image[name]);
  for (const name of ['pdfBytes', 'pngBytes']) assert.equal(legacy[name], document[name]);
});
