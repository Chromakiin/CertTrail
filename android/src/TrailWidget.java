package io.github.chromakiin.certtrail;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.util.Iterator;
import org.json.JSONObject;
import org.json.JSONArray;
import android.view.View;
import java.time.temporal.ChronoUnit;

public final class TrailWidget extends AppWidgetProvider {
    private static final String[] ROUTES={"","certs","exams","plan"};
    private static final String ACTION="io.github.chromakiin.certtrail.SHOW.";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("widget",0);}
    static int options(Context c){return prefs(c).getInt("options",prefs(c).getBoolean("enabled",false)?1:0);}
    static boolean enabled(Context c){return options(c)!=0;}
    static void configure(Context c,int mask){
        prefs(c).edit().clear().putInt("options",mask&31).apply();
        refresh(c);
    }
    static void setEnabled(Context c,boolean on){
        prefs(c).edit().clear().putBoolean("enabled",on).apply();
        refresh(c);
    }
    static String route(Context c,Intent intent){
        if(intent!=null&&intent.getAction()!=null){
            for(String kind:new String[]{"certs","exams"}){
                String prefix=ACTION+kind+"/";
                if(!intent.getAction().startsWith(prefix))continue;
                String id=intent.getAction().substring(prefix.length());
                if(!id.matches("[A-Za-z0-9_:-]{1,150}")||id.equals("catalog"))return "#/"+kind;
                try{
                    JSONArray rows=new JSONObject(prefs(c).getString("items","{}")).optJSONArray(kind);
                    if(rows!=null)for(int i=0;i<rows.length();i++)
                        if(id.equals(rows.getJSONObject(i).optString("id")))return "#/"+kind+"/"+id;
                }catch(Exception ignored){}
                return "#/"+kind;
            }
        }
        if(intent!=null)for(String r:ROUTES)if((ACTION+r).equals(intent.getAction()))return "#/"+r;
        return "";
    }
    private static PendingIntent open(Context c,int i){
        Intent intent=new Intent(c,MainActivity.class).setAction(ACTION+ROUTES[i]);
        return PendingIntent.getActivity(c,400+i,intent,PendingIntent.FLAG_IMMUTABLE);
    }
    static void save(Context c,int count,String days,String items){
        if(!enabled(c)||days==null||days.length()>16384||items==null||items.length()>65536)return;
        SharedPreferences p=prefs(c);
        if(count==p.getInt("count",-2)&&days.equals(p.getString("days",""))&&items.equals(p.getString("items","")))return;
        p.edit().putInt("count",count).putString("days",days).putString("items",items).apply();
        refresh(c);
    }
    private static void bindItem(Context c,RemoteViews v,int row,int left,int right,int index,int mask,JSONObject all){
        String kind=ROUTES[index];
        boolean cert=index==1;
        v.setViewVisibility(row,(mask&(cert?2:4))!=0?View.VISIBLE:View.GONE);
        v.setTextViewText(left,cert?"证件到期":"考试");
        v.setTextViewText(right,"暂无安排");
        v.setOnClickPendingIntent(row,open(c,index));
        JSONArray items=all.optJSONArray(kind);
        if(items==null)return;
        LocalDate today=LocalDate.now();
        for(int i=0;i<items.length();i++){
            try{
                JSONObject item=items.getJSONObject(i);
                LocalDate day=LocalDate.parse(item.getString("date"));
                long n=ChronoUnit.DAYS.between(today,day);
                if(n<0)continue;
                String name=(mask&8)!=0?item.optString("name",""):"";
                String when=(mask&16)!=0?day.getMonthValue()+"/"+day.getDayOfMonth()+"  ":"";
                String countdown=n==0?"今天":n==1?"明天":n+"天后";
                v.setTextViewText(left,(cert?"到期":"考试")+(name.isEmpty()?"":" · "+name));
                v.setTextViewText(right,(item.optBoolean("estimated")?"预计 ":"")+when+countdown);
                String id=item.optString("id","");
                if(id.matches("[A-Za-z0-9_:-]{1,150}")){
                    Intent tap=new Intent(c,MainActivity.class).setAction(ACTION+kind+"/"+id);
                    v.setOnClickPendingIntent(row,PendingIntent.getActivity(c,410+index,tap,PendingIntent.FLAG_IMMUTABLE));
                }
                return;
            }catch(Exception ignored){}
        }
    }
    static void refresh(Context c){
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        ComponentName component=new ComponentName(c,TrailWidget.class);
        if(m==null||m.getAppWidgetIds(component).length==0)return;
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.trail_widget);
        int[] ids={R.id.summary,R.id.certs,R.id.exams,R.id.plan};
        for(int i=0;i<ids.length;i++)v.setOnClickPendingIntent(ids[i],open(c,i));
        v.setOnClickPendingIntent(R.id.next_date,open(c,0));
        SharedPreferences p=prefs(c);
        int count=p.getInt("count",-1);
        String title="证迹  ·  快捷入口", detail="点此打开仪表盘";
        if(enabled(c)&&count>=0){
            try{
                LocalDate today=LocalDate.now(), until=today.plusDays(30),next=null;
                JSONObject days=new JSONObject(p.getString("days","{}"));
                int total=0;
                for(Iterator<String> it=days.keys();it.hasNext();){
                    String key=it.next();
                    LocalDate day=LocalDate.parse(key);
                    if(day.isBefore(today)||!day.isBefore(until))continue;
                    total+=days.getInt(key);
                    if(next==null||day.isBefore(next))next=day;
                }
                title="证迹  ·  在册 "+count+" 张";
                detail="近 30 天 "+total+" 项"+(next==null?"":next.equals(today)?"  ·  今天":"  ·  最近 "+next.getMonthValue()+"月"+next.getDayOfMonth()+"日");
            }catch(Exception ignored){detail="打开证迹刷新概览";}
        }
        int mask=options(c);
        JSONObject items;
        try{items=new JSONObject(p.getString("items","{}"));}catch(Exception ignored){items=new JSONObject();}
        bindItem(c,v,R.id.expiry_row,R.id.expiry_title,R.id.expiry_time,1,mask,items);
        bindItem(c,v,R.id.exam_row,R.id.exam_title,R.id.exam_time,2,mask,items);
        if((mask&6)!=0&&(mask&1)==0)title="证迹  ·  近期事项";
        v.setViewVisibility(R.id.next_date,(mask&6)!=0&&(mask&1)==0?View.GONE:View.VISIBLE);
        v.setTextViewText(R.id.summary,title);
        v.setTextViewText(R.id.next_date,detail);
        m.updateAppWidget(component,v);
    }
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
    @Override public void onDisabled(Context c){prefs(c).edit().clear().apply();}
}
