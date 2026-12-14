// 程序入口。
//
// 这个文件刻意不引用任何 WebView2 类型，也不引用 Shell：
// 入口方法 JIT 编译时所触及的程序集必须已经可加载，
// 而 WebView2 的程序集要靠 Bootstrap 在运行期装好解析器才能找到。
// 所以 Main 只碰 Bootstrap 和 Shell 的"延迟入口"，真正的窗口逻辑全在 Shell 里。

using System;
using System.Reflection;
using System.Windows.Forms;

namespace CertTrail
{
    internal static class Program
    {
        internal const string AppTitle = "证迹 · 证件维护与考取追踪";
        internal const string VirtualHost = "certtrail.invalid";

        [STAThread]
        private static int Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try { Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException); } catch { }
            Application.ThreadException += OnThreadException;
            AppDomain.CurrentDomain.UnhandledException += OnDomainException;

            // 先把依赖准备好：解出原生 loader、装好托管程序集解析器。
            // 必须发生在任何 WebView2 类型被 JIT 之前。
            string nativeDir = Bootstrap.Prepare();
            Log.Write("启动 " + AppTitle);
            Log.Write("数据目录 " + ShellPaths.UserDataDir());
            Log.Write("原生依赖 " + nativeDir);

            return Shell.Run(args, nativeDir);
        }

        private static void OnThreadException(object sender, System.Threading.ThreadExceptionEventArgs e)
        {
            Shell.ReportFatal(e.Exception);
        }

        private static void OnDomainException(object sender, UnhandledExceptionEventArgs e)
        {
            Shell.ReportFatal(e.ExceptionObject as Exception);
        }
    }
}
