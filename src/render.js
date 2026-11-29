import { validateConfig, geometry, themes, codeLabels } from './core.js';
import { decode, qrCanvas } from './qr-image.js';
// Preserve the existing source-module export contract with identical functions.
export { decode, recognizeFile, qrCanvas } from './qr-image.js';
export { pdfBytes, pngBytes } from './document.js';

function fitted(ctx, text, x, y, width, maxSize, color, weight = '500') {
  let size = maxSize;
  const font = () => `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.font = font();
  while (ctx.measureText(text).width > width && size > 1) { size--; ctx.font = font(); }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}
export async function renderCard(input, codes, demo = false) {
  const config = validateConfig(input), layout = geometry(config.paper, config.count), theme = themes[config.theme];
  if (codes.length !== config.count || codes.some(c => !c?.payload || !codeLabels.includes(c.label))) throw new Error('请先上传所需的收款码。');
  const card = document.createElement('canvas'); card.width = layout.width; card.height = layout.height;
  const ctx = card.getContext('2d', { willReadFrequently: true }), w = card.width, h = card.height;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = theme.accent; ctx.fillRect(0, 0, w, h * .025);
  ctx.fillStyle = theme.light; ctx.fillRect(w * .04, h * .05, w * .92, h * .235);
  fitted(ctx, demo ? '演示样张 · 不可收款' : '欢迎光临', w / 2, h * .09, w * .84, w * .035, theme.accent, '600');
  fitted(ctx, config.store, w / 2, h * .165, w * .82, w * .087, '#202c2a', '700');
  fitted(ctx, config.subtitle, w / 2, h * .235, w * .80, w * .035, '#425852');
  const placed = [];
  for (let i = 0; i < codes.length; i++) {
    const box = layout.codes[i], source = await qrCanvas(codes[i].payload, box.size);
    const x = box.x + Math.floor((box.size - source.width) / 2), y = box.y + Math.floor((box.size - source.height) / 2);
    fitted(ctx, codes[i].label, box.x + box.size / 2, box.y - h * .025, box.size, w * .038, theme.accent, '600');
    ctx.imageSmoothingEnabled = false; ctx.drawImage(source, x, y);
    placed.push({ x, y, width: source.width, height: source.height, payload: codes[i].payload });
    // Read the QR back from the composed poster rather than trusting the source canvas alone.
    const verify = document.createElement('canvas'); verify.width = source.width; verify.height = source.height;
    verify.getContext('2d').drawImage(card, x, y, source.width, source.height, 0, 0, source.width, source.height);
    if (decode(verify)?.data !== codes[i].payload) throw new Error('成品二维码校验失败，下载已停止。');
  }
  const last = layout.codes[0];
  fitted(ctx, demo ? '仅供排版演示，请上传自己的收款码' : '请扫码付款 · 确认收款方后支付', w / 2, Math.max(last.y + last.size + h * .045, h * .77), w * .86, w * .034, '#263f36', '600');
  fitted(ctx, config.footer, w / 2, h * .875, w * .84, w * .030, '#52615c');
  if (config.branding) fitted(ctx, '有钱收免费制作 · www.yqspay.com', w / 2, h * .955, w * .84, w * .025, '#5a6b63');
  return { canvas: card, layout, placed, demo };
}
