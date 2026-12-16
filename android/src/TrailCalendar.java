package io.github.chromakiin.certtrail;

import android.app.AlertDialog;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Reminders;
import android.provider.CalendarContract;
import android.Manifest;
import java.time.*;
import java.util.*;
import java.util.concurrent.ExecutorService;
import org.json.*;

/** Opt-in by profile. Only touch rows bearing the local, random ownership marker. */
final class TrailCalendar {
    final MainActivity owner;
    final SharedPreferences prefs;
    final ExecutorService io;
    String pending;
    TrailCalendar(MainActivity a,ExecutorService executor){
        owner=a;io=executor;prefs=a.getSharedPreferences("calendar",0);
    }
    boolean allowed(){
        return owner.checkSelfPermission(Manifest.permission.READ_CALENDAR)==PackageManager.PERMISSION_GRANTED
            &&owner.checkSelfPermission(Manifest.permission.WRITE_CALENDAR)==PackageManager.PERMISSION_GRANTED;
    }
    boolean active(String id){return prefs.contains(id);}
    String status(String id){
        if(!active(id))return "未开启";
        return prefs.getString(id+".name","日历")+" · "+(allowed()?prefs.getString(id+".status","准备同步"):"请在系统设置中恢复日历权限");
    }
    void message(String id,String text){
        if(active(id))prefs.edit().putString(id+".status",text).apply();
        owner.calendarChanged(text);
    }
    void toggle(String id){
        if(!id.matches("main|person_[a-zA-Z0-9_-]+"))return;
        if(!allowed()){
            pending=id;owner.requestPermissions(new String[]{Manifest.permission.READ_CALENDAR,Manifest.permission.WRITE_CALENDAR},52);
            return;
        }
        if(active(id)){
            new AlertDialog.Builder(owner).setTitle("停止日历同步？")
                .setMessage("将移除本档案由证迹创建的同步日程及提醒。手动导入的日历文件不受影响。")
                .setNegativeButton("取消",null).setPositiveButton("停止并移除",(d,w)->sync(id,"[]",true)).show();
            return;
        }
        io.execute(()->{
            ArrayList<String> names=new ArrayList<>();ArrayList<Long> ids=new ArrayList<>();
            try(Cursor c=owner.getContentResolver().query(Calendars.CONTENT_URI,
              new String[]{Calendars._ID,Calendars.CALENDAR_DISPLAY_NAME,Calendars.ACCOUNT_NAME,Calendars.ACCOUNT_TYPE},
              Calendars.CALENDAR_ACCESS_LEVEL+">=? AND "+Calendars.VISIBLE+"=1",new String[]{""+Calendars.CAL_ACCESS_CONTRIBUTOR},null)){
                if(c!=null)while(c.moveToNext()){
                    ids.add(c.getLong(0));
                    names.add(c.getString(1)+" · "+(CalendarContract.ACCOUNT_TYPE_LOCAL.equals(c.getString(3))?"本机":c.getString(2)));
                }
            }catch(Exception ex){message(id,"无法读取日历，请检查系统权限");return;}
            if(ids.isEmpty()){message(id,"没有可写日历，请先启用系统日历或导出 ICS");return;}
            owner.runOnUiThread(()->{
                if(owner.isFinishing()||owner.isDestroyed())return;
                new AlertDialog.Builder(owner).setTitle("选择日历 · 账号日历可能上传名称和日期")
                .setItems(names.toArray(new String[0]),(d,w)->{
                    prefs.edit().putLong(id,ids.get(w)).putString(id+".name",names.get(w))
                      .putString(id+".marker","CertTrail/"+UUID.randomUUID()+"/").apply();
                    owner.calendarChanged("已选择日历，正在写入");
                }).setNegativeButton("取消",null).show();
            });
        });
    }
    void permission(){
        String id=pending;pending=null;
        if(id==null)return;
        if(allowed())toggle(id);else message(id,"未授予日历权限，可改用导出日历");
    }
    void sync(String id,String json,boolean remove){
        if(!active(id))return;
        io.execute(()->{
            if(!active(id))return;
            if(!allowed()){message(id,"没有日历权限，无法更新旧日程");return;}
            try{
                long cal=prefs.getLong(id,-1);
                String marker=prefs.getString(id+".marker",null);
                if(marker==null)return;
                ContentResolver cr=owner.getContentResolver();
                int limit=0;
                if(!remove)try(Cursor c=cr.query(ContentUris.withAppendedId(Calendars.CONTENT_URI,cal),
                        new String[]{Calendars.MAX_REMINDERS,Calendars.CALENDAR_ACCESS_LEVEL},null,null,null)){
                    if(c==null||!c.moveToFirst()||c.getInt(1)<Calendars.CAL_ACCESS_CONTRIBUTOR)throw new Exception();
                    limit=c.getInt(0);
                }
                JSONArray list=new JSONArray(json);
                Map<String,ContentValues> target=new LinkedHashMap<>();
                for(int i=0;i<list.length();i++){
                    JSONObject item=list.getJSONObject(i);
                    LocalDate date=LocalDate.parse(item.getString("date"));
                    String name=item.getString("title");
                    String key=marker+UUID.nameUUIDFromBytes(item.getString("key").getBytes("UTF-8"));
                    put(target,cal,key,date,name);
                    if(limit<4)for(int n:new int[]{100,30,7,1}){
                        LocalDate d=date.minusDays(n);
                        if(!d.isBefore(LocalDate.now()))put(target,cal,key+"-"+n,d,n+" 天后 · "+name);
                    }
                }
                Map<String,Long> obsolete=new HashMap<>();
                try(Cursor c=cr.query(Events.CONTENT_URI,new String[]{Events._ID,Events.DESCRIPTION,Events.TITLE,Events.DTSTART},
                    Events.CALENDAR_ID+"=? AND "+Events.DELETED+"=0 AND "+Events.DESCRIPTION+" LIKE ?",new String[]{""+cal,marker+"%"},null)){
                    if(c==null)throw new Exception();
                    while(c.moveToNext()){
                        String key=c.getString(1);
                        if(key==null||!key.startsWith(marker))continue;
                        ContentValues v=target.get(key);
                        if(v!=null&&v.getAsString(Events.TITLE).equals(c.getString(2))&&v.getAsLong(Events.DTSTART)==c.getLong(3))target.remove(key);
                        else obsolete.put(key,c.getLong(0));
                    }
                }
                for(Map.Entry<String,ContentValues> e:target.entrySet()){
                    ArrayList<ContentProviderOperation> ops=new ArrayList<>();
                    Long old=obsolete.remove(e.getKey());
                    if(old!=null)ops.add(deletion(cal,e.getKey(),old));
                    int index=ops.size();
                    ops.add(ContentProviderOperation.newInsert(Events.CONTENT_URI).withValues(e.getValue()).build());
                    for(int n:limit>=4?new int[]{100,30,7,1}:new int[]{0})
                        ops.add(ContentProviderOperation.newInsert(Reminders.CONTENT_URI).withValueBackReference(Reminders.EVENT_ID,index)
                            .withValue(Reminders.MINUTES,n*1440).withValue(Reminders.METHOD,Reminders.METHOD_ALERT).build());
                    cr.applyBatch(CalendarContract.AUTHORITY,ops);
                }
                for(Map.Entry<String,Long> e:obsolete.entrySet()){
                    ArrayList<ContentProviderOperation> ops=new ArrayList<>();
                    ops.add(deletion(cal,e.getKey(),e.getValue()));
                    cr.applyBatch(CalendarContract.AUTHORITY,ops);
                }
                if(remove){
                    prefs.edit().remove(id).remove(id+".name").remove(id+".marker").remove(id+".status").apply();
                    owner.calendarChanged("已停止同步并移除关联日程");
                }else message(id,"已同步 "+list.length()+" 项"+(limit<4?" · 分日提醒":" · 四次提醒"));
            }catch(Exception ex){message(id,"同步未完成，请检查日历权限、提醒限制和账号后重试");}
        });
    }
    static ContentProviderOperation deletion(long cal,String key,long row){
        return ContentProviderOperation.newDelete(Events.CONTENT_URI)
            .withSelection(Events._ID+"=? AND "+Events.CALENDAR_ID+"=? AND "+Events.DESCRIPTION+"=?",new String[]{""+row,""+cal,key})
            .withExpectedCount(1).build();
    }
    static void put(Map<String,ContentValues> rows,long cal,String key,LocalDate day,String title){
        long time=day.atTime(9,0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        ContentValues v=new ContentValues();
        v.put(Events.CALENDAR_ID,cal);v.put(Events.TITLE,title);v.put(Events.DESCRIPTION,key);
        v.put(Events.DTSTART,time);v.put(Events.DTEND,time+900000L);v.put(Events.EVENT_TIMEZONE,ZoneId.systemDefault().getId());
        v.put(Events.AVAILABILITY,Events.AVAILABILITY_FREE);v.put(Events.HAS_ALARM,1);
        rows.put(key,v);
    }
}
