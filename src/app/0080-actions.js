/* ---------- actions ---------- */
function adjustStock(m,delta){
  if(!m||m.stock===null) return 0;
  var before=m.stock;
  Engine.applyStock(m,delta);
  if(before>m.refillAt&&m.stock<=m.refillAt){
    var dl=daysLeft(m);
    notify(L('قارب '+iso(m.name)+' على النفاد',iso(m.name)+' is running low'),L('متبقٍ ','Left: ')+qty(m.form,m.stock)+(dl!==null?L(' · يكفي ',' · lasts ')+daysAcc(dl):'')+L('. جدّد الوصفة أو اشترِ عبوة جديدة.','. Renew the prescription or buy a new pack.'));
  }
  return Math.round((m.stock-before)*100)/100;
}
/* a taken dose remembers how much it took out of the stock (dq), so undoing gives back exactly that */
function takeLog(m,key,at){Engine.takeLog(S.log,m,key,at,adjustStock)}
function untakeLog(m,key){Engine.untakeLog(S.log,m,key,adjustStock)}
function snapshot(m,key){return {key:key,log:S.log[key]?clone(S.log[key]):null,id:m.id}}
function restoreOne(s){Engine.restoreOne(S.log,getMed(s.id),s,adjustStock)}
function restore(s){restoreOne(s);commit()}
function setDose(d,status){
  var m=d.m,snap=snapshot(m,d.key),at=d.day===today()?Date.now():d.at;
  if(status==='taken') takeLog(m,d.key,at);
  else{untakeLog(m,d.key);if(status) S.log[d.key]={s:status,at:at}; else delete S.log[d.key]}
  commit();
  if(status) toast(status==='taken'?L('سجّلت ','Logged ')+iso(m.name):L('تخطيت ','Skipped ')+iso(m.name),L('تراجع','Undo'),function(){restore(snap)});
}
function takePrn(m,day){
  var at=day===today()?Date.now():atMs(day,'12:00');
  var key=day+'|'+m.id+'|p'+at,snap=snapshot(m,key);
  takeLog(m,key,at);commit();
  toast(L('سجّلت جرعة من ','Logged a dose of ')+iso(m.name),L('تراجع','Undo'),function(){restore(snap)});
}

/* when the dose was actually taken: for logging it late, or fixing a time logged by mistake */
function openTakenTime(o){
  // o: {key, day, m, sched ('HH:MM' or null), after()}
  var m=o.m,l=S.log[o.key],t=today(),now=Date.now();
  var cur=l&&l.s==='taken'?new Date(l.at):(o.day===t?new Date(now):new Date(atMs(o.day,o.sched||'12:00')));
  var tv=pad(cur.getHours())+':'+pad(cur.getMinutes());
  var inp=h('input',{type:'time',id:'tk-time',value:tv}),err=h('div',{class:'err',role:'alert'});
  function save(at){
    if(at>Date.now()+60000){err.textContent=L('لم يحن هذا الوقت بعد.','That time hasn’t come yet.');return}
    var snap=snapshot(m,o.key);
    takeLog(m,o.key,at);
    commit();closeSheet();
    toast(L('سجّلت '+iso(m.name)+' الساعة ','Logged '+iso(m.name)+' at ')+fmtClock(new Date(at)),L('تراجع','Undo'),function(){restore(snap)});
    if(o.after) o.after();
  }
  openSheet(
    h('h2',{text:L('متى أخذتها؟','When did you take it?')}),
    h('div',{class:'sub',dir:'auto',text:[m.name,o.sched?L('موعدها ','Due ')+fmtTime(o.sched):'',o.day!==t?fmtDate(o.day,{weekday:'long',day:'numeric',month:'long'}):''].filter(Boolean).join(' · ')}),
    h('div',{class:'two'},
      o.sched?h('button',{type:'button',class:'btn',onclick:function(){save(atMs(o.day,o.sched))}},L('في موعدها · ','On time · ')+fmtTime(o.sched)):null,
      o.day===t?h('button',{type:'button',class:'btn',onclick:function(){save(Date.now())}},L('الآن','Now')):null),
    h('div',{class:'field'},h('label',{for:'tk-time',text:L('أو اختر الوقت','Or pick the time')}),inp),err,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){if(!inp.value){err.textContent=L('اختر الوقت.','Pick the time.');return}save(atMs(o.day,inp.value))}},L('حفظ','Save'))));
}

