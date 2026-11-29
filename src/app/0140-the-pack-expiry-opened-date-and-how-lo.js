/* ---------- the pack: expiry, opened date and how long it lasts once opened ---------- */
function boxInfo(m){
  var t=today(),expEnd=m.expiry?expiryDay(m.expiry):null,openEnd=m.opened&&m.after?addDays(m.opened,m.after-1):null;
  var end=expEnd&&openEnd?(expEnd<openEnd?expEnd:openEnd):(expEnd||openEnd);
  var st='none';
  if(end){var dl=diffDays(t,end);st=dl<0?'bad':((openEnd&&end===openEnd&&dl<=3)?'act':(dl<=60?'soon':'ok'))}
  return {st:st,end:end,expEnd:expEnd,openEnd:openEnd,byOpen:!!(openEnd&&end===openEnd),daysOpen:m.opened?diffDays(m.opened,t)+1:null};
}
function boxLine(m,b){
  b=b||boxInfo(m);var t=today();
  if(b.byOpen){
    if(b.st==='bad') return L('انتهت مدة استخدامها بعد الفتح في ','Use-by after opening passed on ')+fmtDate(b.openEnd,{day:'numeric',month:'long'});
    var d0=b.daysOpen-1;
    return (d0<1?L('فُتحت اليوم','Opened today'):L('مفتوحة منذ ','Opened ')+(LANG==='en'?daysText(d0)+' ago':daysGen(d0)))+L(' · تُستخدم حتى ',' · use until ')+fmtDate(b.openEnd,{weekday:'long',day:'numeric',month:'long'});
  }
  if(b.expEnd) return (b.st==='bad'?L('انتهت في ','Expired ')+fmtMonth(m.expiry):L('تنتهي في ','Expires ')+fmtMonth(m.expiry))+(m.opened&&!m.after?L(' · مفتوحة',' · opened'):'');
  if(m.opened) return L('فُتحت في ','Opened ')+fmtDate(m.opened,{day:'numeric',month:'long'});
  return L('لم يُحدَّد تاريخ الانتهاء','No expiry date set');
}
function openBar(b,m){
  if(!b.byOpen||!m.after) return null;
  var f=Math.max(0,Math.min(1,b.daysOpen/m.after));
  return h('span',{class:'mbar'},h('span',{class:b.st==='ok'?null:'warn',style:'width:'+Math.max(3,Math.round(f*100))+'%'}));
}
function afterOpts(){return [[0,L('لا تتغير','No change')],[28,L('28 يومًا','28 days')],[90,L('3 أشهر','3 months')],[180,L('6 أشهر','6 months')]]}
function openBoxEdit(m,fresh){
  var t=today(),exp=fresh?'':(m.expiry||''),opened=fresh?t:(m.opened||''),after=m.after||(fresh&&m.form==='drops'?28:0),custom=after&&!afterOpts().some(function(o){return o[0]===after});
  var ei=h('input',{type:'month',id:'bx-exp',value:exp}),oi=h('input',{type:'date',id:'bx-open',value:opened,max:t});
  var ci=h('input',{type:'number',id:'bx-days',inputmode:'numeric',min:'1',step:'1',value:custom?String(after):'',placeholder:L('عدد الأيام','Days'),style:'max-width:130px'});
  var err=h('div',{class:'err',role:'alert'});
  function chips(){var w=h('div',{class:'seg wrapseg',role:'group','aria-label':L('الصلاحية بعد الفتح','Use-by after opening')});
    afterOpts().concat([[-1,L('أخرى','Other')]]).forEach(function(o){w.appendChild(h('button',{type:'button','aria-pressed':(o[0]===-1?custom:(!custom&&after===o[0]))?'true':'false',onclick:function(){custom=o[0]===-1;if(!custom) after=o[0];redraw()}},o[1]))});return w}
  var holder=h('div',{class:'stack'});
  function redraw(){holder.textContent='';holder.appendChild(chips());if(custom) holder.appendChild(h('div',{class:'trow'},ci,h('span',{class:'small',text:L('يومًا بعد الفتح','days after opening')})))}
  redraw();
  openSheet(h('div',{style:'display:flex;gap:12px;align-items:center'},medThumb(m,44),h('div',null,h('h2',{text:fresh?L('عبوة جديدة','New pack'):L('العبوة','The pack')}),h('div',{class:'small muted',dir:'auto',text:m.name}))),
    h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'bx-exp',text:L('تنتهي في','Expires')}),ei),h('div',{class:'field'},h('label',{for:'bx-open',text:L('فُتحت في','Opened on')}),oi)),
    h('div',{class:'field'},h('span',{class:'lbl',text:L('الصلاحية بعد الفتح','Use-by after opening')}),holder,
      h('span',{class:'hint',text:L('مكتوبة في نشرة الدواء أو على العلبة، مثل قطرات العين والشراب والإنسولين.','It’s in the leaflet or on the box, for example eye drops, syrups and insulin.')})),
    err,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var a=custom?parseInt(ci.value,10):after;
        if(custom&&!(a>=1&&a<=730)){err.textContent=L('اكتب عدد الأيام بعد الفتح.','Enter the number of days after opening.');return}
        if(oi.value&&oi.value>t){err.textContent=L('تاريخ الفتح لا يكون في المستقبل.','The opened date can’t be in the future.');return}
        if(a&&!oi.value){err.textContent=L('اختر تاريخ الفتح ليُحسب آخر يوم للاستخدام.','Choose the opened date so the last day can be worked out.');return}
        closeSheet();
        undoable(fresh?L('سجّلت عبوة جديدة','New pack logged'):L('حفظت بيانات العبوة','Pack details saved'),function(){m.expiry=ei.value||null;m.opened=oi.value||null;m.after=a||null;m.gone=false});
      }},L('حفظ','Save'))));
}
/* a medicine taken off the shelf: forget its pack, and hide finished ones from the home pharmacy */
function packGone(m){undoable(L('سجّلت أنك تخلّصت من عبوة ','Removed the pack of ')+iso(m.name),function(){m.expiry=null;m.opened=null;if(!active(m)) m.gone=true})}
function cabinetMeds(){
  return S.meds.filter(function(m){
    if(m.gone) return false;
    if(active(m)||pausedNow(m)) return true;
    return !!(m.expiry||m.opened);
  });
}

