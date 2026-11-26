# YQSPay QR Print / 有钱收收款码台卡制作器

Upload an existing payment QR image, add a store name, and download a printable sign. Free, MIT-licensed, local-first. No registration, image upload endpoint or CDN dependencies.

[Use online](https://liuhuanxi-oss.github.io/yqspay-qrcode-print/) · [中文](README.md) · [YQSPay](https://www.yqspay.com)

For zero-install offline use, download `yqspay-qr-print-offline.html` from [Releases](https://github.com/liuhuanxi-oss/yqspay-qrcode-print/releases) and open it directly in a browser.

- Single or two independent QR codes; automatic extraction from screenshots.
- Store name, instructions, footer, three themes and optional YQSPay attribution.
- 100×150 mm, A5 and A4 layouts; 300-DPI PNG with density metadata and exact-size PDF.
- Re-decodes composed QR regions to confirm the payload matches the recognized input.
- No QR URLs are visited, modified or augmented with tracking parameters.

Use a persistent merchant collection QR from your payment application. This tool cannot verify payee identity, payment eligibility or expiration. Test-scan the finished sign with the relevant payment app before use. It does not initiate payments or combine independent codes into a payment gateway.

Accepts PNG/JPEG/WebP files up to 10 MB and 24 megapixels, one QR per image. Supported payloads are ASCII, up to 2,000 characters. Dense codes may need a larger paper size. Demo QR codes use `example.invalid` and cannot collect payments. Actual payment transactions and physical printer output have not been tested.

```sh
git clone https://github.com/liuhuanxi-oss/yqspay-qrcode-print.git
cd yqspay-qrcode-print
npm ci
npm run dev
# http://127.0.0.1:4320
npm test
npm run build
```

Browser checks: start the server, then `npm run test:browser` (Edge by default). Set `BROWSER_CHANNEL=chromium` after installing Playwright Chromium, or `TEST_URL` for the deployed site. All test images are synthetic.

Image processing stays in page memory; refresh clears it. Downloaded files remain on the device. Static hosting may log page visits, but no image data is sent. Print PDFs at actual size / 100%.

MIT app; jsQR (Apache-2.0), qrcode (MIT), pdf-lib (MIT). Build output includes dependency licenses. [YQSPay reconciliation](https://github.com/liuhuanxi-oss/yqspay-reconcile) · [Split calculator](https://github.com/liuhuanxi-oss/yqspay-split-calculator)
