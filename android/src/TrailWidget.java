package io.github.chromakiin.certtrail;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.*;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.util.Iterator;
import org.json.JSONObject;

public final class TrailWidget extends AppWidgetProvider {
    private static final String[] ROUTES={"","certs","exams","plan"};
    private static final String ACTION="io.github.chromakiin.certtrail.SHOW.";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("widget",0);}
    static boolean enabled(Context c){return prefs(c).getBoolean("enabled",false);}
    static void setEnabled(Context c,boolean on){
        prefs(c).edit().clear().putBoolean("enabled",on).apply();
        refresh(c);
    }
    static String route(Intent intent){
        if(intent!=null)for(String r:ROUTES)if((ACTION+r).equals(intent.getAction()))return "#/"+r;
        return "";
    }
    private static PendingIntent open(Context c,int i){
        Intent intent=new Intent(c,MainActivity.class).setAction(ACTION+ROUTES[i]);
        return PendingIntent.getActivity(c,400+i,intent,PendingIntent.FLAG_IMMUTABLE);
    }
    static void save(Context c,int count,String days){
        if(!enabled(c)||days==null||days.length()>16384)return;
        SharedPreferences p=prefs(c);
        if(count==p.getInt("count",-2)&&days.equals(p.getString("days","")))return;
        p.edit().putInt("count",count).putString("days",days).apply();
        refresh(c);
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
        v.setTextViewText(R.id.summary,title);
        v.setTextViewText(R.id.next_date,detail);
        m.updateAppWidget(component,v);
    }
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
    @Override public void onDisabled(Context c){prefs(c).edit().clear().apply();}
}
