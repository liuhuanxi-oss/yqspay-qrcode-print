export const PRINT_DPI = 300;
export const layouts = Object.freeze({ 1: '单码台卡', 2: '双码台卡' });
export const codeLabels = Object.freeze(['微信收款', '支付宝收款', '扫码付款']);
export const textFields = Object.freeze(Object.fromEntries([
  ['store', '店名', 24, true], ['subtitle', '提示语', 36, false], ['footer', '底部文字', 40, false]
].map(([name, title, max, required]) => [name, Object.freeze({ title, max, required })])));
export const papers = Object.freeze({
  card: Object.freeze({ name: '10 × 15 厘米', widthMm: 100, heightMm: 150 }),
  a5: Object.freeze({ name: 'A5', widthMm: 148, heightMm: 210 }),
  a4: Object.freeze({ name: 'A4', widthMm: 210, heightMm: 297 })
});
export const themes = Object.freeze({
  green: Object.freeze({ name: '清爽绿', accent: '#087b55', light: '#edf7f2' }),
  red: Object.freeze({ name: '有钱收红', accent: '#b9392e', light: '#fdf2ef' }),
  ink: Object.freeze({ name: '黑白省墨', accent: '#202020', light: '#f4f4f4' })
});
export function validatePayload(text) {
  if (typeof text !== 'string' || !text.length || text.length > 2000 || !/^[\x20-\x7e]+$/.test(text)) throw new Error('暂不支持这类二维码内容。请上传支付应用保存的普通收款码图片（ASCII 内容，最多 2000 字符）。');
  return text; // Never trim, append tracking, follow or rewrite the original payload.
}
export function validateConfig(input) {
  if (!input || !papers[input.paper] || !Object.hasOwn(papers, input.paper) || !Object.hasOwn(themes, input.theme)) throw new Error('请选择有效的尺寸与配色。');
  for (const [key, { max, title }] of Object.entries(textFields)) {
    if (typeof input[key] !== 'string' || [...input[key]].length > max || /[\r\n\u0000-\u001f]/.test(input[key])) throw new Error(`${title}最多 ${max} 个字符，请不要换行。`);
  }
  for (const [key, { title, required }] of Object.entries(textFields)) {
    if (required && !input[key].trim()) throw new Error(`请填写${title}。`);
  }
  if (!Number.isInteger(input.count) || !Object.hasOwn(layouts, input.count)) throw new Error('请选择单码或双码。');
  return { ...input, store: input.store.trim(), branding: Boolean(input.branding) };
}
export function geometry(paper, count) {
  if (!Object.hasOwn(papers, paper) || !Number.isInteger(count) || !Object.hasOwn(layouts, count)) throw new Error('排版参数无效。');
  const spec = papers[paper], width = Math.round(spec.widthMm / 25.4 * PRINT_DPI), height = Math.round(spec.heightMm / 25.4 * PRINT_DPI);
  const size = Math.floor(width * (count === 1 ? .64 : .4));
  const y = Math.round(height * .35);
  const codes = count === 1 ? [{ x: Math.round((width - size) / 2), y, size }] : [{ x: Math.round(width * .06), y, size }, { x: Math.round(width * .54), y, size }];
  return { ...spec, width, height, pdfWidth: spec.widthMm / 25.4 * 72, pdfHeight: spec.heightMm / 25.4 * 72, codes };
}
export function pngWithDpi(bytes, dpi = PRINT_DPI) {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > 1200) throw new Error('无效的 PNG 分辨率。');
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!(bytes instanceof Uint8Array) || signature.some((v, i) => bytes[i] !== v)) throw new Error('无效的 PNG 文件。');
  const crc32 = data => { let crc = 0xffffffff; for (const byte of data) { crc ^= byte; for (let i = 0; i < 8; i++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1; } return (crc ^ 0xffffffff) >>> 0; };
  const phys = new Uint8Array(21), view = new DataView(phys.buffer);
  view.setUint32(0, 9); phys.set([112, 72, 89, 115], 4); const ppm = Math.round(dpi / .0254);
  view.setUint32(8, ppm); view.setUint32(12, ppm); phys[16] = 1; view.setUint32(17, crc32(phys.subarray(4, 17)));
  const chunks = [bytes.slice(0, 8)]; let offset = 8, added = false, ended = false;
  while (offset + 12 <= bytes.length) {
    const length = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
    if (offset + length + 12 > bytes.length) throw new Error('PNG 数据不完整。');
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (type !== 'pHYs') chunks.push(bytes.slice(offset, offset + length + 12));
    if (type === 'IHDR' && !added) { chunks.push(phys); added = true; }
    offset += length + 12;
    if (type === 'IEND') { ended = true; break; }
  }
  if (!added || !ended) throw new Error('PNG 缺少必要数据块。');
  const output = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0)); let pos = 0;
  for (const chunk of chunks) { output.set(chunk, pos); pos += chunk.length; } return output;
}
