// 原生 loader 定位。
//
// 单独成类而不是塞进 Bootstrap：Bootstrap 里的 AssemblyResolve 处理器
// 必须在"程序集还不存在"的时刻运行，那个类不能带任何 WebView2 的类型依赖。
// 这个方法体的确引用了 WebView2，但它只在依赖装好之后才被 JIT —— 方法体的
// 类型解析是懒的，所以安全。
//
// 为什么要显式指定：WebView2Loader.dll 默认只在 exe 同目录或 PATH 里找。
// 本项目把它嵌进 exe、启动时解到数据目录，因此必须告诉运行库去那里找，
// 否则用户复制单个 exe 到别的位置就会报"找不到 WebView2Loader.dll"。

using System;
using Microsoft.Web.WebView2.Core;

namespace CertTrail
{
    internal static class NativeInit
    {
        internal static void SetLoaderPath(string dir)
        {
            if (string.IsNullOrEmpty(dir)) return;
            try
            {
                CoreWebView2Environment.SetLoaderDllFolderPath(dir);
            }
            catch (Exception ex)
            {
                Log.Write("设置 loader 目录失败（改用默认探测）：" + ex.Message);
            }
        }
    }
}