function medCard(m){
  var t=today(),isAct=active(m),prn=m.freq.type==='prn',plan=getPlan(m.planId),doc=getDoc(m.doctorId);
  var pills=[];
  if(pausedNow(m)) pills.push(h('span',{class:'mpill plain',text:L('موقوف مؤقتًا','Paused')}));
  else if(ended(m)) pills.push(h('span',{class:'mpill plain',text:courseText(m)}));
  else if(m.end) pills.push(h('span',{class:'mpill',text:L('العلاج · ','Course · ')+courseText(m)}));
  if(m.pid) pills.push(h('span',{class:'mpill',text:pName(m.pid)}));
  if(plan) pills.push(h('span',{class:'mpill plain',dir:'auto',text:plan.name}));
  var hero=h('div',{class:'mhero'},medThumb(m,72),h('h2',{dir:'auto',text:m.name}),h('div',{class:'sub',dir:'auto',text:doseText(m)}),pills.length?h('div',{class:'mpills'},pills):null);
  // today
  var todayBox=null;
  if(isAct&&!prn){
    var ds=medToday(m);
    if(ds.length){
      var slots=h('div',{class:'dslots'});
      ds.forEach(function(d){
        var s=doseStatus(d),lg=S.log[d.key];
        var lbl=s==='taken'?L('أخذتها ','Taken ')+fmtClock(new Date(lg.at)):(s==='skipped'?L('تخطيتها','Skipped'):(s==='late'||s==='missed'?L('فاتت','Missed'):(s==='due'?L('حان وقتها','Due now'):L('قادمة','Upcoming'))));
        var can=s!=='taken'&&s!=='skipped';
        slots.appendChild(h('button',{type:'button',class:'dslot '+s,'aria-label':fmtTime(d.t)+' · '+lbl+(can?L('. اضغط للتسجيل','. Tap to log'):L('. اضغط لتعديل الوقت','. Tap to change the time')),onclick:function(){
          var back=function(){openSheet(medCard(getMed(m.id)||m))};
          if(can){setDose(d,'taken');back()} else openTakenTime({key:d.key,day:d.day,m:m,sched:d.t,after:back});
        }},
          h('span',{class:'ds-t',text:fmtTime(d.t)}),h('span',{class:'ds-c','aria-hidden':'true'},s==='taken'?svg('check'):(s==='skipped'?'–':(s==='late'||s==='missed'?'!':''))),h('span',{class:'ds-l',text:lbl})));
      });
      todayBox=h('div',{class:'mbox'},h('div',{class:'mbox-h',text:L('اليوم','Today')}),slots,
        h('div',{class:'small muted',text:L('اضغط جرعة مسجّلة لتعديل وقت أخذها.','Tap a logged dose to change when it was taken.')}));
    } else {
      var nd=nextDoseDay(m,t),et=nd?effTimes(m,nd).slice().sort():[];
      todayBox=h('div',{class:'mbox'},h('div',{class:'mbox-h',text:L('الجرعة القادمة','Next dose')}),h('div',{style:'font-size:15px',text:nd?(diffDays(t,nd)===1?L('غدًا','Tomorrow'):fmtDate(nd,{weekday:'long',day:'numeric',month:'long'}))+(et.length?' · '+fmtTime(et[0]):''):L('لا توجد جرعات قادمة','No upcoming doses')}));
    }
  }
  if(isAct&&prn){
    var logs=prnFor(t,m.id),last=lastPrn(m);
    todayBox=h('div',{class:'mbox'},h('div',{class:'row'},h('div',null,h('div',{class:'mbox-h',text:L('عند الحاجة','As needed')}),
      h('div',{class:'small muted',text:logs.length?L('اليوم: ','Today: ')+timesText(logs.length):(last?L('آخر مرة ','Last ')+whenText(last):L('لم يُؤخذ بعد','Not taken yet'))})),
      h('button',{type:'button',class:'btn primary',onclick:function(){takePrn(m,t);openSheet(medCard(getMed(m.id)||m))}},svg('check'),L('أخذت الآن','Took it now'))),
      logs.length?h('div',{class:'tchips'},logs.map(function(x){return h('button',{type:'button',class:'tchip done','aria-label':L('تعديل وقت الجرعة ','Change the time of the dose at ')+fmtClock(new Date(x.at)),onclick:function(){
        openTakenTime({key:x.key,day:t,m:m,sched:null,after:function(){openSheet(medCard(getMed(m.id)||m))}})}},svg('pencil'),fmtClock(new Date(x.at)))})):null);
  }
  // actions
  var acts=h('div',{class:'macts'});
  function act(ic,label,fn){acts.appendChild(h('button',{type:'button',class:'macts-b',onclick:fn},svg(ic),h('span',{text:label})))}
  act('pencil',L('تعديل','Edit'),function(){openForm(m.id)});
  if(m.stock!==null) act('refill',L('تعبئة','Refill'),function(){openRefill(m)});
  if(!ended(m)) act(pausedNow(m)?'play':'pause',pausedNow(m)?L('استئناف','Resume'):L('إيقاف مؤقت','Pause'),function(){
    if(pausedNow(m)){var l=m.off[m.off.length-1];if(l[0]>=t) m.off.pop(); else l[1]=addDays(t,-1);toast(L('استأنفت ','Resumed ')+iso(m.name))}
    else {m.off.push([t,null]);toast(L('أوقفت '+iso(m.name)+' مؤقتًا','Paused '+m.name))}
    closeSheet();commit();
  });
  if(!ended(m)) act('stop',L('إنهاء','End'),function(){closeSheet();endMed(m)});
  else act('refill',L('إعادة البدء','Restart'),function(){closeSheet();undoable(L('أعدت '+iso(m.name)+' إلى الأدوية الحالية','Restarted '+m.name),function(){m.end=null;m.stopped=null})});
  // details
  var info=h('div',{class:'minfo'});
  function irow(ic,label,value,opts){
    opts=opts||{};
    var inner=[tile(ic,opts.c||'var(--accent)'),h('span',{class:'info'},h('span',{class:'sub',text:label}),h('span',{class:'nm',dir:'auto',text:value})),opts.right||(opts.fn?svg('chev','chev'):null)];
    var el=opts.fn?h('button',{type:'button',class:'irow',onclick:opts.fn},h('span',{class:'irow-t'},inner),opts.extra||null):h('div',{class:'irow'},h('span',{class:'irow-t'},inner),opts.extra||null);
    info.appendChild(el);
  }
  function mbar(f,warn){return h('span',{class:'mbar'},h('span',{class:warn?'warn':null,style:'width:'+Math.max(3,Math.min(100,Math.round(f*100)))+'%'}))}
  if(m.stock!==null){var dl=daysLeft(m),low=lowStock(m),cap=Math.max(m.stock,m.refillAt*3,1);
    irow('box',L('الكمية','Stock'),L('تبقّى ','Left: ')+qty(m.form,m.stock)+(dl!==null?L(' · تكفي ',' · lasts ')+daysAcc(dl):''),{c:low?'var(--warn)':null,fn:function(){openRefill(m)},extra:mbar(m.stock/cap,low)})}
  if(m.end){var tot=diffDays(m.start,m.end)+1,dy=Math.max(0,Math.min(tot,diffDays(m.start,t)+1));
    irow('today',L('مدة العلاج','Course'),fmtDate(m.start,{day:'numeric',month:'short'})+L(' ← ',' → ')+fmtDate(m.end,{day:'numeric',month:'short'}),{right:h('span',{class:'small muted',text:t>m.end?L('انتهى','Done'):(t<m.start?'':L('تبقّى ','Left: ')+daysText(diffDays(t,m.end)+1))}),extra:mbar(dy/tot,false)})}
  if(!prn){
    var et=effTimes(m,t),inRmd=et!==m.times;
    irow('clock',L('المواعيد','Times'),schedText(m)+(m.times.length?' · '+m.times.slice().sort().map(fmtTime).join(L('، ',', ')):'')+(inRmd?L(' (مواعيد رمضان)',' (Ramadan times)'):''),{fn:function(){openForm(m.id)}});
    irow(m.alert==='call'?'phone':(m.alert==='off'?'belloff':'bell'),L('التذكير','Reminder'),alertName(m.alert),{fn:function(){
      pickAlert(m.alert,function(v){m.alert=v;commit(true);openSheet(medCard(m));render();toast(L('التذكير لـ ','Reminder for ')+iso(m.name)+': '+alertName(v))});
    }});
  }
  var dline=linkLine(m.doctorId,m.hospitalId);
  if(dline) irow('steth',L('الطبيب','Doctor'),dline,{c:'var(--tl-visit)',fn:doc?function(){openDoctorSheet(doc.id)}:null});
  if(m.rxEnd) irow('report',L('الوصفة','Prescription'),L('حتى ','Until ')+fmtDate(m.rxEnd,{day:'numeric',month:'long',year:'numeric'}),{c:m.rxEnd<t?'var(--warn)':null});
  var mids=medIngIds(m),explicit=(m.ings||[]).length;
  irow('test',L('المادة الفعالة','Active ingredient'),mids.length?(explicit?m.ings.map(function(g){return g.n+(g.d?' '+g.d:'')}).join(' + '):mids.map(ingLabel).join(' + ')+L(' (من قائمة الأدوية الشائعة)',' (from the common list)')):L('أضفها لتنبيهك عند التكرار','Add it to get duplicate warnings'),
    {c:'#0E7490',fn:function(){openForm(m.id)}});
  var dupI=ingIssues(curMeds()).filter(function(x){return x.meds.indexOf(m)>=0});
  dupI.forEach(function(x){var tx=issueText(x,x.type==='dup'?m.id:null);info.appendChild(h('div',{class:'ingwarn',role:'alert'},svg('alert'),h('div',null,h('b',{text:tx.title}),h('span',{text:tx.sub}))))});
  var bx=boxInfo(m);
  irow('box',L('العبوة','Pack'),boxLine(m,bx),{c:bx.st==='bad'||bx.st==='act'?'var(--bad)':(bx.st==='soon'?'var(--warn)':null),fn:function(){openBoxEdit(m,false)},
    extra:h('div',{class:'stack',style:'gap:8px'},openBar(bx,m),
      (m.opened||m.after||m.form==='drops'||m.form==='syrup'||m.form==='injection'||bx.st==='bad')?h('div',{class:'wrap',style:'gap:6px'},
        h('button',{type:'button',class:'btn sm soft',onclick:function(e){e.stopPropagation();openBoxEdit(m,true)}},svg('box'),L('فتحت عبوة جديدة','Opened a new pack')),
        bx.st==='bad'?h('button',{type:'button',class:'btn sm ghost',onclick:function(e){e.stopPropagation();closeSheet();packGone(m)}},L('تخلّصت منها','Thrown away')):null):null)});
  // how well it's been taken
  var adh=null;
  if(!prn){
    var bars=h('div',{class:'madh'}),tk=0,tt=0;
    for(var i=6;i>=0;i--){var day=addDays(t,-i),st=dayStats(day,m.id);tk+=st.taken;tt+=st.total;
      bars.appendChild(h('span',{class:st.total?(st.taken>=st.total?'ok':(st.taken?'part':'miss')):'none',title:fmtDate(day,{weekday:'long'})}))}
    if(tt) adh=h('div',{class:'mbox'},h('div',{class:'row'},h('div',{class:'mbox-h',text:L('الالتزام بهذا الدواء','Adherence to this medicine')}),
      h('span',{class:'small muted'},L(tk+' من '+tt+' · ',tk+' of '+tt+' · '),h('b',{dir:'ltr',style:'color:var(--accent)',text:Math.round(tk/tt*100)+'%'}))),
      bars,h('div',{class:'madh-l'},h('span',{text:fmtDate(addDays(t,-6),{weekday:'long'})}),h('span',{text:L('اليوم','Today')})));
  }
  var sy=medSymptoms(m),syEl=null;
  if(sy.length){var c={};sy.forEach(function(x){c[x.name]=(c[x.name]||0)+1});
    syEl=h('div',{class:'alert warn'},svg('alert'),h('div',{class:'small',dir:'auto',text:L('أعراض سجّلتها مع هذا الدواء (30 يومًا): ','Symptoms logged with it (30 days): ')+Object.keys(c).map(function(k){return k+(c[k]>1?' ×'+c[k]:'')}).join('، ')}))}
  var del=h('button',{type:'button',class:'btn ghost danger block delrow',onclick:function(){
    closeSheet();
    undoable(L('حذفت '+m.name,'Deleted '+m.name),function(){
      S.meds=S.meds.filter(function(x){return x.id!==m.id});
      Object.keys(S.log).forEach(function(k){if(k.split('|')[1]===m.id) delete S.log[k]});
      if(NB&&NB.setMedPhoto){try{NB.setMedPhoto(m.id,'')}catch(e){}}
    },m.photoId?[m.photoId]:[]);
  }},svg('trash'),L('حذف الدواء','Delete medicine'));
  return h('article',{class:'med mdetail'},hero,todayBox,acts,info.children.length?info:null,adh,syEl,m.note?h('p',{class:'note',dir:'auto',text:m.note}):null,del);
}

