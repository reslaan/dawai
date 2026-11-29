/* ---------- reminder and ringing sounds, bundled with the app ---------- */
var SOUNDS_N=[['n_calm','نغمة هادئة','Calm','نغمتان ناعمتان','Two soft notes'],['n_bell','جرس صغير','Small bell','ضربة جرس واحدة','One bell strike'],['n_drops','قطرات','Drops','ثلاث قطرات ماء','Three water drops'],
  ['n_marimba','نقرتان','Two taps','نغمتان خشبيتان','Two wooden notes'],['n_rise','سلّم صاعد','Rising','أربع نغمات متتالية','Four rising notes'],['n_clear','تنبيه واضح','Clear alert','ثلاث صفارات عالية، لمن يصعب عليه السماع','Three loud beeps, for hard of hearing'],
  ['sys','صوت الجوال','Phone sound','نغمة التنبيه المختارة في جوالك','Your phone’s notification sound']];
var SOUNDS_R=[['r_alarm','منبّه كلاسيكي','Classic alarm','صفارات سريعة متكررة','Quick repeating beeps'],['r_morning','لحن الصباح','Morning tune','لحن خفيف من ثماني نغمات','A light eight-note tune'],
  ['r_chimes','أجراس متتابعة','Chimes','ثلاثة أجراس نازلة','Three falling bells'],['r_phone','هاتف قديم','Old phone','رنين الهاتف الأرضي','A landline ring'],['r_rooster','صياح الديك','Rooster','صياح ديك حقيقي ثم سكتة قصيرة','A real rooster crow, then a short pause'],
  ['sys','رنين الجوال','Phone ringtone','نغمة الرنين المختارة في جوالك','Your phone’s ringtone']];
