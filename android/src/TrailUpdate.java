package io.github.chromakiin.certtrail;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Settings;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Locale;
import org.json.*;

final class TrailUpdate {
    private final MainActivity host;
    private final String repo="https://github.com/Chromakiin/CertTrail/releases/download/";
    private static final String mirror="https://gitee.com/chromakiin/CertTrail/releases/download/";
    private String checkedTag="",checkedDigest="",checkedSource="";
    private boolean busy;
    private long pending=-1;
    TrailUpdate(MainActivity a){host=a;}
    private void ui(Runnable task){
        host.runOnUiThread(()->{if(!host.isFinishing()&&!host.isDestroyed())task.run();});
    }
    private void notice(String text){
        ui(()->{busy=false;new AlertDialog.Builder(host).setTitle("检查更新").setMessage(text)
            .setPositiveButton("知道了",null).show();});
    }
    private int compare(String a,String b){
        String[] x=a.split("\\."),y=b.split("\\.");
        for(int i=0;i<3;i++){
            int diff=Integer.compare(Integer.parseInt(x[i]),Integer.parseInt(y[i]));
            if(diff!=0)return diff;
        }
        return 0;
    }
    private HttpURLConnection connect(String url,String local)throws IOException{
        HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
        c.setConnectTimeout(6000);c.setReadTimeout(10000);c.setInstanceFollowRedirects(false);
        c.setRequestProperty("User-Agent","CertTrail/"+local);
        return c;
    }
    private String read(String url,String local)throws IOException{
        HttpURLConnection c=connect(url,local);
        StringBuilder data=new StringBuilder();
        try(BufferedReader in=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"))){
            String line;while((line=in.readLine())!=null){data.append(line).append((char)10);if(data.length()>2000000)throw new IOException();}
        }finally{c.disconnect();}
        return data.toString();
    }
    private JSONObject latest(String local)throws Exception{
        try{return new JSONObject(read("https://api.github.com/repos/Chromakiin/CertTrail/releases/latest",local));}
        catch(IOException unavailable){
            String root="https://github.com/Chromakiin/CertTrail/releases/";
            HttpURLConnection c=connect(root+"latest",local);
            String location;
            try{c.getResponseCode();location=c.getHeaderField("Location");}finally{c.disconnect();}
            if(location==null||!location.startsWith(root+"tag/"))throw unavailable;
            String tag=location.substring((root+"tag/").length());
            if(!tag.matches("v[0-9]+\\.[0-9]+\\.[0-9]+"))throw unavailable;
            JSONArray assets=new JSONArray();
            JSONObject result=new JSONObject().put("tag_name",tag).put("draft",false).put("prerelease",false).put("assets",assets);
            if(compare(tag.substring(1),local)<=0)return result;
            String name="CertTrail-"+tag.substring(1)+".apk";
            String html=read(root+"expanded_assets/"+tag,local);
            for(String row:html.split("</li>")){
                if(!row.contains("href=\"/Chromakiin/CertTrail/releases/download/"+tag+"/"+name+"\""))continue;
                java.util.regex.Matcher m=java.util.regex.Pattern.compile(">(sha256:[a-f0-9]{64})<").matcher(row);
                if(m.find())assets.put(new JSONObject().put("name",name).put("digest",m.group(1)));
                break;
            }
            return result;
        }
    }
    private void result(String phase,String tag,String info){
        ui(()->{busy=false;host.updateStatus(phase,tag,0,info);});
    }
    private JSONObject gitee(String local)throws Exception{
        JSONObject release=new JSONObject(read("https://gitee.com/api/v5/repos/chromakiin/CertTrail/releases/latest",local));
        String tag=release.getString("tag_name");
        if(!tag.matches("v[0-9]+[.][0-9]+[.][0-9]+")||release.optBoolean("draft")||release.optBoolean("prerelease"))throw new IOException();
        release.put("draft",false).put("prerelease",false);
        if(compare(tag.substring(1),local)<=0)return release;
        String name="CertTrail-"+tag.substring(1)+".apk";
        JSONArray entries=release.getJSONArray("assets");
        boolean found=false;
        for(int i=0;i<entries.length();i++)if(name.equals(entries.getJSONObject(i).optString("name")))found=true;
        if(!found)throw new IOException();
        String sums=release.optString("body","");
        java.util.regex.Pattern rule=java.util.regex.Pattern.compile("(?im)^([0-9a-f]{64}) +"+java.util.regex.Pattern.quote(name)+" *$");
        java.util.regex.Matcher match=rule.matcher(sums);
        if(!match.find()){
            match=rule.matcher(read(mirror+tag+"/SHA256SUMS.txt",local));
            if(!match.find())throw new IOException();
        }
        return release.put("assets",new JSONArray().put(new JSONObject().put("name",name).put("digest","sha256:"+match.group(1).toLowerCase(Locale.ROOT))));
    }
    void check(String requested,String source,boolean auto){
        if(busy)return;
        if(!requested.isEmpty()){
            if(!requested.equals(checkedTag)||!source.equals(checkedSource)||checkedDigest.isEmpty()){
                result("error","","版本信息已变化，请重新检查。");return;
            }
            download(checkedTag,"CertTrail-"+checkedTag.substring(1)+".apk",checkedDigest,source,auto);
            return;
        }
        checkedTag=checkedDigest=checkedSource="";
        busy=true;
        new Thread(()->{
            try{
                String local=host.getPackageManager().getPackageInfo(host.getPackageName(),0).versionName;
                JSONObject release="gitee".equals(source)?gitee(local):latest(local);
                String tag=release.getString("tag_name");
                if(!tag.matches("v[0-9]+\\.[0-9]+\\.[0-9]+")||release.getBoolean("draft")||release.getBoolean("prerelease"))throw new IOException();
                String summary="当前版本　v"+local+"\n最新版本　"+tag;
                if(compare(tag.substring(1),local)<=0){result("current",tag,"");return;}
                String name="CertTrail-"+tag.substring(1)+".apk";
                JSONArray assets=release.getJSONArray("assets");
                for(int i=0;i<assets.length();i++){
                    JSONObject item=assets.getJSONObject(i);
                    if(!name.equals(item.getString("name")))continue;
                    String digest=item.optString("digest","");
                    if(!digest.matches("sha256:[0-9a-f]{64}")){result("error",tag,"尚无可校验的安卓安装包。");return;}
                    ui(()->{
                        busy=false;
                        checkedTag=tag;checkedSource=source;checkedDigest=digest;
                        host.updateStatus("ready",tag,0,"");
                    });
                    return;
                }
                result("error",tag,"尚未提供安卓安装包。");
            }catch(Exception e){result("error","","检查失败，请检查网络或稍后重试。");}
        }).start();
    }
    private DownloadManager manager(){return (DownloadManager)host.getSystemService(Context.DOWNLOAD_SERVICE);}
    private void download(String tag,String name,String digest,String source,boolean auto){
        if(busy)return;
        busy=true;
        new Thread(()->{
            long id=-1;
            try{
                DownloadManager dm=manager();
                DownloadManager.Request req=new DownloadManager.Request(Uri.parse(("gitee".equals(source)?mirror:repo)+tag+"/"+name));
                req.setTitle("证迹 "+tag).setMimeType("application/vnd.android.package-archive");
                id=dm.enqueue(req);
                for(int tries=0;tries<600;tries++){
                    Thread.sleep(1000);
                    try(Cursor cur=dm.query(new DownloadManager.Query().setFilterById(id))){
                        if(cur==null||!cur.moveToFirst())throw new IOException();
                        int status=cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        if(status==DownloadManager.STATUS_FAILED)throw new IOException();
                        if(status!=DownloadManager.STATUS_SUCCESSFUL){
                            long size=cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                            long done=cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                            host.updateStatus("download",tag,size>0?(int)(100*done/size):0,"");
                            continue;
                        }
                        host.updateStatus("verify",tag,100,"");
                    }
                    MessageDigest md=MessageDigest.getInstance("SHA-256");
                    try(InputStream in=host.getContentResolver().openInputStream(dm.getUriForDownloadedFile(id))){
                        byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)md.update(buf,0,n);
                    }
                    StringBuilder hash=new StringBuilder("sha256:");
                    for(byte b:md.digest())hash.append(String.format(Locale.ROOT,"%02x",b&255));
                    if(!digest.equals(hash.toString()))throw new IOException();
                    final long ready=id;
                    ui(()->{pending=ready;host.updateStatus("ready",tag,0,"已校验，请按系统提示安装。");install(true);});return;
                }
                throw new IOException();
            }catch(Exception e){
                if(id>=0)try{manager().remove(id);}catch(Exception ignored){}
                if(auto&&"github".equals(source)){
                    ui(()->{
                        busy=false;
                        host.updateStatus("download",tag,0,"正在尝试 Gitee 同版本安装包…");
                        download(tag,name,digest,"gitee",false);
                    });
                }else result("error",tag,"下载或完整性校验失败，未安装。请重试。");
            }
        }).start();
    }
    void install(boolean prompt){
        if(pending<0)return;
        try{
            if(!host.getPackageManager().canRequestPackageInstalls()){
                if(prompt){
                    host.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+host.getPackageName())),684);
                    return;
                }
                notice("未授权安装，已取消升级。");return;
            }
            Uri apk=manager().getUriForDownloadedFile(pending);
            host.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(apk,"application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        }catch(Exception e){notice("无法打开系统安装器，请从 GitHub 发布页手动升级。");}
        finally{if(!prompt||host.getPackageManager().canRequestPackageInstalls()){pending=-1;busy=false;}}
    }
}