function endMed(m){
  var t=today();
  undoable(L('أنهيت '+iso(m.name)+' وأوقفت تذكيراته','Ended '+iso(m.name)+' and stopped its reminders'),function(){
    // doses already taken today stay in the log; the rest of today's doses and every later one are dropped
    var y=addDays(t,-1);
    if(pausedNow(m)){var l=m.off[m.off.length-1];if(l[0]>y) m.off.pop(); else l[1]=y}
    m.end=y;if(m.start>y) m.start=y;m.stopped=t;
  });
}
function openMed(m){
  openSheet(medCard(m));
}
function medRow(m){
  var st=pausedNow(m)?L('موقوف','Paused'):(ended(m)?L('انتهى','Finished'):'');
  var stock=null;
  if(m.stock!==null){var low=lowStock(m);stock=h('span',{class:'pill '+(low?'warn':'plain'),text:L('تبقّى ','Left: ')+qty(m.form,m.stock)+(low?L(' · جدّد',' · refill'):'')})}
  var sy=medSymptoms(m).length;
  return h('button',{type:'button',class:'mrow',style:active(m)?null:'opacity:.75',onclick:function(){openMed(m)}},
    medThumb(m,44),
    h('span',{class:'info'},
      h('span',{class:'nm',dir:'auto'},m.name,m.alert==='call'?h('span',{class:'pill',title:alertName('call')},svg('phone'),L('اتصال','Call')):(m.alert==='off'&&m.freq.type!=='prn'?h('span',{class:'pill plain'},svg('belloff'),L('بدون تنبيه','No reminder')):null),m.pid?h('span',{class:'pill',text:pName(m.pid)}):null,(curGB!=='plan'&&getPlan(m.planId))?h('span',{class:'pill plain',dir:'auto',text:getPlan(m.planId).name}):null,st?h('span',{class:'pill plain',text:st}):null),
      h('span',{class:'sub',text:[doseText(m),schedText(m)].join(' · ')}),
      sy?h('span',{class:'sub',style:'color:var(--warn)',text:L('أعراض مسجّلة: ','Symptoms logged: ')+sy}):null),
    stock,svg('chev','chev'));
}
function medList(ms){var l=h('div',{class:'ilist'});ms.forEach(function(m){l.appendChild(medRow(m))});return l}
var curGB='none';
/* (renderMeds is defined with the medicine cards further down) */

