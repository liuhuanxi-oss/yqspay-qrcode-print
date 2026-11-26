import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { PDFDocument } from 'pdf-lib';
import { validateConfig, validatePayload, geometry, themes, pngWithDpi } from './core.js';
export function decode(canvas) {
  const pixels = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' });
}
function findCodes(canvas) {
  const w = canvas.width, h = canvas.height, found = [];
  const inspect = (source, dx = 0, dy = 0) => {
    const code = decode(source); if (!code) return;
    const points = Object.values(code.location).filter(p => p && typeof p.x === 'number');
    const x = Math.min(...points.map(p => p.x)) + dx, y = Math.min(...points.map(p => p.y)) + dy;
    const right = Math.max(...points.map(p => p.x)) + dx, bottom = Math.max(...points.map(p => p.y)) + dy;
    const cx = (x + right) / 2, cy = (y + bottom) / 2, span = Math.max(right - x, bottom - y);
    if (!found.some(p => Math.hypot(p.cx - cx, p.cy - cy) < Math.max(p.span, span) * .45)) found.push({ data: code.data, x, y, right, bottom, cx, cy, span });
  };
  inspect(canvas);
  if (found.length) {
    const mask = document.createElement('canvas'); mask.width = w; mask.height = h; const ctx = mask.getContext('2d'); ctx.drawImage(canvas, 0, 0);
    const first = found[0]; ctx.fillStyle = '#fff'; ctx.fillRect(first.x - 8, first.y - 8, first.right - first.x + 16, first.bottom - first.y + 16); inspect(mask);
  }
  // Multiple finder patterns can prevent a whole-image decode. Scan overlapping
  // halves too, and deduplicate detections by their source-image position.
  if (found.length < 2) {
    const regions = [[0, 0, Math.ceil(w * .55), h], [Math.floor(w * .45), 0, Math.ceil(w * .55), h], [0, 0, w, Math.ceil(h * .55)], [0, Math.floor(h * .45), w, Math.ceil(h * .55)]];
    for (const [x, y, width, height] of regions) {
      const tile = document.createElement('canvas'); tile.width = Math.min(width, w - x); tile.height = Math.min(height, h - y);
      tile.getContext('2d').drawImage(canvas, x, y, tile.width, tile.height, 0, 0, tile.width, tile.height); inspect(tile, x, y);
      if (found.length >= 2) break;
    }
  }
  return found;
}
export async function recognizeFile(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('请上传 PNG、JPG 或 WebP 图片。');
  if (file.size > 10 * 1024 * 1024) throw new Error('图片不能超过 10 MB。');
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24000000) throw new Error('图片像素过大，请裁剪后重试（最多 2400 万像素）。');
    for (const limit of [1600, 900]) {
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const found = findCodes(canvas);
      if (!found.length) continue;
      if (found.length > 1) throw new Error('图片里识别到多个二维码。请裁剪成只保留一个码后再上传。');
      return validatePayload(found[0].data);
    }
    throw new Error('没有识别到二维码。请上传清晰原图，或裁剪掉无关区域后重试。');
  } finally { bitmap.close(); }
}
export async function qrCanvas(payload, size) {
  validatePayload(payload);
  // Preserve content byte-for-byte for supported ASCII QR payloads, including whitespace.
  let level = 'M', qr;
  try { qr = QRCode.create(payload, { errorCorrectionLevel: level }); }
  catch { level = 'L'; qr = QRCode.create(payload, { errorCorrectionLevel: level }); }
  const modules = qr.modules.size + 8;
  const width = Math.floor(size / modules) * modules;
  if (width < modules * 3) throw new Error('此二维码过于密集，请改用更大的打印尺寸或单码排版。');
  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, payload, { width, margin: 4, errorCorrectionLevel: level, color: { dark: '#000000', light: '#ffffffff' } });
  if (decode(canvas)?.data !== payload) throw new Error('二维码重绘校验未通过，未生成下载文件。');
  return canvas;
}
function fitted(ctx, text, x, y, width, maxSize, color, weight = '500') {
  let size = maxSize;
  const font = () => `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.font = font();
  while (ctx.measureText(text).width > width && size > 1) { size--; ctx.font = font(); }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}
export async function renderCard(input, codes, demo = false) {
  const config = validateConfig(input), layout = geometry(config.paper, config.count), theme = themes[config.theme];
  if (codes.length !== config.count || codes.some(c => !c?.payload || !['微信收款', '支付宝收款', '扫码付款'].includes(c.label))) throw new Error('请先上传所需的收款码。');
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
export async function pdfBytes(card) {
  const pdf = await PDFDocument.create(); pdf.setTitle('Payment QR Sign - YQSPay'); pdf.setCreator('YQSPay QR Print');
  const image = await pdf.embedPng(card.canvas.toDataURL('image/png'));
  const page = pdf.addPage([card.layout.pdfWidth, card.layout.pdfHeight]);
  page.drawImage(image, { x: 0, y: 0, width: card.layout.pdfWidth, height: card.layout.pdfHeight });
  return pdf.save();
}
export async function pngBytes(card) {
  const blob = await new Promise(resolve => card.canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('图片导出失败。');
  return pngWithDpi(new Uint8Array(await blob.arrayBuffer()));
}
