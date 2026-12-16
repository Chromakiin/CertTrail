# 第三方组件与许可

证迹项目代码的 [MIT 许可](LICENSE) 不替代第三方组件各自的许可。离线资源保存在 [assets/offline](assets/offline)。

| 组件与用途 | 许可及随附声明 |
| --- | --- |
| [Tesseract.js](https://github.com/naptha/tesseract.js) · OCR 主程序与 Worker | [Apache-2.0](assets/offline/tesseract.js-LICENSE.txt) |
| [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) · WebAssembly 识别核心 | [Apache-2.0](assets/offline/tesseract.js-core-LICENSE.txt) |
| [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) · 简体中文 chi_sim.traineddata | [Apache-2.0](assets/offline/tessdata-LICENSE.txt) |
| [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) · 英文 eng.traineddata | [Apache-2.0](assets/offline/tessdata-LICENSE.txt) |
| [PDF.js](https://github.com/mozilla/pdf.js) · PDF 渲染与 Worker | [Apache-2.0](assets/offline/pdfjs-dist-LICENSE.txt) |
| Adobe Systems Incorporated · PDF 字符映射 | [Adobe CMap 声明](assets/offline/cmaps/LICENSE) |
| [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) · Windows 宿主 | [Microsoft.Web.WebView2 SDK 许可](https://www.nuget.org/packages/Microsoft.Web.WebView2/License) · 构建时引入 SDK 组件，运行时使用系统 WebView2 |

## 打包脚本附带的声明

Tesseract.js 的压缩包还包含 buffer、regenerator-runtime、zlib.js（MIT）和 ieee754（BSD-3-Clause）。原始署名见[主脚本声明](assets/offline/tesseract.min.js.LICENSE.txt)和 [Worker 声明](assets/offline/worker.min.js.LICENSE.txt)。

更新依赖时请一并检查上游许可和随包声明，保留原始版权信息。