function sndCur(kind){return S.settings[kind==='r'?'sndR':'sndN']||'sys'}
function sndName(kind){var id=sndCur(kind),x=(kind==='r'?SOUNDS_R:SOUNDS_N).filter(function(y){return y[0]===id})[0];return x?L(x[1],x[2]):''}
function syncSounds(){if(NB&&NB.setSounds){try{NB.setSounds(sndCur('n'),sndCur('r'))}catch(e){}}}
var pvAudio=null,pvId=null,pvRedraw=null;
function stopPreview(){if(pvAudio){try{pvAudio.pause()}catch(e){}pvAudio=null}if(NB&&NB.stopPreview){try{NB.stopPreview()}catch(e){}}pvId=null}
window.onPreviewEnd=function(){pvId=null;if(pvRedraw&&!sheet.hidden) pvRedraw()};
function playPreview(id,kind,redraw){
  if(pvId===id){stopPreview();redraw();return}
  stopPreview();pvRedraw=redraw;
  if(NB&&NB.previewSound){pvId=id;try{NB.previewSound(id,kind)}catch(e){pvId=null}}
  else if(id==='sys'){toast(L('صوت الجوال يُسمع في تطبيق أندرويد فقط.','The phone’s own sound plays in the Android app only.'))}
  else{pvId=id;var a=new Audio('sounds/'+id+'.mp3');pvAudio=a;a.onended=function(){if(pvAudio===a){pvAudio=null;pvId=null;redraw()}};
    var pr=a.play();if(pr&&pr.catch) pr.catch(function(){if(pvAudio===a){pvAudio=null;pvId=null;redraw()}})}
  redraw();
}
function openSoundPick(kind){
  var list=kind==='r'?SOUNDS_R:SOUNDS_N,key=kind==='r'?'sndR':'sndN',first=true,lf=lastFocus;
  var title=kind==='r'?L('صوت الرنين','Ringing sound'):L('صوت التنبيه','Reminder sound');
  function done(){stopPreview();sheetBack()}
  function draw(){
    var sc=panel.scrollTop,fid=document.activeElement&&panel.contains(document.activeElement)?document.activeElement.id:'';
    var box=h('div',{class:'snd-list',role:'radiogroup','aria-label':title});
    list.forEach(function(x){
      var id=x[0],sel=sndCur(kind)===id,pl=pvId===id,nm=L(x[1],x[2]);
      box.appendChild(h('div',{class:'snd-row'+(sel?' on':'')},
        h('button',{type:'button',id:'snd-p-'+id,class:'snd-play'+(pl?' pl':''),'aria-label':(pl?L('إيقاف ','Stop '):L('استماع إلى ','Play '))+nm,onclick:function(){playPreview(id,kind,draw)}},
          pl?h('span',{class:'eq','aria-hidden':'true'},h('i'),h('i'),h('i')):svg(id==='sys'?'phone':'playf')),
        h('button',{type:'button',id:'snd-c-'+id,role:'radio','aria-checked':sel?'true':'false',class:'snd-pick',onclick:function(){
          if(sndCur(kind)!==id){S.settings[key]=id;commit();syncSounds()}
          if(pvId!==id) playPreview(id,kind,draw); else draw();
        }},h('span',{class:'info'},h('b',{text:nm}),h('span',{text:L(x[3],x[4])})),h('span',{class:'who-r','aria-hidden':'true'},sel?svg('check'):null))));
    });
    openSheet(h('h2',{text:title}),
      h('p',{class:'muted',style:'margin:0;line-height:1.6',text:kind==='r'?L('يتكرر مثل المكالمة حتى تسجّل الجرعة أو تؤجلها.','Repeats like a call until you log or snooze the dose.'):L('يُسمع مع كل تذكير بموعد جرعة. اضغط ▶ لتسمعه.','Plays with each dose reminder. Tap ▶ to listen.')}),
      box,
      sndWarn(kind),
      h('p',{class:'small muted',style:'margin:0;line-height:1.6',text:kind==='r'?L('يُسمع بمستوى صوت المنبّه في جوالك، حتى لو كان على الوضع الصامت.','Plays at your phone’s alarm volume, even when it’s on silent.'):L('المعاينة بمستوى صوت التنبيهات في جوالك. إذا كان الجوال صامتًا فلن تسمعها.','The preview uses your notification volume; on silent you won’t hear it.')}),
      kind==='r'&&NB&&NB.testRing&&S.settings.remind?h('button',{type:'button',class:'btn block',onclick:function(){stopPreview();NB.testRing();toast(L('سيرنّ جوالك بعد 10 ثوانٍ. أقفل الشاشة لتجربته.','Your phone will ring in 10 seconds. Lock the screen to try it.'))}},L('جرّب الرنين على الشاشة المقفلة','Try ringing on the lock screen')):null,
      h('button',{type:'button',class:'btn primary block',onclick:done},L('تم','Done')));
    if(!first){panel.scrollTop=sc;lastFocus=lf;var fe=fid&&document.getElementById(fid);if(fe&&fe.focus) fe.focus()}
    first=false;
  }
  draw();
}
function sndWarn(kind){
  if(kind==='r'||!NB||!NB.health) return null;
  var x={};try{x=JSON.parse(NB.health())||{}}catch(e){}
  var msg=x.dnd?L('وضع «عدم الإزعاج» مفعّل في جوالك، فلن تسمع صوت التنبيهات. الرنين يُسمع لأنه بصوت المنبّه.','Do Not Disturb is on, so reminder sounds won’t play. Ringing still plays at alarm volume.'):x.ringer===0||x.ringer===1?L('جوالك على الوضع الصامت أو الاهتزاز، فلن تسمع صوت التنبيهات. الرنين يُسمع لأنه بصوت المنبّه.','Your phone is on silent or vibrate, so reminder sounds won’t play. Ringing still plays at alarm volume.')
    :(x.notifVol===0?L('مستوى صوت التنبيهات في جوالك صفر، فلن تسمع صوت التنبيه. ارفعه من أزرار الصوت أو من إعدادات الجوال.','Your notification volume is at zero, so you won’t hear reminders. Turn it up with the volume buttons or in settings.'):'');
  return msg?alertBox('warn',msg,'',null,null):null;
}
function soundRows(){
  function go(kind){return function(){openSoundPick(kind)}}
  return [lrow(L('صوت التنبيه','Reminder sound'),sndName('n'),go('n'),{ic:'music',c:'#7c3aed'}),lrow(L('صوت الرنين','Ringing sound'),sndName('r'),go('r'),{ic:'bell',c:'#a85007'})];
}

