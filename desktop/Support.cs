// 日志与路径：不引用任何 WebView2 类型。
//
// 单独成文件是必须的：这个类会在「依赖还没注册」的最早期被调用
// （解出 loader 时要记日志）。如果它和 WebView2 的代码待在同一个类里，
// 光是加载这个类就会触发对 WebView2 程序集的解析 —— 那时解析器还没装好，
// 于是直接失败。

using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Text;

namespace CertTrail
{
    internal static class Log
    {
        internal static void Write(string message)
        {
            try
            {
                string path = ShellPaths.LogFile();
                Directory.CreateDirectory(Path.GetDirectoryName(path));

                // 超过 256KB 就重开，避免长期使用后无限增长
                var fi = new FileInfo(path);
                if (fi.Exists && fi.Length > 256 * 1024) fi.Delete();

                File.AppendAllText(path,
                    DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + message + Environment.NewLine,
                    Encoding.UTF8);
            }
            catch { }

            try { System.Diagnostics.Debug.WriteLine("[CertTrail] " + message); } catch { }
        }
    }

    internal static class ShellPaths
    {
        private static string _dataRoot;

        /// <summary>
        /// 数据根目录，按顺序挑第一个可写的位置：
        ///   %LOCALAPPDATA%\CertTrail
        ///   %USERPROFILE%\CertTrail
        ///   %TEMP%\CertTrail
        ///   exe 同目录\CertTrailData
        ///
        /// 不走"首选失败就报错"：企业环境里 AppData 可能被策略锁定，
        /// 那种情况下程序应该还能用，而不是弹一个用户无法处理的错误。
        /// 选的这个目录会写进日志，方便定位数据到底存哪了。
        /// </summary>
        internal static string UserDataDir()
        {
            if (_dataRoot != null) return _dataRoot;

            var candidates = new List<string>();

            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            if (!string.IsNullOrEmpty(local)) candidates.Add(Path.Combine(local, "CertTrail"));

            string profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
            if (!string.IsNullOrEmpty(profile)) candidates.Add(Path.Combine(profile, "CertTrail"));

            candidates.Add(Path.Combine(Path.GetTempPath(), "CertTrail"));

            try
            {
                string exeDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
                if (!string.IsNullOrEmpty(exeDir)) candidates.Add(Path.Combine(exeDir, "CertTrailData"));
            }
            catch { }

            foreach (string dir in candidates)
            {
                try
                {
                    Directory.CreateDirectory(dir);
                    // CreateDirectory 成功不代表可写（可能是只读挂载），真写一次才算数
                    string probe = Path.Combine(dir, ".write-probe");
                    File.WriteAllText(probe, "ok");
                    File.Delete(probe);

                    _dataRoot = dir;
                    return dir;
                }
                catch { /* 换下一个 */ }
            }

            // 全都不行：退回临时目录，至少让程序能起来（数据不保证留存）
            _dataRoot = Path.Combine(Path.GetTempPath(), "CertTrail");
            try { Directory.CreateDirectory(_dataRoot); } catch { }
            return _dataRoot;
        }

        internal static string WebViewProfileDir() { return Path.Combine(UserDataDir(), "WebView2"); }

        internal static string LogFile() { return Path.Combine(UserDataDir(), "launcher.log"); }

        internal static string WindowStateFile() { return Path.Combine(UserDataDir(), "window.txt"); }

        internal static string ResourceRoot() { return Path.Combine(UserDataDir(), "web"); }
    }
}
