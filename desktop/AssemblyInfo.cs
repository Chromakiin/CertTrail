// 证迹 CertTrail —— 程序集信息
//
// 这里的内容就是 Windows 在「属性 → 详细信息」里显示的「发行者」相关字段，
// 也会出现在任务管理器、UAC 提示、以及资源管理器的描述里。
// 它们不是加密签名的数字证书 —— 那只由 CA 签发的代码签名证书决定；
// 但把公司/产品信息填对，文件属性的「版权」「产品名称」等就不会是空白，
// 也不会显示成 "Microsoft" 或未知。

using System.Reflection;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("证迹 · 证件维护与考取追踪")]
[assembly: AssemblyDescription("本地优先的证件维护与考取追踪工具。数据只保存在本机。")]
[assembly: AssemblyProduct("证迹 CertTrail")]
[assembly: AssemblyCompany("Chromakiin")]
[assembly: AssemblyCopyright("Copyright © 2026 Chromakiin")]
[assembly: AssemblyTrademark("CertTrail")]

// 版本号：主.次.修订.构建
// FileVersion 是资源管理器里看到的「文件版本」；AssemblyVersion 是程序集身份。
[assembly: AssemblyVersion("1.31.0.0")]
[assembly: AssemblyFileVersion("1.31.0.0")]
[assembly: AssemblyInformationalVersion("1.31.0")]

[assembly: ComVisible(false)]
[assembly: Guid("7c1f3a52-9e04-4b6d-8a71-2d5c8f0e6b93")]
