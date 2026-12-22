<div align="center">
<img src="assets/icons/icon-192.png" width="80" alt="证迹">

# 证迹 · CertTrail

[![最新版本](https://img.shields.io/github/v/release/Chromakiin/CertTrail?label=Release&color=147970)](https://github.com/Chromakiin/CertTrail/releases/latest)
[![MIT](https://img.shields.io/badge/License-MIT-2563eb)](LICENSE)
[![发布附件累计下载量](https://img.shields.io/github/downloads/Chromakiin/CertTrail/total?label=Downloads&color=8250df)](https://github.com/Chromakiin/CertTrail/releases)
[![支持平台](https://img.shields.io/badge/Android%20%7C%20Windows%20%7C%20Web-147970)](#第一次打开)

**每拿下一张证，就点亮一颗星。**

从第一场考试到下一次换证，把成绩、证件和继续教育放在一起。准备跳槽时，勾选经历和证书，就能起草一份求职简历。

**17 个领域　·　880 个证件条目　·　385 个考试选项　·　离线可用　·　无需注册**

在「考试追踪 → 考试目录」可以勾选「只看符合报考条件」，也能看到已通过和已加入计划的标记。[查看考试时间排查表与公告来源](docs/EXAM-DATES.md)。按领域和小类浏览，也可以搜考试、科目或证件。展开后能核对档案条件、查看报名缴费时间和对应证件。选好考期再点「加入考试计划」，检查预填的提醒日期后保存。参考月份和提醒日期不代表官方截止日。

翻译在「语言类 → 翻译」里，展开语种就能选笔译、口译或同传。医疗口译既能在语言类找到，也能在医药类找到。打开证件编辑页的「领域标签」就能调整归属，证件和提醒只存一份。[查看目录调整与资料来源](docs/CATALOG.md)

[📱 安卓 APK 与 💻 Windows EXE · 最新正式版](https://github.com/Chromakiin/CertTrail/releases/latest)　·　[全部版本](https://github.com/Chromakiin/CertTrail/releases)

</div>

## 从「我考过什么」到「接下来考什么」

拿下初级会计，先把成绩和证书放好。以后打开证迹，既能看看继续教育还差多少，也能从推荐里点开中级会计。计划会带上已有证件和参考考试月份，你只需把日期改成自己的安排。

<p align="center">
<img src="docs/home.png" width="31%" alt="仪表盘汇总证件有效状态">
<img src="docs/36-exams.png" width="31%" alt="根据已有证件推荐下一步">
<img src="docs/star-map.png" width="31%" alt="证件星图中的会计与经济师进阶路线">
</p>

<p align="center"><sub>手机尺寸浏览器预览 · 使用虚构档案，日期仅供演示</sub></p>

| 你关心的事 | 证迹能帮上的忙 |
| --- | --- |
| 🗓 哪张证快到期了？ | 仪表盘看状态，维护计划跟进续期、签注与学时。重要日期可导出到日历。 |
| 🎓 学历证书要再填一遍吗？ | 从学习经历带入学校、专业与毕业日期，核对后再保存。 |
| 📚 考过了，还没拿证呢？ | 成绩放在已完成考试里，证件单独登记。 |
| 📎 照片和扫描件放哪？ | 随证保存图片与 PDF，离线识别辅助录入。请逐项核对识别结果。 |
| 🧳 家人也想用？ | 新建档案再切换，分别管理。档案之间没有密码隔离。 |

## 1.32.0 · 桌面看倒计时，更新多一个选择

- 安卓小组件可自选证件、考试、名称和日期。轻触倒计时打开对应详情。
- Windows 左下角的新版提示直达更新卡片，更新完成后旧程序退出托盘。
- 在「设置 → 软件更新」里选择自动、GitHub 或 Gitee。自动模式优先 GitHub，失败后尝试国内镜像。[了解更新源和校验方式](docs/MIRROR.md)

## 1.31.0 · 把近期事项放上手机桌面

- **安卓桌面小组件**　在「设置 → 桌面小组件」点「添加到手机桌面」。轻触顶部打开仪表盘，底部直达证件、考试和维护计划。
- **自己决定显示哪些信息**　默认只显示快捷入口。开启概览后可见在册数量、未来 30 天的事项数和最近日期。切换或删除档案时自动清除原概览。
- **手机排版**　「我的证件」标题和按钮分行排列，窄屏也不会把标题挤成竖排。
- **备份与存储**　加强导入校验，修复数据库连接失败后无法重试的问题，收紧 Windows 本机功能调用范围，避免网页更新误清其他应用的缓存。

[小组件使用说明与审查记录](docs/WIDGET-AUDIT.md) · [完整更新说明](docs/RELEASE.md)

## 1.30.0 · 找到能报的考试，排好下一场

- **选考试**　打开「考试追踪 → 考试目录」，按档案筛选符合报考条件的考试。查看科目、报名缴费时间和对应证件，直接加入计划。已通过和已加入计划的考试都有标记。
- **定考期**　新增计划默认带入常住地，也能单独改报考地区。切换地区时保留手填日期。按往年推算的日期标为「预计」，请以当期公告为准。
- **管证件**　语言考试按等级查，翻译按语种选笔译、口译或同传。跨领域证件只需登记一次，在相关领域的列表和星图里都能找到。
- **看进度**　健康度随分数变色，手机点选状态圆环可放大对应区段。Windows 和安卓发现新版时会在侧栏提示，确认后可查看下载进度。

## 1.25.0 · 把重要日子放到一条线上

- 报名、缴费、考试、续期各有颜色，维护计划可从半年看到十年。
- 扩充院校标签和证件目录，优化资格体检与手机简历预览。
- 检查更新时分行显示当前版本和最新版本。Windows 和安卓遇到 GitHub 接口限流时改查正式发布页，确认后下载并校验安装包。

## 1.20.0 · 点亮你的证件星图

- [学校标签与目录依据](docs/SCHOOLS.md)覆盖内地普通及成人高校。国际百强标签按 QS、泰晤士、软科、美国新闻依次择一。
- 维护计划时间轴可选半年至十年。备考后显示报名、缴费和考试日，仪表盘按月汇总事项。
- 在设置中手动检查 GitHub 新版，确认后下载校验并升级。

- 左右滑动探索关注和持证领域。金色星光标记已取得的证件，暗星可点开查看下一步。手机支持双指缩放。
- 个人档案先展示求职简历。勾选经历和证书，在本地生成可编辑的职业概述、核心能力和职责建议。请核实后再投递。
- 在档案切换栏右侧点铅笔可修改档案名，个人姓名保持不变。
- 资格体检所有栏目默认收起，按档案在本机记住展开状态。搜索与切换筛选均保持原来的选择。
- 备份文件名包含档案名与本地时间，精确到秒。加密备份的文件名仍可见。

[查看完整更新记录与资料来源](docs/RELEASE.md)

## 第一次打开

1. **选一个版本。** Android 8.0 及以上，请保持系统 WebView 更新。Windows x64 需要 WebView2 Runtime。下载安装包请看 [Releases](https://github.com/Chromakiin/CertTrail/releases)。
2. **从最怕忘的那张开始。** 阅读本地存储说明，按需选领域。不必一次填完，之后仍可新增和修改。
3. **给档案留个备份。** 在「设置 → 当前档案备份」导出。换设备时手动导入，多人档案请分别备份。

> [!IMPORTANT]
> 客户端启动和进入设置时按所选更新源查询正式版，默认优先 GitHub，查询失败再尝试 Gitee，确认更新后下载并校验安装包，不上传档案，离线使用无需联网。各端数据独立保存在本机，不自动同步。设备内档案没有额外加密。备份文件可选择口令加密，口令遗失无法找回。卸载、清除应用数据或浏览器站点数据都可能丢失记录。请妥善保管含有个人信息和附件的备份，切勿发到公开 Issue。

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

[贡献指南](CONTRIBUTING.md) · [提交反馈](https://github.com/Chromakiin/CertTrail/issues/new/choose) · [私密报告漏洞](SECURITY.md)

## 许可

Copyright © 2026 Chromakiin · 项目代码采用 [MIT](LICENSE)。离线识别、PDF 和平台组件的来源及许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
