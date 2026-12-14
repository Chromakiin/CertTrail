// 嵌入资源容器：把前端所有文件打进一个 bundle，路径由我们自己控制。
//
// 为什么不直接把每个文件单独作为嵌入资源：csc 在声明资源名时对路径分隔符的
// 处理在不同版本上并不一致（有的把 '/' 保留，有的替换成 '.'），
// 事后靠"猜"还原路径既脆弱又难调试 —— 一旦猜错就是白屏。
// 用一个显式的容器格式，路径是数据的一部分，不依赖编译器行为。
//
// 格式（小端）：
//   magic   "CTB1"            4 字节
//   count   int32             文件数
//   repeat count 次：
//     pathLen   int32
//     path      UTF-8，'/' 分隔的相对路径
//     dataLen   int32
//     data      原始字节
//
// 打包端在 scripts/build-exe.mjs 里写（Node 实现），
// 读取端在这里（.NET 实现），两边共用同一份格式说明。

using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;

namespace CertTrail
{
    internal static class Bundle
    {
        internal const string ResourceName = "CertTrail.WebBundle";
        private static readonly byte[] Magic = { (byte)'C', (byte)'T', (byte)'B', (byte)'1' };

        /// <summary>
        /// 把嵌入的前端资源解到本地目录，返回该目录。
        ///
        /// 为什么必须落盘：WebView2 的 SetVirtualHostNameToFolderMapping 只接受真实文件夹。
        /// 为什么每次启动都可能重解：解出来也就 400KB 左右，"只解一次"会让升级后看到旧代码。
        /// 用内容指纹做戳，内容没变就跳过 —— 既避免无谓重写，也不会漏掉升级。
        /// </summary>
        internal static string ExtractAssets()
        {
            string root = ShellPaths.ResourceRoot();
            var asm = Assembly.GetExecutingAssembly();

            string stamp = asm.GetName().Version + ":" + Signature(asm);
            string stampFile = Path.Combine(root, ".stamp");

            if (File.Exists(stampFile) && File.Exists(Path.Combine(root, "index.html")))
            {
                try
                {
                    if (File.ReadAllText(stampFile).Trim() == stamp) return root;
                }
                catch { }
            }

            try { if (Directory.Exists(root)) Directory.Delete(root, true); } catch { }
            Directory.CreateDirectory(root);

            ExtractTo(asm, root);

            try { File.WriteAllText(stampFile, stamp); } catch { }
            return root;
        }

        /// <summary>把 bundle 解到目标目录。返回解出的文件数。</summary>
        internal static int ExtractTo(Assembly asm, string targetDir)
        {
            using (Stream stream = asm.GetManifestResourceStream(ResourceName))
            {
                if (stream == null)
                {
                    throw new InvalidOperationException(
                        "exe 内没有找到前端资源（" + ResourceName + "）。程序可能不完整，请重新下载。");
                }

                using (var reader = new BinaryReader(stream, Encoding.UTF8))
                {
                    byte[] magic = reader.ReadBytes(4);
                    if (magic.Length != 4 || magic[0] != Magic[0] || magic[1] != Magic[1]
                        || magic[2] != Magic[2] || magic[3] != Magic[3])
                    {
                        throw new InvalidOperationException("前端资源容器格式不正确。");
                    }

                    int count = reader.ReadInt32();
                    int written = 0;

                    for (int i = 0; i < count; i++)
                    {
                        string rel = Encoding.UTF8.GetString(reader.ReadBytes(reader.ReadInt32()));
                        int length = reader.ReadInt32();
                        byte[] data = reader.ReadBytes(length);
                        if (data.Length != length)
                        {
                            throw new InvalidOperationException("前端资源被截断：" + rel);
                        }

                        string path = Path.Combine(targetDir, rel.Replace('/', Path.DirectorySeparatorChar));

                        // 防目录穿越：容器虽然是自己打的，但解析仍不该信任外部字节
                        string full = Path.GetFullPath(path);
                        if (!full.StartsWith(Path.GetFullPath(targetDir), StringComparison.OrdinalIgnoreCase))
                        {
                            continue;
                        }

                        Directory.CreateDirectory(Path.GetDirectoryName(full));
                        File.WriteAllBytes(full, data);
                        written++;
                    }

                    return written;
                }
            }
        }

        /// <summary>
        /// bundle 的短指纹（长度 + 前 64 字节的哈希）。
        /// 用于判断"已解出的内容是否就是当前 exe 里的内容"，避免每次启动重写。
        /// </summary>
        internal static string Signature(Assembly asm)
        {
            try
            {
                using (Stream s = asm.GetManifestResourceStream(ResourceName))
                {
                    if (s == null) return "0";
                    using (var sha = SHA256.Create())
                    {
                        byte[] hash = sha.ComputeHash(s);
                        return s.Length + "-" + BitConverter.ToString(hash).Replace("-", "").Substring(0, 16);
                    }
                }
            }
            catch
            {
                return "0";
            }
        }
    }
}
