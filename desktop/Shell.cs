// 证迹 CertTrail —— Windows 原生窗口
//
// 架构要点：不启动外部浏览器、不监听端口、不起本地 HTTP 服务。
// 前端资源作为嵌入资源编进 exe，解到本地后用 WebView2 的虚拟主机映射喂给内嵌控件。
//
// 为什么不沿用"起 Edge + 本地端口"（上一版）：
//   那条链依赖三个脆弱假设 —— 启动的浏览器进程代表窗口生命周期、
//   Edge 不会把窗口转交给已有实例、端口和时序都恰好对上。
//   实际在用户机器上就出问题：Edge 把 app 窗口交给已在运行的进程后自己退出，
//   启动器误判"用户关窗了"于是停掉本地服务，页面正开始加载 20 多个模块，
//   全部 404 —— 窗口开着，但一片空白。
//   现在这三重假设一个都不需要了。
//
// 为什么仍需一个"域名"而不是 file://：
//   浏览器对 ES 模块有 CORS 限制，file:// 下 origin 为 null，模块被拒绝执行。
//   SetVirtualHostNameToFolderMapping 提供一个虚拟 https 主机，
//   等价于有 origin，模块正常加载，且完全不需要网络。

using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace CertTrail
{
    /// <summary>
    /// 主窗口。整个应用就是这一个窗口，里面一个 WebView2 占满客户区。
    /// </summary>
    internal sealed class Shell : Form
    {
        private readonly WebView2 _webView;
        private readonly bool _headless;
        private bool _ready;
        private Label _status;

        private Shell(bool headless)
        {
            _headless = headless;

            Text = Program.AppTitle;
            StartPosition = FormStartPosition.CenterScreen;
            MinimumSize = new Size(880, 620);
            ClientSize = new Size(1280, 840);
            BackColor = Color.FromArgb(0xF6, 0xF5, 0xF1);
            Icon = LoadAppIcon();
            DoubleBuffered = true;

            ApplySavedBounds();

            _webView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = BackColor,
            };
            Controls.Add(_webView);

            Load += OnLoad;
            tray.Icon=Icon ?? SystemIcons.Information;
            tray.Text="证迹 · 日期提醒";
            tray.ContextMenuStrip=new ContextMenuStrip();
            tray.ContextMenuStrip.Items.Add("打开证迹",null,(s,e)=>RestoreTray());
            tray.ContextMenuStrip.Items.Add("退出并暂停提醒",null,(s,e)=>{tray.Visible=false;Close();});
            tray.DoubleClick+=(s,e)=>RestoreTray();
            tray.BalloonTipClicked+=(s,e)=>RestoreTray();
            FormClosed+=(s,e)=>tray.Dispose();
            FormClosing += OnFormClosing;
        }

        /* ── 入口 ── */

        /// <summary>由 Program.Main 调用（依赖已由 Bootstrap 备好）。</summary>
        internal static int Run(string[] args, string nativeDir)
        {
            // 必须最先执行：--check 也要能查版本，而查询版本就会加载原生 loader。
            // 早先把它放在 InitializeWebViewAsync 里，导致 --check 报
            // "无法加载 DLL WebView2Loader.dll"—— 那正是用户复制单文件后
            // 会遇到的同一种失败，所以这个顺序是必须的，不是可选的。
            NativeInit.SetLoaderPath(nativeDir);

            if (Array.IndexOf(args, "--check") >= 0)
            {
                WriteCheckReport(nativeDir);
                return 0;
            }

            bool serveOnly = Array.IndexOf(args, "--serve-only") >= 0;

            try
            {
                using (var form = new Shell(serveOnly))
                {
                    Application.Run(form);
                }
                return 0;
            }
            catch (Exception ex)
            {
                ReportFatal(ex);
                return 1;
            }
        }

        /* ── 启动 ── */

        private async void OnLoad(object sender, EventArgs e)
        {
            try
            {
                ShowStatus("正在启动…");
                await InitializeWebViewAsync();
            }
            catch (Exception ex)
            {
                ShowFailure(ex);
            }
        }

        private async System.Threading.Tasks.Task InitializeWebViewAsync()
        {
            // 用户数据目录：WebView2 在这里放缓存，页面里的 IndexedDB（也就是证件数据）也在这里。
            Directory.CreateDirectory(ShellPaths.WebViewProfileDir());

            string version = null;
            try { version = CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch (Exception ex) { Log.Write("查询 WebView2 版本失败：" + ex.Message); }

            if (string.IsNullOrEmpty(version))
            {
                throw new WebView2MissingException();
            }
            Log.Write("WebView2 运行时 " + version);

            var options = new CoreWebView2EnvironmentOptions
            {
                AdditionalBrowserArguments = "--disable-features=Translate,MediaRouter --no-first-run",
            };

            // 排障开关：某些老旧显卡驱动会让渲染进程起不来，可用
            //   set CERTTRAIL_WEBVIEW2_ARGS=--disable-gpu
            // 再启动。用环境变量而不是界面开关，避免给普通用户增加概念。
            string extra = Environment.GetEnvironmentVariable("CERTTRAIL_WEBVIEW2_ARGS");
            if (!string.IsNullOrWhiteSpace(extra))
            {
                options.AdditionalBrowserArguments += " " + extra;
                Log.Write("追加内核参数：" + extra);
            }

            var env = await CoreWebView2Environment.CreateAsync(null, ShellPaths.WebViewProfileDir(), options);
            Log.Write("环境就绪 " + env.BrowserVersionString);

            await _webView.EnsureCoreWebView2Async(env);
            Log.Write("控件已初始化");

            CoreWebView2 core = _webView.CoreWebView2;
            ConfigureSettings(core.Settings);
            HookEvents(core);

            string assetsDir = Bundle.ExtractAssets();
            Log.Write("资源目录 " + assetsDir);

            // 在页面任何脚本执行之前注入桌面标记。
            // 必须用 AddScriptToExecuteOnDocumentCreated —— 它在本文档的任何
            // script 之前运行；而 NavigationCompleted 是在页面 DOMContentLoaded
            // 之后才触发的，那时前端早就判断完"要不要注册 Service Worker"了。
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                "window.__CERTTRAIL_DESKTOP__=true;window.__CT_TRAY__=true;");
            core.DownloadStarting += (sender,args) => {
                string filename=Path.GetFileName(args.ResultFilePath);
                if(!filename.EndsWith(".docx",StringComparison.OrdinalIgnoreCase)&&!filename.EndsWith(".pdf",StringComparison.OrdinalIgnoreCase)&&!filename.EndsWith(".json",StringComparison.OrdinalIgnoreCase)&&!filename.EndsWith(".ics",StringComparison.OrdinalIgnoreCase)) return;
                var deferral=args.GetDeferral();
                BeginInvoke(new Action(delegate {
                    try {
                        using(var dialog=new SaveFileDialog {FileName=filename,DefaultExt=Path.GetExtension(filename).TrimStart('.'),Title="保存到电脑，再传至手机打开"}){
                            args.Handled=true;
                            if(dialog.ShowDialog(this)==DialogResult.OK)args.ResultFilePath=dialog.FileName;
                            else args.Cancel=true;
                        }
                    } finally {deferral.Complete();}
                }));
            };
            core.WebMessageReceived += (sender,args) => {
                if (!IsLocalPage(args.Source)) return;
                string msg;
                try { msg = args.TryGetWebMessageAsString(); } catch { return; }
                if(String.IsNullOrEmpty(msg))return;
                var parts=msg.Split(':');
                bool install=parts.Length==4 && parts[0]=="install";
                if(install || (parts.Length==2 && parts[0]=="update")){
                    string source=parts[install?2:1];
                    if(source!="github"&&source!="gitee")return;
                    var check=CertTrail.Update.Check(this,install?parts[1]:"",source,install&&parts[3]=="auto",(phase,tag,percent,detail)=>{
                        if(IsDisposed||Disposing)return;
                        var json=new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(new object[]{phase,tag,percent,detail});
                        core.ExecuteScriptAsync("window.ctUpdate && window.ctUpdate.apply(null,"+json+")");
                    });
                    return;
                }
                if(msg=="off"){ tray.Visible=false; return; }
                if(msg!="due" && msg!="on") return;
                tray.Visible=true;
                if(msg=="due") tray.ShowBalloonTip(10000,"证迹 · 日期提醒","有证件到期或考试临近，请查看各档案的维护计划和考试追踪。",ToolTipIcon.Info);
            };

            core.SetVirtualHostNameToFolderMapping(
                Program.VirtualHost, assetsDir, CoreWebView2HostResourceAccessKind.Allow);

            string start = "https://" + Program.VirtualHost + "/index.html";
            Log.Write("导航 " + start);
            core.Navigate(start);

            if (_headless)
            {
                // --serve-only 在本版里的含义：初始化完就退出，供自动化冒烟测试使用
                var timer = new Timer { Interval = 3000 };
                timer.Tick += (s, e) =>
                {
                    timer.Stop();
                    Log.Write(_ready ? "HEADLESS_OK" : "HEADLESS_TIMEOUT");
                    Close();
                };
                timer.Start();
            }
        }

        private static void ConfigureSettings(CoreWebView2Settings s)
        {
            s.AreDefaultContextMenusEnabled = false;    // 右键菜单：桌面应用不需要
            s.AreDevToolsEnabled = false;               // F12
            s.IsStatusBarEnabled = false;               // 左下角链接预览条
            s.AreBrowserAcceleratorKeysEnabled = false; // Ctrl+P / Ctrl+F 等
            s.IsZoomControlEnabled = false;             // Ctrl+滚轮
            s.IsPinchZoomEnabled = false;
            s.IsSwipeNavigationEnabled = false;         // 触屏左右滑动前进后退
            s.IsGeneralAutofillEnabled = false;
            s.IsPasswordAutosaveEnabled = false;
        }

        private static bool IsLocalPage(string url)
        {
            Uri uri;
            return Uri.TryCreate(url,UriKind.Absolute,out uri) && uri.Scheme=="https" &&
                uri.Host==Program.VirtualHost && uri.IsDefaultPort && uri.UserInfo.Length==0 &&
                uri.AbsolutePath=="/index.html";
        }

        private void HookEvents(CoreWebView2 core)
        {
            core.NavigationStarting += (s,e) => { if(!IsLocalPage(e.Uri))e.Cancel=true; };
            core.WindowCloseRequested += (s, e) =>
            {
                if (!IsDisposed) BeginInvoke(new Action(Close));
            };
            core.NavigationCompleted += (s, e) =>
            {
                if (e.WebErrorStatus == CoreWebView2WebErrorStatus.OperationCanceled) return;
                if (e.IsSuccess)
                {
                    _ready = true;
                    Log.Write("页面加载完成");
                    HideStatus();
                }
                else
                {
                    Log.Write("页面加载失败 " + e.WebErrorStatus);
                    ShowFailure(new Exception("页面加载失败：" + e.WebErrorStatus));
                }
            };

            core.ProcessFailed += (s, e) =>
            {
                Log.Write("渲染进程异常 " + e.ProcessFailedKind);
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
                {
                    ShowFailure(new Exception("浏览器内核意外退出。请重试；若反复出现，请重新安装 WebView2 运行时。"));
                }
            };

            // 需要新窗口的请求拦下来，改用系统浏览器打开
            core.NewWindowRequested += (s, e) =>
            {
                e.Handled = true;
                OpenExternally(e.Uri);
            };
        }

        private static void OpenExternally(string uri)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(uri)) return;
                if (!uri.StartsWith("http://") && !uri.StartsWith("https://")
                    && !uri.StartsWith("mailto:")) return;
                Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true });
            }
            catch (Exception ex) { Log.Write("打开外部链接失败 " + ex.Message); }
        }

        /* ── 失败提示 ── */

        private void ShowFailure(Exception ex)
        {
            HideStatus();

            bool missingRuntime = ex is WebView2MissingException
                || (ex.InnerException != null && ex.InnerException is WebView2MissingException);

            string message = missingRuntime
                ? WebView2MissingException.HelpText
                : "启动时发生错误：\n\n" + ex.Message + "\n\n日志：" + ShellPaths.LogFile()
                  + "\n\n如果反复出现，可以试试用「控制台版」运行，把窗口里的信息发给我。";

            Log.Write("致命错误：" + ex);

            // --serve-only 是给自动化用的，不该弹窗卡住
            if (!_headless)
            {
                try
                {
                    MessageBox.Show(this, message, Program.AppTitle,
                        MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
                catch { }
            }

            if (!_ready) BeginInvoke(new Action(Close));
        }

        internal static void ReportFatal(Exception ex)
        {
            Log.Write("未处理异常：" + ex);

            string message = ex is WebView2MissingException
                ? WebView2MissingException.HelpText
                : (ex == null
                    ? "发生了未知错误。"
                    : "程序遇到问题：\n\n" + ex.Message + "\n\n日志：" + ShellPaths.LogFile());

            try
            {
                MessageBox.Show(message, Program.AppTitle, MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            catch { }
        }

        /* ── 启动期状态提示 ── */

        private void ShowStatus(string text)
        {
            if (_status != null) { _status.Text = text; return; }
            _status = new Label
            {
                Text = text,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Microsoft YaHei UI", 11f),
                ForeColor = Color.FromArgb(0x7C, 0x84, 0x8C),
                BackColor = BackColor,
            };
            Controls.Add(_status);
            _status.BringToFront();
        }

        private void HideStatus()
        {
            if (_status == null) return;
            Controls.Remove(_status);
            _status.Dispose();
            _status = null;
            _webView.BringToFront();
        }

        /* ── 窗口状态记忆 ── */

        private void ApplySavedBounds()
        {
            try
            {
                string ini = ShellPaths.WindowStateFile();
                if (!File.Exists(ini)) return;
                string[] parts = File.ReadAllText(ini).Split(',');
                if (parts.Length < 4) return;

                int x = int.Parse(parts[0]), y = int.Parse(parts[1]);
                int w = int.Parse(parts[2]), h = int.Parse(parts[3]);
                var rect = new Rectangle(x, y, w, h);

                // 确保落在某个显示器的可见区域内：否则拔掉外接屏后会开到看不见的地方
                foreach (Screen screen in Screen.AllScreens)
                {
                    if (screen.WorkingArea.IntersectsWith(rect))
                    {
                        StartPosition = FormStartPosition.Manual;
                        Bounds = rect;
                        return;
                    }
                }
            }
            catch { }
        }

        private readonly NotifyIcon tray=new NotifyIcon();
        private void RestoreTray(){ Show(); WindowState=FormWindowState.Normal; Activate(); }
        internal void CloseAfterUpdate()
        {
            tray.Visible = false;
            Close();
        }

        private void OnFormClosing(object sender, FormClosingEventArgs e)
        {
            try
            {
                if(tray.Visible && e.CloseReason==CloseReason.UserClosing){e.Cancel=true; Hide();return;}
                var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                File.WriteAllText(ShellPaths.WindowStateFile(),
                    b.X + "," + b.Y + "," + b.Width + "," + b.Height);
            }
            catch { }
        }

        private static Icon LoadAppIcon()
        {
            try
            {
                using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.ico"))
                {
                    if (s != null) return new Icon(s);
                }
            }
            catch { }
            return null;
        }

        /* ── 自检 ── */

        internal static void WriteCheckReport(string nativeDir)
        {
            var sb = new System.Text.StringBuilder();
            sb.AppendLine("证迹 CertTrail 自检");
            sb.AppendLine("-----------------------------");
            sb.AppendLine("exe        : " + Assembly.GetExecutingAssembly().Location);
            sb.AppendLine("CLR        : " + Environment.Version);
            sb.AppendLine("原生依赖   : " + nativeDir);

            string ver;
            try { ver = CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch (Exception ex) { ver = "读取失败 " + ex.Message; }
            sb.AppendLine("WebView2   : " + (string.IsNullOrEmpty(ver) ? "未安装" : ver));

            string dir;
            try { dir = Bundle.ExtractAssets(); }
            catch (Exception ex) { dir = "解压失败 " + ex.Message; }
            sb.AppendLine("资源目录   : " + dir);
            if (dir != null && Directory.Exists(dir))
            {
                sb.AppendLine("资源文件数 : " + Directory.GetFiles(dir, "*", SearchOption.AllDirectories).Length);
                sb.AppendLine("index.html : " + (File.Exists(Path.Combine(dir, "index.html")) ? "存在" : "缺失"));
            }

            sb.AppendLine("数据目录   : " + ShellPaths.UserDataDir());
            sb.AppendLine("日志       : " + ShellPaths.LogFile());

            string text = sb.ToString();
            Console.WriteLine(text);
            Log.Write(text);
        }
    }

    internal sealed class WebView2MissingException : Exception
    {
        internal const string HelpText =
            "缺少 WebView2 运行时，无法显示界面。\n\n"
          + "这是微软官方的浏览器内核组件：Windows 11 自带，\n"
          + "Windows 10 多数已随 Edge 一起装好。\n\n"
          + "安装方法（任选其一）：\n"
          + "  1. 访问 https://developer.microsoft.com/microsoft-edge/webview2/\n"
          + "     下载「常青版引导程序」（Evergreen Bootstrapper）并安装\n"
          + "  2. 或在 PowerShell 中执行：\n"
          + "     winget install Microsoft.EdgeWebView2Runtime\n\n"
          + "装好后重新双击本程序即可。";

        public WebView2MissingException()
            : base("未检测到 WebView2 运行时") { }
    }
}
