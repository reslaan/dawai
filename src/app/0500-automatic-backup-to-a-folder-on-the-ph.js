/* ---------- automatic backup to a folder on the phone (Android app) ---------- */
function abInfo(){if(!NB||!NB.autoBackupInfo) return null;try{return JSON.parse(NB.autoBackupInfo())}catch(e){return null}}
var abBusy=false;
function maybeAutoBackup(force){
  var ab=S.settings.autoBk,info=abInfo();
  if(!info||!ab||!ab.on||!info.folder||abBusy) return Promise.resolve(null);
  var gap=ab.every==='day'?20*3600000:6.5*864e5;
  if(!force&&info.last&&Date.now()-info.last<gap) return Promise.resolve(null);
  abBusy=true;
  var n=ab.every==='day'?(Math.floor(Date.now()/864e5)%7)+1:(Math.floor(Date.now()/(7*864e5))%4)+1;
  return buildBackup(!!ab.files).then(function(text){
    abBusy=false;
    var r='error';try{r=NB.writeAutoBackup('adwiyati-auto-'+n+'.json',text)}catch(e){}
    return r;
  },function(){abBusy=false;return 'error'});
}
window.onNativeFolder=function(){render();if(!sheet.hidden) openAutoBackup();maybeAutoBackup(true).then(function(r){if(r==='ok'){toast(L('حفظت أول نسخة في المجلد','First backup saved to the folder'));if(!sheet.hidden) openAutoBackup()}})};
function abSummary(){
  var ab=S.settings.autoBk,info=abInfo();
  if(!ab||!ab.on||!info||!info.folder) return L('متوقف','Off');
  return (ab.every==='day'?L('يوميًا','Daily'):L('أسبوعيًا','Weekly'))+' · '+info.folder;
}
function openAutoBackup(){
  var ab=S.settings.autoBk=S.settings.autoBk||{on:false,every:'week',files:false},info=abInfo()||{};
  var last=info.last?fmtDate(dk(new Date(info.last)),{day:'numeric',month:'short'})+' '+fmtClock(new Date(info.last)):L('لم تُحفظ بعد','Not yet');
  openSheet(h('h2',{text:L('النسخ التلقائي','Automatic backup')}),
    h('p',{class:'small muted',text:L('يحفظ التطبيق نسخة تلقائيًا في مجلد تختاره على جوالك. يستخدم 4 ملفات بالتناوب (7 للنسخ اليومي) ويكتب فوق الأقدم، فلا تتراكم الملفات.','The app saves a copy by itself to a folder you choose on your phone. It rotates through 4 files (7 for daily) and overwrites the oldest, so files don’t pile up.')}),
    h('label',{class:'switch lrow',for:'ab-on',style:'padding-inline:0'},h('span',{class:'pl',text:L('تشغيل النسخ التلقائي','Turn on automatic backup')}),
      h('input',{type:'checkbox',id:'ab-on',checked:ab.on,onchange:function(e){ab.on=e.target.checked;commit(true);openAutoBackup();if(ab.on){var inf=abInfo();if(inf&&!inf.folder){try{NB.pickBackupFolder()}catch(x){}} else maybeAutoBackup(true)}}})),
    ab.on?h('div',{class:'stack'},
      h('div',{class:'lgroup'},
        lrow(L('المجلد','Folder'),info.folder||L('اختر مجلدًا','Choose a folder'),function(){try{NB.pickBackupFolder()}catch(e){}}),
        h('div',{class:'srow lrow'},h('span',{class:'pl',text:L('كل','Every')}),segOf([['day',L('يوم','Day')],['week',L('أسبوع','Week')]],ab.every,function(v){ab.every=v;commit(true);openAutoBackup()})),
        h('label',{class:'switch lrow',for:'ab-files'},h('span',{class:'pl',text:L('مع الصور والملفات المرفقة','Include attached photos and files')}),h('input',{type:'checkbox',id:'ab-files',checked:!!ab.files,onchange:function(e){ab.files=e.target.checked;commit(true)}}))),
      h('div',{class:'small muted',text:L('آخر نسخة: ','Last backup: ')+last}),
      info.folder?h('button',{type:'button',class:'btn',onclick:function(){
        maybeAutoBackup(true).then(function(r){toast(r==='ok'?L('حفظت النسخة في المجلد','Backup saved to the folder'):L('تعذّر الحفظ في المجلد. اختر المجلد مرة أخرى.','Couldn’t save to the folder. Choose it again.'));openAutoBackup()});
      }},L('احفظ نسخة الآن','Back up now')):null,
      h('p',{class:'note',text:L('Google Drive لا يسمح للتطبيقات بالحفظ التلقائي فيه. لنسخة على Drive استخدم «مشاركة ملف النسخة» من النسخ الاحتياطي.','Google Drive doesn’t let apps save to it automatically. For a copy on Drive, use “share the backup file” under Backup.')})):null,
    h('button',{type:'button',class:'btn ghost',onclick:function(){closeSheet();render()}},L('إغلاق','Close')));
}

