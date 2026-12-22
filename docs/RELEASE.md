# 证迹 CertTrail

[正式版下载](https://github.com/Chromakiin/CertTrail/releases/latest) · [许可](../LICENSE) · [第三方声明](../THIRD_PARTY_NOTICES.md) · [安全政策](../SECURITY.md)

## 1.32.0 · 桌面看倒计时，更新多一个选择

📱 **桌面倒计时**　安卓「设置 → 桌面小组件」可分别勾选证件到期、考试倒计时、名称和日期。每类显示最近一项，点一下直达详情。开启名称后，旁人也能在桌面看到。

🔄 **双源更新**　设置中可选自动、GitHub 或 Gitee。自动模式优先 GitHub，查询失败时尝试 Gitee。确认下载后，换源仍使用同一版本和 SHA-256 校验值。镜像尚未同步或无法公开下载时，请选择 GitHub。

💻 **电脑端更新入口**　点击左下角的新版提示，直接进入设置页的更新卡片。修复更新完成后旧程序可能留在托盘的问题。

升级前请导出备份。安卓请覆盖安装，Windows 请关闭旧程序后打开新版 EXE。

## 1.31.0 · 把近期事项放上手机桌面

📱 **把证迹放上安卓桌面**\
进入「设置 → 桌面小组件 → 添加到手机桌面」。轻触顶部打开仪表盘，底部可直达证件、考试和维护计划。没有弹出添加窗口时，长按桌面空白处，在「小组件」或「添加工具」中搜索证迹。

🔒 **桌面显示什么，由你决定**\
默认只显示快捷入口。开启概览后，可查看在册证件数、未来 30 天的事项数和最近日期，包含预计考期。桌面不显示姓名、证号或证件名称。切换或删除档案后会清除原概览。

🛠 **修好手机上的竖排标题**\
「我的证件」标题和操作按钮分行排列，小屏幕上的按钮也能自动换行。

💻 **两端一起更新**\
加强备份导入校验，改善数据库连接失败后的重试和删除异常处理。Windows 限制可调用本机功能的页面，网页版升级时只清理证迹自己的旧缓存。

升级前建议先导出备份。安卓请用 APK 覆盖安装，勿卸载旧版。Windows 请关闭旧程序后使用新版 EXE。

## 1.30.0 · 找到能报的考试，排好下一场

- 考试目录支持按报考条件筛选，显示已通过和已加入计划的考试。
- 在个人档案中选择常住地，新增计划时可单独调整报考地区。按往年推算的日期标为预计。

## 1.25.0 · 把重要日子放到一条线上

- 报名、缴费、考试、续期各有颜色，维护计划可从半年看到十年。
- 扩充院校标签和证件目录，优化资格体检与手机简历预览。
- 检查更新时分行显示当前版本和最新版本。Windows 和安卓遇到 GitHub 接口限流时改查正式发布页，确认后下载并校验安装包。

## 1.20.0 · 点亮你的证件星图

- 左右滑动探索关注和持证领域。金色星光标记已取得的证件，暗星可点开查看下一步。手机支持双指缩放。
- 个人档案先展示求职简历。勾选经历和证书，在本地生成可编辑的职业概述、核心能力和职责建议。请核实后再投递。
- 在档案切换栏右侧点铅笔可修改档案名，个人姓名保持不变。
- 资格体检所有栏目默认收起，按档案在本机记住展开状态。搜索与切换筛选均保持原来的选择。
- 备份文件名包含档案名与本地时间，精确到秒。加密备份的文件名仍可见。

## 1.19.0 · 证件成长树与一键简历

「我的证件」的树状图将已关注或有在册证件的领域放在同一条地平线上。向左右滑动浏览，也可以用鼠标拖动、滚轮或领域下拉框定位。实心节点为已登记证件，空心节点表示可进一步登记的关联项目，空领域显示种子。层级用于展示进阶关系，具体报考条件请另行核对。

在「我的档案」底部点击「一键生成简历」。工作经历、教育背景和专业证书按时间倒序整理，可勾选内容，补充求职目标、联系方式和工作成果。预览后可在本机保存可编辑 Word 或固定版式 PDF。PDF 为图片版，文字检索和招聘系统解析建议使用 Word。

默认排除身份证件、档案中的证号与附件。导出前请核对自定义名称和方向中的个人信息。临时输入不会修改档案，简历独立保存，不受备份口令保护。

## 1.18.0 · 选哪科，就记哪科

- 语言成绩和已完成考试可关联留学、工作签证，同一份成绩可以在多张签证中引用。关联不改变护照归属，登记仅供记录。每份签证可选一份主要语言材料。
- 签证用途参考[英国学生签证](https://www.gov.uk/student-visa/knowledge-of-english)、[英国技术工作签证](https://www.gov.uk/skilled-worker-visa/knowledge-of-english)、[澳大利亚学生签证](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500?bk=HowTo)、[加拿大毕业后工作许可](https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility.html)、[新西兰 AEWV](https://www.immigration.govt.nz/process-to-apply/applying-for-a-visa/providing-evidence-and-documents-to-support-your-visa-application/english-language-requirements/english-language-requirements-for-an-accredited-employer-work-visa/)、[日本特定技能](https://www.ssw.go.jp/en/about/step/)、[德国职业培训](https://www.make-it-in-germany.com/en/visa-recognition/visa-types/training)和[德国机会卡](https://www.make-it-in-germany.com/en/visa-recognition/opportunity-card/job-search)。
- 我的证件可独立切换树状图、条目、方块和排序。编辑时可指定上级证件。树状图优先采用已保存的关联，并参考考试来源和目录进阶关系。
- 基金和证券的选科、科目明细与成绩证明联动。录入机构登记后，成绩证明收在其下，原照片和 PDF 保留在成绩记录。未登记或结束登记时，成绩记录可独立查看。多科按最早需复核的日期提醒，具体请看各科明细。
- [基金业协会服务指南](https://www.amac.org.cn/fwdt/wyb/rygl/cyks/cyksfwzn/)和[从业人员管理问答](https://human.amac.org.cn/web/libs/FAQ.pdf)说明了注册条件与四年期限。新场次使用[现行科目名称](https://www.amac.org.cn/xwfb/tzgg/202611/t20261103_28194.html)。证券按[协会问答](https://ks.sac.net.cn/sac/examMsg/showNotice.htm?id=159)及[测试公告](https://sac.net.cn/tzg/202608/t20260814_82153.html)列出一般业务和专项科目，历史成绩及豁免请按实际文件复核。
- JLPT、DELE、DELF 和 DALF 各自统一等级选择。旧版记录保留原等级。调整经济师、建工、学历等目录顺序。
- 驾驶证参考[公安部规定](https://app.mps.gov.cn/gdnps/files/c8282932/9177244.pdf#page=31)预估 6 年、10 年和长期，需核对记分情况和证面期限。
- 新增人力资源与办公领域，覆盖企业人力资源管理师、劳动关系协调员、[微软 MOS](https://learn.microsoft.com/en-us/credentials/certifications/microsoft-office-specialist-associate-m365-apps/) 和[计算机等级考试办公科目](https://www.neea.edu.cn/html1/report/2606/16-1.htm)。优化手机履历操作区。

## 1.17.0 · 选对考试，记对等级

- 12 种语言分别采用对应的考试、等级及科目。波斯语 SAMFA 记录分数，分项等级不同可将总等级留空。补充法语 DELF A1、A2 和 DALF C2 等级。旧通用记录请按原件核对考试名称。
- 在认证认可与产品合规中按 ISO 9001、14001、45001、22000 分组。每组包含组织认证、内审员培训、外审员注册及审核员考试。考试列出相关科目，请按注册阶段增减。旧食品安全管理体系审核员资料归入 ISO 22000。
- 国籍和护照新增分区。支持 195 个国家的身份登记，配偶国籍和父母国籍也可选取。仅已有资料的部分国家附带永居路径和提醒。
- 统一录入与目录的分类副标题。语种显示原文，其他分组显示对应译名或标准编号。保留证件正式名称和常用缩写，支持按旧名称检索。

### 参考资料

[Hamza](https://ksaa.gov.sa/en/initiatives/50969-Hamza-Academic-Test) · [CU-TFL](https://www.sti.chula.ac.th/wp-content/uploads/2025/05/Examinee_manual_2025-3.pdf#page=8) · [越南语六级](https://vns.hcmussh.edu.vn/wp-content/uploads/2025/09/Vietnamese-proficiency-evaluation-1.pdf#page=1) · [UKBI](https://jlmp.kemdikbud.go.id/index.php/jlmp/article/download/175/79/1205#page=4) · [SKBMW](https://mpmweb.mpm.edu.my/images/dokumen/calon-peperiksaan/skbmw/Format_dan_Spesifikasi_Ujian_SKBMW_-_6_Januari_2023.pdf#page=6) · [Nt2](https://www.staatsexamensnt2.nl/binaries/staatsexamensnt2/documenten/publicaties/2025/06/04/flyer-staatsexamen-nt2/Flyer%2Bstaatsexamens%2BNt2.pdf#page=2) · [Swedex](https://www.folkuniversitetet.se/mer-om-sprak/sprakexamina-och-sprakprov/swedex-swedish-examinations/FAQ/) · [TYS](https://tys.yee.org.tr/files/TYS%20Uygulama%20Yonergesi_3.Surum_23.11.2026.pdf#page=9) · [波兰语](https://certyfikatpolski.pl/o-egzaminie/struktura-egzaminu/) · [ACTFL OPI](https://www.actfl.org/uploads/files/general/OPI_Familiarization_Guide_2024_FINAL.pdf#page=7) · [SAMFA（辅助资料）](https://iran-oxford.com/samfa-persian-exam/) · [希腊语](https://www.greek-language.gr/certification/sites/greeklanguage.gr.certification/files/guide.pdf#page=8) · [歌德证书](https://www.goethe.de/ins/de/de/prf/pre.html) · [CAPLE](https://caple.letras.ulisboa.pt/exames) · [CILS](https://cils.unistrasi.it/1/211/415/Le_date_degli_esami_2026.htm) · [ISO 管理体系](https://www.iso.org/management-system-standards.html) · [食品安全管理体系](https://www.iso.org/iso-22000-food-safety-management.html) · [CCAA 考试通知](https://kaoshi.ccaa.org.cn/ccaabm/jmwj/E44E5C6D6FC5F9078CE4D40AA64FBEBA.pdf#page=2) · [联合国会员国](https://www.un.org/zh/about-us/member-states) · [观察员](https://www.un.org/en/about-us/non-member-states)

## 1.16.0 · 语言与档案管理

英语统一归入 English，中文和普通话独立成组。其他语种增加 12 种可自行填写考试和等级的通用记录。点开侧栏档案名即可切换、新建、复制或删除档案，再点一次收起。

食品类新增有机产品、绿色食品及相关内检员、检查员和监管员记录。新增认证认可与产品合规领域，支持 CCC、CE、UKCA、FCC、PSE、CMA、CNAS 和相关人员材料。产品与机构资质按证面核对，培训证明与正式聘任分开记录。

## 1.15.0 · 考期撞车，提前知道

- 考试推荐、追踪和计划编辑都会检查其他进行中的考试。已确定日期相同会提示同日考试，只有月份可供参考时会提示可能重叠。按年月区分，实际场次请核对准考证。
- 加密备份同时覆盖文件和复制 JSON，包含当前档案的附件。导入加密包需要口令。设备工作数据、旧明文备份和外部日历仍需单独保护。
- 修复桌面侧栏收起、中文输入法搜索和关注领域滚动。支持自定义领域，搜索覆盖证件、考试和目录。
- 收录[教育部 2026 年本科专业目录](https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/t20260427_1434931.html)的 883 个专业及代码。高考支持 3+1+2、3+3 和自定义科目。
- 出生地、配偶信息可关联已登记的国籍与永居，并显示相关倒计时。身份变更需自行确认。
- 重做飞行执照、等级签注和检查提醒，旧记录无法判断类别时保留待核对。党派身份按已确认的阶段日期更新。营养、会计等协会会费可按实际缴费周期维护。

## 1.14.0 · 考一科，勾一科

- **切换档案**　左侧栏顶部，档案名右侧的垃圾桶用于删除当前档案。确认前请看清姓名和副本时间。下方可新建和复制。引导页只保留切换。
- **科目追踪**　点科目直接改成绩。✓ 为通过或免考，× 为未通过或失效，未考留空。没有通用合格线的考试请按正式结果选择。初中级会计、初中级审计和注会专业阶段支持按考试年度核对，其余按公告手动标记失效。缺少单科日期时无法完整判断跨年有效期。
- **自动生成**　证件类考试预设科目全部满足后生成待核对记录，编辑证件确认实际发证日期和编号后纳入维护。成绩更正导致不再全科通过时只撤回未确认的自动记录。通过考试不等于已经取得执业许可或完成评审。升学和招录等独立考试不自动发证。
- **考期**　175 个可追踪项目均提供科目或考核环节参考。其中 86 项有参考月份，其他为预约、按批次或按公告安排。预填日期仅便于规划，请按准考证改正。地区、等级和方向有差异，请增删科目并核对报名条件。
- **安卓日历**　在「设置 → 提醒 → 系统日历」开启同步，授予读写权限，选择可写日历。写入本档未归档证件的到期日、未结束考试和预计考试，按当地时间 9 点安排，提前 100、30、7、1 天提醒。日历不支持四次提醒时尝试拆分为单独提醒日程。实际送达受系统日历和账号限制。日历同步与系统通知分别开启，建议二选一。
- **隐私与清理**　同步需写入名称和日期。建议选本机日历，账号日历可能上传至云端。停止同步或删除档案会清理该档自动写入的日程。请先停止同步再撤销日历权限或卸载。手工修改日程标记会影响清理。Windows 和网页可在设置或维护计划导出 ICS，改期后需手动更新。
- **参考**　[年度考试计划](https://rsj.sh.gov.cn/ttbts_17827/20260305/t0035_1439085.html) · [会计考试](https://m.mof.gov.cn/tzgg/202511/t20251127_3977584.htm) · [审计考试](https://www.audit.gov.cn/n8/n28/c10257366/content.html) · [注会考试](https://www.cicpa.org.cn/xxfb/tzgg/202412/W020241205537744401957.pdf) · [安卓日历接口](https://developer.android.com/identity/providers/calendar-provider)

## 1.13.0 · 换手机，档案也能搬家

- **从电脑到手机**　在设置里导出当前档案，推荐勾选口令加密。Windows 选择保存位置后，确认 JSON 文件已经写完。通过 USB 等方式传到手机，首次启动勾选本地存储声明后点「同意并直接导入备份」。已有档案请在设置点「从文件还原」。安卓可从其他应用分享 application/json 文件给证迹，超过 64 MB 或未识别文件类型时改用系统文件选择器。核对数量后直达仪表盘。文件不会自动跨设备发送。
- **档案管理**　先切到要移除的人，进入设置点「删除当前档案」。确认后同时移除该档的本机资料、提醒和列表项。最后一份删除后返回欢迎页。已导出的日历、附件和备份需要自行管理。
- **四次提醒**　在每个档案的设置单独开启系统通知。证件到期、待考和预计考试前 100、30、7、1 天，按本地时间上午 9 点合并提醒，通知隐藏具体名称。安卓需允许通知，系统重启后重排。省电、强行停止或系统限制可能延迟或漏报。Windows 关窗后保留托盘，退出后暂停，下次登录需自行启动。设备间不共享开关。
- **日历**　维护计划可导出 ICS，含名称和预计日期。导入后请检查日历应用是否保留四次提醒。属于一次性快照，改期或删除时请清理旧事件再导入。系统通知与日历同时开启可能重复。
- **考研和学制**　学习方式和报考项目分开选择，MBA、MPA、MEM、MPAcc、MAud、MTA、MLIS 默认管理类综合能力与外国语。学硕通常预填 3 年，普通全日制专硕暂估 2 年，临床医学专硕 3 年，非全日制 MBA、MPA 暂估 2.5 年。临床医学本科默认 5 年，护理学 4 年，八年制可选 8 年。5+3 建议分两段登记。学制估算可以修改，请按实际简章调整，不自动认定长学制的学位。
- 参考 [教育部硕士招生规定](https://www.moe.gov.cn/srcsite/A15/moe_778/s3261/202509/t20250918_1413836.html)、[浙江师范大学招生简章](https://yzw.zjnu.edu.cn/2025/0926/c4966a528265/page.htm)、[上海交大医学院本科专业设置](https://www.shsmu.edu.cn/xxgk/info/1037/11256.htm)。

## 上一版改动

- **录入**　修正引导中证书编号排在总分前时，分科合计错误写入编号的问题。历史记录若编号恰好等于分科合计且总分为空，在编辑页可核对原件后移至总分。旧编号已被覆盖的部分必须参照原件补回。
- **学历**　首次建档与后续编辑只录入成绩，不显示名次。普通考试仍可单独记录名次，旧档数据保留。
- **工作**　每段独立设置单位性质。旧「公务员 / 机关工作」保留旧值并迁移为国家机关，具体工作领域暂归其他，请按实际岗位修改。机关经历不代表已经登记为公务员。
- **资格体检**　可按名称和简称搜索。仅有说明或没有判定条件的考试列为待确认，从目录的「只看可报」排除。请参阅随附的目录核查表。初筛只使用档案已提供的信息，特殊和替代报名路径请以当年公告为准。
- **审计**　初、中、高分开，区分审计实践、前置资格、不同学历及双学士，重叠工作不重复累计。截至当前尚未满足、预计在考试年度末满足时提示待确认。高级考试通过后还需评审。请在工作经历里勾选实际参与审计、稽核或内控等工作的时段，非连续经历请拆段。
- **推荐**　证件进阶优先，其次参考相关工作经历和学历，兴趣只作低权重补充。设置 → 追踪领域 → 感兴趣的考试领域，可自选或恢复跟随。已持有或已追踪的项目去重。

## 核对资料

[审计署资格规定](https://www.audit.gov.cn/n8/n29/c10257366/content.html) · [审计报名与工作经历口径](https://hrss.sz.gov.cn/szksy/ztzl/zyjsks/zyjskslb/sjzy/zxksxx_89406/content/post_12772223.html) · [初中级经济](https://rsj.sh.gov.cn/tkwap_17826/20260713/t0035_1442327.html) · [中级注册安全工程师](https://hrss.sz.gov.cn/szksy/zwgk/bmxx/content/post_12926035.html) · [社会工作者](https://rsj.beijing.gov.cn/ywsite/bjpta/zcwj/2026zc/202603/P020260304407643586892.pdf) · [一级消防工程师参考条件](https://www.jinan.gov.cn/col/col118356/art/2026/art_16395849fc9140d5b16d0eab0f4e1d9a.html) · [大学英语四六级](https://vr.cpu.edu.cn/b8/ba/c851a243898/page.htm) · [计算机软件资格](https://hrss.sz.gov.cn/szksy/ztzl/zyjsks/zyjskslb/rsjrj/zxksxx_89388/content/post_12694118.html) · [注册会计师](https://czj.gz.gov.cn/attachment/8/8009/8009835/10780706.pdf)

**更新与隐私**　升级前逐个备份档案。Android 直接安装同签名 APK，勿卸载旧版。Windows 关闭旧程序后使用新 EXE。网页与 PWA 刷新后重新打开。客户端启动及进入设置页自动查询 GitHub 公开版本信息，确认后下载并校验。

导出时勾选口令加密，使用 AES-GCM 与 PBKDF2-SHA256。加密同时覆盖备份文件和复制 JSON。设备中的工作数据、此前导出的明文文件、日历与另存附件不受此设置保护。请单独保管口令并核对备份是否实际保存。口令遗失无法恢复。不要在公开反馈中提交个人信息或证件原件。

已测试 375 像素浏览器布局及数据流程。尚未进行 Android 真机安装、系统文件选择器和删除操作验证。