function dayStats(day,medId){
  var r={taken:0,skipped:0,missed:0,total:0};
  dosesFor(day,null).forEach(function(d){
    if(medId&&d.m.id!==medId) return;
    var s=doseStatus(d);
    if(s==='upcoming'||s==='due') return;
    r.total++;
    if(s==='taken') r.taken++; else if(s==='skipped') r.skipped++; else r.missed++;
  });
  return r;
}
function renderHistory(root){
  var t=today();
  var seg=h('div',{class:'seg',role:'group','aria-label':L('المدة','Period')});
  [[7,L('آخر 7 أيام','Last 7 days')],[30,L('آخر 30 يومًا','Last 30 days')]].forEach(function(o){
    seg.appendChild(h('button',{type:'button','aria-pressed':histRange===o[0]?'true':'false',onclick:function(){histRange=o[0];render()}},o[1]));
  });
  root.appendChild(seg);
  var days=[];for(var i=histRange-1;i>=0;i--) days.push(addDays(t,-i));
  var tot={taken:0,skipped:0,missed:0,total:0},stats={};
  days.forEach(function(k){var s=dayStats(k);stats[k]=s;['taken','skipped','missed','total'].forEach(function(x){tot[x]+=s[x]})});
  if(!tot.total){root.appendChild(h('div',{class:'card empty',text:L('لا توجد جرعات مستحقة في هذه المدة بعد. سجّل جرعاتك من «الرئيسية».','No doses were due in this period yet. Log your doses from Home.')}));return}
  var pct=Math.round(tot.taken/tot.total*100);
  root.appendChild(h('section',{class:'card',style:'display:flex;gap:16px;align-items:center'},
    h('div',null,h('div',{class:'big',text:pct+'%'}),h('div',{class:'small muted',text:L('الالتزام','Adherence')})),
    h('div',{class:'small',style:'flex:1'},
      h('div',{text:L('أخذت '+tot.taken+' من '+tot.total+' جرعة','Took '+tot.taken+' of '+tot.total+' doses')}),
      h('div',{class:'muted',text:L('تخطيت '+tot.skipped+' · فاتتك '+tot.missed,'Skipped '+tot.skipped+' · missed '+tot.missed)}))));

  var cal=h('div',{class:'cal'});
  WDS.forEach(function(w){cal.appendChild(h('div',{class:'hd',text:w}))});
  var lead=parseDk(days[0]).getDay();for(var j=0;j<lead;j++) cal.appendChild(h('span'));
  if(!histDay||days.indexOf(histDay)<0) histDay=t;
  days.forEach(function(k){
    var s=stats[k],lv=!s.total?'':(s.taken===s.total?'l3':(s.taken/s.total>=.5?'l2':'l1'));
    cal.appendChild(h('button',{type:'button',class:lv||null,'aria-pressed':k===histDay?'true':'false',
      'aria-label':fmtDate(k,{weekday:'long',day:'numeric',month:'long'})+': '+(s.total?s.taken+L(' من ',' of ')+s.total:L('لا جرعات','No doses')),
      onclick:function(){histDay=k;render()}},parseDk(k).getDate()));
  });
  root.appendChild(h('section',{class:'card stack'},cal,
    h('div',{class:'legend'},h('span',null,h('i',{style:'background:var(--good-soft)'}),L('كلها','All')),h('span',null,h('i',{style:'background:var(--warn-soft)'}),L('نصفها أو أكثر','Half or more')),h('span',null,h('i',{style:'background:var(--bad-soft)'}),L('أقل من النصف','Less than half')))));

  // day detail
  var det=h('section',{class:'card'},h('h2',{style:'margin-bottom:6px',text:fmtDate(histDay,{weekday:'long',day:'numeric',month:'long'})}));
  var ds=dosesFor(histDay,null),any=false;
  ds.forEach(function(d){
    var s=doseStatus(d),l=S.log[d.key];any=true;
    var lab={taken:[L('أُخذت ','Taken ')+(l?fmtClock(new Date(l.at)):''),'pill good'],skipped:[L('تخطيت','Skipped'),'pill plain'],missed:[L('فاتت','Missed'),'pill bad'],late:[L('متأخرة','Late'),'pill warn'],due:[L('الآن','Now'),'pill'],upcoming:[L('لاحقًا','Later'),'pill plain']}[s];
    det.appendChild(h('div',{class:'detail-row'},h('span',null,h('span',{class:'num',text:fmtTime(d.t)}),' · ',d.m.name),h('span',{class:lab[1],text:lab[0]})));
  });
  S.meds.forEach(function(m){
    prnFor(histDay,m.id).forEach(function(p){any=true;
      det.appendChild(h('div',{class:'detail-row'},h('span',null,h('span',{class:'num',text:fmtClock(new Date(p.at))}),' · ',m.name),h('span',{class:'pill',text:L('عند الحاجة','As needed')})));
    });
  });
  if(!any) det.appendChild(h('p',{class:'muted small',text:L('لا جرعات في هذا اليوم.','No doses on this day.')}));
  root.appendChild(det);

  // per medication
  var per=h('section',{class:'card stack'},h('h2',{text:L('حسب الدواء','By medicine')}));
  S.meds.forEach(function(m){
    if(m.freq.type==='prn') return;
    var r={taken:0,total:0};
    days.forEach(function(k){var s=dayStats(k,m.id);r.taken+=s.taken;r.total+=s.total});
    if(!r.total) return;
    var p=Math.round(r.taken/r.total*100);
    per.appendChild(h('div',{class:'bar-row'},h('span',{style:'overflow-wrap:anywhere',text:m.name}),
      h('div',{class:'track',role:'img','aria-label':m.name+' '+p+'%'},h('div',{class:'fill'+(p<80?' warn':''),style:'width:'+p+'%'})),
      h('span',{class:'num muted',style:'text-align:end',text:p+'%'})));
  });
  root.appendChild(per);
}

