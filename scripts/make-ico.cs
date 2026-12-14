using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

/// <summary>
/// 把一张 PNG 转成多尺寸 .ico。ICO 容器支持直接内嵌 PNG（Vista 起），
/// 这里为每个尺寸单独存一份 PNG，Windows 会按场景挑最合适的那个。
/// 单独写成小工具而不是塞进打包脚本，是因为只有 .NET 能可靠地做高质量缩放。
/// </summary>
internal static class MakeIco
{
    private static int Main(string[] args)
    {
        if (args.Length < 2)
        {
            Console.Error.WriteLine("用法: make-ico <源 PNG> <目标 ICO>");
            return 1;
        }

        string source = args[0];
        string target = args[1];
        int[] sizes = { 16, 24, 32, 48, 64, 128, 256 };

        var pngs = new List<byte[]>();
        using (Image img = Image.FromFile(source))
        {
            foreach (int size in sizes)
            {
                using (var bmp = new Bitmap(size, size, PixelFormat.Format32bppArgb))
                {
                    using (Graphics g = Graphics.FromImage(bmp))
                    {
                        g.Clear(Color.Transparent);
                        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
                        g.SmoothingMode = SmoothingMode.HighQuality;
                        g.DrawImage(img, 0, 0, size, size);
                    }

                    using (var ms = new MemoryStream())
                    {
                        bmp.Save(ms, ImageFormat.Png);
                        pngs.Add(ms.ToArray());
                    }
                }
            }
        }

        using (var fs = new FileStream(target, FileMode.Create, FileAccess.Write))
        using (var w = new BinaryWriter(fs))
        {
            // ICONDIR
            w.Write((ushort)0);              // reserved
            w.Write((ushort)1);              // type = icon
            w.Write((ushort)sizes.Length);   // count

            // ICONDIRENTRY * n
            int offset = 6 + 16 * sizes.Length;
            for (int i = 0; i < sizes.Length; i++)
            {
                int s = sizes[i];
                w.Write((byte)(s >= 256 ? 0 : s));   // width  (0 表示 256)
                w.Write((byte)(s >= 256 ? 0 : s));   // height
                w.Write((byte)0);                    // 调色板颜色数
                w.Write((byte)0);                    // reserved
                w.Write((ushort)1);                  // planes
                w.Write((ushort)32);                 // bpp
                w.Write(pngs[i].Length);             // 数据长度
                w.Write(offset);                     // 数据偏移
                offset += pngs[i].Length;
            }

            foreach (byte[] data in pngs) w.Write(data);
        }

        Console.WriteLine("✓ " + Path.GetFileName(target) + "  " + sizes.Length + " 个尺寸  "
                          + new FileInfo(target).Length + " B");
        return 0;
    }
}
