/* ---------- «أدويتي»: what needs attention, then each medicine as a card ---------- */
function nextDoseDay(m,from){
  var lim=m.freq.type==='interval'?Math.max(31,m.freq.every+1):(m.freq.type==='cycle'?(m.freq.len||28)+1:31);
  for(var i=1;i<=lim;i++){var d=addDays(from,i);if(inRange(m,d)&&occurs(m,d)&&!pausedOn(m,d)) return d}
  return null;
}
function pausedOn(m,day){return (m.off||[]).some(function(p){return p[0]<=day&&(!p[1]||p[1]>=day)})}
function medToday(m){var t=today();return dosesFor(t,null).filter(function(d){return d.m.id===m.id})}
function doseChip(d){
  var s=doseStatus(d),tm=fmtTime(d.t);
  if(s==='taken') return h('span',{class:'tchip done'},svg('check'),tm);
  if(s==='skipped') return h('span',{class:'tchip skip',text:tm});
  if(s==='late'||s==='missed') return h('span',{class:'tchip late',text:tm});
  if(s==='due') return h('span',{class:'tchip due',text:tm});
  return h('span',{class:'tchip',text:tm});
}
function lastPrn(m){
  var best=null,mark='|'+m.id+'|p';
  Object.keys(S.log).forEach(function(k){if(k.indexOf(mark)>0&&S.log[k].s==='taken'&&(!best||S.log[k].at>best)) best=S.log[k].at});
  return best;
}
function whenText(ms){
  var d=dk(new Date(ms)),n=diffDays(d,today());
  return (n===0?L('اليوم','today'):(n===1?L('أمس','yesterday'):fmtDate(d,{day:'numeric',month:'short'})))+' '+fmtClock(new Date(ms));
}
function medMeta(m){
  var t=today();
  function bar(label,right,f,warn){
    return h('div',{class:'mmeta'},h('div',{class:'mm-row'},h('span',{text:label}),right?h('b',{class:warn?'warn':null,text:right}):null),
      h('span',{class:'mbar'},h('span',{class:warn?'warn':null,style:'width:'+Math.max(3,Math.min(100,Math.round(f*100)))+'%'})));
  }
  var dl=daysLeft(m),cap=Math.max(m.stock||0,m.refillAt*3,1);
  if(m.stock!==null&&lowStock(m)) return bar(L('تبقّى ','Left: ')+qty(m.form,m.stock),dl!==null?L('تكفي ','Lasts ')+daysAcc(dl):L('قاربت على النفاد','Running low'),m.stock/cap,true);
  if(m.end&&m.start<=t&&m.end>=t){var tot=diffDays(m.start,m.end)+1,day=diffDays(m.start,t)+1;return bar(L('علاج لمدة ','Course of ')+daysGen(tot),L('اليوم '+day+' من '+tot,'Day '+day+' of '+tot),day/tot,false)}
  if(m.stock!==null) return bar(L('تبقّى ','Left: ')+qty(m.form,m.stock),dl!==null?L('تكفي ','Lasts ')+daysAcc(dl):'',m.stock/cap,false);
  return null;
}
function medTile(m,inPlan){
  var t=today(),ds=medToday(m),isAct=active(m),prn=m.freq.type==='prn';
  var chips=h('div',{class:'tchips'});
  if(!isAct) chips.appendChild(h('span',{class:'tchip plain',text:pausedNow(m)?L('موقوف مؤقتًا','Paused'):(ended(m)?courseText(m):L('يبدأ ','Starts ')+fmtDate(m.start,{day:'numeric',month:'short'}))}));
  else if(ds.length){
    var marked=ds.some(function(d){var x=doseStatus(d);return x==='due'||x==='late'||x==='missed'});
    ds.forEach(function(d){var c=doseChip(d);if(!marked&&doseStatus(d)==='upcoming'){c.classList.add('next');c.insertBefore(svg('clock2'),c.firstChild);marked=true}chips.appendChild(c)});
  } else if(!prn){var nd=nextDoseDay(m,t),et=nd?effTimes(m,nd).slice().sort():[];
    if(nd) chips.appendChild(h('span',{class:'tchip',text:(diffDays(t,nd)===1?L('غدًا','Tomorrow'):fmtDate(nd,{weekday:'long'}))+(et.length?' '+fmtTime(et[0]):'')}))}
  if(isAct&&m.stock!==null&&lowStock(m)) chips.appendChild(h('span',{class:'mtag warn',text:L('تبقّى ','Left: ')+qty(m.form,m.stock)}));
  if(isAct&&m.end&&m.start<=t&&m.end>=t){
    var tot=diffDays(m.start,m.end)+1,day=diffDays(m.start,t)+1,pl=inPlan?getPlan(m.planId):null;
    var same=pl&&pl.start&&pl.end&&diffDays(pl.start,pl.end)+1===tot&&diffDays(pl.start,t)+1===day;
    if(!same) chips.appendChild(h('span',{class:'mtag',text:L('اليوم '+day+' من '+tot,'Day '+day+' of '+tot)}));
  }
  var plan=getPlan(m.planId),sy=medSymptoms(m).length;
  var sub=[qty(m.form,m.amount),m.food!=='any'?FOOD[m.food]:'',m.freq.type!=='daily'&&!prn?schedText(m):''].filter(Boolean).join(' · ');
  return h('button',{type:'button',class:'mrow2'+(isAct?'':' off'),onclick:function(){openMed(m)}},
    medThumb(m,48),
    h('span',{class:'mc-i'},
      h('span',{class:'mc-n'},h('b',{dir:'auto',text:m.name}),m.detail?h('span',{class:'mc-d',dir:'auto',text:m.detail}):null,
        m.alert==='call'&&!prn?h('span',{class:'mbadge'},svg('phone'),L('اتصال','Call')):(m.alert==='off'&&!prn?h('span',{class:'mbadge plain'},svg('belloff'),L('بدون تنبيه','Silent')):null),
        m.pid&&curGB!=='person'?h('span',{class:'mbadge',text:pShort(m.pid)}):null,
        plan&&curGB!=='plan'?h('span',{class:'mbadge plain',dir:'auto',text:plan.name}):null),
      h('span',{class:'mc-s',text:sub}),
      sy?h('span',{class:'mc-s',style:'color:var(--warn)',text:L('أعراض سجّلتها: ','Symptoms logged: ')+sy}):null,
      chips.childNodes.length?chips:null),
    svg('chev','chev'));
}
function medNext(m){
  if(!active(m)||m.freq.type==='prn') return null;
  var t=today(),ds=medToday(m);
  if(!ds.length){var nd=nextDoseDay(m,t),et=nd?effTimes(m,nd).slice().sort():[];return nd?{k:'',l:diffDays(t,nd)===1?L('غدًا','Tomorrow'):fmtDate(nd,{weekday:'long'}),v:et.length?fmtTime(et[0]):''}:null}
  var st=ds.map(function(d){return doseStatus(d)});
  var li=st.findIndex(function(x){return x==='late'||x==='missed'});if(li>=0) return {k:'warn',l:L('متأخرة','Late'),v:fmtTime(ds[li].t)};
  var di=st.indexOf('due');if(di>=0) return {k:'acc',l:L('حان وقتها','Due now'),v:fmtTime(ds[di].t)};
  var ui=st.indexOf('upcoming');if(ui>=0) return {k:'',l:L('التالية','Next'),v:fmtTime(ds[ui].t)};
  if(st.every(function(x){return x==='taken'})) return {k:'done'};
  return {k:'',l:L('لا جرعات متبقية','None left'),v:''};
}
function medRowC(m){
  var t=today(),isAct=active(m),nx=medNext(m),tags=[];
  if(isAct&&m.stock!==null&&lowStock(m)) tags.push(h('span',{class:'mtag warn',text:L('تبقّى ','Left: ')+qty(m.form,m.stock)}));
  if(isAct&&m.end&&m.start<=t&&m.end>=t){
    var tot=diffDays(m.start,m.end)+1,day=diffDays(m.start,t)+1,pl=getPlan(m.planId);
    if(!(pl&&pl.start&&pl.end&&diffDays(pl.start,pl.end)+1===tot&&diffDays(pl.start,t)+1===day)) tags.push(h('span',{class:'mtag',text:L('اليوم '+day+' من '+tot,'Day '+day+' of '+tot)}));
  }
  if(!isAct) tags.push(h('span',{class:'mtag',text:pausedNow(m)?L('موقوف مؤقتًا','Paused'):courseText(m)}));
  var sub=[qty(m.form,m.amount),m.food!=='any'?FOOD[m.food]:'',m.freq.type!=='daily'?schedText(m):''].filter(Boolean).join(' · ');
  var side=!nx?null:(nx.k==='done'?h('span',{class:'mr-st done'},svg('check'),L('اكتملت اليوم','Done today')):h('span',{class:'mr-st'+(nx.k?' '+nx.k:'')},h('span',{text:nx.l}),nx.v?h('b',{text:nx.v}):null));
  return h('button',{type:'button',class:'mrow2 c'+(isAct?'':' off'),onclick:function(){openMed(m)}},
    medThumb(m,48),
    h('span',{class:'mc-i'},
      h('span',{class:'mc-n'},h('b',{dir:'auto',text:m.name}),m.detail?h('span',{class:'mc-d',dir:'auto',text:m.detail}):null,
        m.pid&&curGB!=='person'?h('span',{class:'mbadge',text:pShort(m.pid)}):null),
      h('span',{class:'mc-s',text:sub}),
      tags.length?h('span',{class:'tchips'},tags):null),
    side,svg('chev','chev'));
}
function prnRow(m){
  var t=today(),logs=prnFor(t,m.id),last=lastPrn(m);
  var line=logs.length?L('اليوم: ','Today: ')+timesText(logs.length)+L(' · آخرها ',' · last at ')+fmtClock(new Date(logs[logs.length-1].at))
    :(last?L('آخر مرة ','Last ')+whenText(last):L('لم يُؤخذ بعد','Not taken yet'));
  return h('div',{class:'prow2',role:'button',tabindex:'0',onclick:function(){openMed(m)},onkeydown:function(e){if(e.key==='Enter') openMed(m)}},
    medThumb(m,40),
    h('span',{class:'mc-i'},h('span',{class:'mc-n'},h('b',{dir:'auto',text:m.name}),m.detail?h('span',{class:'mc-d',dir:'auto',text:m.detail}):null,m.pid?h('span',{class:'mbadge',text:pShort(m.pid)}):null),
      h('span',{class:'mc-s',text:line}),m.note?h('span',{class:'mc-s',dir:'auto',text:m.note}):null),
    h('button',{type:'button',class:'btn sm primary prn-take',onclick:function(e){e.stopPropagation();takePrn(m,t)}},svg('check'),L('أخذت','Took it')));
}
/* what needs doing soon: low stock, a course ending, a prescription or a pack running out */
function medAttention(act){
  var t=today(),out=[];
  act.forEach(function(m){
    if(lowStock(m)){var dl=daysLeft(m);
      out.push({m:m,ic:'box',warn:true,title:L('تبقّى '+qty(m.form,m.stock)+' من ','Only '+qty(m.form,m.stock)+' of ')+iso(m.name)+L('',' left'),
        sub:dl!==null?L('تكفي ','Lasts ')+daysAcc(dl):L('قاربت على النفاد','Running low'),btn:L('جدّدت','Refilled'),fn:function(){openRefill(m)}})}
    if(m.freq.type!=='prn'&&m.end&&m.start<=t&&m.end>=t&&diffDays(t,m.end)<=3){var n=diffDays(t,m.end);
      out.push({m:m,ic:'today',title:n===0?L('اليوم آخر يوم في علاج ','Last day of ')+iso(m.name):L('ينتهي علاج '+iso(m.name)+' '+relDays(n),iso(m.name)+' course ends '+relDays(n)),
        sub:courseText(m)+L(' · أكمِله كما وصفه الطبيب',' · finish it as prescribed')})}
    if(m.rxEnd&&m.rxEnd>=t&&diffDays(t,m.rxEnd)<=7){var r=diffDays(t,m.rxEnd);
      out.push({m:m,ic:'report',title:L('وصفة '+iso(m.name)+' تنتهي '+relDays(r),iso(m.name)+' prescription ends '+relDays(r)),sub:L('جدّدها مع الطبيب قبل انتهائها','Renew it with your doctor before then')})}
    else if(m.rxEnd&&m.rxEnd<t&&diffDays(m.rxEnd,t)<=30)
      out.push({m:m,ic:'report',warn:true,title:L('انتهت وصفة ','Prescription ended: ')+iso(m.name),sub:L('انتهت في ','Ended ')+fmtDate(m.rxEnd,{day:'numeric',month:'long'})});
    var bx=boxInfo(m);
    if(bx.byOpen&&(bx.st==='act'||bx.st==='bad')) out.push({m:m,ic:m.form==='drops'?'drops':'box',warn:true,title:L('استبدل ','Replace ')+iso(m.name),sub:boxLine(m,bx),btn:L('فتحت جديدة','New pack'),fn:function(){openBoxEdit(m,true)}});
    else if(bx.st==='bad') out.push({m:m,ic:'alert',warn:true,title:L('عبوة '+iso(m.name)+' منتهية','The pack of '+iso(m.name)+' has expired'),sub:L('انتهت في ','Expired ')+fmtMonth(m.expiry)+L(' · لا تستخدمها',' · don’t use it'),btn:L('عبوة جديدة','New pack'),fn:function(){openBoxEdit(m,true)}});
    else if(m.expiry&&m.expiry<=addDays(t,31).slice(0,7)) out.push({m:m,ic:'alert',warn:true,title:L('صلاحية '+iso(m.name)+' تنتهي قريبًا',iso(m.name)+' expires soon'),sub:fmtMonth(m.expiry)});
  });
  if(rmdSoon()) rmdPending().forEach(function(m){if(act.indexOf(m)<0) return;
    out.push({m:m,ic:'night',warn:true,title:L('أكّد مواعيد '+iso(m.name)+' في رمضان','Confirm '+iso(m.name)+' for Ramadan'),sub:L('يبقى على مواعيده المعتادة حتى تؤكد','Keeps its usual times until you confirm'),btn:L('تأكيد','Confirm'),fn:openRmdMeds})});
  return out.sort(function(a,b){return (b.warn?1:0)-(a.warn?1:0)});
}
function attnList(items){
  var l=h('div',{class:'ilist'});
  items.forEach(function(x){
    l.appendChild(h('div',{class:'arow',role:'button',tabindex:'0',onclick:function(){openMed(x.m)},onkeydown:function(e){if(e.key==='Enter') openMed(x.m)}},
      tile(x.ic,x.bad?'var(--bad)':(x.warn?'var(--warn)':'var(--accent)')),
      h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:x.title}),h('span',{class:'sub',dir:'auto',text:x.sub})),
      x.btn?h('button',{type:'button',class:'btn sm soft',onclick:function(e){e.stopPropagation();x.fn()}},x.btn):svg('chev','chev')));
  });
  return l;
}
function renderMeds(root){
  demoBanner(root);
  var t=today(),act=S.meds.filter(active),rest=S.meds.filter(function(m){return !active(m)});
  if(!S.meds.length&&!S.plans.length){root.appendChild(h('div',{class:'card empty'},h('p',{text:L('لم تضف أي دواء بعد.','No medicines yet.')}),h('button',{type:'button',class:'btn primary',style:'margin-top:12px',onclick:function(){openForm(null)}},svg('camera'),L('أضف أول دواء','Add your first medicine'))));return}
  var att=ingIssues(act).map(function(x){var tx=issueText(x);return {m:x.meds[0],ic:'alert',bad:true,warn:true,title:tx.title,sub:tx.sub,
    btn:x.type==='dup'?L('أعرف ذلك','I know'):null,fn:x.type==='dup'?function(){undoable(L('أخفيت هذا التنبيه','Warning hidden'),function(){S.settings.dupOk=S.settings.dupOk||{};S.settings.dupOk[x.key]=true})}:null}}).concat(medAttention(act));
  if(att.length){
    root.appendChild(h('div',{class:'msec'},h('h2',{text:L('يحتاج إلى انتباه','Needs attention')}),h('span',{class:'msec-n warn',text:String(att.length)})));
    root.appendChild(attnList(att));
  }
  var cab=cabinetMeds();
  if(cab.length){var nAct=0,nBad=0;cab.forEach(function(m){var b=boxInfo(m);if(b.st==='bad'||b.st==='act') nAct++;if(b.st==='bad') nBad++});
    root.appendChild(h('button',{type:'button',class:'card lrow cab-entry',onclick:function(){medsTab='cabinet';render();window.scrollTo(0,0)}},
      h('span',{class:'lrl'},tile('box','var(--accent)'),h('span',null,h('span',{class:'pl',text:L('صيدلية المنزل','Home pharmacy')}),
        h('span',{class:'ps',text:countWord(cab.length,L('عبوة واحدة','1 pack'),L('عبوتان','2 packs'),L('عبوات','packs'),L('عبوة','packs'))+(nAct?L(' · ',' · ')+countWord(nAct,L('واحدة تحتاج إجراء','1 needs action'),L('اثنتان تحتاجان إجراء','2 need action'),L('تحتاج إجراء','need action'),L('تحتاج إجراء','need action')):'')}))),
      nBad?h('span',{class:'mtag bad',text:countWord(nBad,L('منتهية','1 expired'),L('منتهيتان','2 expired'),L('منتهية','expired'),L('منتهية','expired'))}):null,svg('chev','chev')));
  }
  var sched=act.filter(function(m){return m.freq.type!=='prn'}),prn=act.filter(function(m){return m.freq.type==='prn'});
  var ps=persons(),opts=[['none',L('بدون تجميع','No grouping')]];
  if(S.plans.length) opts.push(['plan',L('الخطة','Plan')]);
  if(ps.length>1) opts.push(['person',L('الشخص','Person')]);
  if(S.doctors.length){opts.push(['doctor',L('الطبيب','Doctor')]);opts.push(['hospital',L('المستشفى','Hospital')])}
  var gb=S.settings.groupBy||(S.plans.length?'plan':(ps.length>1?'person':'none'));
  if(!opts.some(function(o){return o[0]===gb})) gb='none';
  curGB=gb;
  var gl=opts.filter(function(o){return o[0]===gb})[0][1];
  root.appendChild(h('div',{class:'msec'},h('h2',{text:L('الحالية','Current')}),
    opts.length>1?h('button',{type:'button',class:'gchip','aria-label':L('تجميع الأدوية: ','Group medicines: ')+gl,onclick:function(){
      openPicker({title:L('تجميع الأدوية حسب','Group medicines by'),options:opts.map(function(o){return {v:o[0],label:o[1]}}),cur:gb,onPick:function(v){S.settings.groupBy=v;commit()}});
    }},gb==='none'?L('تجميع','Group'):L('حسب ','By ')+gl,svg('chev','chev down')):null));
  function cards(list){var b=h('div',{class:'mlist'});list.forEach(function(m){b.appendChild(medTile(m))});return b}
  var shown=0;
  if(gb==='plan'){
    var openPlans=S.plans.filter(function(p){return planOpen(p)||sched.some(function(m){return m.planId===p.id})});
    openPlans.forEach(function(p){
      var ms=sched.filter(function(m){return m.planId===p.id});shown+=ms.length;
      root.appendChild(planCard(p,ms));
    });
    var loose=sched.filter(function(m){return !getPlan(m.planId)||openPlans.indexOf(getPlan(m.planId))<0});
    if(loose.length){shown+=loose.length;root.appendChild(h('div',{class:'msub',text:L('بدون خطة','No plan')+' · '+loose.length}));root.appendChild(cards(loose))}
    var donePlans=S.plans.filter(function(p){return openPlans.indexOf(p)<0});
    if(donePlans.length){
      var dd=h('details',{class:'mdone'},h('summary',null,h('span',{text:L('خطط منتهية','Finished plans')}),h('span',{class:'n',text:String(donePlans.length)}),svg('chev','chev')));
      var bx=h('div',{class:'stack'});
      donePlans.forEach(function(p){bx.appendChild(planCard(p,planMeds(p)))});
      dd.appendChild(bx);root.appendChild(dd);
    }
  } else {
    groupMeds(sched,gb).forEach(function(g){
      shown+=g[1].length;
      if(g[0]!==null) root.appendChild(h('div',{class:'msub',dir:'auto',text:g[0]+' · '+g[1].length}));
      root.appendChild(cards(g[1]));
    });
  }
  if(!shown&&!prn.length&&!(gb==='plan'&&S.plans.some(planOpen))) root.appendChild(h('div',{class:'card empty',text:L('لا توجد أدوية حالية.','No current medicines.')}));
  if(prn.length){
    root.appendChild(h('div',{class:'msec'},h('h2',{text:L('عند الحاجة','As needed')})));
    var pl=h('div',{class:'ilist'});prn.forEach(function(m){pl.appendChild(prnRow(m))});root.appendChild(pl);
  }
  var restShown=gb==='plan'?rest.filter(function(m){var p=getPlan(m.planId);return !p||planOpen(p)}):rest;
  if(restShown.length){
    var det=h('details',{class:'mdone'},h('summary',null,h('span',{text:L('موقوفة أو منتهية','Paused or finished')}),h('span',{class:'n',text:String(restShown.length)}),svg('chev','chev')));
    det.appendChild(cards(restShown));root.appendChild(det);
  }
}

