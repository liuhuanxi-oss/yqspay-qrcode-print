# 有钱收收款码台卡制作器 · YQSPay QR Print

**上传已有收款码，填上店名，下载就能打印。** 免费制作门店收款台卡和贴墙收款牌，支持单码 / 双码、高清 PNG 和实际尺寸 PDF。无需登录，图片不上传。

[在线制作](https://liuhuanxi-oss.github.io/yqspay-qrcode-print/) · [English](README.en.md) · [有钱收收款服务](https://www.yqspay.com/aggregate-payment?utm_source=github&utm_medium=free-tool&utm_campaign=yqspay-qrcode-print)

也可在 [Releases](https://github.com/liuhuanxi-oss/yqspay-qrcode-print/releases) 下载 `yqspay-qr-print-offline.html`，双击即可离线使用，不需要安装 Node.js 或启动服务。

![有钱收收款码台卡制作器演示界面](docs/preview.png)

## 适合谁

便利店、餐饮、摊位和小微商户：把支付应用保存的收款码做成带店名的清晰台卡，不用自己截图、拼图和调打印尺寸。

## 怎么用

1. 上传自己已有的收款二维码图片，支持 PNG、JPG、WebP 或清晰截图。
2. 填写店名、付款提示和底部文字；选择单码或双码排版。
3. 选择 10×15 厘米、A5 或 A4，选择清爽绿、有钱收红或黑白省墨。
4. 下载 PNG 或 PDF。PDF 打印时选择“实际大小 / 100%”。
5. 用对应支付应用试扫，确认收款方和金额流程后再摆台。

双码为两个独立二维码，不会生成聚合支付通道。本工具不会开通收款，不发起付款，不改写原码内容。

## 具体功能

- 自动从截图中识别二维码并清晰重绘，不把原截图里的广告、按钮一起打印。
- 保留四模块留白和黑白码体，不在二维码中心加 Logo 或遮挡。
- 每次重绘后，重新识别成品二维码，检查是否与识别到的原内容一致；校验不通过时禁止下载。
- PNG 按 300 DPI 生成像素并写入分辨率元数据；PDF 使用实际毫米尺寸，中文文字与二维码以高清图像嵌入，避免缺字体。
- 页面不上传图片，不访问二维码网址，不添加跟踪参数，不持久保存收款信息。
- 底部“有钱收免费制作”文字可以关闭，工具免费独立使用。
- 演示仅切换预览，不覆盖店名、排版或已上传的收款码；上传图片后自动返回真实制作。双码缺少任何一个真实码时不能导出。

## 边界与失败处理

每张最大 10 MB、2400 万像素。每张图片应只保留一个二维码；发现多个码会拒绝并提示裁剪。复杂多码图片也可能识别失败，请使用单码原图。当前支持最长 2000 字符的 ASCII 二维码内容；过密的码需改用大尺寸或单码排版。

识别成功不代表它一定是有效收款码：工具不能确认收款人身份、动态码有效期或平台风控状态。请使用支付应用保存的长期收款码，不要使用付款码、条形码或临时订单码。

演示样张使用 `example.invalid` 虚构地址，并标注“演示样张 · 不可收款”。请替换成自己的码，不能用样张收款。扫码内容一致性校验不能替代真实手机试扫；当前自动化验收不包含真实收款交易或实体打印机出纸验证。

## 本地运行

需要 Node.js 22+：

```sh
git clone https://github.com/liuhuanxi-oss/yqspay-qrcode-print.git
cd yqspay-qrcode-print
npm ci
npm run dev
```

打开 **http://127.0.0.1:4320**。安装依赖后，Windows 可以双击 `start-windows.cmd`；关闭服务窗口即停止，重启电脑后再次启动即可。

```sh
npm test
npm run build
npm run test:browser
```

浏览器验收默认使用本机 Edge，本地服务需已启动。可通过 `BROWSER_CHANNEL=chromium` 使用 Playwright Chromium，或设置 `TEST_URL` 验收已部署页面。验收图片为程序生成的虚构测试码，不读取真实商户资料。

构建产物在 `dist/`，包含打包代码和第三方许可文本，运行时不从 CDN 加载代码或字体。GitHub Actions 在测试、构建和浏览器验收后发布 Pages。

## 开源与品牌

由 **有钱收 / YQSPay** 提供，MIT 许可。二维码识别使用 Apache-2.0 的 jsQR；二维码重绘使用 MIT 的 qrcode；PDF 使用 MIT 的 pdf-lib。构建会汇总依赖许可证到 `THIRD-PARTY-LICENSES.txt`。

需要多渠道统一收款或对账，可了解[有钱收聚合收单](https://www.yqspay.com/aggregate-payment)。其他免费开源工具：[对账助手](https://github.com/liuhuanxi-oss/yqspay-reconcile)、[分账计算器](https://github.com/liuhuanxi-oss/yqspay-split-calculator)。

反馈识别问题时，请用虚构二维码复现，勿公开真实收款码、付款码、订单信息或个人资料。
