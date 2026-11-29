/* ---------- native bridge (Android app) ---------- */
function buildSchedule(){
  var items=[],now=Date.now(),t=today(),ring=(S.settings.ring||0)*60000;
  if(S.settings.remind){
    for(var i=-1;i<60&&items.length<600;i++){
      var day=addDays(t,i);
      dosesFor(day,null).forEach(function(d){
        if(S.log[d.key]||!occurs(d.m,day)||d.m.alert==='off') return;
        var title=L('حان موعد ','Time for ')+iso(d.m.name)+(d.m.pid?' ('+pName(d.m.pid)+')':'');
        var body=(packNote(d.m,day)||doseText(d.m))+(d.m.note?' — '+d.m.note:'');
        var ph=d.m.photoId?d.m.id:undefined;
        if(d.m.alert==='call'){
          if(d.at>now) items.push({k:d.key,at:d.at,t:title,b:body,n:d.m.name,r:true,p:ph});
          if(ring&&d.at+ring>now) items.push({k:d.key,at:d.at+ring,t:title,b:body,n:d.m.name,r:true,p:ph});
          return;
        }
        if(d.at>now) items.push({k:d.key,at:d.at,t:title,b:body,p:ph});
        if(ring&&d.at+ring>now) items.push({k:d.key,at:d.at+ring,t:title,b:body,n:d.m.name,r:true,p:ph});
      });
    }
  }
  if(S.settings.remind) infoItems(now).forEach(function(x){items.push(x)});
  items.sort(function(a,b){return a.at-b.at});
  var open=[];
  [addDays(t,-1),t].forEach(function(day){
    dosesFor(day,null).forEach(function(d){if(!S.log[d.key]&&d.at<=now) open.push(d.key)});
  });
  items=items.slice(0,599);
  /* the phone keeps only this list; a few days before it runs out, ask to open the app so it can be renewed */
  var lastDose=0;items.forEach(function(x){if(x.kind!=='info'&&x.at>lastDose) lastDose=x.at});
  if(lastDose&&lastDose-3*864e5>now+864e5) items.push({k:'renew|'+dk(new Date(lastDose)),at:atMs(dk(new Date(lastDose-3*864e5)),'10:00'),kind:'info',
    t:L('افتح دوائي لتجديد التذكيرات','Open Dawai to renew your reminders'),b:L('التذكيرات المجدولة على جوالك تنتهي بعد 3 أيام. افتح التطبيق مرة واحدة ليجدّدها تلقائيًا.','The reminders scheduled on your phone end in 3 days. Open the app once to renew them.')});
  return {snooze:S.settings.snooze||10,lang:LANG,priv:S.settings.npriv||'full',items:items,open:open,widget:widgetData()};
}
function syncNative(){if(NB){syncSounds();try{NB.setSchedule(JSON.stringify(buildSchedule()))}catch(e){}}}
function applyPending(){
  if(!NB||!(NB.peekPending||NB.takePending)) return false;
  var ack=!!(NB.peekPending&&NB.ackPending);
  var arr=[];try{arr=JSON.parse((ack?NB.peekPending():NB.takePending())||'[]')}catch(e){}
  if(!Array.isArray(arr)||!arr.length) return false;
  var changed=false;
  arr.forEach(function(p){
    if(!p||!p.k||S.log[p.k]) return;
    var m=getMed(String(p.k).split('|')[1]);if(!m) return;
    if(p.s==='skipped'){S.log[p.k]={s:'skipped',at:p.at||Date.now()};changed=true;return}
    takeLog(m,p.k,p.at||Date.now());changed=true;
  });
  var saved=changed?saveLocal():true;
  if(changed) saveRemote();
  if(ack&&saved){try{NB.ackPending(JSON.stringify(arr.map(function(p){return p&&p.k}).filter(Boolean)))}catch(e){}}
  return changed;
}
function notify(title,body){if(NB&&NB.notifyNow){try{NB.notifyNow(title,body)}catch(e){}}}

