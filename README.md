<div align="center">
<img src="assets/icons/icon-192.png" width="80" alt="证迹">

# 证迹 · CertTrail

**证考完了，故事才刚开始。**

记得换证，攒够学时，想好下一张。一个住在你设备里的证件夹。

[📱 下载 Android APK](https://github.com/Chromakiin/CertTrail/releases/download/v1.10.0/CertTrail-1.10.0.apk)　·　[🖥 下载 Windows EXE](https://github.com/Chromakiin/CertTrail/releases/download/v1.10.0/CertTrail-1.10.0.exe)　·　[发布说明与校验值](https://github.com/Chromakiin/CertTrail/releases/latest)

**15 个领域　·　271 个目录条目　·　无需注册　·　支持离线**

</div>

## 从「我考过什么」到「接下来考什么」

拿下初级会计，先把成绩和证书放好。以后打开证迹，既能看看继续教育还差多少，也能从推荐里点开中级会计。计划会带上已有证件和参考考试月份，你只需把日期改成自己的安排。

<p align="center">
<img src="docs/home.png" width="31%" alt="仪表盘汇总证件有效状态">
<img src="docs/36-exams.png" width="31%" alt="根据已有证件推荐下一步">
<img src="docs/37-plan.png" width="31%" alt="预填中级会计考试计划">
</p>

<p align="center"><sub>手机尺寸浏览器预览 · 使用虚构档案，日期仅供演示</sub></p>

| 你关心的事 | 证迹能帮上的忙 |
| --- | --- |
| 🗓 哪张证快到期了？ | 仪表盘看状态，维护计划跟进续期、签注与学时。重要日期可导出到日历。 |
| 🎓 学历证书要再填一遍吗？ | 从学习经历带入学校、专业与毕业日期，核对后再保存。 |
| 📚 考过了，还没拿证呢？ | 成绩放在已完成考试里，证件单独登记。 |
| 📎 照片和扫描件放哪？ | 随证保存图片与 PDF，离线识别辅助录入。请逐项核对识别结果。 |
| 🧳 家人也想用？ | 新建档案再切换，分别管理。档案之间没有密码隔离。 |

## 第一次打开

1. **选一个版本。** Android 8.0 及以上，请保持系统 WebView 更新。Windows x64 需要 WebView2 Runtime。下载安装包请看 [Releases](https://github.com/Chromakiin/CertTrail/releases)。
2. **从最怕忘的那张开始。** 阅读本地存储说明，按需选领域。不必一次填完，之后仍可新增和修改。
3. **给档案留个备份。** 在「设置 → 当前档案备份」导出。换设备时手动导入，多人档案请分别备份。

> [!IMPORTANT]
> Android 包没有申请联网权限。各端数据独立保存在本机，不自动同步。应用未提供额外的档案加密。卸载、清除应用数据或浏览器站点数据都可能丢失记录。请妥善保管含有个人信息和附件的备份，切勿发到公开 Issue。

提醒请在应用内查看，关键日期建议另设系统日历提醒。考试时间、资格条件和续期规则会变动，请以主管机构最新公告为准。

## 本地运行与构建

网页端使用原生 JavaScript 模块。需要 Node.js 18+，不需要安装 npm 依赖。

```sh
npm start
# 浏览器打开 http://127.0.0.1:5173
npm test
```

- **Android** · Python 3.10+、JDK 17、Android SDK Platform 36、Build Tools 36.0.0。设置 `JAVA_HOME` 和 `ANDROID_HOME`。使用自己的 PKCS12 密钥库，别名 `certtrail`，密钥和库使用相同密码。通过环境变量 `CT_KEYSTORE` 传入绝对路径，`CT_SIGN_PASS` 传入密码。运行 `python android/build.py`，产物在 `dist/`，脚本自动校验签名和对齐。私钥请放在仓库外。
- **Windows** · 在 Windows x64 上准备 .NET Framework 编译工具和 [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.2365.46)。将包中 `lib/net462` 的 Core、WinForms 两个 DLL 以及 `runtimes/win-x64/native/WebView2Loader.dll` 放到 `vendor/webview2/`，运行 `npm run build:exe`。
- **手机布局回归** · 在 Windows 上启动本地服务后，用 Node.js 22+ 和 Edge 运行 `node scripts/e2e.mjs --url http://127.0.0.1:5173/ --history --v20 --mobile`。浏览器测试不覆盖 Android 系统文件选择器。

## 一起补齐目录

发现遗漏的证种或变动的规则？欢迎在 [Issues](https://github.com/Chromakiin/CertTrail/issues) 留下证种名称、适用地区、公告链接和生效时间。举例请用虚构数据，证件原件留在自己手里。

项目代码采用 [MIT](LICENSE)。离线识别使用 [Tesseract.js](https://github.com/naptha/tesseract.js)、[语言模型](https://github.com/tesseract-ocr/tessdata_fast) 与 [PDF.js](https://github.com/mozilla/pdf.js)，第三方组件沿用各自的许可，见 [离线资源](assets/offline)。
