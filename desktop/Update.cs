using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Threading.Tasks;

namespace CertTrail {
    internal static class Update {
        public sealed class Asset {
            public string name {get;set;}
            public string digest {get;set;}
        }
        public sealed class Release {
            public string tag_name {get;set;}
            public Asset[] assets {get;set;}
            public bool draft {get;set;}
            public bool prerelease {get;set;}
        }
        static bool ConfirmUpdate(Form owner,string status) {
            using(var dialog=new Form {
                Text="检查更新",FormBorderStyle=FormBorderStyle.FixedDialog,
                AutoScaleMode=AutoScaleMode.Font,StartPosition=FormStartPosition.CenterParent,
                MinimizeBox=false,MaximizeBox=false,ShowInTaskbar=false,AutoSize=true,
                AutoSizeMode=AutoSizeMode.GrowAndShrink,Padding=new Padding(16),Font=owner.Font
            }){
                var body=new FlowLayoutPanel {AutoSize=true,FlowDirection=FlowDirection.TopDown,WrapContents=false};
                body.Controls.Add(new Label {AutoSize=true,Text=status+"\n\n确认后将下载并校验新版，替换当前程序并重启。\n建议先备份档案。"});
                var actions=new FlowLayoutPanel {AutoSize=true,Anchor=AnchorStyles.Right,Padding=new Padding(0,12,0,0)};
                var cancel=new Button {Text="取消",AutoSize=true,DialogResult=DialogResult.Cancel};
                actions.Controls.Add(cancel);
                actions.Controls.Add(new Button {Text="确认更新",AutoSize=true,DialogResult=DialogResult.OK});
                body.Controls.Add(actions);
                dialog.Controls.Add(body);
                dialog.CancelButton=cancel;
                return dialog.ShowDialog(owner)==DialogResult.OK;
            }
        }
        internal static async Task<Release> Latest(WebClient client,Version local) {
            try {
                var json=System.Text.Encoding.UTF8.GetString(await client.DownloadDataTaskAsync(new Uri("https://api.github.com/repos/Chromakiin/CertTrail/releases/latest")));
                var result=new JavaScriptSerializer().Deserialize<Release>(json);
                if(result.draft||result.prerelease||!System.Text.RegularExpressions.Regex.IsMatch(result.tag_name,@"^v[0-9]+\.[0-9]+\.[0-9]+$"))throw new InvalidDataException();
                return result;
            } catch(WebException) {  }
            return await FromPage(client,local);
        }
        static async Task<Release> FromPage(WebClient client,Version local) {
                // The public release page remains available when the API quota is exhausted.
                const string root="https://github.com/Chromakiin/CertTrail/releases/";
                var request=(HttpWebRequest)WebRequest.Create(root+"latest");
                request.UserAgent="CertTrail/"+local.ToString(3);
                request.AllowAutoRedirect=false;
                string location;
                using(var response=(HttpWebResponse)await request.GetResponseAsync()){
                    location=response.Headers["Location"];
                }
                Uri target;
                if(String.IsNullOrEmpty(location)||!Uri.TryCreate(new Uri(root),location,out target)
                    ||!target.AbsoluteUri.StartsWith(root+"tag/",StringComparison.Ordinal))throw new InvalidDataException();
                string tag=target.AbsoluteUri.Substring((root+"tag/").Length);
                if(!System.Text.RegularExpressions.Regex.IsMatch(tag,@"^v[0-9]+\.[0-9]+\.[0-9]+$"))throw new InvalidDataException();
                var result=new Release {tag_name=tag,assets=new Asset[0]};
                if(new Version(tag.Substring(1))<=new Version(local.ToString(3)))return result;
                string name="CertTrail-"+tag.Substring(1)+".exe";
                client.Headers["User-Agent"]=request.UserAgent;
                string html;
                try { html=await client.DownloadStringTaskAsync(new Uri(root+"expanded_assets/"+tag)); }
                catch(WebException){return result;}
                foreach(string row in html.Split(new[]{"</li>"},StringSplitOptions.None)){
                    if(!row.Contains("href=\"/Chromakiin/CertTrail/releases/download/"+tag+"/"+name+"\""))continue;
                    var match=System.Text.RegularExpressions.Regex.Match(row,@">sha256:[a-f0-9]{64}<");
                    if(match.Success)result.assets=new[]{new Asset {name=name,digest=match.Value.Trim('>','<')}};
                    break;
                }
                return result;
        }
        static bool busy;
        public static async Task Check(Form owner) {
            if(busy)return;
            busy=true;
            string temp=null;
            string stage="查询最新版本";
            string status="当前版本　v"+typeof(Update).Assembly.GetName().Version.ToString(3)+"\n最新版本　暂时无法获取";
            try {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                using(var client=new WebClient()){
                    var local=typeof(Update).Assembly.GetName().Version;
                    client.Headers["User-Agent"]="CertTrail/"+local.ToString(3);
                    var release=await Latest(client,local);
                    var ver=new Version(release.tag_name.Substring(1));
                    status="当前版本　v"+local.ToString(3)+"\n最新版本　"+release.tag_name;
                    if(owner.IsDisposed)return;
                    if(ver<=new Version(local.ToString(3))){
                        MessageBox.Show(owner,status+"\n当前无需升级。","检查更新");return;
                    }
                    string name="CertTrail-"+ver+".exe";
                    var asset=Array.Find(release.assets??new Asset[0],a=>a.name==name);
                    if(asset==null||!System.Text.RegularExpressions.Regex.IsMatch(asset.digest??"",@"^sha256:[0-9a-f]{64}$")){
                        MessageBox.Show(owner,status+"\n尚无可校验的 Windows 安装包。","检查更新");return;
                    }
                    if(!ConfirmUpdate(owner,status))return;
                    string app=Application.ExecutablePath;
                    string stamp=Guid.NewGuid().ToString("N");
                    temp=app+"."+stamp+".download";
                    string backup=app+"."+stamp+".bak";
                    owner.Enabled=false;
                    owner.Text="证迹 · 正在下载更新";
                    stage="下载更新";
                    await client.DownloadFileTaskAsync(new Uri("https://github.com/Chromakiin/CertTrail/releases/download/"+release.tag_name+"/"+name),temp);
                    stage="校验安装包";
                    using(var file=File.OpenRead(temp))
                    using(var hash=SHA256.Create()){
                        string digest="sha256:"+BitConverter.ToString(hash.ComputeHash(file)).Replace("-","").ToLowerInvariant();
                        if(asset.digest!=digest)throw new InvalidDataException();
                    }
                    if(owner.IsDisposed)return;
                    stage="替换并重启程序";
                    File.Move(app,backup);
                    try {
                        File.Move(temp,app);
                        Process.Start(new ProcessStartInfo(app){UseShellExecute=false});
                    } catch {
                        if(File.Exists(app)&&!File.Exists(temp))File.Move(app,temp);
                        if(!File.Exists(app))File.Move(backup,app);
                        throw;
                    }
                    owner.Close();
                }
            } catch(Exception error) {
                var web=error as WebException;
                var response=web==null?null:web.Response as HttpWebResponse;
                string reason=response!=null?"GitHub 返回 HTTP "+(int)response.StatusCode:
                    web!=null?"无法连接 GitHub，请检查网络后重试（"+web.Status+"）":
                    error is UnauthorizedAccessException?"请检查程序所在目录的写入权限":
                    error is InvalidDataException?"版本信息或安装包校验值不匹配，已停止更新":error.Message;
                if(!owner.IsDisposed)MessageBox.Show(owner,status+"\n\n"+stage+"失败。"+reason,"检查更新");
            } finally {
                busy=false;
                if(!owner.IsDisposed){owner.Enabled=true;owner.Text=Program.AppTitle;}
                if(temp!=null)try{File.Delete(temp);}catch(IOException){}
            }
        }
    }
}



