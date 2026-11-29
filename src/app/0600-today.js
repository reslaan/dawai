/* ---------- today ---------- */
var alertsOpen=false;
function todayAlerts(){
  var t=today(),now=Date.now(),out=[];
  S.meds.forEach(function(m){
    if(!active(m)) return;
    if(lowStock(m)){var dl=daysLeft(m);out.push(alertBox('warn',L(m.name+' قارب على النفاد',m.name+' is running low'),L('متبقٍ ','Left: ')+qty(m.form,m.stock)+(dl!==null?L(' · يكفي ',' · lasts ')+daysAcc(dl):''),L('أعدت التعبئة','Refilled'),function(){openRefill(m)}))}
    if(m.end&&diffDays(t,m.end)===0) out.push(alertBox('info',L('آخر يوم في علاج ','Last day of ')+iso(m.name),'',null,null));
    if(m.rxEnd){var n=diffDays(t,m.rxEnd);if(n<=7) out.push(alertBox('warn',n<0?L('انتهت وصفة ','Prescription ended: ')+iso(m.name):L('وصفة ','Prescription for ')+iso(m.name)+L(' تنتهي ',' ends ')+relDays(n),linkLine(m.doctorId,m.hospitalId),L('جدّدتها','Renewed'),function(){openForm(m.id)}))}
    var bq=boxInfo(m);if(bq.byOpen&&(bq.st==='act'||bq.st==='bad')) out.push(alertBox('warn',L('استبدل ','Replace ')+iso(m.name),boxLine(m,bq),L('فتحت جديدة','New pack'),function(){openBoxEdit(m,true)}));
    else if(m.expiry){var e=diffDays(t,expiryDay(m.expiry));if(e<=30) out.push(alertBox('warn',e<0?L('انتهت صلاحية عبوة ','Pack expired: ')+iso(m.name):L('صلاحية عبوة ','Pack of ')+iso(m.name)+L(' تنتهي ',' expires ')+fmtMonth(m.expiry),e<0?L('لا تستخدمها، واستشر الصيدلي.','Don’t use it; ask your pharmacist.'):'',L('تحديث','Update'),function(){openForm(m.id)}))}
  });
  ingIssues(curMeds()).forEach(function(x){var tx=issueText(x),ab=alertBox('warn',tx.title,tx.sub,L('التفاصيل','Details'),function(){closeSheet();openMed(x.meds[0])});ab.classList.add('safety');out.unshift(ab)});
  labDue().forEach(function(r){if(r.dl<=0) out.push(alertBox('info',L('حان موعد تحليل «','Time for your ')+r.title+L('»',' test'),r.dl<0?L('متأخر ','Overdue by ')+daysAcc(-r.dl):L('موعده اليوم','Due today'),L('التفاصيل','Details'),function(){tab='health';healthView='profile';render();setTimeout(function(){var e=document.getElementById('labrep');if(e) e.scrollIntoView({block:'center'})},50)}))});
  return out;
}
function soonVisits(){
  var t=today(),now=Date.now();
  return S.appts.filter(function(a){var n=diffDays(t,a.date);return n>=0&&n<=2&&apptAt(a)>now-3600000}).sort(function(a,b){return apptAt(a)-apptAt(b)}).map(function(a){
    var d=parseDk(a.date);
    return h('button',{type:'button',class:'visitcard',onclick:function(){tab='health';healthView='appts';HP=a.pid||'';render();window.scrollTo(0,0)}},
      h('span',{class:'vc-date','aria-hidden':'true'},h('small',{text:WDS[d.getDay()]}),h('b',{text:d.getDate()})),
      h('span',{class:'info'},h('span',{class:'nm',text:L('موعد ','Visit ')+relDays(diffDays(t,a.date))+' · '+fmtTime(a.time)+(a.pid?' · '+pName(a.pid):'')}),
        h('span',{class:'sub',dir:'auto',text:linkLine(a.doctorId,a.hospitalId)||''})),
      svg('chev','chev'));
  });
}
function onboardingCard(root){
  var en=true;if(NB){try{en=NB.notificationsEnabled()}catch(e){}}
  var nm=h('input',{type:'text',dir:'auto',id:'ob-name',value:S.card.name||'',placeholder:L('اسمك (اختياري)','Your name (optional)')});
  nm.addEventListener('change',function(){S.card.name=nm.value.trim();commit(true)});
  function step(n,done,title,body){return h('div',{class:'obstep'+(done?' done':'')},h('span',{class:'obn','aria-hidden':'true'},done?svg('check'):String(n)),h('div',{style:'flex:1;min-width:0'},h('div',{class:'pl',text:title}),body))}
  var logo=h('span',{class:'ob-logo','aria-hidden':'true'});
  logo.innerHTML='<svg viewBox="0 0 48 48"><g transform="rotate(-45 24 24)"><rect x="7" y="16.5" width="34" height="15" rx="7.5" fill="#fff"/><path d="M24 16.5h9.5a7.5 7.5 0 0 1 0 15H24z" fill="#9fe3d6"/></g></svg>';
  root.appendChild(h('div',{class:'ob-hero'},
    logo,
    h('h2',{text:L('أهلًا بك في دوائي','Welcome to Dawai')}),
    h('p',{text:L('رفيقك اليومي لأدويتك وصحتك.','Your daily companion for medicines and health.')}),
    h('ul',{class:'ob-feats'},[['bell',L('تذكير في وقت كل جرعة','A reminder at every dose')],['tube',L('تحاليلك وأشعتك في مكان واحد','Your tests and scans in one place')],['medstar',L('بطاقة طوارئ جاهزة','An emergency card, ready')]].map(function(f){return h('li',null,h('span',{class:'ob-fi','aria-hidden':'true'},svg(f[0])),f[1])}))));
  root.appendChild(h('section',{class:'card stack onboard'},
    h('p',{class:'pl',text:NB?L('ابدأ بثلاث خطوات:','Get started in three steps:'):L('ابدأ بخطوتين:','Get started in two steps:')}),
    step(1,!!S.card.name,L('ما اسمك؟','What’s your name?'),nm),
    step(2,S.meds.length>0,L('أضف أول دواء','Add your first medicine'),h('button',{type:'button',class:'btn primary',style:'margin-top:6px',onclick:function(){openForm(null)}},svg('camera'),L('صوّر العلبة','Photograph the box'))),
    NB?step(3,en,L('اسمح بالتنبيهات','Allow notifications'),en?h('span',{class:'small muted',text:L('مسموحة','Allowed')}):h('div',null,h('p',{class:'small muted',style:'margin:2px 0 0;line-height:1.6',text:L('لنذكّرك في وقت كل جرعة حتى والتطبيق مغلق. لا نرسل غير تذكيراتك.','So we can remind you at each dose time, even with the app closed. We send nothing but your reminders.')}),h('button',{type:'button',class:'btn',style:'margin-top:6px',onclick:function(){NB.requestNotifications()}},L('السماح','Allow')))):null,
    h('div',{class:'row'},
      h('button',{type:'button',class:'btn ghost',onclick:function(){var keep=S.settings;S=migrate(seed());S.settings=keep;S.settings.onboarded=true;commit()}},L('جرّب بأمثلة','Try with examples')),
      h('button',{type:'button',class:'btn ghost',onclick:function(){S.settings.onboarded=true;commit()}},L('تخطٍّ','Skip')))));
  root.appendChild(medNotice());
}
function dayMark(k){
  if(k>=today()) return '';
  var st=dayStats(k,null);if(!st.total) return '';
  return st.missed?'miss':(st.taken===st.total?'ok':'part');
}
function progBar(taken,total){
  if(total>10) return h('div',{class:'track'},h('div',{class:'fill',style:'width:'+Math.round(taken/total*100)+'%'}));
  var b=h('div',{class:'segbar',style:'grid-template-columns:repeat('+total+',minmax(0,1fr))'});
  for(var i=0;i<total;i++) b.appendChild(h('span',{class:i<taken?'on':null}));
  return b;
}
function heroCard(list,day,taken,total){
  var first=list[0],st=doseStatus(first),m=first.m;
  var same=list.filter(function(d){return d.t===first.t&&d.day===first.day});
  var label=st==='late'||st==='missed'?L('متأخرة','Late'):(st==='due'?L('حان وقتها','Due now'):L('الجرعة القادمة','Next dose'));
  var mins2=Math.round((first.at-Date.now())/60000),when=st==='upcoming'?(mins2<60?L('بعد ','in ')+mins2+L(' دقيقة',' min'):L('بعد ','in ')+Math.round(mins2/60)+L(' ساعة',' h')):'';
  var multi=same.length>1;
  return h('section',{class:'hero'+(st==='late'||st==='missed'?' late':'')},
    h('div',{class:'hero-top'},h('span',{class:'hero-lbl',text:label}),h('span',{class:'hero-time',text:fmtTime(first.t)+(when?' · '+when:'')})),
    // several medicines at the same time: each has its own check, and the big button takes them all
    multi?h('div',{class:'hero-list'},same.map(function(d){return h('div',{class:'hero-item'},
      h('button',{type:'button',class:'hero-main','aria-label':d.m.name+' · '+L('خيارات','options'),onclick:function(){openDose(d,false)}},medThumb(d.m,44),
        h('span',{class:'info'},h('span',{class:'hero-name',style:'font-size:18px',dir:'auto',text:d.m.name+(d.m.pid?' · '+pName(d.m.pid):'')}),h('span',{class:'sub',text:doseText(d.m)}))),
      h('button',{type:'button',class:'hchk','aria-label':L('سجّلت أخذ ','I took ')+iso(d.m.name),onclick:function(){setDose(d,'taken')}},svg('check')))}))
      :h('div',{style:'display:flex;gap:14px;align-items:center'},medThumb(m,64),h('div',{style:'min-width:0'},h('div',{class:'hero-name',dir:'auto',text:m.name}),h('div',{class:'sub',text:[doseText(m),m.pid?L('لـ ','for ')+iso(pName(m.pid)):''].filter(Boolean).join(' · ')}))),
    h('div',{class:'hero-acts'},
      h('button',{type:'button',class:'btn primary big',onclick:function(){
        if(multi){var snaps=same.map(function(d){return snapshot(d.m,d.key)});same.forEach(function(d){takeLog(d.m,d.key,Date.now())});commit();
          toast(L('سجّلت ','Logged ')+same.length+L(' أدوية',' medicines'),L('تراجع','Undo'),function(){snaps.forEach(restoreOne);commit()});}
        else setDose(first,'taken');
      }},svg('check'),multi?L('أخذتها كلها ('+same.length+')','Took all '+same.length):L('أخذتها','Taken')),
      multi?null:h('button',{type:'button',class:'btn soft',onclick:function(){setDose(first,'skipped')}},L('تخطٍّ','Skip'))),
    total?h('div',{class:'hero-prog'},progBar(taken,total),h('span',{text:L(taken+' من '+total+' اليوم',taken+' of '+total+' today')})):null);
}
function renderToday(root){
  var t=today();
  if(!selDay) selDay=t;
  var day=selDay,isToday=day===t,future=day>t;
  if(!S.meds.length&&!S.settings.onboarded){onboardingCard(root);return}
  var strip=h('div',{class:'strip',role:'group','aria-label':L('اختر اليوم','Choose a day')});
  for(var i=-5;i<=1;i++){
    (function(k){
      var d=parseDk(k);
      strip.appendChild(h('button',{type:'button',class:k===t?'istoday':null,'aria-pressed':k===day?'true':'false',
        'aria-label':fmtDate(k,{weekday:'long',day:'numeric',month:'long'})+({ok:L(' · أخذت كل الجرعات',' · all doses taken'),part:L(' · فاتتك بعض الجرعات',' · some doses missed'),miss:L(' · فاتتك جرعات',' · doses missed')}[dayMark(k)]||''),onclick:function(){selDay=k;render()}},
        h('span',{text:k===t?L('اليوم','Today'):WDS[d.getDay()]}),h('b',{text:d.getDate()}),dayMark(k)==='ok'?h('i',{class:'sd ok'},svg('check')):h('i',{class:'sd '+dayMark(k)})));
    })(addDays(t,i));
  }
  root.appendChild(h('div',{class:'msec dhead'},h('h2',{text:isToday?L('جرعات اليوم','Today’s doses'):L('جرعات ','Doses · ')+fmtDate(day,{weekday:'long'})}),h('span',{class:'dh-date',text:fmtDate(day,{weekday:isToday?'long':undefined,day:'numeric',month:'long'})})));
  root.appendChild(strip);
  if(isToday&&NB&&S.settings.remind&&S.meds.length){
    var hp=hcProblems(hcRead()),hard=hp.some(function(i){return i.sev==='bad'});
    if(hp.length&&(hard||!(S.settings.hcLater&&S.settings.hcLater>t))) root.appendChild(h('div',{class:'alert hc-ban'},svg('alert'),
      h('div',null,h('div',{style:'font-weight:600',text:L('قد لا يصلك التذكير في وقته','Reminders may not arrive on time')}),h('div',{class:'small',text:hp.map(function(i){return i.title}).join('، ')})),
      h('div',{class:'hc-bb'},h('button',{type:'button',class:'btn sm primary',onclick:openHealthCheck},L('إصلاح','Fix')),
        hard?null:h('button',{type:'button',class:'btn sm ghost',onclick:function(){S.settings.hcLater=addDays(t,7);commit()}},L('لاحقًا','Later')))));
  }
  if(personF&&!getPerson(personF)) personF=null;
  var doses=dosesFor(day,personF);
  var taken=doses.filter(function(d){return S.log[d.key]&&S.log[d.key].s==='taken'}).length,done=doses.filter(function(d){return S.log[d.key]}).length,total=doses.length;
  var pending=doses.filter(function(d){return !S.log[d.key]});
  var act=pending.filter(function(d){var s=doseStatus(d);return s!=='upcoming'}).concat(pending.filter(function(d){return doseStatus(d)==='upcoming'}));
  var heroShown=isToday&&act.length,inHero={};
  if(heroShown){root.appendChild(heroCard(act,day,taken,total));act.filter(function(d){return d.t===act[0].t&&d.day===act[0].day}).forEach(function(d){inHero[d.key]=1})}
  else if(total&&done===total) root.appendChild(h('section',{class:'hero done'},h('div',{style:'display:flex;gap:12px;align-items:center'},h('span',{class:'obn'},svg('check')),h('div',{class:'hero-name',style:'font-size:18px',text:isToday?L('أنهيت جرعات اليوم','All of today’s doses are done'):L('سُجّلت كل جرعات هذا اليوم','Every dose for this day is logged')}))));
  if(total&&!heroShown) root.appendChild(h('div',{class:'prog'},h('div',{class:'row small'},h('span',{text:L('أخذت ','Taken ')+taken+L(' من ',' of ')+total}),rmdActive(t)&&isToday?h('span',{class:'pill plain',text:L('وضع رمضان','Ramadan mode')}):null),
    progBar(taken,total)));
  else if(heroShown&&rmdActive(t)) root.appendChild(h('span',{class:'pill plain',style:'align-self:flex-start',text:L('وضع رمضان','Ramadan mode')}));
  if(isToday){
    soonVisits().forEach(function(v){root.appendChild(v)});
    [''].concat(S.people.map(function(p){return p.id})).forEach(function(pid){
      if(personF!==null&&personF!==pid) return;
      if(cycHidden(pid)) return;
      var cs=cycStatus(pid);if(!cs||['fert','ov','late'].indexOf(cs.k)<0) return;
      root.appendChild(h('button',{type:'button',class:'visitcard cycline',onclick:function(){tab='health';HP=pid;healthView='cycle';render();window.scrollTo(0,0)}},
        h('span',{class:'cyc-ic sm','aria-hidden':'true'},svg('drop')),h('span',{class:'info'},h('span',{class:'nm',text:cs.text}),h('span',{class:'sub',text:(pid?pName(pid)+' · ':'')+L('الدورة والتبويض','Period and ovulation')})),svg('chev','chev')));
    });
    // the rest of the alerts live under the bell; only safety warnings stay on the page
    todayAlerts().filter(function(a){return a.classList.contains('safety')}).forEach(function(a){root.appendChild(a)});
  }
  if(!total&&!S.meds.some(function(m){return m.freq.type==='prn'})) root.appendChild(h('div',{class:'card empty',text:future?L('لا جرعات مجدولة لهذا اليوم.','No doses scheduled for this day.'):L('لا جرعات مجدولة. أضف دواءً من زر +','No doses scheduled. Add a medicine with the + button.')}));
  var groups=[[L('الصباح','Morning'),300,720,'sun'],[L('الظهر والعصر','Afternoon'),720,1080,'sunset'],[L('المساء','Evening'),1080,1260,'moon'],[L('الليل','Night'),1260,1740,'night']];
  groups.forEach(function(g){
    function adj(d){var x=mins(d.t);return x<300?x+1440:x}
    var all=doses.filter(function(d){var x=adj(d);return x>=g[1]&&x<g[2]}).sort(function(a,b){return adj(a)-adj(b)});
    var items=all.filter(function(d){return !inHero[d.key]});
    if(!items.length) return;
    var dn=all.filter(function(d){return S.log[d.key]&&S.log[d.key].s==='taken'}).length;
    var list=h('div',{class:'ilist'});
    items.forEach(function(d){list.appendChild(doseRow(d,future))});
    root.appendChild(h('section',{class:'group'},h('h3',{class:'ghead'},svg(g[3]),h('span',{style:'flex:1',text:g[0]}),future?null:h('span',{class:'num',text:L(dn+' من '+all.length,dn+' of '+all.length)})),list));
  });
  if(!future){
    var prn=S.meds.filter(function(m){return m.freq.type==='prn'&&inRange(m,day)&&(personF===null||(m.pid||'')===personF)});
    if(prn.length){
      var box2=h('section',{class:'group'},h('h3',{class:'ghead'},svg('plus'),h('span',{text:L('عند الحاجة','As needed')})));
      prn.forEach(function(m){
        var logs=prnFor(day,m.id),last=logs[logs.length-1];
        var line=logs.length?(L('اليوم: ','Today: ')+timesText(logs.length)+L(' · آخرها ',' · last at ')+fmtClock(new Date(last.at))):L('لم تُسجَّل أي جرعة','No dose logged');
        box2.appendChild(h('div',{class:'card',style:'padding:12px 14px'},
          h('div',{class:'row'},
            h('div',{style:'display:flex;gap:12px;align-items:center;min-width:0'},medThumb(m,40),
              h('div',{style:'min-width:0'},h('div',{class:'nm',dir:'auto',text:m.name+(m.pid?' · '+pName(m.pid):'')}),h('div',{class:'sub',text:doseText(m)}),h('div',{class:'sub',text:line}))),
            h('button',{type:'button',class:'btn sm primary',onclick:function(){takePrn(m,day)}},L('أخذت جرعة','Took a dose'))),
          m.note?h('p',{class:'note',style:'margin-top:8px',text:m.note}):null));
      });
      root.appendChild(box2);
    }
  }
}