/* settings blocks used both on the settings page and from the side menu */
function remSection(){
  var rem=h('section',{class:'card stack',id:'set-rem'});
  if(NB){
    var en=false,ex=true,fs=true;try{en=NB.notificationsEnabled()}catch(e){} try{ex=NB.exactAlarms()}catch(e){} try{fs=NB.fullScreenOk()}catch(e){}
    rem.appendChild(h('label',{class:'switch big',for:'s-remind'},h('span',{class:'lrl'},tile('bell','#dc2626'),h('span',null,h('span',{class:'pl',text:L('تذكير الجرعات','Dose reminders')}),h('span',{class:'ps',text:L('تنبيه في موعد كل جرعة','A notification at each dose time')}))),
      h('input',{type:'checkbox',id:'s-remind',checked:S.settings.remind,onchange:function(e){S.settings.remind=e.target.checked;commit()}})));
    if(S.settings.remind){
      var hx=hcRead(),hp=hcProblems(hx);
      if(hp.length) rem.appendChild(alertBox('warn',hcCount(hp.length)+L(' تؤثر على التذكير',' affecting reminders'),hp[0].title+(hp.length>1?L(' وغيرها',' and more'):''),L('إصلاح','Fix'),openHealthCheck));
      var rows=h('div',{class:'lgroup'});
      if(hx) rows.appendChild(lrow(L('فحص التنبيهات','Reminder check'),hp.length?hcCount(hp.length):L('جاهز','Ready'),openHealthCheck));
      soundRows().forEach(function(r){rows.appendChild(r)});
      var sw0=sndWarn('n');if(sw0) rem.appendChild(sw0);
      rows.appendChild(lrow(L('إذا لم تسجّل الجرعة','If I don’t log a dose'),S.settings.ring?L('يرن بعد ','Ring after ')+minsText(S.settings.ring):L('لا يرن','Don’t ring'),function(){
        choose(L('رنين مثل المكالمة','Ring like a call'),[[0,L('لا يرن','Don’t ring')],[5,L('بعد 5 دقائق','After 5 min')],[10,L('بعد 10 دقائق','After 10 min')],[15,L('بعد 15 دقيقة','After 15 min')],[30,L('بعد 30 دقيقة','After 30 min')]],S.settings.ring||0,function(v){S.settings.ring=v;commit()});
      }));
      rows.appendChild(lrow(L('مدة التأجيل','Snooze for'),minsText(S.settings.snooze||10),function(){
        choose(L('مدة التأجيل','Snooze for'),[[5,minsText(5)],[10,minsText(10)],[15,minsText(15)],[30,minsText(30)]],S.settings.snooze||10,function(v){S.settings.snooze=v;commit()});
      }));
      rows.appendChild(lrow(L('تُعتبر متأخرة بعد','Late after'),minsText(S.settings.late||30),function(){
        choose(L('تُعتبر الجرعة متأخرة بعد','Mark a dose late after'),[[15,minsText(15)],[30,minsText(30)],[60,minsText(60)],[120,minsText(120)]],S.settings.late||30,function(v){S.settings.late=v;commit()});
      }));
      rem.appendChild(rows);
      rem.appendChild(h('div',{class:'wrap'},
        h('button',{type:'button',class:'btn sm',onclick:function(){NB.testNotification();toast(L('أرسلت تنبيهًا تجريبيًا','Sent a test notification'))}},L('جرّب التنبيه','Test notification')),
        S.settings.ring?h('button',{type:'button',class:'btn sm',onclick:function(){NB.testRing();toast(L('سيرنّ جوالك بعد 10 ثوانٍ. أقفل الشاشة لتجربته.','Your phone will ring in 10 seconds. Lock the screen to try it.'))}},L('جرّب الرنين','Test ringing')):null));
    }
  } else {
    rem.appendChild(h('div',{class:'lrl'},tile('bell','#dc2626'),h('span',{class:'stack',style:'gap:2px'},h('span',{class:'pl',text:L('تذكير الجرعات','Dose reminders')}),h('span',{class:'small muted',text:L('التنبيهات تعمل في تطبيق أندرويد فقط.','Notifications work in the Android app only.')}))));
    rem.appendChild(h('div',{class:'lgroup'},soundRows()[0],soundRows()[1],lrow(L('تُعتبر متأخرة بعد','Late after'),minsText(S.settings.late||30),function(){
      choose(L('تُعتبر الجرعة متأخرة بعد','Mark a dose late after'),[[15,minsText(15)],[30,minsText(30)],[60,minsText(60)],[120,minsText(120)]],S.settings.late||30,function(v){S.settings.late=v;commit()});
    })));
  }
  return rem;
}
function famSection(){
  var fam=h('section',{class:'card lgroup',style:'padding:0',id:'set-fam'});
  S.people.forEach(function(pp){fam.appendChild(h('button',{type:'button',class:'lrow',onclick:function(){openPerson(pp.id)}},h('span',{style:'display:flex;gap:10px;align-items:center'},avatar(pp.id,30),h('span',{class:'pl',dir:'auto',text:pp.name})),h('span',{class:'lval'},pp.rel?h('span',{text:L(pp.rel,(RELS.filter(function(r){return r[0]===pp.rel})[0]||[,pp.rel])[1])}):null,svg('chev','chev'))))});
  fam.appendChild(h('button',{type:'button',class:'lrow',onclick:function(){openPerson(null)}},h('span',{style:'display:flex;gap:10px;align-items:center'},h('span',{class:'addic'},svg('plus')),h('span',null,h('span',{class:'pl',text:L('العائلة','Family')}),h('span',{class:'ps',text:S.people.length?L('أضف فردًا آخر','Add another member'):L('ملف لكل فرد: أدويته وتحاليله ومواعيده','A profile for each member: their medicines, tests and visits')}))),svg('chev','chev')));
  return fam;
}
function rmdSection(){
  var r=S.ramadan,on=rmdOn();
  var rb=h('section',{class:'card stack',id:'set-rmd'},
    h('label',{class:'switch big',for:'s-rmd'},h('span',{class:'lrl'},tile('night','#7c3aed'),h('span',null,h('span',{class:'pl',text:L('وضع رمضان','Ramadan mode')}),h('span',{class:'ps',text:L('الجرعات على السحور والإفطار','Doses at suhoor and iftar')}))),
      h('input',{type:'checkbox',id:'s-rmd',checked:on,onchange:function(e){
        var t=today();
        if(e.target.checked) r.periods.push([t,null]);
        else{var l=r.periods[r.periods.length-1];if(l[0]>=t) r.periods.pop(); else l[1]=addDays(t,-1)}
        commit();toast(e.target.checked?L('فعّلت وضع رمضان. راجع الأدوية التي تنتقل إلى السحور والإفطار.','Ramadan mode on. Check which medicines move to suhoor and iftar.'):L('عادت المواعيد إلى وضعها المعتاد','Back to your usual times'));
        if(e.target.checked&&S.meds.some(function(m){return active(m)&&m.freq.type!=='prn'&&m.times.length})) setTimeout(openRmdMeds,50);
      }})));
  if(on){
    var g=h('div',{class:'lgroup'});
    [['suhoor',L('السحور','Suhoor')],['iftar',L('الإفطار','Iftar')],['night',L('جرعة الليل','Night dose')]].forEach(function(k){
      var i=h('input',{type:'time',class:'tinline',id:'s-rmd-'+k[0],value:r[k[0]],'aria-label':k[1]});
      i.addEventListener('change',function(){if(i.value){r[k[0]]=i.value;commit(true)}});
      g.appendChild(h('label',{class:'lrow',for:'s-rmd-'+k[0]},h('span',{class:'pl',text:k[1]}),i));
    });
    var pend=rmdPending().length,kept=rmdMeds().filter(function(m){return m.rmd==='keep'}).length;
    g.appendChild(lrow(L('مواعيد كل دواء','Each medicine’s times'),pend?L('بانتظار تأكيدك: ','Waiting for you: ')+pend:(kept?L('يبقى على مواعيده: ','Keeping times: ')+kept:L('مؤكدة','Confirmed')),openRmdMeds));
    rb.appendChild(g);
  }
  return rb;
}
function aboutSection(){
  var ver='';if(NB&&NB.appVersion){try{ver=String(NB.appVersion()||'').replace(/\s*\(\d+\)\s*$/,'')}catch(e){}}
  return h('section',{class:'card lgroup',style:'padding:0',id:'set-about'},h('div',{class:'lrow',style:'cursor:default'},h('span',{class:'lrl'},tile('info','#475569'),h('span',null,h('span',{class:'pl',text:L('إصدار التطبيق','App version')}),h('span',{class:'ps',text:fmtDate(APP_DATE,{day:'numeric',month:'long',year:'numeric'})}))),
    h('b',{dir:'ltr',style:'font-variant-numeric:tabular-nums',text:ver||(APP_VER+L(' · نسخة الويب',' · web'))})));
}
function dataSection(){
  var root={_k:[],appendChild:function(x){this._k.push(x)}};
  // optional lock (only in the Android app, where the phone's fingerprint or PIN is available)
  if(NB&&NB.lockState){
    var ls='unavailable';try{ls=NB.lockState()}catch(e){}
    root.appendChild(h('section',{class:'card lgroup',style:'padding:0'},
      ls==='unavailable'
        ?lrow(L('قفل التطبيق','App lock'),L('يحتاج إلى قفل شاشة في الجوال','Needs a screen lock'),function(){
            toast(L('فعّل البصمة أو رمز القفل من إعدادات الجوال، ثم شغّل قفل التطبيق من هنا.','Set a fingerprint or PIN for your phone in its settings, then turn on the app lock here.'));
            if(NB.openSecuritySettings) NB.openSecuritySettings();
          },{ic:'lock',c:'#475569'})
        :h('label',{class:'switch lrow',for:'set-lock'},
          h('span',{class:'lrl'},tile('lock','#475569'),h('span',null,h('span',{class:'pl',text:L('قفل التطبيق','App lock')}),
            h('span',{class:'ps',text:L('يطلب بصمتك أو رمز الجوال عند فتح التطبيق، إذا خرجت منه أكثر من دقيقة.','Asks for your fingerprint or PIN when you open the app after more than a minute away.')}))),
          h('input',{type:'checkbox',id:'set-lock',checked:ls==='on',onchange:function(e){
            var on=e.target.checked;e.target.checked=!on;window._lockWant=on;
            try{NB.setLock(on)}catch(x){}
          }}))));
  }
  // data
  root.appendChild(h('section',{class:'card lgroup',style:'padding:0',id:'set-data'},
    lrow(L('النسخ الاحتياطي','Backup'),'',function(){openBackup()},{ic:'cloud',c:'#0369a1'}),
    NB&&NB.autoBackupInfo?lrow(L('النسخ التلقائي','Automatic backup'),abSummary(),openAutoBackup,{ic:'history',c:'#0b6b63'}):null,
    lrow(L('حذف كل البيانات','Delete all data'),'',openWipe,{danger:true,ic:'trash',c:'#b42318'})));
  return root._k;
}
/* a sheet that redraws itself when what it shows changes */
var sheetRedraw=null;
function openSetSheet(title,build){
  var b0=build;build=function(){var x=b0();return Array.isArray(x)?h('div',{class:'stack',style:'gap:12px'},x):x};
  var lf=lastFocus,first=true;
  function draw(){
    var sc=panel.scrollTop,fid=document.activeElement&&panel.contains(document.activeElement)?document.activeElement.id:'';
    openSheet(h('h2',{text:title}),build(),h('button',{type:'button',class:'btn primary block',onclick:closeSheet},L('تم','Done')));
    if(!first){panel.scrollTop=sc;lastFocus=lf;var fe=fid&&document.getElementById(fid);if(fe&&fe.focus) fe.focus()}
    first=false;sheetRedraw=draw;
  }
  draw();
}
function renderSettings(root){
  root.appendChild(h('section',{class:'card stack',id:'set-gen'},
    h('div',{class:'srow'},h('span',{class:'lrl'},tile('globe','#0369a1'),h('span',{class:'pl',text:L('اللغة','Language')})),segc(segOf([['ar','العربية'],['en','English']],LANG,function(v){S.settings.lang=v;setLang(v);commit()}))),
    h('div',{class:'srow'},h('span',{class:'lrl'},tile('moon','#4f46e5'),h('span',{class:'pl',text:L('المظهر','Appearance')})),segc(segOf([['auto',L('تلقائي','Auto')],['light',L('فاتح','Light')],['dark',L('داكن','Dark')]],S.settings.theme||'auto',function(v){S.settings.theme=v;applyTheme();commit()}))),
    h('div',{class:'srow'},h('span',{class:'lrl'},tile('textsize','#57534e'),h('span',{class:'pl',text:L('حجم الخط','Text size')})),segc(segOf([['1',L('عادي','Normal')],['1.15',L('كبير','Large')],['1.3',L('أكبر','Larger')]],S.settings.fs||'1',function(v){S.settings.fs=v;applyTextSize();commit()}))),
    h('label',{class:'switch big lrow',for:'s-simple'},h('span',{class:'lrl'},tile('eye','#c2410c'),h('span',null,h('span',{class:'pl',text:L('الوضع المبسّط','Simple mode')}),h('span',{class:'ps',text:L('أدوية اليوم فقط بأزرار كبيرة، مناسب لكبار السن','Only today’s medicines with big buttons, good for older users')}))),
      h('input',{type:'checkbox',id:'s-simple',checked:!!S.settings.simple,onchange:function(e){S.settings.simple=e.target.checked;simpleSettings=false;commit();window.scrollTo(0,0)}}))));
  root.appendChild(famSection());

  // period and ovulation: shown or hidden for each person

  root.appendChild(remSection());

  root.appendChild(rmdSection());

  var dsec=dataSection();for(var di=0;di<dsec.length;di++) root.appendChild(dsec[di]);
  var ver='';if(NB&&NB.appVersion){try{ver=String(NB.appVersion()||'').replace(/\s*\(\d+\)\s*$/,'')}catch(e){}}
  var ne=errList().length;if(NB&&NB.nativeErrors){try{ne+=JSON.parse(NB.nativeErrors()).length}catch(e){}}
  root.appendChild(h('section',{class:'card lgroup',style:'padding:0'},h('button',{type:'button',class:'lrow',onclick:openErrLog},h('span',{class:'lrl'},tile('report','#64748b'),h('span',null,h('span',{class:'pl',text:L('سجل الأخطاء','Error log')}),h('span',{class:'ps',text:ne?countWord(ne,L('خطأ واحد','1 error'),L('خطآن','2 errors'),L('أخطاء','errors'),L('خطأً','errors')):L('لا توجد أخطاء','No errors')}))),svg('chev','chev'))));
  root.appendChild(aboutSection());
  root.appendChild(h('p',{class:'note',text:L('التطبيق يساعدك على التذكير والتسجيل، ولا يغني عن تعليمات الطبيب أو الصيدلي.','This app helps you remember and log doses. It doesn’t replace your doctor’s or pharmacist’s instructions.')}));
}
function backupName(){return 'adwiyati-backup-'+today()+'.json'}
async function buildBackup(withFiles){
  var o={app:'adwiyati',format:1,exported:new Date().toISOString(),state:S};
  if(withFiles){
    o.files={};
    var refs=allFileRefs();
    for(var j=0;j<refs.length;j++){
      try{var b=await getFile(refs[j].id);if(b) o.files[refs[j].id]={name:refs[j].name,type:refs[j].type,data:(await blobToDataUrl(b)).split(',')[1]}}catch(e){}
    }
  }
  return JSON.stringify(o);
}
var dlFn=null;
function fileCount(){return allFileRefs().length}
function openBackup(withFiles){
  var nf=fileCount();if(withFiles===undefined) withFiles=nf>0;
  var err=h('div',{class:'err',role:'alert'}),pending=null;
  function readFile(f){
    var r=new FileReader();
    r.onload=function(){
      var obj=null,st=null;try{obj=JSON.parse(String(r.result));st=migrate(obj&&obj.state?obj.state:obj)}catch(e){}
      if(!st){err.textContent=L('هذا الملف ليس نسخة احتياطية من التطبيق.','This file isn’t a backup from this app.');return}
      pending={state:st,files:obj&&obj.files||null};
      openBackupConfirm(pending);
    };
    r.onerror=function(){err.textContent=L('تعذّر فتح الملف.','Couldn’t open the file.')};
    r.readAsText(f);
  }
  openSheet(h('h2',{text:L('النسخ الاحتياطي','Backup')}),
    h('p',{class:'small muted',text:L('احفظ ملف النسخة في مكان آمن (مثل واتساب أو Google Drive)، واستعده بعد تغيير الجوال.','Keep the backup file somewhere safe (such as WhatsApp or Google Drive), and restore it after changing phones.')}),
    nf?h('label',{class:'switch lrow',for:'bk-files',style:'padding-inline:0'},h('span',null,h('span',{class:'pl',text:L('مع الصور والملفات المرفقة','Include attached photos and files')}),h('span',{class:'ps',text:countWord(nf,L('ملف واحد','1 file'),L('ملفان','2 files'),L('ملفات','files'),L('ملفًا','files'))+L('، ويزيد حجم النسخة','; makes the backup larger')})),
      h('input',{type:'checkbox',id:'bk-files',checked:withFiles,onchange:function(e){withFiles=e.target.checked}})):null,
    h('button',{type:'button',class:'btn primary block',onclick:function(e){
      var btn=e.currentTarget;btn.disabled=true;
      buildBackup(withFiles).then(function(text){
        btn.disabled=false;
        if(NB&&NB.shareFile){try{NB.shareFile(backupName(),'application/json',text);return}catch(x){}}
        if(dlFn){dlFn.save({filename:backupName(),data:new Blob([text],{type:'application/json'})}).then(function(){toast(L('حفظت ملف النسخة','Backup file saved'))},function(){toast(L('لم يُحفظ الملف.','The file wasn’t saved.'))});return}
        copyText(text);
      },function(){btn.disabled=false;err.textContent=L('تعذّر تجهيز النسخة.','Couldn’t prepare the backup.')});
    }},NB?L('حفظ ومشاركة ملف النسخة','Save and share the backup file'):L('تنزيل ملف النسخة','Download the backup file')),
    h('button',{type:'button',class:'btn block',onclick:function(){
      var inp=h('input',{type:'file',accept:'.json,application/json,text/plain,application/octet-stream',style:'display:none'});
      inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];inp.remove();if(f) readFile(f)});
      document.body.appendChild(inp);inp.click();
    }},L('استعادة من ملف','Restore from a file')),
    err);
}
function openBackupConfirm(p){
  var nf=p.files?Object.keys(p.files).length:0;
  openSheet(h('h2',{text:L('استعادة النسخة','Restore backup')}),
    h('p',{text:L('فيها ','It has ')+countWord(p.state.meds.length,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines'))+(nf?L(' و',' and ')+countWord(nf,L('ملف مرفق واحد','1 attached file'),L('ملفان مرفقان','2 attached files'),L('ملفات مرفقة','attached files'),L('ملفًا مرفقًا','attached files')):'')+L('. ستحل محل بياناتك الحالية على هذا الجهاز.','. It will replace your current data on this device.')}),
    h('div',{class:'row'},h('button',{type:'button',class:'btn',onclick:function(){openBackup()}},L('رجوع','Back')),
      h('button',{type:'button',class:'btn danger',style:'flex:1',onclick:function(e){
        e.currentTarget.disabled=true;
        var btn=e.currentTarget,failed=0;
        var jobs=nf?Object.keys(p.files).map(function(id){var f=p.files[id];
          try{var bin=atob(f.data),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
            return putFile(id,new Blob([u],{type:f.type||'application/octet-stream'})).then(function(){},function(){failed++})}catch(x){failed++;return Promise.resolve()}
        }):[];
        Promise.all(jobs).then(function(){
          var old=S;S=p.state;
          if(!saveLocal()){S=old;btn.disabled=false;noticeSheet(L('لم تكتمل الاستعادة','Restore didn’t finish'),L('تعذّر حفظ البيانات على الجهاز، فبقيت بياناتك السابقة كما هي. قد تكون مساحة التخزين ممتلئة.','The data couldn’t be saved on this device, so your previous data is unchanged. Storage may be full.'));return}
          applyPrefs();closeSheet();commit();
          if(failed) noticeSheet(L('استعدت النسخة، لكن بعض المرفقات لم تُحفظ','Restored, but some attachments weren’t saved'),L('تعذّر حفظ ','Couldn’t save ')+countWord(failed,L('ملف واحد','1 file'),L('ملفين','2 files'),L('ملفات','files'),L('ملفًا','files'))+L(' من الصور أو التقارير. البيانات الأخرى استُعيدت كاملة. قد يكون جزء من ملف النسخة تالفًا، أو مساحة الجهاز ممتلئة.',' of photos or reports. Everything else was restored. Part of the backup file may be damaged, or the device may be full.'));
          else toast(L('استعدت النسخة كاملة','Backup fully restored'));
        });
      }},L('استبدال بياناتي','Replace my data'))));
}
if(!NB){(async function(){try{if(window.claude&&window.claude.use) dlFn=await window.claude.use('downloads')}catch(e){}})()}
function openWipe(){
  openSheet(h('h2',{text:L('حذف كل البيانات','Delete all data')}),
    h('p',{text:L('يحذف كل الأدوية والسجل والمواعيد والتحاليل من هذا الجهاز، ولا يمكن التراجع.','This deletes every medicine, log, visit and test from this device. It can’t be undone.')}),
    h('div',{class:'row'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn danger',style:'flex:1',onclick:function(){
        var btn=this;btn.disabled=true;
        clearFiles().then(function(){return true},function(){return false}).then(function(ok){
          try{if(NB&&NB.wipeNative) NB.wipeNative()}catch(e){}
          try{localStorage.removeItem(ERRK)}catch(e){}
          S=migrate({settings:S.settings,log:{},meds:[]});closeSheet();commit();
          if(ok) toast(L('حذفت كل البيانات والمرفقات','All data and attachments deleted'));
          else noticeSheet(L('حُذفت البيانات، لكن بعض المرفقات بقيت','Data deleted, but some attachments remain'),L('تعذّر حذف ملفات الصور والتقارير المحفوظة. أعد المحاولة، أو احذف بيانات التطبيق من إعدادات الجوال.','The saved photo and report files couldn’t be deleted. Try again, or clear the app’s data in your phone settings.'));
        });
      }},L('حذف نهائي','Delete permanently'))));
}

