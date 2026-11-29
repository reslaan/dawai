/* ---------- settings ---------- */
function tile(ic,c){return h('span',{class:'stile','aria-hidden':'true',style:'--c:'+c},svg(ic))}
/* reminder health check: everything that decides whether a reminder reaches the user */
function hcRead(){if(!NB||!NB.health) return null;try{return JSON.parse(NB.health())}catch(e){logErr(e&&e.message,'health');return null}}
function hcItems(x){
  var R=[],ring=!!S.settings.ring;
  function it(id,ok,sev,title,okT,badT,fixL,fix){R.push({id:id,ok:ok,sev:sev,title:title,okT:okT,badT:badT,fixL:fixL,fix:fix})}
  it('notif',x.notif!==false,'bad',L('الإشعارات','Notifications'),L('مسموحة','Allowed'),L('متوقفة، فلن يصلك أي تذكير.','Off, so no reminder will reach you.'),L('السماح','Allow'),function(){NB.requestNotifications()});
  it('chDose',x.chDose!==false,'bad',L('تنبيهات الجرعات','Dose notifications'),L('مفعّلة','On'),L('متوقفة من إعدادات الجوال، فلن تظهر تنبيهات الجرعات.','Turned off in phone settings, so dose notifications won’t show.'),L('تفعيل','Turn on'),function(){NB.openChannelSettings('doses')});
  it('bg',!x.bgRestricted,'bad',L('العمل في الخلفية','Background activity'),L('مسموح','Allowed'),L('مقيّد، فقد يتوقف التذكير وأنت خارج التطبيق.','Restricted, so reminders may stop while you’re outside the app.'),L('فتح الإعدادات','Open settings'),function(){NB.openAppDetails()});
  it('battery',x.battery!==false,'warn',L('توفير البطارية','Battery optimization'),L('التطبيق مستثنى','The app is exempt'),L('قد يؤجّل النظام التذكير أو يوقفه لتوفير البطارية. في القائمة التي ستفتح اختر «كل التطبيقات»، ثم «دوائي»، ثم «عدم التحسين».','The system may delay or stop reminders to save battery. In the list that opens, choose “All apps”, then “Dawai”, then “Don’t optimise”.'),L('فتح إعدادات البطارية','Open battery settings'),function(){NB.openBatterySettings()});
  it('exact',x.exact!==false,'warn',L('المنبّه الدقيق','Exact alarms'),L('مسموح','Allowed'),L('قد يتأخر التذكير بضع دقائق.','Reminders may be a few minutes late.'),L('السماح','Allow'),function(){NB.openAlarmSettings()});
  if(ring){
    it('fs',x.fullScreen!==false,'warn',L('شاشة الرنين','Ringing screen'),L('مسموحة','Allowed'),L('سيظهر الرنين تنبيهًا فقط بدل شاشة كاملة.','Ringing will show as a notification only.'),L('السماح','Allow'),function(){NB.openFullScreenSettings()});
    it('chRing',x.chRing!==false,'warn',L('رنين الجرعات المتأخرة','Late dose ringing'),L('مفعّل','On'),L('متوقف من إعدادات الجوال، فلن يرنّ الجوال للجرعات المتأخرة.','Turned off in phone settings, so late doses won’t ring.'),L('تفعيل','Turn on'),function(){NB.openChannelSettings('ring_v1')});
    it('vol',!(x.alarmMax>0&&x.alarmVol===0),'warn',L('صوت المنبّه','Alarm volume'),L('مسموع','Audible'),L('صوت المنبّه صفر، فسيكون الرنين صامتًا.','Alarm volume is zero, so ringing will be silent.'),L('رفع الصوت','Turn it up'),function(){var ok=false;try{ok=NB.raiseAlarmVolume()}catch(e){}if(ok) toast(L('رفعت صوت المنبّه','Alarm volume raised'));openHealthCheck()});
  }
  it('dnd',!x.dnd,'info',L('عدم الإزعاج','Do Not Disturb'),L('غير مفعّل','Off'),L('مفعّل الآن، وقد يكتم التنبيهات حتى ينتهي.','On now; it may silence reminders until it ends.'),null,null);
  return R;
}
function hcProblems(x){return x?hcItems(x).filter(function(i){return !i.ok&&i.sev!=='info'}):[]}
function hcCount(n){return countWord(n,L('مشكلة واحدة','1 problem'),L('مشكلتان','2 problems'),L('مشكلات','problems'),L('مشكلة','problems'))}
function openHealthCheck(){
  var x=hcRead();if(!x) return;
  var items=hcItems(x),bad=items.filter(function(i){return !i.ok&&i.sev!=='info'}),sev=bad.some(function(i){return i.sev==='bad'})?'bad':(bad.length?'warn':'ok');
  items.sort(function(a,b){function r(i){return i.ok?(i.sev==='info'?3:2):(i.sev==='bad'?0:(i.sev==='info'?1.5:1))}return r(a)-r(b)});
  var list=h('div',{class:'hc-list'});
  items.forEach(function(i){
    var st=i.ok?'ok':i.sev;
    list.appendChild(h('div',{class:'hc-row '+st},h('span',{class:'hc-st','aria-hidden':'true'},svg(i.ok?'check':(i.sev==='info'?'info':'alert'))),
      h('div',{class:'hc-tx'},h('b',{text:i.title}),h('span',{text:i.ok?i.okT:i.badT})),
      !i.ok&&i.fix?h('button',{type:'button',class:'btn sm'+(i.sev==='bad'?' primary':''),onclick:i.fix},i.fixL):null));
  });
  sheetKeyNext='hc';openSheet(h('div',{class:'hc-hero '+sev},h('span',{class:'hc-hi','aria-hidden':'true'},svg(sev==='ok'?'check':'alert')),
      h('div',null,h('h2',{text:sev==='ok'?L('التذكير جاهز','Reminders are ready'):hcCount(bad.length)+L(' تؤثر على التذكير',' affecting reminders')}),
        h('p',{text:sev==='ok'?L('كل ما يحتاجه التذكير مضبوط على هذا الجوال.','Everything reminders need is set up on this phone.'):L('أصلح ما يلي ليصلك كل تذكير في وقته.','Fix these so every reminder arrives on time.')}))),
    list,
    h('p',{class:'hint',text:L('بعد تعديل أي إعداد ارجع إلى التطبيق، ويُحدَّث الفحص تلقائيًا.','After changing a setting, come back to the app and the check updates by itself.')}),
    h('div',{class:'row sticky'},
      h('button',{type:'button',class:'btn',onclick:function(){NB.testNotification();toast(L('أرسلت تنبيهًا تجريبيًا','Sent a test notification'))}},L('جرّب التنبيه','Test notification')),
      S.settings.ring?h('button',{type:'button',class:'btn',onclick:function(){NB.testRing();toast(L('سيرنّ جوالك بعد 10 ثوانٍ. أقفل الشاشة لتجربته.','Your phone will ring in 10 seconds. Lock the screen to try it.'))}},L('جرّب الرنين','Test ringing')):null,
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:closeSheet},L('تم','Done'))));
  panel.querySelector('.hc-hero').setAttribute('data-hc','1');
}
/* error log sheet */
function errEntries(){
  var a=errList().map(function(e){e.src='app';return e});
  if(NB&&NB.nativeErrors){try{JSON.parse(NB.nativeErrors()).forEach(function(e){e.src='android';a.push(e)})}catch(e){}}
  return a.sort(function(x,y){return y.t-x.t});
}
function errReport(list){
  var dev='';if(NB&&NB.deviceInfo){try{dev=NB.deviceInfo()}catch(e){}}
  var out=['Dawai error log','App '+APP_VER+' ('+APP_DATE+')'+(NB?'':' · web'),'Device: '+(dev||navigator.userAgent),'Exported: '+new Date().toLocaleString('sv-SE'),''];
  list.forEach(function(e){
    out.push('['+new Date(e.t).toLocaleString('sv-SE')+'] '+e.src+(e.p?' · '+e.p:'')+(e.v?' · v'+e.v:'')+(e.n>1?' · ×'+e.n:''));
    out.push(e.m+(e.w?'  @ '+e.w:''));if(e.s) out.push(e.s);out.push('');
  });
  return out.join('\n');
}
function openErrLog(){
  var list=errEntries();
  var body=list.length?h('div',{class:'el-list'},list.slice(0,40).map(function(e){
    return h('div',{class:'el-row'},h('div',{class:'el-meta'},h('span',{class:'mtag'+(e.src==='android'?' warn':''),text:e.src==='android'?L('أندرويد','Android'):L('التطبيق','App')}),
      h('span',{text:fmtDate(new Date(e.t).toLocaleDateString('en-CA'),{day:'numeric',month:'short'})+' · '+fmtClock(new Date(e.t))}),e.n>1?h('span',{text:'×'+e.n}):null),
      h('code',{dir:'ltr',text:e.m}),e.w||e.p?h('span',{class:'el-w',dir:'ltr',text:[e.p,e.w].filter(Boolean).join(' · ')}):null);
  })):h('div',{class:'card empty'},h('span',{class:'eic','aria-hidden':'true'},svg('check')),h('p',{text:L('لا توجد أخطاء مسجّلة.','No errors logged.')}));
  openSheet(h('h2',{text:L('سجل الأخطاء','Error log')}),
    h('p',{class:'hint',text:L('يحفظ التطبيق الأخطاء التقنية هنا على جوالك فقط. أرسل السجل عند الإبلاغ عن مشكلة ليسهل إصلاحها.','Technical errors are kept here on your phone only. Send the log when you report a problem so it’s easier to fix.')}),
    body,
    h('div',{class:'row sticky'},
      list.length?h('button',{type:'button',class:'btn danger',onclick:function(){try{localStorage.removeItem(ERRK)}catch(e){}if(NB&&NB.clearNativeErrors) try{NB.clearNativeErrors()}catch(e){}closeSheet();toast(L('مسحت سجل الأخطاء','Error log cleared'));render()}},L('مسح','Clear')):null,
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var txt=errReport(list);
        if(NB&&NB.share){NB.share(txt);return}
        if(navigator.share){navigator.share({title:'Dawai error log',text:txt}).catch(function(){});return}
        if(navigator.clipboard) navigator.clipboard.writeText(txt).then(function(){toast(L('نسخت السجل','Log copied'))},function(){});
      }},svg('share'),L('مشاركة السجل','Share log'))));
}
function lrow(label,value,onclick,opts){
  opts=opts||{};
  return h('button',{type:'button',class:'lrow'+(opts.danger?' danger':''),onclick:onclick},
    opts.ic?h('span',{class:'lrl'},tile(opts.ic,opts.c||'var(--accent)'),h('span',{class:'pl',text:label})):h('span',{class:'pl',text:label}),
    h('span',{class:'lval'},value?h('span',{dir:'auto',text:value}):null,svg('chev','chev')));
}
function choose(title,opts,cur,fn){
  openPicker({title:title,options:opts.map(function(o){return {v:o[0],label:o[1],sub:o[2]}}),cur:cur,onPick:function(v){fn(typeof cur==='number'?+v:v)}});
}
function minsText(n){return LANG==='en'?(n>=60?(n/60)+(n===60?' hour':' hours'):n+' min'):(n===60?'ساعة':(n===120?'ساعتين':(n<=10?n+' دقائق':n+' دقيقة')))}

