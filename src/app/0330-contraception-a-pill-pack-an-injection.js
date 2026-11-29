/* ---------- contraception: a pill pack, an injection, a patch, a ring, or an IUD/implant ---------- */
function contraDefs(){return [
  ['pill21','pill',L('حبوب · 21 يومًا ثم 7 أيام راحة','Pills · 21 days, then 7 days off'),L('شريط 21 حبة','A 21-pill pack')],
  ['pill28','pill',L('حبوب · 28 يومًا','Pills · 28 days'),L('21 فعالة + 7 وهمية، أو 24 + 4','21 active + 7 dummy, or 24 + 4')],
  ['pillc','pill',L('حبوب مستمرة','Continuous pills'),L('بدون أيام راحة','No days off')],
  ['inj','injection',L('إبرة','Injection'),L('كل 12 أسبوعًا أو حسب نوعها','Every 12 weeks, or as your type says')],
  ['patch','patchi',L('لصقة','Patch'),L('أسبوعيًا 3 أسابيع ثم أسبوع راحة','Weekly for 3 weeks, then a week off')],
  ['ring','ring',L('حلقة مهبلية','Vaginal ring'),L('3 أسابيع ثم أسبوع راحة','3 weeks in, then a week off')],
  ['iud','iud',L('لولب أو غرسة','IUD or implant'),L('تذكير بموعد التغيير الذي تحدده الطبيبة','A reminder for the change date your doctor sets')]
]}
function contraDef(k){return contraDefs().filter(function(x){return x[0]===k})[0]||null}
function contraName(ct){
  var d=contraDef(ct&&ct.type);if(!d) return '';
  if(ct.type==='pill28') return LANG==='en'?'Pills · 28 days ('+(ct.act||21)+' active)':'حبوب · 28 يومًا ('+(ct.act||21)+' فعالة)';
  if(ct.type==='inj') return L('إبرة ','Injection ')+everyText(ct.every||84).replace(/^Every/,'every');
  return d[2];
}
function contraMedName(type){return type==='inj'?L('إبرة منع الحمل','Birth control injection'):(type==='patch'?L('لصقة منع الحمل','Birth control patch'):(type==='ring'?L('الحلقة المهبلية','Vaginal ring'):L('حبوب منع الحمل','Birth control pills')))}
function contraForm(type){return type==='inj'?'injection':(type==='patch'?'patch':(type==='ring'?'other':'pill'))}
function contraFreq(ct){
  var f={type:'cycle',days:[0,1,2,3,4,5,6],every:2,len:28,on:28,anchor:ct.start,kind:ct.type};
  if(ct.type==='inj') return {type:'interval',days:[0,1,2,3,4,5,6],every:ct.every||84,anchor:ct.start};
  if(ct.type==='pill21') f.on=21;
  else if(ct.type==='pill28') f.act=ct.act||21;
  else if(ct.type==='pillc') f.act=28;
  else if(ct.type==='patch') f.pk=[0,7,14,21];
  else if(ct.type==='ring') f.pk=[0,21];
  return f;
}
function contraMed(c){var m=c&&c.contra&&c.contra.medId?getMed(c.contra.medId):null;return m&&!m.gone?m:null}
function isPackDay(f,i){return Engine.isPackDay(f,i)}
/* what today's dose is, for the dose row and the reminder: "pill 11 of 21" */
function packNote(m,day){
  var f=m&&m.freq;if(!m||!m.contra||!f||f.type!=='cycle') return '';
  var ix=packIdx(m,day);
  if(f.kind==='pill21') return ix<21?L('الحبة '+(ix+1)+' من 21','Pill '+(ix+1)+' of 21'):'';
  if(f.kind==='pill28'||f.kind==='pillc') return L('الحبة '+(ix+1)+' من 28','Pill '+(ix+1)+' of 28')+(ix>=(f.act||28)?L(' · وهمية',' · dummy'):'');
  if(!isPackDay(f,ix)) return '';
  if(f.kind==='patch') return ix>=21?L('إزالة اللصقة · أسبوع الراحة','Remove the patch · week off'):L('لصقة جديدة · '+(Math.floor(ix/7)+1)+' من 3','New patch · '+(Math.floor(ix/7)+1)+' of 3');
  if(f.kind==='ring') return ix>=21?L('إزالة الحلقة · أسبوع الراحة','Remove the ring · week off'):L('حلقة جديدة','Insert a new ring');
  return '';
}
function packText(m){
  var k=m.freq.kind;
  if(k==='pill21') return L('21 يومًا ثم 7 أيام راحة','21 days, then 7 days off');
  if(k==='pill28') return L('يوميًا · شريط 28 حبة','Daily · 28-pill pack');
  if(k==='pillc') return L('يوميًا بلا انقطاع','Daily, without a break');
  if(k==='patch') return L('لصقة كل أسبوع 3 أسابيع، ثم أسبوع راحة','A patch weekly for 3 weeks, then a week off');
  if(k==='ring') return L('3 أسابيع، ثم أسبوع راحة','3 weeks in, then a week off');
  return L('دورة '+(m.freq.len||28)+' يومًا','A '+(m.freq.len||28)+'-day cycle');
}
function inText(n){
  if(n<0) return L('متأخر ','Overdue by ')+daysAcc(-n);
  if(n===0) return L('اليوم','today');
  if(n===1) return L('غدًا','tomorrow');
  if(n<=13) return L('بعد ','in ')+daysText(n);
  if(n<70) return L('بعد ','in ')+weeksGen(Math.round(n/7));
  if(n<700) return L('بعد ','in ')+monthsGen(Math.round(n/30.4));
  var y=Math.round(n/365);return L('بعد ','in ')+(LANG==='en'?y+' years':(y===2?'سنتين':(y<=10?y+' سنوات':y+' سنة')));
}
function contraCard(key,c,pid){
  var ct=c.contra;if(!ct||!ct.type) return null;
  var t=today(),m=contraMed(c),d=contraDef(ct.type);if(!d) return null;
  var card=h('section',{class:'cyc-card ct-card'});
  function head(name,sub,right){return h('button',{type:'button',class:'ct-head','aria-label':name+' · '+sub+' · '+L('تعديل','Edit'),onclick:function(){openContra(key,pid)}},
    tile(d[1],'var(--cyc)'),h('span',{class:'info'},h('b',{class:'nm',dir:'auto',text:name}),h('span',{class:'sub',text:sub})),right||null,svg('chev'))}
  if(ct.type==='iud'){
    var left=ct.until?diffDays(t,ct.until):null;
    card.appendChild(head(L('اللولب أو الغرسة','IUD or implant'),[ct.fit?L('رُكّب في ','Fitted ')+fmtDate(ct.fit,{day:'numeric',month:'long',year:'numeric'}):'',ct.until?L('التغيير ','Change ')+fmtDate(ct.until,{day:'numeric',month:'long',year:'numeric'}):cw('أضيفي موعد التغيير','أضف موعد التغيير','Add the change date')].filter(Boolean).join(' · '),
      left!==null?h('span',{class:'pill'+(left<=60?' warn':''),text:inText(left)}):null));
    return card;
  }
  if(!m){card.appendChild(head(contraMedName(ct.type),cw('الدواء المرتبط محذوف · اضغطي لإعادة الإعداد','الدواء المرتبط محذوف · اضغط لإعادة الإعداد','The linked medicine was deleted · tap to set it up again')));return card}
  var tm=m.times[0]?fmtTime(m.times[0]):'';
  if(m.freq.type==='interval'){
    var e=m.freq.every||84,dd=diffDays(m.freq.anchor||m.start,t),rr=((dd%e)+e)%e,last=addDays(t,-rr),nx=rr===0?t:addDays(t,e-rr);
    var tk=dosesFor(t,null).filter(function(x){return x.m.id===m.id&&S.log[x.key]&&S.log[x.key].s==='taken'}).length>0;
    if(rr===0&&tk) nx=addDays(t,e);
    var sub2=rr===0&&!tk?L('موعد الإبرة اليوم','The injection is due today')+(tm?' · '+tm:''):L('آخر إبرة ','Last injection ')+fmtDate(rr===0?t:last,{day:'numeric',month:'long'})+' · '+everyText(e);
    card.appendChild(head(m.name,sub2,rr===0&&!tk?h('span',{class:'pill warn',text:L('اليوم','Today')}):h('span',{class:'pill',text:inText(diffDays(t,nx))})));
    return card;
  }
  var f=m.freq,ix=packIdx(m,t),p0=addDays(t,-ix),L0=f.len||28,note=packNote(m,t),sub;
  if(note) sub=L('اليوم ','Today: ')+note;
  else if(f.kind==='pill21') sub=L('أيام الراحة · اليوم '+(ix-20)+' من 7','Days off · day '+(ix-20)+' of 7');
  else sub='';
  if(!note&&(f.kind==='patch'||f.kind==='ring')){
    sub=ix<21?(f.kind==='patch'?L('اللصقة '+(Math.floor(ix/7)+1)+' من 3 · تُغيَّر ','Patch '+(Math.floor(ix/7)+1)+' of 3 · change ')+fmtDate(addDays(p0,(Math.floor(ix/7)+1)*7),{weekday:'long'}):L('الحلقة في مكانها · تُزال ','The ring stays in · remove on ')+fmtDate(addDays(p0,21),{weekday:'long',day:'numeric',month:'long'}))
      :L('أسبوع الراحة · اليوم '+(ix-20)+' من 7','Week off · day '+(ix-20)+' of 7');
  }
  card.appendChild(head(m.name,[sub,note&&tm?tm:''].filter(Boolean).join(' · ')));
  var grid=h('div',{class:'ct-grid',role:'list','aria-label':L('أيام الشريط الحالي','Days of the current pack')});
  var anyMiss=false;
  for(var i=0;i<L0;i++){(function(i){
    var day=addDays(p0,i),pk=isPackDay(f,i),rest=f.kind==='pill21'||f.kind==='patch'||f.kind==='ring'?i>=21:false,dummy=(f.kind==='pill28'||f.kind==='pillc')&&i>=(f.act||28);
    var ds=pk?dosesFor(day,null).filter(function(x){return x.m.id===m.id}):[];
    var cls='up',lab='';
    if(pk&&ds.length){var sts=ds.map(doseStatus);
      if(sts.every(function(s0){return s0==='taken'})) cls='done';
      else if(day<t&&sts.some(function(s0){return s0==='missed'||s0==='late'||s0==='skipped'})){cls='miss';anyMiss=true}
      else if(day===t) cls='today';
    } else if(pk&&day<t) cls='pre';
    else if(day===t) cls='today';
    if(rest&&!pk) cls+=' off';
    else if(dummy) cls+=' off';
    else if(!pk) cls+=' wear';
    lab=fmtDate(day,{weekday:'long',day:'numeric',month:'long'})+' · '+(cls.indexOf('done')>=0?L('أُخذت','taken'):(cls.indexOf('miss')>=0?L('لم تُسجَّل','not logged'):(rest&&!pk?L('راحة','day off'):(dummy?L('وهمية','dummy'):''))));
    grid.appendChild(h('i',{class:cls,role:'listitem','aria-label':lab},cls.indexOf('done')===0?svg('check'):String(i+1)));
  })(i)}
  card.appendChild(grid);
  var lg=h('div',{class:'ct-legend'},h('span',null,h('i'),L('أُخذت','Taken')));
  if(f.kind==='pill21'||f.kind==='patch'||f.kind==='ring') lg.appendChild(h('span',null,h('i',{class:'off'}),(f.kind==='pill21'?L('أيام الراحة: ','Days off: '):L('أسبوع الراحة: ','Week off: '))+fmtDate(addDays(p0,21),{day:'numeric'})+'–'+fmtDate(addDays(p0,27),{day:'numeric',month:'long'})));
  else if(f.kind==='pill28'&&(f.act||28)<28) lg.appendChild(h('span',null,h('i',{class:'off'}),L('الحبوب الوهمية: ','Dummy pills: ')+fmtDate(addDays(p0,f.act),{day:'numeric'})+'–'+fmtDate(addDays(p0,27),{day:'numeric',month:'long'})));
  if(anyMiss) lg.appendChild(h('span',{class:'warnk'},h('i',{class:'miss'}),L('لم تُسجَّل','Not logged')));
  card.appendChild(lg);
  var np=addDays(p0,L0),gap=f.kind==='pill21'||f.kind==='patch'||f.kind==='ring';
  card.appendChild(h('div',{class:'ct-next'},
    (f.kind==='patch'?L('دورة اللصقات الجديدة تبدأ ','The next patch cycle starts '):(f.kind==='ring'?L('الحلقة الجديدة ','The new ring goes in '):L('الشريط الجديد يبدأ ','The new pack starts '))),
    h('b',{text:fmtDate(np,{weekday:'long',day:'numeric',month:'long'})}),
    gap&&S.settings.remind&&m.alert!=='off'?L(' · أذكّرك الليلة السابقة.',' · I’ll remind you the night before.'):'.'));
  if(/^pill/.test(f.kind)) card.appendChild(h('p',{class:'small muted',style:'margin:0;line-height:1.6',text:cw('إذا فاتت حبة، اتبعي نشرة الدواء أو اسألي الصيدلي؛ التعليمات تختلف حسب نوع الحبوب.','إذا فاتت حبة، فاتّبع نشرة الدواء أو اسأل الصيدلي؛ التعليمات تختلف حسب نوع الحبوب.','If a pill is missed, follow the leaflet or ask a pharmacist; the advice differs by pill type.')}));
  return card;
}
/* choose or change the method; pills, patch, ring and injection become a medicine that reminds like any other */
function openContra(key,pid){
  var c=S.cycles[key];if(!c) return;
  var old=c.contra&&c.contra.type?c.contra:null,m0=old?contraMed(c):null,t=today();
  var o=old?clone(old):{type:''};
  if(!o.start||o.type==='iud') o.start=t;
  o.time=o.time||'21:00';o.every=+o.every||84;o.act=+o.act||21;o.until=o.until||'';o.fit=o.fit||'';
  if(m0&&m0.times[0]) o.time=m0.times[0];
  var err='',lf=lastFocus,first=true;
  function draw(){
    var sc=panel.scrollTop;
    var list=h('div',{class:'ct-opts',role:'radiogroup','aria-label':L('الوسيلة','Method')});
    contraDefs().forEach(function(d){list.appendChild(h('button',{type:'button',role:'radio','aria-checked':o.type===d[0]?'true':'false',class:'ct-opt',onclick:function(){o.type=d[0];err='';draw()}},
      h('span',{class:'ct-oi'},svg(d[1])),h('span',{class:'info'},h('b',{text:d[2]}),h('span',{text:d[3]})),o.type===d[0]?svg('check','ct-ok'):null))});
    var flds=null;
    if(o.type==='iud'){
      var fi=h('input',{type:'date',id:'ct-fit',value:o.fit||'',max:t});fi.addEventListener('input',function(){o.fit=fi.value});
      var un=h('input',{type:'date',id:'ct-until',value:o.until||'',min:t});un.addEventListener('input',function(){o.until=un.value});
      flds=h('div',{class:'stack',style:'gap:12px'},h('div',{class:'two'},
        h('div',{class:'field'},h('label',{for:'ct-fit',text:L('تاريخ التركيب (اختياري)','Fitted on (optional)')}),fi),
        h('div',{class:'field'},h('label',{for:'ct-until',text:L('موعد التغيير','Change due')}),un)),
        h('span',{class:'hint',text:L('يختلف حسب النوع، فاكتب الموعد الذي حددته الطبيبة. أذكّرك قبله بشهر وفي يومه.','It depends on the type, so use the date your doctor gave. I’ll remind you a month before and on the day.')}));
    } else if(o.type){
      var lbl=o.type==='inj'?L('آخر إبرة','Last injection'):(o.type==='patch'?L('أول لصقة في الدورة الحالية','First patch of this cycle'):(o.type==='ring'?L('وُضعت الحلقة الحالية في','Current ring inserted on'):L('بدأ الشريط الحالي','Current pack started')));
      var sd=h('input',{type:'date',id:'ct-start',value:o.start||'',max:o.type==='inj'?t:addDays(t,27)});sd.addEventListener('input',function(){o.start=sd.value});
      var ti=h('input',{type:'time',id:'ct-time',value:o.time||'21:00'});ti.addEventListener('input',function(){o.time=ti.value});
      flds=h('div',{class:'stack',style:'gap:12px'},
        h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'ct-start',text:lbl}),sd),h('div',{class:'field'},h('label',{for:'ct-time',text:o.type==='inj'?L('وقت التذكير','Reminder time'):(/^pill/.test(o.type)?L('وقت الحبة','Pill time'):L('وقت التذكير','Reminder time'))}),ti)),
        o.type==='pill28'?h('div',{class:'field'},h('span',{class:'lbl',text:L('الحبوب الفعالة في الشريط','Active pills in the pack')}),segOf([[21,L('21 + 7 وهمية','21 + 7 dummy')],[24,L('24 + 4 وهمية','24 + 4 dummy')]],o.act||21,function(v){o.act=v;draw()})):null,
        o.type==='inj'?h('div',{class:'field'},h('span',{class:'lbl',text:L('كل','Every')}),segOf([[84,L('12 أسبوعًا','12 weeks')],[56,L('8 أسابيع','8 weeks')],[28,L('4 أسابيع','4 weeks')]],o.every||84,function(v){o.every=v;draw()}),h('span',{class:'hint',text:L('حسب نوع الإبرة المكتوب في النشرة أو كما قالت الطبيبة.','As the leaflet or your doctor says for your type.')})):null);
    }
    var acts=h('div',{class:'two'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',onclick:save},L('حفظ','Save')));
    openSheet(h('h2',{text:L('وسيلة منع الحمل','Contraception')}),
      h('p',{class:'muted',style:'margin:0;line-height:1.6',text:cw('أذكّرك بموعدها، وأعرف أيام الراحة فلا تُحسب جرعات فائتة.','أذكّرك بموعدها، وأعرف أيام الراحة فلا تُحسب جرعات فائتة.','I’ll remind you on time and know the days off, so they don’t count as missed.')}),
      list,flds,err?h('p',{class:'err',role:'alert',text:err}):null,acts,
      old?h('button',{type:'button',class:'btn ghost danger block',onclick:function(){closeSheet();stopContra(key)}},cw('توقفت عن استخدامها','توقفت عن استخدامها','I’ve stopped using it')):null);
    if(!first){panel.scrollTop=sc;lastFocus=lf}first=false;
  }
  function save(){
    if(!o.type){err=L('اختر الوسيلة.','Choose the method.');draw();return}
    if(o.type==='iud'){if(!/^\d{4}-\d\d-\d\d$/.test(o.until||'')){err=L('اختر موعد التغيير.','Choose the change date.');draw();return}}
    else {
      if(!/^\d{4}-\d\d-\d\d$/.test(o.start||'')){err=L('اختر التاريخ.','Choose the date.');draw();return}
      if(!/^\d\d:\d\d$/.test(o.time||'')){err=L('اختر الوقت.','Choose the time.');draw();return}
      if(o.type==='inj'&&o.start>t){err=L('تاريخ آخر إبرة لا يكون في المستقبل.','The last injection can’t be in the future.');draw();return}
    }
    var ct={type:o.type,since:old&&old.since?old.since:t};
    if(o.type==='iud'){ct.until=o.until;if(o.fit) ct.fit=o.fit}
    else {ct.start=o.start;ct.time=o.time;if(o.type==='inj') ct.every=+o.every||84;if(o.type==='pill28') ct.act=+o.act||21}
    var m=m0;
    if(o.type==='iud'){if(m) endContraMed(m)}
    else {
      var isNew=!m;if(isNew){m=newMed();m.color='#e11d48'}
      var defName=!m.name||(old&&m.name===contraMedName(old.type));
      if(defName) m.name=contraMedName(o.type);
      m.form=contraForm(o.type);m.amount=1;m.times=[o.time];m.freq=contraFreq(ct);m.pid=pid||'';m.contra=key;m.food='any';
      if(isNew){m.start=ct.start>t?ct.start:t;m.end=null;S.meds.push(m)}
      else if(m.end&&m.end<t){m.end=null;m.stopped=null}
      ct.medId=m.id;
    }
    c.contra=ct;closeSheet();commit();
    toast(old?L('حفظت التعديلات','Changes saved'):L('أضفت ','Added ')+contraName(ct));
  }
  draw();
}
function endContraMed(m){
  var t=today(),y=addDays(t,-1);
  if(m.start>=t){S.meds=S.meds.filter(function(x){return x.id!==m.id});return}
  m.end=y;m.stopped=t;
}
function stopContra(key){
  var c=S.cycles[key];if(!c||!c.contra) return;
  undoable(L('أوقفت تذكير وسيلة منع الحمل','Contraception reminders stopped'),function(){var m=contraMed(c);if(m) endContraMed(m);delete c.contra});
}
/* the night before a new pack (after the days off) */
function contraInfo(push){
  Object.keys(S.cycles||{}).forEach(function(key){
    var c=S.cycles[key],pid=key==='_me'?'':key;if(!c||!c.contra||cycHidden(pid)) return;
    var ct=c.contra,t=today(),who=pid?' ('+pName(pid)+')':'';
    if(ct.type==='iud'&&ct.until){
      push('contra|'+key+'|30|'+ct.until,atMs(addDays(ct.until,-30),'10:00'),L('موعد تغيير اللولب أو الغرسة بعد شهر','IUD or implant change due in a month')+who,L('احجز موعدًا مع الطبيبة: ','Book a visit: ')+fmtDate(ct.until,{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
      push('contra|'+key+'|0|'+ct.until,atMs(ct.until,'10:00'),L('اليوم موعد تغيير اللولب أو الغرسة','The IUD or implant change is due today')+who,L('إذا غيّرته، فحدّث الموعد الجديد في التطبيق.','If it’s been changed, update the new date in the app.'));
      return;
    }
    var m=contraMed(c);if(!m||!active(m)||m.alert==='off'||c.preg) return;
    var f=m.freq;if(f.type!=='cycle'||!(f.kind==='pill21'||f.kind==='patch'||f.kind==='ring')) return;
    var p0=addDays(t,-packIdx(m,t));
    [28,56].forEach(function(n){var np=addDays(p0,n);
      push('contra|'+key+'|pack|'+np,atMs(addDays(np,-1),'20:00'),(f.kind==='patch'?L('غدًا لصقة جديدة','A new patch tomorrow'):(f.kind==='ring'?L('غدًا حلقة جديدة','A new ring tomorrow'):L('غدًا يبدأ الشريط الجديد','The new pack starts tomorrow')))+who,iso(m.name)+' · '+fmtTime(m.times[0]||'21:00'));
    });
  });
}

