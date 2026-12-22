package io.github.chromakiin.certtrail;

import android.app.*;
import android.content.*;
import java.time.*;
import org.json.JSONObject;
import android.content.Intent;
import android.net.Uri;
import android.os.*;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

/** Single bundled origin. WebView stays offline. The native updater contacts GitHub on request. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final String HOME="https://"+HOST+"/index.html";
    private static final int PICK=11, SAVE=12;
    private WebView web;
    void updateStatus(String phase,String tag,int pct,String detail){
        runOnUiThread(()->{if(web!=null&&!isFinishing()&&!isDestroyed())web.evaluateJavascript("window.ctUpdate && window.ctUpdate("+JSONObject.quote(phase)+","+JSONObject.quote(tag)+","+pct+","+JSONObject.quote(detail)+")",null);});
    }
    private final TrailUpdate updater=new TrailUpdate(this);
    private ValueCallback<Uri[]> picker;
    private final Exporter exporter=new Exporter();
    private final ExecutorService io=Executors.newSingleThreadExecutor();

    public void onCreate(Bundle state) {
        super.onCreate(state);
        calendar=new TrailCalendar(this,io);
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(0xfff6f5f1);
        web=new WebView(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null)c.setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        }
        setContentView(frame);
        WebSettings s=web.getSettings();
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setDomStorageEnabled(true);
        s.setJavaScriptEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(exporter,"CertTrailAndroid");
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                return !HOME.equals(req.getUrl().buildUpon().fragment(null).build().toString());
            }
            public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                String p=u.getPath();
                if("https".equals(u.getScheme())&&HOST.equals(u.getAuthority())&&p!=null&&
                    !p.contains("..")&&(p.equals("/index.html")||p.equals("/manifest.webmanifest")||p.startsWith("/assets/"))){
                    try{
                        String ext=p.substring(p.lastIndexOf('.')+1);
                        String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                        if(ext.equals("js"))type="text/javascript";
                        if(ext.equals("css"))type="text/css";
                        if(ext.equals("webmanifest"))type="application/manifest+json";
                        if(ext.equals("html"))type="text/html";
                        if(type==null)type="application/octet-stream";
                        Map<String,String> headers=new HashMap<>();
                        headers.put("Cache-Control","no-store");
                        if(ext.equals("html"))headers.put("Content-Security-Policy",
                            "default-src 'self'; connect-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'; base-uri 'none'");
                        return new WebResourceResponse(type,type.startsWith("text/")?"UTF-8":null,
                            200,"OK",headers,getAssets().open(p.substring(1)));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=callback;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                if(Arrays.toString(params.getAcceptTypes()).contains("image"))
                    i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/*","application/pdf"});
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try{startActivityForResult(i,PICK);}catch(RuntimeException ex){picker=null;callback.onReceiveValue(null);note("无法打开系统文件选择器");}
                return true;
            }
        });
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::goBack);
        web.loadUrl(HOME+TrailWidget.route(this,getIntent()));
    }

    private void note(String msg){runOnUiThread(()->Toast.makeText(this,msg,Toast.LENGTH_SHORT).show());}
    private void goBack(){
        web.evaluateJavascript("(()=>{const q=s=>document.querySelector(s);if(q('.date-pop')){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true}const b=[...document.querySelectorAll('.modal__close')].pop()||q('.shell--nav-open [data-act=nav-toggle]')||q('#wizard [data-act=back]')||q('[data-act=all-domains]');if(b){b.click();return true}if(location.hash.length>2){location.hash='#/';return true}return false})()",r->{if(!"true".equals(r))moveTaskToBack(true);});
    }
    public void onBackPressed(){goBack();}

    protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==684){updater.install(false);return;}
        if(code==PICK&&picker!=null){
            ArrayList<Uri> uris=new ArrayList<>();
            if(result==RESULT_OK&&data!=null){
                if(data.getClipData()!=null){
                    for(int k=0;k<data.getClipData().getItemCount();k++)uris.add(data.getClipData().getItemAt(k).getUri());
                }else if(data.getData()!=null)uris.add(data.getData());
            }
            uris.removeIf(u->u==null||!"content".equals(u.getScheme()));
            picker.onReceiveValue(uris.isEmpty()?null:uris.toArray(new Uri[0]));picker=null;
        }
        if(code==SAVE){
            File file=exporter.take();
            if(file==null)return;
            Uri u=data!=null?data.getData():null;
            if(result!=RESULT_OK||u==null||!"content".equals(u.getScheme())){file.delete();note("已取消导出");return;}
            io.execute(()->{
                try(InputStream in=new FileInputStream(file);OutputStream out=getContentResolver().openOutputStream(u,"wt")){
                    if(out==null)throw new IOException();
                    byte[] buffer=new byte[65536];int n;
                    while((n=in.read(buffer))!=-1)out.write(buffer,0,n);
                    out.flush();
                }catch(Exception ex){note("导出失败，请检查可用空间");return;}
                finally{file.delete();}
                note("已保存到所选位置");
            });
        }
    }

    /** Only supports exporting bytes to a location confirmed by the user. */
    public static class Alerts extends BroadcastReceiver {
        public void onReceive(Context c,Intent intent){ refresh(c); TrailWidget.refresh(c); }
        static boolean allowed(Context c){
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            NotificationChannel ch=nm.getNotificationChannel("dates");
            return nm.areNotificationsEnabled() && (ch==null||ch.getImportance()!=0);
        }
        static void refresh(Context c){
            AlarmManager am=c.getSystemService(AlarmManager.class);
            PendingIntent pi=PendingIntent.getBroadcast(c,0,new Intent(c,Alerts.class),PendingIntent.FLAG_IMMUTABLE);
            SharedPreferences prefs=c.getSharedPreferences("dates",0);
            TreeSet<LocalDate> days=new TreeSet<>();
            LocalDate today=LocalDate.now();
            for(Map.Entry<String,?> entry:prefs.getAll().entrySet()){
                if(entry.getKey().equals("sent"))continue;
                try{
                    Iterator<String> keys=new JSONObject((String)entry.getValue()).keys();
                    while(keys.hasNext()){
                        LocalDate d=LocalDate.parse(keys.next());
                        if(!d.isBefore(today)&&!d.toString().equals(prefs.getString("sent","")))days.add(d);
                    }
                }catch(Exception ignored){}
            }
            am.cancel(pi);
            for(LocalDate d:days){
                long time=d.atTime(9,0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
                if(time>System.currentTimeMillis()){
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,pi);
                    break;
                }
                if(!allowed(c))continue;
                NotificationManager nm=c.getSystemService(NotificationManager.class);
                nm.createNotificationChannel(new NotificationChannel("dates","证件到期与考试",NotificationManager.IMPORTANCE_DEFAULT));
                PendingIntent open=PendingIntent.getActivity(c,1,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
                try{
                    nm.notify(501,new Notification.Builder(c,"dates").setSmallIcon(android.R.drawable.ic_popup_reminder)
                      .setContentTitle("证迹 · 日期提醒").setContentText("有证件到期或考试临近，请查看各档案的维护计划和考试追踪。")
                      .setContentIntent(open).setAutoCancel(true).build());
                    prefs.edit().putString("sent",today.toString()).apply();
                }catch(SecurityException ignored){}
            }
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code==52){calendar.permission();return;}
        Alerts.refresh(this);
        web.evaluateJavascript("window.dispatchEvent(new Event('ct-permission'))",null);
    }
    @Override protected void onResume(){super.onResume(); Alerts.refresh(this); TrailWidget.refresh(this);}
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        String route=TrailWidget.route(this,intent);
        if(!route.isEmpty()){
            web.evaluateJavascript("location.hash="+JSONObject.quote(route),null);
            return;
        }
        setIntent(intent);
        web.evaluateJavascript("window.dispatchEvent(new Event('ct-received'))",null);
    }
    private TrailCalendar calendar;
    void calendarChanged(String message){
        runOnUiThread(()->{
            if(isDestroyed()||isFinishing())return;
            web.evaluateJavascript("window.dispatchEvent(new CustomEvent('ct-calendar',{detail:"+JSONObject.quote(message)+"}))",null);
        });
    }
    public final class Exporter {
        @JavascriptInterface public boolean widgetEnabled(){return TrailWidget.enabled(MainActivity.this);}
        @JavascriptInterface public void widgetEnable(boolean on){TrailWidget.setEnabled(MainActivity.this,on);}
        @JavascriptInterface public void widgetSync(int count,String dates){TrailWidget.save(MainActivity.this,count,dates,"{}");}
        @JavascriptInterface public int widgetOptions(){return TrailWidget.options(MainActivity.this);}
        @JavascriptInterface public void widgetConfigure(int mask){TrailWidget.configure(MainActivity.this,mask);}
        @JavascriptInterface public void widgetDetails(int count,String dates,String items){TrailWidget.save(MainActivity.this,count,dates,items);}
        @JavascriptInterface public void pinWidget(){
            runOnUiThread(()->{
                try{
                    android.appwidget.AppWidgetManager m=android.appwidget.AppWidgetManager.getInstance(MainActivity.this);
                    if(m!=null&&m.isRequestPinAppWidgetSupported()&&m.requestPinAppWidget(
                        new ComponentName(MainActivity.this,TrailWidget.class),null,null))return;
                }catch(RuntimeException ignored){}
                note("请长按桌面空白处 → 小组件或添加工具 → 证迹");
            });
        }
        @JavascriptInterface public void checkUpdateFrom(String source){runOnUiThread(()->updater.check("",source,false));}
        @JavascriptInterface public void applyUpdateFrom(String tag,String source,boolean auto){runOnUiThread(()->updater.check(tag,source,auto));}
        @JavascriptInterface public boolean calendarActive(String id){return calendar.active(id);}
        @JavascriptInterface public String calendarStatus(String id){return calendar.status(id);}
        @JavascriptInterface public void calendarToggle(String id){runOnUiThread(()->calendar.toggle(id));}
        @JavascriptInterface public void calendarSync(String id,String json){calendar.sync(id,json,false);}
        @JavascriptInterface public void calendarRemove(String id){calendar.sync(id,"[]",true);}
        private volatile Uri incoming;
        @JavascriptInterface public boolean received(){
            Intent intent=getIntent();
            if(intent==null)return false;
            try{
                Uri u=Intent.ACTION_SEND.equals(intent.getAction())?intent.getParcelableExtra(Intent.EXTRA_STREAM):
                    Intent.ACTION_VIEW.equals(intent.getAction())?intent.getData():null;
                if(u==null||!"content".equals(u.getScheme()))return false;
                incoming=u;
                setIntent(new Intent());
                return true;
            }catch(Exception ex){return false;}
        }
        @JavascriptInterface public void readBackup(){
            Uri uri=incoming;
            incoming=null;
            if(uri==null)return;
            io.execute(()->{
                try(InputStream in=getContentResolver().openInputStream(uri)){
                    if(in==null)throw new IOException();
                    byte[] buf=new byte[49152];
                    int n,total=0;
                    while((n=in.read(buf))!=-1){
                        if((total+=n)>67108864)throw new IOException();
                        String script="window.ctPart('"+Base64.encodeToString(buf,0,n,Base64.NO_WRAP)+"')";
                        runOnUiThread(()->web.evaluateJavascript(script,null));
                    }
                    runOnUiThread(()->web.evaluateJavascript("window.ctPart(null)",null));
                }catch(Exception ex){
                    runOnUiThread(()->web.evaluateJavascript("window.ctPart(false)",null));
                }
            });
        }
        @JavascriptInterface public boolean allowed(){return Alerts.allowed(MainActivity.this);}
        @JavascriptInterface public void askNotifications(){
            if(Build.VERSION.SDK_INT>=33&&!allowed())runOnUiThread(()->requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},51));
        }
        @JavascriptInterface public void schedule(String id,String json){
            if(!id.matches("main|person_[a-zA-Z0-9_-]+"))return;
            runOnUiThread(()->{
                SharedPreferences.Editor edit=getSharedPreferences("dates",0).edit();
                if(json.equals("{}"))edit.remove(id);else edit.putString(id,json);
                edit.apply();
                Alerts.refresh(MainActivity.this);
            });
        }
        private File file;
        private OutputStream stream;
        @JavascriptInterface public void exit(){runOnUiThread(()->finish());}
        @JavascriptInterface public synchronized boolean begin(){
            if(file!=null)return false;
            try{file=File.createTempFile("ctexport-",".tmp",getCacheDir());stream=new FileOutputStream(file);return true;}
            catch(IOException ex){discard();return false;}
        }
        @JavascriptInterface public synchronized boolean append(String b64){
            if(stream==null||b64.length()>400000)return false;
            try{stream.write(Base64.decode(b64,Base64.DEFAULT));return true;}
            catch(Exception ex){discard();return false;}
        }
        @JavascriptInterface public synchronized void save(String name,String mime){
            if(stream==null)return;
            try{stream.close();stream=null;}catch(IOException ex){discard();return;}
            runOnUiThread(()->{
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE,new File(name).getName());
                try{startActivityForResult(i,SAVE);}catch(RuntimeException ex){discard();note("无法打开系统保存窗口");}
            });
        }
        synchronized File take(){File f=file;file=null;return f;}
        @JavascriptInterface public synchronized void discard(){
            if(stream!=null)try{stream.close();}catch(IOException ignored){}
            stream=null;if(file!=null)file.delete();file=null;
        }
    }
    protected void onDestroy(){
        if(picker!=null)picker.onReceiveValue(null);
        exporter.discard();io.shutdown();web.destroy();super.onDestroy();
    }
}
