import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';

const image = await QRCode.toBuffer('https://example.invalid/controlled-upload', { width: 400, margin: 4 });
const file = name => ({ name, mimeType: 'image/png', buffer: image });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
const base = process.env.TEST_URL || 'http://127.0.0.1:4320';
const errors = [];
async function open() {
  const page = await browser.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const reads = new Map(), originalBitmap = globalThis.createImageBitmap;
    globalThis.createImageBitmap = (file, ...args) => file.name?.startsWith('slow-')
      ? new Promise((resolve, reject) => reads.set(file.name, { resolve: async () => resolve(await originalBitmap(file, ...args)), reject }))
      : originalBitmap(file, ...args);
    const originalBlob = HTMLCanvasElement.prototype.toBlob;
    let pending = null;
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      pending = { canvas: this, callback, args };
    };
    globalThis.probe = {
      reads,
      get pending() { return pending; },
      finishRead(name, fail = false) {
        const read = reads.get(name); reads.delete(name);
        if (fail) read.reject(new Error('obsolete image failure')); else return read.resolve();
      },
      finishExport(fail = false) {
        const exportJob = pending; pending = null;
        if (fail) exportJob.callback(null);
        else originalBlob.call(exportJob.canvas, exportJob.callback, ...exportJob.args);
      }
    };
  });
  await page.goto(base);
  return page;
}
const flush = page => page.evaluate(() => new Promise(requestAnimationFrame));
try {
  for (const fail of [false, true]) {
    const page = await open();
    await page.locator('#store').fill('状态回归门店');
    await page.locator('#file-a').setInputFiles(file('slow-old.png'));
    await page.waitForFunction(() => probe.reads.has('slow-old.png'));
    await page.locator('#file-a').setInputFiles(file('new.png'));
    await page.getByRole('status').filter({ hasText: '台卡已生成' }).waitFor();
    await page.evaluate(fail => probe.finishRead('slow-old.png', fail), fail); await flush(page);
    assert.match(await page.locator('#info-a').textContent(), /new.png/);
    assert.match(await page.locator('#message').textContent(), /台卡已生成/);
    assert.equal(await page.locator('#png').isDisabled(), false);
    await page.close();
  }
  for (const fail of [false, true]) {
    const page = await open();
    await page.locator('#store').fill('状态回归门店');
    await page.locator('#file-a').setInputFiles(file('slow-removed.png'));
    await page.waitForFunction(() => probe.reads.has('slow-removed.png'));
    await page.locator('#file-a').setInputFiles(file('new-before-remove.png'));
    await page.getByRole('status').filter({ hasText: '台卡已生成' }).waitFor();
    await page.locator('#remove-a').click();
    await page.evaluate(fail => probe.finishRead('slow-removed.png', fail), fail); await flush(page);
    assert.equal(await page.locator('#info-a').textContent(), '尚未上传');
    assert.equal(await page.locator('#png').isDisabled(), true);
    assert.match(await page.locator('#message').textContent(), /请上传所需的收款码/);
    await page.close();
  }
  for (const fail of [false, true]) {
    const page = await open();
    const downloads = []; page.on('download', download => downloads.push(download.suggestedFilename()));
    await page.locator('#demo').click(); await page.getByRole('status').filter({ hasText: '这是演示样张' }).waitFor();
    await page.locator('#png').click(); await page.waitForFunction(() => probe.pending !== null);
    await page.locator('#theme').selectOption('red');
    await page.waitForFunction(() => document.querySelector('#sheet canvas') && document.querySelector('#sheet canvas') !== probe.pending.canvas);
    const currentMessage = await page.locator('#message').textContent();
    await page.evaluate(fail => probe.finishExport(fail), fail);
    await page.waitForFunction(() => !document.getElementById('png').disabled);
    assert.deepEqual(downloads, [], 'stale exports must never download');
    if (fail) assert.equal(await page.locator('#message').textContent(), currentMessage, 'obsolete export failures must not overwrite a newer preview');
    else assert.match(await page.locator('#message').textContent(), /设置已变更/);
    await page.close();
  }
  {
    const page = await open();
    await page.locator('#demo').click(); await page.getByRole('status').filter({ hasText: '这是演示样张' }).waitFor();
    await page.locator('#png').click(); await page.waitForFunction(() => probe.pending !== null);
    await page.evaluate(() => probe.finishExport(true));
    await page.getByRole('status').filter({ hasText: '导出失败' }).waitFor();
    assert.equal(await page.locator('#png').isDisabled(), false);
    await page.close();
  }
  {
    const page = await open();
    await page.locator('#file-a').setInputFiles(file('slow-demo.png'));
    await page.waitForFunction(() => probe.reads.has('slow-demo.png'));
    await page.locator('#demo').click(); await page.getByRole('status').filter({ hasText: '这是演示样张' }).waitFor();
    const message = await page.locator('#message').textContent();
    await page.evaluate(() => probe.finishRead('slow-demo.png', true)); await flush(page);
    assert.equal(await page.locator('#message').textContent(), message, 'a pending real upload does not own the demo preview status');
    assert.equal(await page.locator('#png').isDisabled(), false);
    assert.match(await page.locator('#info-a').textContent(), /obsolete image failure/);
    await page.close();
  }
  {
    const page = await open();
    await page.locator('#store').fill('状态回归门店');
    await page.locator('#file-a').setInputFiles(file('real.png'));
    await page.getByRole('status').filter({ hasText: '台卡已生成' }).waitFor();
    await page.locator('#count').selectOption('2');
    await page.locator('#file-b').setInputFiles(file('slow-hidden.png'));
    await page.waitForFunction(() => probe.reads.has('slow-hidden.png'));
    await page.locator('#count').selectOption('1');
    await page.getByRole('status').filter({ hasText: '台卡已生成' }).waitFor();
    const message = await page.locator('#message').textContent();
    await page.evaluate(() => probe.finishRead('slow-hidden.png', true)); await flush(page);
    assert.equal(await page.locator('#message').textContent(), message, 'a hidden optional slot does not own the active real preview status');
    assert.equal(await page.locator('#png').isDisabled(), false);
    assert.match(await page.locator('#info-b').textContent(), /obsolete image failure/);
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('State checks passed: demo/hidden-slot upload failures preserve the active preview status; newest upload wins; removed uploads cannot restore a preview; obsolete export success/failure never downloads; old export failures preserve the new preview; active export failures permit retry.');
} finally { await browser.close(); }
