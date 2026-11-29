import { renderCard } from './render.js';
import { recognizeFile } from './qr-image.js';
import { pdfBytes, pngBytes } from './document.js';
import { papers, themes, geometry, PRINT_DPI, layouts, codeLabels, textFields } from './core.js';
const $ = id => document.getElementById(id);
function fillOptions(id, entries) {
  const select = $(id); select.replaceChildren();
  for (const [value, title] of entries) {
    const option = document.createElement('option'); option.value = value; option.textContent = title; select.append(option);
  }
}
fillOptions('count', Object.entries(layouts));
fillOptions('paper', Object.entries(papers).map(([key, spec]) => [key, key === 'card' ? `${spec.name}台卡` : `${spec.name}（${spec.widthMm} × ${spec.heightMm} 毫米）`]));
fillOptions('theme', Object.entries(themes).map(([key, spec]) => [key, spec.name]));
for (const [index, slot] of ['a', 'b'].entries()) {
  const selected = codeLabels[index];
  fillOptions('label-' + slot, [selected, ...codeLabels.filter(label => label !== selected)].map(label => [label, label]));
}
for (const [name, spec] of Object.entries(textFields)) { $(name).maxLength = spec.max; $(name).required = spec.required; }
for (const element of document.querySelectorAll('[data-print-dpi]')) element.textContent = PRINT_DPI;
$('dimensions').textContent = `${papers[$('paper').value].name} / ${PRINT_DPI} DPI`;

const state = { a: null, b: null, card: null, version: 0, exporting: false, mode: 'real', requests: { a: 0, b: 0 } };
function setMode(mode) {
  state.mode = mode;
  $('demo').textContent = mode === 'demo' ? '返回我的台卡' : '先看一张演示样张';
  $('demo').setAttribute('aria-pressed', String(mode === 'demo'));
}
function message(text, error = false) { $('message').textContent = text; $('message').className = error ? 'error' : ''; }
function config() { return { store: $('store').value, subtitle: $('subtitle').value, footer: $('footer').value, paper: $('paper').value, theme: $('theme').value, count: Number($('count').value), branding: $('branding').checked }; }
function clearPreview() {
  state.card = null; $('pdf').disabled = true; $('png').disabled = true; $('verified').textContent = ''; $('sheet').replaceChildren();
  const p = document.createElement('p'); p.className = 'placeholder'; p.textContent = '上传所需收款码后，台卡会显示在这里。'; $('sheet').append(p);
}
async function update() {
  const version = ++state.version; clearPreview(); const settings = config();
  $('second').hidden = settings.count === 1;
  const geo = geometry(settings.paper, settings.count); $('dimensions').textContent = `${papers[settings.paper].name} / ${geo.width} × ${geo.height} 像素 / ${PRINT_DPI} DPI`;
  const slots = settings.count === 1 ? ['a'] : ['a', 'b'];
  const demo = state.mode === 'demo';
  if (!demo && slots.some(slot => !state[slot])) { message('请上传所需的收款码。'); return; }
  message('正在生成台卡并核对二维码内容…');
  try {
    const codes = slots.map(slot => ({ payload: demo ? `https://example.invalid/yqspay-print-demo-${slot}` : state[slot].payload, label: $('label-' + slot).value }));
    const renderSettings = demo && !settings.store.trim() ? { ...settings, store: '示例门店' } : settings;
    const card = await renderCard(renderSettings, codes, demo);
    if (version !== state.version) return;
    state.card = card; $('sheet').replaceChildren(card.canvas); card.canvas.setAttribute('aria-label', settings.store + '收款台卡预览'); card.canvas.setAttribute('role', 'img');
    $('pdf').disabled = state.exporting; $('png').disabled = state.exporting;
    $('verified').textContent = demo ? '预览使用虚构演示码，未修改你的店名、排版和已上传图片。' : `已核对 ${codes.length} 个二维码：成品内容与上传图片识别内容一致。`;
    message(demo ? '这是演示样张，不可收款。上传自己的图片即可回到真实制作；已有内容会保留。' : '台卡已生成，可下载打印。请试扫核对收款方。');
  } catch (error) { if (version === state.version) message(error.message, true); }
}
for (const slot of ['a', 'b']) {
  $('file-' + slot).addEventListener('change', async event => {
    setMode('real');
    const file = event.target.files[0], request = ++state.requests[slot]; state[slot] = null; state.version++; clearPreview(); $('remove-' + slot).hidden = true;
    if (!file) { $('info-' + slot).textContent = '尚未上传'; await update(); return; }
    $('info-' + slot).textContent = '正在识别图片…';
    try {
      const payload = await recognizeFile(file); if (request !== state.requests[slot]) return;
      state[slot] = { payload }; $('info-' + slot).textContent = `${file.name} · 已识别一个二维码`; $('remove-' + slot).hidden = false; await update();
    } catch (error) {
      if (request === state.requests[slot]) {
        $('info-' + slot).textContent = `未识别成功，请重新上传：${error.message}`;
        // A real upload cannot replace a demo or an unrelated single-code preview's status.
        if (state.mode === 'real' && (slot === 'a' || config().count === 2)) message(error.message, true);
      }
    }
  });
  $('remove-' + slot).addEventListener('click', () => { setMode('real'); state.requests[slot]++; state[slot] = null; $('file-' + slot).value = ''; $('info-' + slot).textContent = '尚未上传'; $('remove-' + slot).hidden = true; update(); });
}
let inputTimer;
for (const id of ['store', 'subtitle', 'footer']) $(id).addEventListener('input', () => { state.version++; clearPreview(); clearTimeout(inputTimer); inputTimer = setTimeout(update, 220); });
for (const id of ['count', 'paper', 'theme', 'branding', 'label-a', 'label-b']) $(id).addEventListener('change', update);
$('demo').addEventListener('click', async () => {
  clearTimeout(inputTimer); setMode(state.mode === 'demo' ? 'real' : 'demo');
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
  } catch (error) {
    if (version === state.version && state.card === card) message(`导出失败：${error.message}`, true);
  }
  finally { state.exporting = false; $('pdf').disabled = !state.card; $('png').disabled = !state.card; }
}
$('pdf').addEventListener('click', () => exportCard('pdf')); $('png').addEventListener('click', () => exportCard('png'));
// Retain the previous named entry export without duplicating its implementation.
export { qrCanvas } from './qr-image.js';