var pendingImport='';
function exportText(){return JSON.stringify(S)}
function copyText(text){
  if(NB&&NB.copy){try{NB.copy(text);toast(L('نسخت النسخة الاحتياطية. احفظها في الملاحظات أو أرسلها لنفسك.','Backup copied. Save it in your notes or send it to yourself.'));return}catch(e){}}
  try{
    navigator.clipboard.writeText(text).then(function(){toast(L('نسخت النسخة الاحتياطية. احفظها في الملاحظات أو أرسلها لنفسك.','Backup copied. Save it in your notes or send it to yourself.'))},function(){showCopy(text)});
  }catch(e){showCopy(text)}
}
function showCopy(text){
  var ta=h('textarea',{rows:'8',readonly:true,id:'copy-box'});ta.value=text;
  openSheet(h('h2',{text:L('انسخ النص التالي','Copy this text')}),h('p',{class:'small muted',text:L('حدّده كاملًا وانسخه، ثم احفظه في مكان آمن.','Select all of it, copy it, and keep it somewhere safe.')}),ta);
  ta.focus();ta.select();
}
function segc(el){el.classList.add('segc');return el}
function segOf(opts,cur,fn){
  var seg=h('div',{class:'seg',role:'group'});
  opts.forEach(function(o){seg.appendChild(h('button',{type:'button','aria-pressed':cur===o[0]?'true':'false',onclick:function(){fn(o[0])}},o[1]))});
  return seg;
}

