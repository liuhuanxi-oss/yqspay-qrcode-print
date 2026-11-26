import { renderCard, recognizeFile, qrCanvas, pdfBytes, pngBytes } from './render.js';
import { papers, geometry } from './core.js';
const $ = id => document.getElementById(id);
const state = { a: null, b: null, card: null, version: 0, exporting: false, demo: false, requests: { a: 0, b: 0 } };
function message(text, error = false) { $('message').textContent = text; $('message').className = error ? 'error' : ''; }
function config() { return { store: $('store').value, subtitle: $('subtitle').value, footer: $('footer').value, paper: $('paper').value, theme: $('theme').value, count: Number($('count').value), branding: $('branding').checked }; }
function clearPreview() {
  state.card = null; $('pdf').disabled = true; $('png').disabled = true; $('verified').textContent = ''; $('sheet').replaceChildren();
  const p = document.createElement('p'); p.className = 'placeholder'; p.textContent = '上传所需收款码后，台卡会显示在这里。'; $('sheet').append(p);
}
async function update() {
  const version = ++state.version; clearPreview(); const settings = config();
  $('second').hidden = settings.count === 1;
  const geo = geometry(settings.paper, settings.count); $('dimensions').textContent = `${papers[settings.paper].name} / ${geo.width} × ${geo.height} 像素 / 300 DPI`;
  const slots = settings.count === 1 ? ['a'] : ['a', 'b'];
  if (slots.some(slot => !state[slot])) { message('请上传所需的收款码。'); return; }
  message('正在生成台卡并核对二维码内容…');
  try {
    const codes = slots.map(slot => ({ payload: state[slot].payload, label: $('label-' + slot).value }));
    const demo = slots.some(slot => state[slot].demo);
    const card = await renderCard(settings, codes, demo);
    if (version !== state.version) return;
    state.card = card; state.demo = demo; $('sheet').replaceChildren(card.canvas); card.canvas.setAttribute('aria-label', settings.store + '收款台卡预览'); card.canvas.setAttribute('role', 'img');
    $('pdf').disabled = state.exporting; $('png').disabled = state.exporting;
    $('verified').textContent = `已核对 ${codes.length} 个二维码：成品内容与上传图片识别内容一致。`;
    message(demo ? '这是演示样张，不可收款。上传自己的图片即可制作真实台卡。' : '台卡已生成，可下载打印。请试扫核对收款方。');
  } catch (error) { if (version === state.version) message(error.message, true); }
}
for (const slot of ['a', 'b']) {
  $('file-' + slot).addEventListener('change', async event => {
    const file = event.target.files[0], request = ++state.requests[slot]; state[slot] = null; state.version++; clearPreview(); $('remove-' + slot).hidden = true;
    if (!file) { $('info-' + slot).textContent = '尚未上传'; await update(); return; }
    $('info-' + slot).textContent = '正在识别图片…';
    try {
      const payload = await recognizeFile(file); if (request !== state.requests[slot]) return;
      state[slot] = { payload, demo: false }; $('info-' + slot).textContent = `${file.name} · 已识别一个二维码`; $('remove-' + slot).hidden = false; await update();
    } catch (error) { if (request === state.requests[slot]) { $('info-' + slot).textContent = '未识别成功，请重新上传'; message(error.message, true); } }
  });
  $('remove-' + slot).addEventListener('click', () => { state.requests[slot]++; state[slot] = null; $('file-' + slot).value = ''; $('info-' + slot).textContent = '尚未上传'; $('remove-' + slot).hidden = true; update(); });
}
let inputTimer;
for (const id of ['store', 'subtitle', 'footer']) $(id).addEventListener('input', () => { state.version++; clearPreview(); clearTimeout(inputTimer); inputTimer = setTimeout(update, 220); });
for (const id of ['count', 'paper', 'theme', 'branding', 'label-a', 'label-b']) $(id).addEventListener('change', update);
$('demo').addEventListener('click', async () => {
  clearTimeout(inputTimer); state.requests.a++; state.requests.b++;
  $('count').value = '2'; $('store').value = '好邻里便利店'; $('label-a').value = '微信收款'; $('label-b').value = '支付宝收款';
  for (const slot of ['a', 'b']) { state[slot] = { payload: `https://example.invalid/yqspay-print-demo-${slot}`, demo: true }; $('file-' + slot).value = ''; $('info-' + slot).textContent = '虚构演示码 · 不可收款'; $('remove-' + slot).hidden = false; }
  await update(); if (innerWidth <= 760) document.querySelector('.preview').scrollIntoView({ block: 'start' });
});
function save(bytes, mime, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime })), a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function exportCard(format) {
  const card = state.card, version = state.version; if (!card || state.exporting) return;
  state.exporting = true; $('pdf').disabled = true; $('png').disabled = true;
  try {
    const bytes = format === 'pdf' ? await pdfBytes(card) : await pngBytes(card);
    if (version !== state.version || state.card !== card) { message('设置已变更，请等待新预览生成后重新下载。'); return; }
    save(bytes, format === 'pdf' ? 'application/pdf' : 'image/png', `yqspay-${card.demo ? 'demo-' : ''}payment-sign-${card.layout.widthMm}x${card.layout.heightMm}.${format}`);
    message(card.demo ? '演示样张已下载，不可用于收款。' : '文件已下载，打印前请试扫确认收款方。');
  } catch (error) { message(`导出失败：${error.message}`, true); }
  finally { state.exporting = false; $('pdf').disabled = !state.card; $('png').disabled = !state.card; }
}
$('pdf').addEventListener('click', () => exportCard('pdf')); $('png').addEventListener('click', () => exportCard('png'));
// Only exposed in source imports used by tests; user payloads are never logged or persisted.
export { qrCanvas };
