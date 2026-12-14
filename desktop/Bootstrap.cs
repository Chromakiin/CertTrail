// 依赖装配：让 exe 真正是"一个文件"。
//
// WebView2 的托管程序集（Core / WinForms）和一个原生库（WebView2Loader.dll）
// 默认必须放在 exe 旁边。这对用户是个真实的坑 —— 只把 exe 复制到桌面，
// 双击就报"找不到依赖"，而错误信息往往看不出缺的是什么。
//
// 这里把它们嵌进 exe，启动时按需解出：
//   · 托管 dll → 通过 AssemblyResolve 从内存加载（不落盘）
//   · 原生 dll → 必须落盘一次，用 SetLoaderDllFolderPath 指过去
//
// 关键点：AssemblyResolve 的处理器里绝对不能出现 WebView2 的类型引用 ——
// 那会触发程序集加载递归，栈溢出。所以这里只碰 byte[] 和 Assembly。

using System;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;

namespace CertTrail
{
    internal static class Bootstrap
    {
        private static bool _registered;
        private static readonly System.Collections.Generic.Dictionary<string, Assembly> Loaded = new System.Collections.Generic.Dictionary<string, Assembly>();

        // 嵌入的资源名（见 build-exe.mjs 里的 /resource: 声明）
        private const string ResCore = "CertTrail.Libs.Microsoft.Web.WebView2.Core.dll";
        private const string ResWinForms = "CertTrail.Libs.Microsoft.Web.WebView2.WinForms.dll";
        private const string ResLoader = "CertTrail.Libs.WebView2Loader.dll";

        /// <summary>
        /// 在碰到任何 WebView2 类型之前调用一次。
        /// 注册依赖解析并解出原生库，返回原生库所在目录。
        /// </summary>
        internal static string Prepare()
        {
            if (!_registered)
            {
                AppDomain.CurrentDomain.AssemblyResolve += ResolveManaged;
                _registered = true;
            }

            return ExtractNativeLoader();
        }

        /// <summary>
        /// 把 WebView2Loader.dll 解到可写目录并返回该目录。
        ///
        /// 每次启动都校验一次大小：exe 升级后内嵌的 loader 可能变了，
        /// 旧的反而是错的那份。取"大小不一致就重写"这种粗粒度判断，
        /// 足够便宜也足够可靠。
        /// </summary>
        private static string ExtractNativeLoader()
        {
            string dir = Path.Combine(ShellPaths.UserDataDir(), "native");
            Directory.CreateDirectory(dir);
            string target = Path.Combine(dir, "WebView2Loader.dll");

            try
            {
                var asm = Assembly.GetExecutingAssembly();
                using (Stream src = asm.GetManifestResourceStream(ResLoader))
                {
                    if (src == null) return dir;   // 没嵌就退回默认探测（exe 同目录）

                    long size = src.Length;
                    var fi = new FileInfo(target);
                    if (fi.Exists && fi.Length == size) return dir;

                    using (var dst = new FileStream(target, FileMode.Create, FileAccess.Write, FileShare.Read))
                    {
                        src.CopyTo(dst);
                    }
                    Log.Write("解出 WebView2Loader.dll " + size + " B → " + dir);
                }
            }
            catch (Exception ex)
            {
                Log.Write("解出原生 loader 失败：" + ex.Message);
            }

            return dir;
        }

        /// <summary>
        /// 从内嵌资源加载 WebView2 托管程序集。
        /// 找不到内嵌资源时回退到 exe 同目录（便于开发期直接换 dll 调试）。
        /// </summary>
        private static Assembly ResolveManaged(object sender, ResolveEventArgs args)
        {
            try
            {
                string name = new AssemblyName(args.Name).Name;
                string resource = null;

                if (name == "Microsoft.Web.WebView2.Core") resource = ResCore;
                else if (name == "Microsoft.Web.WebView2.WinForms") resource = ResWinForms;
                else return null;

                var asm = Assembly.GetExecutingAssembly();
                using (Stream src = asm.GetManifestResourceStream(resource))
                {
                    if (src == null) return null;
                    using (var ms = new MemoryStream())
                    {
                        src.CopyTo(ms);
                        lock (Loaded)
                        {
                            Assembly existing;
                            if (Loaded.TryGetValue(name, out existing)) return existing;
                            return Loaded[name] = Assembly.Load(ms.ToArray());
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                // 这里绝不能抛：在解析过程中抛异常会让 CLR 直接终止进程
                try { Log.Write("加载 " + args.Name + " 失败：" + ex.Message); } catch { }
                return null;
            }
        }
    }
}

