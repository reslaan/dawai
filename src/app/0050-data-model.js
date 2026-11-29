/* ---------- data model ---------- */
function normFreq(f){
  if(!f||!f.type) return {type:'daily',days:[0,1,2,3,4,5,6],every:2};
  var o={type:f.type,days:Array.isArray(f.days)?f.days:[0,1,2,3,4,5,6],every:Math.max(2,+f.every||2)};
  if(f.anchor) o.anchor=f.anchor;
  if(f.type==='cycle'){o.len=+f.len||28;o.on=+f.on||o.len;if(Array.isArray(f.pk)) o.pk=f.pk;o.kind=f.kind||'';if(f.act) o.act=+f.act}
  return o;
}
function newMed(){
  return {id:uid(),name:'',form:'pill',amount:1,detail:'',times:['08:00'],freq:{type:'daily',days:[0,1,2,3,4,5,6],every:2},
    start:today(),end:null,food:'any',stock:null,refillAt:5,person:'',note:'',color:COLORS[S.meds.length%COLORS.length],off:[],demo:false,doctorId:null,hospitalId:null,rxEnd:null,expiry:null,opened:null,after:null,ings:[],gone:false,rmd:'ask',planId:null};
}
function seed(){
  var s=seedBase(),t=today(),a=s.meds[1];
  var hid=uid(),did=uid();
  s.hospitals=[{id:hid,name:L('مستشفى المدينة','City Hospital'),city:L('الرياض','Riyadh'),phone:'',note:'',demo:true}];
  s.doctors=[{id:did,name:L('خالد العتيبي','Khalid Alotaibi'),specialty:L('باطنية','Internal medicine'),hospitalId:hid,phone:'',note:'',demo:true}];
  a.doctorId=did;a.rxEnd=addDays(t,4);
  var pl={id:uid(),name:L('التهاب اللوز','Tonsillitis'),conds:[L('التهاب اللوز','Tonsillitis')],doctorId:did,hospitalId:hid,start:a.start,end:a.end,note:'',done:false,pid:'',demo:true};
  s.plans=[pl];a.planId=pl.id;
  var h2=uid();
  s.hospitals.push({id:h2,name:L('مركز الأشعة الطبي','Medical Imaging Center'),city:L('الرياض','Riyadh'),phone:'',note:'',demo:true});
  s.labs=[
    {id:uid(),kind:'lab',title:L('السكر التراكمي HbA1c','HbA1c'),date:addDays(t,-20),hospitalId:hid,doctorId:did,result:'HbA1c 6.4%',files:[],demo:true},
    {id:uid(),kind:'scan',title:L('أشعة صدر','Chest X-ray'),date:addDays(t,-45),hospitalId:h2,doctorId:null,result:L('سليمة','Normal'),files:[],demo:true},
    {id:uid(),kind:'lab',title:L('صورة دم كاملة CBC','Complete blood count'),date:addDays(t,-80),hospitalId:hid,doctorId:did,result:'',files:[],demo:true}
  ];
  s.appts=[{id:uid(),date:addDays(t,2),time:'09:30',doctorId:did,hospitalId:null,reason:L('مراجعة بعد المضاد الحيوي','Follow-up after the antibiotic'),note:'',r1d:true,r2h:true,demo:true}];
  s.readings=[[-6,112],[-5,128],[-4,104],[-3,135],[-2,118],[-1,109],[0,121]].map(function(x){
    return {id:uid(),type:'sugar',at:atMs(addDays(t,x[0]),'07:30'),v1:x[1],v2:null,v3:null,ctx:'fasting',note:'',demo:true};
  });
  [[-2,'08:00','taken',8],[-2,'16:00','taken',16],[-2,'22:00','taken',22],[-1,'08:00','taken',9],[-1,'16:00','skipped',16],[-1,'22:00','taken',23]].forEach(function(x){
    var d=addDays(t,x[0]);s.log[d+'|'+a.id+'|'+x[1]]={s:x[2],at:atMs(d,pad(x[3])+':10')};
  });
  return s;
}
function seedBase(){
  var t=today();
  return {v:2,settings:{late:30,snooze:10,remind:true,ring:10},log:{},meds:[
    {id:uid(),name:L('فيتامين د','Vitamin D'),form:'pill',amount:1,detail:L('50,000 وحدة','50,000 IU'),times:['09:00'],freq:{type:'weekdays',days:[5],every:2},start:t,end:null,food:'with',stock:4,refillAt:2,person:'',note:'',color:COLORS[1],off:[],demo:true},
    {id:uid(),name:L('أموكسيسيلين','Amoxicillin'),form:'pill',amount:1,detail:L('500 ملجم','500 mg'),times:['08:00','16:00','22:00'],freq:{type:'daily',days:[0,1,2,3,4,5,6],every:2},start:addDays(t,-2),end:addDays(t,4),food:'after',stock:14,refillAt:3,person:'',note:L('يُكمل العلاج كاملًا حتى لو تحسّنت','Finish the full course even if you feel better'),color:COLORS[0],off:[],demo:true},
    {id:uid(),name:L('شراب خافض حرارة','Fever syrup'),form:'syrup',amount:5,detail:'',times:[],freq:{type:'prn',days:[0,1,2,3,4,5,6],every:2},start:t,end:null,food:'any',stock:null,refillAt:5,person:L('سارة','Sarah'),note:L('لا تتجاوز 4 جرعات في اليوم','No more than 4 doses a day'),color:COLORS[2],off:[],demo:true}
  ]};
}
function migrate(s){
  if(!s||!Array.isArray(s.meds)) return null;
  s.settings=Object.assign({late:30,snooze:10,remind:true,ring:10,lang:'ar',theme:'auto',autoBk:{on:false,every:'week',files:false}},s.settings||{});
  s.log=s.log||{};
  Object.keys(s.log).forEach(function(k){var v=s.log[k];if(typeof v==='number') s.log[k]={s:'taken',at:v}; else if(!v||typeof v!=='object') delete s.log[k];});
  var rmdUsed=!!(s.ramadan&&Array.isArray(s.ramadan.periods)&&s.ramadan.periods.length);
  s.meds=s.meds.filter(function(m){return m&&m.id&&m.name}).map(function(m,i){
    var demo=m.demo||/\(مثال\)/.test(m.name);
    var o={id:String(m.id),name:String(m.name).replace(/\s*\(مثال\)\s*/,''),form:FORMS[m.form]?m.form:'pill',
      amount:+m.amount>0?+m.amount:1,detail:m.detail!==undefined?String(m.detail):(m.dose?String(m.dose):''),
      times:Array.isArray(m.times)?m.times.filter(function(t){return /^\d\d:\d\d$/.test(t)}):[],
      freq:normFreq(m.freq),contra:m.contra||null,
      start:m.start||m.from||today(),end:m.end||null,food:FOOD[m.food]?m.food:'any',
      stock:(m.stock===null||m.stock===undefined||m.stock==='')?null:+m.stock,refillAt:+m.refillAt>=0?+m.refillAt:5,
      pid:m.pid||'',_person:(!m.pid&&m.person)?String(m.person):'',photoId:m.photoId||null,note:m.note?String(m.note):'',color:safeColor(m.color,COLORS[i%COLORS.length]),
      off:Array.isArray(m.off)?m.off:[],demo:!!demo,doctorId:m.doctorId||null,hospitalId:m.hospitalId===undefined?'__derive':(m.hospitalId||null),rxEnd:m.rxEnd||null,expiry:m.expiry||null,opened:m.opened||null,after:m.after||null,ings:Array.isArray(m.ings)?m.ings.filter(function(g){return g&&g.n}):[],gone:!!m.gone,rmd:m.rmd==='move'||m.rmd==='keep'?m.rmd:(m.rmdKeep?'keep':(rmdUsed?'move':'ask')),tHist:normHist(m.tHist),planId:m.planId||null,stopped:m.stopped||null,alert:(m.alert==='call'||m.alert==='off')?m.alert:''};
    return o;
  });
  s.hospitals=Array.isArray(s.hospitals)?s.hospitals:[];
  s.doctors=Array.isArray(s.doctors)?s.doctors:[];
  s.appts=Array.isArray(s.appts)?s.appts:[];
  s.readings=Array.isArray(s.readings)?s.readings:[];
  s.labs=Array.isArray(s.labs)?s.labs:[];
  s.repeats=Array.isArray(s.repeats)?s.repeats.filter(function(r){return r&&r.title&&+r.every>0}):[];
  s.plans=Array.isArray(s.plans)?s.plans:[];
  s.people=Array.isArray(s.people)?s.people:[];
  s.symptoms=Array.isArray(s.symptoms)?s.symptoms:[];
  s.cycles=s.cycles&&typeof s.cycles==='object'&&!Array.isArray(s.cycles)?s.cycles:{};
  s.meds.forEach(function(m){
    if(m._person){
      var pp=s.people.filter(function(x){return x.name===m._person})[0];
      if(!pp){pp={id:uid(),name:m._person,rel:'',color:['#c2410c','#6d28d9','#0369a1','#a21caf'][s.people.length%4],card:{}};s.people.push(pp)}
      m.pid=pp.id;
    }
    delete m._person;
  });
  s.labs.forEach(function(l){if(Array.isArray(l.files)&&l.title) l.files.forEach(function(a,i){var n=plainFileName(a,l.title,l.date);if(n!==a.name) a.name=l.files.length>1?n.replace(/(\.[a-z0-9]+)$/i,' ('+(i+1)+')$1'):n});
    if(!Array.isArray(l.values)||(!l.values.length&&l.kind==='lab'&&l.result)) l.values=l.kind==='lab'?parseValues(l.result):[]});
  s.card=s.card&&typeof s.card==='object'?s.card:{};
  s.ramadan=Object.assign({suhoor:'03:30',iftar:'18:00',night:'22:30',periods:[]},s.ramadan||{});
  s.doctors.forEach(function(d){
    if(!Array.isArray(d.places)) d.places=d.hospitalId?[{h:d.hospitalId,from:null,to:null}]:[];
    delete d.hospitalId;
  });
  function curH(id){for(var i=0;i<s.doctors.length;i++) if(s.doctors[i].id===id){var c=s.doctors[i].places.filter(function(p){return !p.to})[0];return c?c.h:null}return null}
  s.meds.forEach(function(m){if(m.hospitalId==='__derive') m.hospitalId=curH(m.doctorId)});
  s.appts.forEach(function(a){if(!a.hospitalId&&a.doctorId) a.hospitalId=curH(a.doctorId)});
  s.wplans=(Array.isArray(s.wplans)?s.wplans:[]).filter(function(p){return p&&p.id&&p.name&&/^\d{4}-\d\d-\d\d$/.test(p.start||'')}).map(function(p){
    return {id:String(p.id),pid:p.pid||'',tpl:p.tpl&&WPT[p.tpl]?p.tpl:null,kind:p.kind==='meal'?'meal':'ex',name:String(p.name).slice(0,60),
      days:(Array.isArray(p.days)?p.days:[]).filter(function(d){return d>=0&&d<=6}),weeks:Math.max(1,Math.min(52,+p.weeks||4)),start:p.start,
      remind:/^\d\d:\d\d$/.test(p.remind||'')?p.remind:null,items:(Array.isArray(p.items)?p.items:[]).filter(function(x){return x&&x.t}).map(function(x){return {t:String(x.t).slice(0,80),d:String(x.d||'').slice(0,80)}}),
      done:p.done&&typeof p.done==='object'?p.done:{},stopped:p.stopped||null};
  }).filter(function(p){return p.days.length});
  s.v=4;
  return s;
}
function getMed(id){for(var i=0;i<S.meds.length;i++) if(S.meds[i].id===id) return S.meds[i];return null}
/* schedule rules live in the engine (src/engine/schedule.ts) */
function isPaused(m,day){return Engine.isPaused(m,day||today())}
function pausedNow(m){var l=m.off[m.off.length-1];return !!(l&&!l[1])}
function ended(m){return !!(m.end&&m.end<today())}
function active(m){return !pausedNow(m)&&!ended(m)}
function inRange(m,day){return Engine.inRange(m,day)}
function occurs(m,day){return Engine.occurs(m,day)}
function packIdx(m,day){return Engine.packIdx(m,day)}
function normHist(a){return Engine.normHist(a)}
function timesOn(m,day){return Engine.timesOn(m,day)}
function loggedOn(day){return Engine.loggedOn(S.log,day)}
function dosesFor(day,person){return Engine.dosesFor(S,day,person)}
function prnFor(day,id){
  var pre=day+'|'+id+'|p',out=[];
  Object.keys(S.log).forEach(function(k){if(k.indexOf(pre)===0) out.push({key:k,at:S.log[k].at})});
  out.sort(function(a,b){return a.at-b.at});
  return out;
}
function doseStatus(d){
  var l=S.log[d.key];
  if(l) return l.s;
  var now=Date.now(),late=(S.settings.late||30)*60000;
  if(d.at>now) return 'upcoming';
  if(d.day<today()) return 'missed';
  return now>d.at+late?'late':'due';
}
function perDay(m){
  if(m.freq.type==='prn'||!m.times.length) return 0;
  var f=m.freq.type==='weekdays'?m.freq.days.length/7:(m.freq.type==='interval'?1/m.freq.every:(m.freq.type==='cycle'?(m.freq.pk?m.freq.pk.length:(m.freq.on||28))/(m.freq.len||28):1));
  return m.amount*m.times.length*f;
}
function daysLeft(m){var p=perDay(m);return (m.stock===null||!p)?null:Math.floor(m.stock/p)}
function lowStock(m){return m.stock!==null&&m.stock<=m.refillAt}
function persons(){
  var seen={},list=[];
  S.meds.forEach(function(m){var k=m.pid||'';if(active(m)&&!seen['_'+k]){seen['_'+k]=1;list.push(k)}});
  return list;
}
function personLabel(p){return pShort(p)}
function bidi(t){return t&&/[A-Za-z]/.test(t)?'\u2068'+t+'\u2069':t}
function doseText(m){
  return [qty(m.form,m.amount),bidi(m.detail),m.food!=='any'?FOOD[m.food]:''].filter(Boolean).join(' · ');
}

