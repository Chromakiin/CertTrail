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
            public string body {get;set;}
            public string tag_name {get;set;}
            public Asset[] assets {get;set;}
            public bool draft {get;set;}
            public bool prerelease {get;set;}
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
        const string GitHub="https://github.com/Chromakiin/CertTrail/releases/download/";
        const string Gitee="https://gitee.com/chromakiin/CertTrail/releases/download/";
        static Release confirmed;
        static string confirmedSource;
        static async Task<Release> Mirror(WebClient client,Version local){
            client.Encoding=System.Text.Encoding.UTF8;
            var json=await client.DownloadStringTaskAsync(new Uri("https://gitee.com/api/v5/repos/chromakiin/CertTrail/releases/latest"));
            var release=new JavaScriptSerializer().Deserialize<Release>(json);
            if(release==null||release.draft||release.prerelease||!System.Text.RegularExpressions.Regex.IsMatch(release.tag_name??"",@"^v[0-9]+[.][0-9]+[.][0-9]+\z"))throw new InvalidDataException();
            var version=new Version(release.tag_name.Substring(1));
            if(version<=new Version(local.ToString(3)))return release;
            string name="CertTrail-"+version+".exe";
            var asset=Array.Find(release.assets??new Asset[0],x=>x!=null&&x.name==name);
            if(asset==null)throw new InvalidDataException();
            var pattern=new System.Text.RegularExpressions.Regex(@"(?im)^([0-9a-f]{64}) +"+System.Text.RegularExpressions.Regex.Escape(name)+@" *\r?$");
            var match=pattern.Match(release.body??"");
            if(!match.Success)match=pattern.Match(await client.DownloadStringTaskAsync(new Uri(Gitee+release.tag_name+"/SHA256SUMS.txt")));
            if(!match.Success)throw new InvalidDataException();
            asset.digest="sha256:"+match.Groups[1].Value.ToLowerInvariant();
            return release;
        }
        public static async Task Check(Shell owner,string requested,string source,bool auto,Action<string,string,int,string> report) {
            if(busy)return;
            busy=true;
            string temp=null;
            string stage="查询最新版本";
            try {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                using(var client=new WebClient()){
                    var local=typeof(Update).Assembly.GetName().Version;
                    client.Headers["User-Agent"]="CertTrail/"+local.ToString(3);
                    Release release;
                    if(String.IsNullOrEmpty(requested)){
                        confirmed=null;
                        var query=source=="gitee"?Mirror(client,local):Latest(client,local);
                        if(await Task.WhenAny(query,Task.Delay(15000))!=query){
                            client.CancelAsync();
                            throw new TimeoutException("查询超时");
                        }
                        release=await query;
                    }else{
                        release=confirmed;
                        if(release==null||source!=confirmedSource||release.tag_name!=requested)throw new InvalidDataException();
                    }
                    var ver=new Version(release.tag_name.Substring(1));
                    if(owner.IsDisposed)return;
                    if(ver<=new Version(local.ToString(3))){
                        report("current",release.tag_name,0,"");return;
                    }
                    string name="CertTrail-"+ver+".exe";
                    var asset=Array.Find(release.assets??new Asset[0],a=>a.name==name);
                    if(asset==null||!System.Text.RegularExpressions.Regex.IsMatch(asset.digest??"",@"^sha256:[0-9a-f]{64}$")){
                        report("error",release.tag_name,0,"尚无可校验的 Windows 安装包。");return;
                    }
                    if(requested!=release.tag_name){confirmed=release;confirmedSource=source;report("ready",release.tag_name,0,"");return;}
                    client.DownloadProgressChanged+=(sender,e)=>{if(!owner.IsDisposed)report("download",release.tag_name,e.ProgressPercentage,"");};
                    string app=Application.ExecutablePath;
                    string stamp=Guid.NewGuid().ToString("N");
                    temp=app+"."+stamp+".download";
                    string backup=app+"."+stamp+".bak";
                    owner.Enabled=false;
                    owner.Text="证迹 · 正在下载更新";
                    stage="下载更新";
                    var suffix=release.tag_name+"/"+name;
                    bool retryMirror=false;
                    try{
                        var transfer=client.DownloadFileTaskAsync(new Uri((source=="gitee"?Gitee:GitHub)+suffix),temp);
                        if(await Task.WhenAny(transfer,Task.Delay(180000))!=transfer)client.CancelAsync();
                        await transfer;
                    }catch(Exception failed){
                        if(!auto||source!="github"||(!(failed is WebException)&&!(failed is OperationCanceledException)))throw;
                        retryMirror=true;
                    }
                    if(retryMirror){
                        report("download",release.tag_name,0,"正在尝试 Gitee 同版本安装包…");
                        await client.DownloadFileTaskAsync(new Uri(Gitee+suffix),temp);
                    }
                    stage="校验安装包";report("verify",release.tag_name,100,"");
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
                    owner.CloseAfterUpdate();
                }
            } catch(Exception error) {
                var web=error as WebException;
                var response=web==null?null:web.Response as HttpWebResponse;
                string reason=response!=null?"GitHub 返回 HTTP "+(int)response.StatusCode:
                    web!=null?"无法连接 GitHub，请检查网络后重试（"+web.Status+"）":
                    error is UnauthorizedAccessException?"请检查程序所在目录的写入权限":
                    error is InvalidDataException?"版本信息或安装包校验值不匹配，已停止更新":error.Message;
                if(!owner.IsDisposed)report("error","",0,stage+"失败。"+reason);
            } finally {
                busy=false;
                if(!owner.IsDisposed){owner.Enabled=true;owner.Text=Program.AppTitle;}
                if(temp!=null)try{File.Delete(temp);}catch(IOException){}
            }
        }
    }
}



