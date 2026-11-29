import { PDFDocument } from 'pdf-lib';
import { pngWithDpi } from './core.js';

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
