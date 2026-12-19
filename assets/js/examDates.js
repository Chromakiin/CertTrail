// 日期仅匹配指定年、月。跨年报名保留原年份，地方与院校示例不写入全国截止日。
export function applyExamDates(map){
 function each(ids,fn){
   for(const id of ids.split(' ')){
     const t=map[id]
     t.exam={...t.exam}
     fn(t)
   }
 }
 function reference(ids,months,note){
   each(ids,t=>{
     if(months){
       t.exam.months=months
       t.when=months.join('、')+' 月参考'
     }
     t.exam.registrationNote=note
   })
 }
 function round(ids,date,end,register,payment,note,label=''){
   each(ids,t=>{
     const row={date,end,register,payment,note,label}
     t.exam.rounds={...t.exam.rounds,[date.slice(0,7)]:row}
   })
 }
 for(const t of Object.values(map)){
   if(t.languageBase==='putonghua')reference(t.id,null,'各测试站独立开放。济宁社会考生 2027 年 1 月 4–6 日报名，审核通过后 72 小时内缴费，1 月下旬测试。仅作地方示例。')
   if(t.languageBase==='goethe')reference(t.id,null,'歌德学院北京考点示例。2027 年 3 月 10–12 日考试，在读学员 1 月 27 日起报名，非在读学员 '+(t.stage<=3?'1 月 28 日':'1 月 29 日')+' 19 时起报名，按邮件缴费。其他城市另查。')
 }
 reference('zj2',null,'各省独立安排。广东 2026 年 5 月 25 日至 6 月 4 日报名，缴费截至 6 月 5 日，7 月 5 日考试。')
 reference('hr-manager health-mgr labour-coordinator',null,'湖南 2026 年第六批 10 月 27 日截止申报，11 月 8 日认定。各地分批安排，级别及缴费时间按当地评价机构通知。')
 reference('econ-junior econ-intermediate',null,'深圳 2026 年 7 月 27 日至 8 月 6 日报名，8 月 7 日截止缴费，11 月 7–8 日考试。请提前核对所在考区。')
 for(const t of Object.values(map))if(t.catti)reference(t.id,null,'深圳考区 2026 年 4 月 13–23 日报名，4 月 24 日 17 时截止缴费。各省报名缴费窗口不同。')
 reference('vet',[7],'2026 年全国 1 月 5–16 日报名，7 月 12 日考试。山东考区 4 月 7–10 日缴费，各考区另行通知。')
 map.vet.exam.note='以当年全国执业兽医资格考试公告为准。'
 reference('registered-dietitian registered-dietitian-tech',[9],'2026 年 6 月 16–30 日报名，审核通过后于 7 月 21 日 17 时前交费，9 月 13 日考试。后续年度另查。')
 reference('tcsol',[4,6,9,11],'2026 年初级笔试 4、6、9 月，中级 11 月，分别在 3、5、8、10 月开放报名。面试单独报名，支付以考点为准。')
 reference('water-civil',[10],'2026 年度勘察设计注册工程师考试为 10 月 31 日至 11 月 1 日，8 月关注各省报名和缴费。')
 reference('iso-9001-exam iso-14001-exam iso-45001-exam iso-22000-exam',[10],'2026 年第 2 期 CCAA 统考 9 月 1–7 日报名，在线缴费，10 月 17–18 日考试。其他批次和科目按协会公告。')
 reference('sec-qual',[6,9],'2026 年计划 6、9 月两次统一测试。2026 年 9 月统一测试于 8 月 24–28 日报名交费，9 月 19 日考试。其他专场和预约测试另行公告。')
 reference('fund-qual',[5,11],'2026 年 5 月 23 日及 11 月 28 日统考。11 月统考于 11 月 3–6 日报名，11 月 28 日考试。报名时及时核对支付，其他批次另查协会公告。')
 reference('public-nutritionist',null,'各评价机构独立排期。广州新华学院 2026 年 11 月 7 日批次于 10 月 8–22 日报名缴费，仅作示例。')
 reference('zhongkao',null,'各市分别发布安排。常州 2026 年 3 月 12–16 日报名、17–19 日缴费，东莞 2027 届在 2026 年 12 月 1–8 日报名。')
 reference('kaobo-record',null,'按院系核对。北大 2027 年申请考核制统一系统于 2026 年 10 月 26 日至 12 月 25 日开放，报名期内在线支付，院系可提前截止。')
 reference('zhuanshengben-record',null,'分省安排。福建 2027 年普通考生于 2026 年 12 月 21–25 日网上报名并缴费，2027 年 3 月 27–28 日考试。浙江 2026 年 3 月报名缴费，4 月考试。')
 reference('province-exam',null,'各省时间不同。江苏 2027 年度省考于 2026 年 11 月 3–9 日报名、12 月笔试。缴费须核对当地确认期限。')
 reference('sh-interpret-ja1',null,'日语高级只考口试。2026 年秋季大连外国语大学考点 10 月 26 日 15 时前报名缴费，11 月 22 日考试。')
 reference('sh-interpret-en1 sh-interpret-en2 sh-interpret-ja2',null,'笔试后另报口试。各考点开放时间和名额以当期通知为准。')
 reference('cma',[4,7,11],'以下为 CMA 中文考试考位预约截止日，注册及付款需提前完成。英文机考按所选窗口预约。')
 for(const [date,deadline] of [['04-10','03-01'],['07-24','06-21'],['11-06','09-27']]){
   round('cma','2027-'+date,null,null,null,'中文考试。普尔文考位预约截止 2027-'+deadline+'，该日不作为注册或付款截止日。')
 }
 const ncre='ncre-1 ncre-2 ncre-3 ncre-4 office-ms office-wps'
 reference(ncre,[3,9],'各省报名缴费时间不同。MS Office 和 WPS Office 以所选考点开考科目为准。')
 round(ncre,'2027-03-27','2027-03-29',null,null,'湖北考区 2026-12-24 09:00 至 2027-01-06 17:00 报名，提交后 24 小时内缴费。其他考区请核对当地公告。')
 round('nurse','2027-04-10','2027-04-11','2026-12-09','2027-02-15','2026-12-09 至 12-22 报名，审核通过后 2027-02-15 至 02-24 缴费。山西、吉林、黑龙江及青岛另按当地通知。')
 const health='2026-12-02 至 12-15 报名。广东东莞考点 2027-02-15 至 02-24 网上缴费，其他地区核对考区要求。'
 round('nurse-title','2027-04-10','2027-04-11','2026-12-02','2027-02-15',health)
 round('rehab','2027-04-17','2027-04-25','2026-12-02','2027-02-15',health+'机考按专业分批，具体日期另查。','2027年4月17、18、24、25日分批')
 round('major-fr-4','2027-05-28',null,null,null,'考点组织报名缴费，请向本校核对。')
 round('major-fr-8','2027-03-26',null,null,null,'考点组织报名缴费，请向本校核对。')
 for(const [level,day] of [[4,'05-15'],[8,'03-28']])round('major-ru-'+level,'2027-'+day,null,null,null,'青岛科技大学 2026 年 11 月 12–18 日报名，学校代收费用。请向所在院校核对。')
 round('sh-interpret-en1 sh-interpret-en2 sh-interpret-ja2','2027-03-21',null,'2027-01-04','2027-01-04','春季笔试。预填第二段报名开放日。大连外国语大学考点首段截至 2026-12-20 15:00，第二段 2027-01-04 10:00 至 01-10 15:00，须在开放期间完成报名缴费。')
 round('acca','2027-03-01','2027-03-05','2026-11-10',null,'按英国时间，常规报名截至 2027-02-01，晚报名截至 02-08。以 myACCA 订单核对交费。')
 round('acca','2027-06-07','2027-06-11',null,null,'季考分科进行，随时机考另行预约。')
 round('cfa-exam','2027-02-22','2027-02-28','2026-05-05',null,'仅一级。2026-11-05 已截止报名，发票付款截止 09-26，其他级别及支付方式另查。')
 for(const [month,start,end,open,close,parts] of [
   ['05','08','17','2026-12-01','2027-03-31','一级 5 月 8–13 日，二级 15–17 日'],
   ['08','13','14','2027-03-01','2027-06-30','一级上午，二级下午'],
   ['11','13','22','2027-05-01','2027-10-29','一级 11 月 13–18 日，二级 20–22 日']
 ])round('frm-exam','2027-'+month+'-'+start,'2027-'+month+'-'+end,open,null,parts+'。常规注册截至 '+close+'，注册付款与考位预约分开核对。',month==='08'?'':'2027 年 '+parts)
 reference('csca-record',[1,3,4,6,11,12],'按 CSCA 当期开放的场次报名，缴费请核对报名系统。')
 for(const [date,end,start,close] of [
   ['2026-12-19','2026-12-20','2026-11-25','2026-12-01'],
   ['2027-01-23','2027-01-24','2026-12-30','2027-01-05'],
   ['2027-03-13','2027-03-14','2027-02-16','2027-02-22'],
   ['2027-04-24','2027-04-25','2027-03-26','2027-04-01'],
   ['2027-06-26','2027-06-27','2027-06-02','2027-06-08']
 ])round('csca-record',date,end,start,null,'报名开放期 '+start+' 至 '+close+'，报名时核对支付状态。')
 round('self-study','2027-04-10','2027-04-11',null,null,'陕西统考上半年 3 月初、下半年 9 月初报名。增考、实践课和当地报名缴费请另查省级通知。')
 round('self-study','2027-10-23','2027-10-24',null,null,'陕西统考上半年 3 月初、下半年 9 月初报名。增考、实践课和当地报名缴费请另查省级通知。')
 round('kaoyan-record','2026-12-19','2026-12-20','2026-10-15',null,'2027 年研考正式报名 2026-10-15 至 10-24，预报名 10-09 至 10-12，缴费按报考点要求。')
}
