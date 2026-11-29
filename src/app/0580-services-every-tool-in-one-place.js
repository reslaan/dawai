/* ---------- services: every tool in one place ---------- */
function openSimpleAsk(){
  openSheet(h('h2',{text:L('الوضع المبسّط','Simple mode')}),
    h('p',{class:'muted',style:'margin:0;line-height:1.7',text:L('يعرض أدوية اليوم فقط بأزرار كبيرة، ويناسب كبار السن. للخروج منه افتح الإعدادات من أعلى الشاشة.','Shows only today’s medicines with big buttons, suited to older people. To leave it, open settings from the top of the screen.')}),
    h('div',{class:'two'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',onclick:function(){closeSheet();S.settings.simple=true;simpleSettings=false;commit();window.scrollTo(0,0)}},L('فعّله','Turn it on'))));
}
function renderServices(root){
  var pid=HP||'',key=cycKey(pid),c=S.cycles[key];
  function st(ic,col,label,fn){return h('button',{type:'button',class:'svc',onclick:fn},h('span',{class:'svc-i',style:'--c:'+col,'aria-hidden':'true'},svg(ic)),h('span',{class:'svc-t',text:label}))}
  function grp(title,items,note){var g=h('div',{class:'svc-g'});items.filter(Boolean).forEach(function(x){g.appendChild(x)});
    return h('section',{class:'card svc-card'},h('div',{class:'svc-h'},h('h2',{text:title}),note?h('span',{class:'small muted',dir:'auto',text:note}):null),g)}
  function toHealth(v,pre){return function(){if(pre) pre();tab='health';healthView=v;render();window.scrollTo(0,0)}}
  var bw=bmiNow(pid),lbp=(S.readings||[]).filter(function(r){return (r.pid||'')===pid&&r.type==='bp'}).sort(function(a,b){return b.at-a.at})[0];
  function wt(ic,col,label,sub,fn){return h('button',{type:'button',class:'svc wide',onclick:fn},h('span',{class:'svc-i',style:'--c:'+col,'aria-hidden':'true'},svg(ic)),h('span',{class:'svc-x'},h('span',{class:'svc-t',text:label}),h('span',{class:'svc-s',dir:'auto',text:sub})))}
  root.appendChild(h('section',{class:'card svc-card'},h('div',{class:'svc-h'},h('h2',{text:L('أدوات صحية','Health tools')})),
    h('div',{class:'svc-g2'},
      wt('scale','#0b6b63',L('الوزن والكتلة','Weight & BMI'),bw?fmtBmi(bw.bmi)+(bw.cat&&!bw.skip?' · '+bw.cat.n:''):L('احسب مؤشر كتلتك','Work out your BMI'),toHealth('bmi')),
      wt('pulse','#b42318',L('الضغط والسكر','Blood pressure & sugar'),lbp?rVal(lbp):L('سجّل قراءاتك','Log your readings'),toHealth('results',function(){labKind='readings';resTab='readings'})))));
  root.appendChild(grp(L('الأدوية','Medicines'),[
    st('box','#0b6b63',L('صيدلية المنزل','Home pharmacy'),function(){tab='meds';medsTab='cabinet';render();window.scrollTo(0,0)}),
    st('plan','#0b6b63',L('الخطط العلاجية','Treatment plans'),function(){if(S.plans.length){tab='meds';medsTab='list';S.settings.groupBy='plan';commit();window.scrollTo(0,0)} else openPlan(null)}),
    st('download','#0369a1',L('استيراد من المستشفى','Hospital app file'),function(){pickFiles(false,importFiles)}),
    NB?st('bellchk','#a85007',L('فحص التنبيهات','Reminder check'),openHealthCheck):st('history','#0b6b63',L('الالتزام','Adherence'),function(){tab='meds';medsTab='adherence';render();window.scrollTo(0,0)})
  ]));
  root.appendChild(grp(L('للطبيب والطوارئ','Doctor and emergencies'),[
    st('report','#0369a1',L('تقرير للطبيب','Doctor report'),openReport),
    st('medstar','#b42318',L('بطاقة الطوارئ','Emergency card'),openEmergency),
    st('alert','#a85007',L('الأعراض والآثار الجانبية','Symptoms & side effects'),toHealth('record',function(){recTab='events';recF='sym';recMore=40;recQ=''})),
    st('clock','#0b6b63',L('السجل','Record'),toHealth('record',function(){recTab='events';recF='all';recMore=40;recQ=''}))
  ]));
  root.appendChild(grp(L('أوضاع وإعدادات','Modes'),[
    st('night','#7c3aed',L('وضع رمضان','Ramadan mode'),function(){openSetSheet(L('وضع رمضان','Ramadan mode'),rmdSection)}),
    st('eye','#0b6b63',L('الوضع المبسّط','Simple mode'),openSimpleAsk),
    st('people','#0b6b63',L('العائلة','Family'),function(){openSetSheet(L('العائلة','Family'),famSection)}),
    st('cloud','#0369a1',L('النسخ الاحتياطي','Backup'),function(){openBackup()})
  ]));
  if(!cycHidden(pid)){
    var toCyc=toHealth('cycle');
    var Q=c&&!c.qadaOff?qadaInfo(c):null;
    root.appendChild(grp(L('للمرأة','For women'),[
      st('drop','#e11d48',c&&c.preg?L('الحمل','Pregnancy'):L('الدورة والتبويض','Period & ovulation'),toCyc),
      st('ring','#e11d48',L('منع الحمل','Contraception'),function(){if(S.cycles[key]) openContra(key,pid); else toCyc()}),
      c&&c.preg?null:st('heart','#e11d48',L('وضع الحمل','Pregnancy mode'),function(){if(S.cycles[key]) openPregStart(key,pid); else toCyc()}),
      Q?st('moon','#7c3aed',L('قضاء رمضان','Ramadan make-up'),function(){openQada(key)}):null
    ],pid?pName(pid):''));
  }
}

