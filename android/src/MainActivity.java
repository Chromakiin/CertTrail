package io.github.chromakiin.certtrail;

import android.app.Activity;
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

/** Single bundled origin. No network, filesystem or media library permissions. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final String HOME="https://"+HOST+"/index.html";
    private static final int PICK=11, SAVE=12;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private final Exporter exporter=new Exporter();
    private final ExecutorService io=Executors.newSingleThreadExecutor();

    public void onCreate(Bundle state) {
        super.onCreate(state);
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
        web.loadUrl(HOME);
    }

    private void note(String msg){runOnUiThread(()->Toast.makeText(this,msg,Toast.LENGTH_SHORT).show());}
    private void goBack(){
        web.evaluateJavascript("(()=>{const q=s=>document.querySelector(s);if(q('.date-pop')){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true}const b=[...document.querySelectorAll('.modal__close')].pop()||q('.shell--nav-open [data-act=nav-toggle]')||q('#wizard [data-act=back]')||q('[data-act=all-domains]');if(b){b.click();return true}if(location.hash.length>2){location.hash='#/';return true}return false})()",r->{if(!"true".equals(r))moveTaskToBack(true);});
    }
    public void onBackPressed(){goBack();}

    protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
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
    public final class Exporter {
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
