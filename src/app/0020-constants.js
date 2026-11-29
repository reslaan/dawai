/* ---------- constants ---------- */
var LS='med-tracker-v1';
var NB=(window.AndroidBridge&&typeof window.AndroidBridge.setSchedule==='function')?window.AndroidBridge:null;
var COLORS=['#0b6b63','#c2410c','#6d28d9','#0369a1','#a21caf','#4d7c0f','#b91c1c','#a16207'];
/*I18N-START*/
var LANG='ar',LOC='ar-SA-u-nu-latn',WD,WDS,FOOD,TABS;
var FORMS={
  pill:{ar:'حبوب',en:'Tablets',ua:['حبة واحدة','حبتان','حبات','حبة'],ue:['tablet','tablets']},
  capsule:{ar:'كبسولات',en:'Capsules',ua:['كبسولة واحدة','كبسولتان','كبسولات','كبسولة'],ue:['capsule','capsules']},
  effervescent:{ar:'فوّار',en:'Effervescent',ua:['قرص فوّار واحد','قرصان','أقراص','قرص'],ue:['tablet','tablets']},
  chewable:{ar:'أقراص للمضغ',en:'Chewable',ua:['حبة واحدة','حبتان','حبات','حبة'],ue:['tablet','tablets']},
  lozenge:{ar:'أقراص للمص',en:'Lozenges',ua:['قرص واحد','قرصان','أقراص','قرص'],ue:['lozenge','lozenges']},
  syrup:{ar:'شراب',en:'Syrup',ml:true},
  drops:{ar:'قطرة',en:'Drops',ua:['قطرة واحدة','قطرتان','قطرات','قطرة'],ue:['drop','drops']},
  inhaler:{ar:'بخاخ للصدر',en:'Inhaler',ua:['بخة واحدة','بختان','بخات','بخة'],ue:['puff','puffs']},
  spray:{ar:'بخاخ للأنف',en:'Nasal spray',ua:['بخة واحدة','بختان','بخات','بخة'],ue:['spray','sprays']},
  injection:{ar:'حقن',en:'Injection',ua:['حقنة واحدة','حقنتان','حقن','حقنة'],ue:['injection','injections']},
  cream:{ar:'مرهم',en:'Cream',ua:['دهنة واحدة','دهنتان','دهنات','دهنة'],ue:['application','applications']},
  sachet:{ar:'أكياس',en:'Sachets',ua:['كيس واحد','كيسان','أكياس','كيس'],ue:['sachet','sachets']},
  patch:{ar:'لصقة',en:'Patch',ua:['لصقة واحدة','لصقتان','لصقات','لصقة'],ue:['patch','patches']},
  suppository:{ar:'تحاميل',en:'Suppository',ua:['تحميلة واحدة','تحميلتان','تحاميل','تحميلة'],ue:['suppository','suppositories']},
  other:{ar:'أخرى',en:'Other',ua:['جرعة واحدة','جرعتان','جرعات','جرعة'],ue:['dose','doses']}
};
function L(a,e){return LANG==='en'?e:a}
function setLang(l){
  LANG=l==='en'?'en':'ar';
  var en=LANG==='en';
  LOC=en?'en-US':'ar-SA-u-nu-latn';
  WD=en?['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  WDS=en?['Sun','Mon','Tue','Wed','Thu','Fri','Sat']:['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
  FOOD=en?{any:'Any time',before:'Before food',with:'With food',after:'After food'}:{any:'أي وقت',before:'قبل الأكل',with:'مع الأكل',after:'بعد الأكل'};
  TABS=en?[['today','Home'],['meds','My meds'],['health','Medical file'],['services','Services']]:[['today','الرئيسية'],['meds','أدويتي'],['health','ملفي الطبي'],['services','الخدمات']];
  Object.keys(FORMS).forEach(function(k){FORMS[k].label=en?FORMS[k].en:FORMS[k].ar});
  document.documentElement.lang=LANG;
  document.documentElement.dir=en?'ltr':'rtl';
  var nav=document.querySelector('nav');if(nav) nav.setAttribute('aria-label',en?'Navigation':'التنقل');
}
function unitWord(form){var f=FORMS[form]||FORMS.pill;return f.ml?(LANG==='en'?'ml':'مل'):(LANG==='en'?f.ue[1]:f.ua[3])}
function qty(form,n){
  var f=FORMS[form]||FORMS.pill;
  if(f.ml) return fmtNum(n)+(LANG==='en'?' ml':' مل');
  if(LANG==='en') return fmtNum(n)+' '+(n===1?f.ue[0]:f.ue[1]);
  var u=f.ua;
  if(n===1) return u[0];
  if(n===2) return u[1];
  if(n===0.5) return 'نصف '+u[3];
  if(n%1===0&&n>=3&&n<=10) return n+' '+u[2];
  return fmtNum(n)+' '+u[3];
}
function everyText(n){if(n>=14&&n%7===0) return L('كل ','Every ')+weeksGen(n/7);return LANG==='en'?'Every '+n+' days':(n===2?'كل يومين':(n<=10?'كل '+n+' أيام':'كل '+n+' يومًا'))}
function daysAcc(n){return LANG==='en'?daysText(n):(n===1?'يومًا واحدًا':(n===2?'يومين':daysText(n)))}
function daysGen(n){return LANG==='en'?daysText(n):(n===2?'يومين':daysText(n))}
function daysText(n){return LANG==='en'?(n===1?'1 day':n+' days'):(n===1?'يوم واحد':(n===2?'يومان':(n<=10?n+' أيام':n+' يومًا')))}
function dosesWord(n){return LANG==='en'?(n===1?'1 dose':n+' doses'):(n===1?'جرعة واحدة':(n===2?'جرعتان':(n<=10?n+' جرعات':n+' جرعة')))}
/* files named only by a number or "image" get the test's name and date instead */
function plainFileName(a,title,date){
  var nm=String(a.name||''),m=/\.([a-z0-9]{2,5})$/i.exec(nm),ext=m?m[1].toLowerCase():(/pdf/.test(a.type||'')?'pdf':'jpg');
  if(ext==='img') ext=/pdf/.test(a.type||'')?'pdf':'jpg';
  var base=nm.replace(/\.[a-z0-9]{2,5}$/i,'');
  if(base&&!/^(?:f?\d{6,}(?:_\d+)?|img[_-]?\d*[_-]?\d*|image|photo|picture|scan|document|doc|file|download|report|untitled|blob)$/i.test(base)) return nm;
  return (title||'').trim().replace(/[\\\/:*?"<>|]/g,' ').slice(0,60)+' '+date+'.'+ext;
}
/* how a medicine reminds you: '' a notification (and the ring from settings if a dose isn't logged), 'call' rings like a phone call, 'off' no reminder */
function alertName(a){return a==='call'?L('اتصال','Call'):(a==='off'?L('بدون تنبيه','No reminder'):L('تنبيه','Notification'))}
function alertHint(a){
  if(a==='off') return L('لن يصلك تذكير بهذا الدواء. يمكنك تسجيل جرعاته بنفسك من «اليوم».','No reminders for this medicine. You can still log its doses from Today.');
  if(a==='call') return L('يرنّ مثل المكالمة في وقت الجرعة، ويمكنك تسجيلها أو تأجيلها من شاشة الرنين.','Rings like a phone call at dose time; log or snooze it from the ringing screen.');
  return S.settings.ring?L('إشعار في وقت الجرعة، ثم يرنّ مثل المكالمة بعد '+minsText(S.settings.ring)+' إذا لم تسجّلها.','A notification at dose time, then a ring after '+minsText(S.settings.ring)+' if you haven’t logged it.'):L('إشعار في وقت الجرعة.','A notification at dose time.');
}
function pickAlert(cur,fn){
  openPicker({title:L('كيف يذكّرك؟','How should it remind you?'),cur:cur||'_',
    options:[['_',''],['call','call'],['off','off']].map(function(o){return {v:o[0],label:alertName(o[1]),sub:alertHint(o[1])}}),
    onPick:function(v){fn(v==='_'?'':v)}});
}
function timesDone(n){return LANG==='en'?(n===1?'once':(n===2?'twice':n+' times')):(n===1?'مرة':(n===2?'مرتين':(n<=10?n+' مرات':n+' مرة')))}
function timesText(n){return LANG==='en'?(n===1?'once':(n===2?'twice':n+' times')):(n===1?'مرة واحدة':(n===2?'مرتان':(n<=10?n+' مرات':n+' مرة')))}
function lateText(n){return LANG==='en'?(n===1?'1 late dose not logged':n+' late doses not logged'):(n===1?'جرعة واحدة متأخرة لم تُسجَّل':(n===2?'جرعتان متأخرتان لم تُسجَّلا':n+' جرعات متأخرة لم تُسجَّل'))}
/*I18N-END*/
setLang('ar');
var hostTheme=document.documentElement.getAttribute('data-theme');
function applyTheme(){
  var t=(S&&S.settings.theme)||'auto',r=document.documentElement;
  if(t==='auto'){if(hostTheme) r.setAttribute('data-theme',hostTheme); else r.removeAttribute('data-theme')}
  else r.setAttribute('data-theme',t);
  if(NB&&NB.setTheme){try{NB.setTheme(t)}catch(e){}}
}
function isDark(){var a=document.documentElement.getAttribute('data-theme');return a?a==='dark':!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)}
function NPRIV(){return {full:[L('كل التفاصيل','All details'),L('اسم الدواء والجرعة وصورته، ولمن هو','Medicine name, dose, photo and who it is for')],
  hide:[L('بدون اسم الدواء','Without the medicine name'),L('«حان موعد أحد أدويتك» فقط، في الإشعار وشاشة الرنين','Only “Time for one of your medicines”, in the alert and on the ringing screen')],
  secret:[L('مخفية على شاشة القفل','Hidden on the lock screen'),L('لا يظهر الإشعار على شاشة القفل، والتفاصيل كاملة بعد فتحه','Nothing on the lock screen; full details once unlocked')]}}
function applyPrefs(){setLang(S.settings.lang||'ar');applyTheme();applyTextSize()}
var IC={
  flag:'<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
  cup:'<path d="M5 8h11v6a5 5 0 0 1-10 0zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
  plate:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 12h8"/>',
  egg:'<path d="M12 3c3.5 0 6 6 6 10a6 6 0 0 1-12 0c0-4 2.5-10 6-10z"/>',
  stretch:'<circle cx="12" cy="4.5" r="1.6"/><path d="M6 20l3-6 3 2 3-2 3 6M9 14l-2-5 5-1.5 5 1.5-2 5"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  walk:'<circle cx="13" cy="4.5" r="1.6"/><path d="M10 21l2-6 3 3v3M9 12l2-4 3 1 2 3M8 9.5l3-1.5"/>',
  nut:'<path d="M12 4c4 0 7 3 7 7 0 5-4 9-7 9s-7-4-7-9c0-4 3-7 7-7zM9 11c1-1 2-1 3 0s2 1 3 0"/>',
  dumb:'<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 10a5 5 0 0 1 7 0M12 10l1.3-2.2"/>',
  ruler:'<path d="M3.5 16.5L16.5 3.5l4 4-13 13zM8 12l2 2M11 9l2 2M14 6l1.5 1.5"/>',
  shield:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  playf:'<path d="M8.5 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z" style="fill:currentColor;stroke:none"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  music:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  home:'<path d="M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  file:'<path d="M8.5 3.5h7v3h-7z"/><path d="M15.5 5H18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2.5"/><path d="M12 17s-3-1.8-3-4a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.2-3 4-3 4z"/>',
  grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9"/>',
  pulse:'<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  bellchk:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0"/><path d="M9.5 11.5l2 2 3-3.5"/>',
  download:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
  pill:'<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.2 9.2l5.6 5.6"/>',
  patchi:'<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.5"/>',
  ring:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/>',
  iud:'<path d="M4.5 6.5c2.2 1.6 4.8 2.2 7.5 2.2s5.3-.6 7.5-2.2M12 8.7v9.8"/><path d="M12 18.5c-1.4 0-2.3 1-2.3 2.3"/>',
  syrup:'<path d="M9 2.5h6M10 2.5v3l-3 3.5v11a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5V9l-3-3.5v-3"/><path d="M7 13h10"/>',
  injection:'<path d="M18 2.5l3.5 3.5M16.5 4l3.5 3.5M18.2 5.8L8.5 15.5l-2-2 9.7-9.7M6.5 13.5l4 4M7.5 16.5L3 21M11 10l1.5 1.5M13.5 7.5L15 9"/>',
  drops:'<path d="M12 3c3.2 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.8-6.8 6-11z"/>',
  inhaler:'<path d="M9 2.5h5v6H9zM6.5 8.5h9.5l1.5 12.5H8.5z"/><path d="M17.5 14h3"/>',
  cream:'<path d="M7 2.5h10l-1.5 13h-7zM10 15.5h4V19a2 2 0 0 1-4 0z"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  compare:'<rect x="3" y="4" width="7.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="16" rx="1.5"/>',
  crop:'<path d="M6 2.5V18h15.5M2.5 6H18v15.5"/>',
  scanbox:'<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><rect x="8" y="8.5" width="8" height="7" rx="1"/>',
  rotate:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>',
  medstar:'<path d="M12 4v16M5.1 8l13.8 8M5.1 16l13.8-8"/>',
  card:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
  phone:'<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5s1.1-6.1 3.5-8.5z"/>',
  textsize:'<path d="M4 18l4.5-12L13 18M5.7 14h5.6M14 18l3-8 3 8M15 15.5h4"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  belloff:'<path d="M6 16.5V11c0-1.2.4-2.4 1-3.4M9.5 5.5A6 6 0 0 1 18 11v4"/><path d="M4.5 18h12.5"/><path d="M10 20.5a2 2 0 0 0 4 0"/><path d="M3.5 3.5l17 17"/>',
  bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0"/>',
  cloud:'<path d="M7 18.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 9a4.8 4.8 0 0 1-.5 9.5z"/><path d="M12 11v5M9.8 13.2L12 11l2.2 2.2"/>',
  trash:'<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  alert:'<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  drop:'<path d="M12 3.5s6 6.4 6 10.6a6 6 0 0 1-12 0C6 9.9 12 3.5 12 3.5z"/>',
  more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  thermo:'<path d="M10 13.5V5a2 2 0 0 1 4 0v8.5a4 4 0 1 1-4 0z"/><path d="M12 9v6"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  lock:'<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  box:'<path d="M4 8l8-4 8 4v8.5l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8.5"/>',
  refill:'<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1M19.5 12a7.5 7.5 0 0 1-13 5.1"/><path d="M17.8 3.5v3.8H14M6.2 20.5v-3.8H10"/>',
  play:'<path d="M8 5.5v13l10-6.5z"/>',
  pause:'<path d="M8.5 5.5v13M15.5 5.5v13"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  test:'<path d="M9.5 3h5v6.5l3.2 8.6A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-1.9-2.9L9.5 9.5z"/><path d="M9.5 9.5h5"/>',
  spark:'<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.8 2.8M15.2 15.2L18 18M6 18l2.8-2.8M15.2 8.8L18 6"/>',
  minus:'<path d="M6 12h12"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  calplus:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>',
  repeat:'<path d="M4.5 11a7.5 7.5 0 0 1 12.8-5.3L19.5 8M19.5 4v4h-4M19.5 13a7.5 7.5 0 0 1-12.8 5.3L4.5 16M4.5 20v-4h4"/>',
  x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  share:'<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.7 10.8l6.6-4M8.7 13.2l6.6 4"/>',
  note:'<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8.5 9h7M8.5 12.5h5"/>',
  clock2:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pencil:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  viewcards:'<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/>',
  viewlist:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>',
  hosp:'<path d="M4 21V7.5L12 3l8 4.5V21"/><path d="M2.5 21h19"/><path d="M12 8.5v5M9.5 11h5"/><path d="M9.5 21v-3.5h5V21"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><circle cx="16.8" cy="9" r="2.5"/><path d="M16.2 14.3c2.6-.3 4.4 1.5 4.9 4.2"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.3" fill="currentColor" stroke="none"/>',
  today:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>',
  meds:'<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.2 9.2l5.6 5.6"/>',
  history:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  plan:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  chev:'<path d="M9 5l7 7-7 7"/>',
  tube:'<path d="M8.5 3h7M10 3v14.5a2 2 0 0 0 4 0V3"/><path d="M10 11h4"/>',
  xray:'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 6.5v11M9 8.5h6M8.5 11.5h7M9 14.5h6"/>',
  steth:'<path d="M5.5 3v5.5a4 4 0 0 0 8 0V3"/><path d="M9.5 12.5V15a4.5 4.5 0 0 0 9 0v-2"/><circle cx="18.5" cy="11" r="2"/>',
  health:'<path d="M12 20.5s-8-4.6-8-10.4A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8 2.7c0 5.8-8 10.4-8 10.4z"/><path d="M7.5 12.5h2.5l1.2-2.5 2 4.5 1.3-2h2"/>',
  report:'<path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 12h6M9 15.5h6M9 9h2"/>',
  camera:'<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.8l1.6-2.5h6.2L16.7 7h2.8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><circle cx="12" cy="13.5" r="3.8"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  sun:'<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>',
  sunset:'<path d="M3 18.5h18M7 18.5a5 5 0 0 1 10 0M12 6.5v3M5.6 10.6l1.6 1.6M18.4 10.6l-1.6 1.6"/>',
  moon:'<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  night:'<path d="M18 14.5A6.5 6.5 0 0 1 9.5 6a6.5 6.5 0 1 0 8.5 8.5z"/><path d="M17 3.5v3M15.5 5h3M20.5 9v2M19.5 10h2"/>',
  skip:'<path d="M5 6l8 6-8 6zM17 6v12"/>'
};

/* Form illustrations: each medicine shows a small picture of its form, tinted with its colour. */
var ART={
  pill:'<path d="M9 21.5v5.5c0 5.2 6.7 9.5 15 9.5s15-4.3 15-9.5v-5.5" fill="C" opacity=".6"/><ellipse cx="24" cy="21.5" rx="15" ry="9.5" fill="C"/><path d="M17.5 15.5l13 12" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="17" cy="19" rx="4.5" ry="2" fill="#fff" opacity=".25" transform="rotate(-25 17 19)"/>',
  capsule:'<g transform="rotate(-40 24 24)"><path d="M24 16.5h-9.5a7.5 7.5 0 0 0 0 15H24z" fill="C"/><path d="M24 16.5h9.5a7.5 7.5 0 0 1 0 15H24z" fill="#fff" stroke="C" stroke-width="1.8"/><rect x="10.5" y="19" width="9" height="2.6" rx="1.3" fill="#fff" opacity=".4"/></g>',
  syrup:'<rect x="18.5" y="4" width="11" height="6.5" rx="2" fill="C"/><path d="M20 10.5h8v3.6l4.8 3.4c1.4 1 2.2 2.5 2.2 4.2V39a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V21.7c0-1.7.8-3.2 2.2-4.2l4.8-3.4z" fill="#fff" stroke="C" stroke-width="1.8"/><path d="M14 27h20v12a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3z" fill="C"/><rect x="17.5" y="30" width="13" height="7" rx="1.5" fill="#fff" opacity=".85"/>',
  drops:'<path d="M17 3.5h4a2 2 0 0 1 2 2V12h-8V5.5a2 2 0 0 1 2-2z" fill="C"/><rect x="13" y="12" width="12" height="5" rx="1.5" fill="C" opacity=".6"/><rect x="9" y="17" width="20" height="26" rx="5" fill="#fff" stroke="C" stroke-width="1.8"/><path d="M10 29h18v9a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="C" opacity=".85"/><path d="M38 17c2.4 3.2 4.2 5.5 4.2 7.8a4.2 4.2 0 0 1-8.4 0c0-2.3 1.8-4.6 4.2-7.8z" fill="C"/>',
  inhaler:'<rect x="21" y="3.5" width="10" height="17" rx="3" fill="#fff" stroke="C" stroke-width="1.8"/><path d="M18 15h16v21a4 4 0 0 1-4 4H11a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h7z" fill="C"/><rect x="9" y="33.5" width="8" height="3" rx="1.5" fill="#fff" opacity=".45"/>',
  spray:'<path d="M21.5 3h5l1.6 10h-8.2z" fill="C"/><rect x="16" y="13" width="16" height="5" rx="2" fill="C" opacity=".6"/><rect x="14" y="18" width="20" height="25.5" rx="5" fill="#fff" stroke="C" stroke-width="1.8"/><path d="M15 30h18v8.5a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z" fill="C" opacity=".85"/><circle cx="33" cy="5.5" r="1.7" fill="C" opacity=".55"/><circle cx="37.5" cy="9.5" r="1.4" fill="C" opacity=".45"/><circle cx="32.5" cy="11" r="1.2" fill="C" opacity=".35"/>',
  injection:'<g transform="rotate(-45 24 24)"><rect x="20.5" y="1.5" width="7" height="3" rx="1" fill="C"/><rect x="23" y="4.5" width="2" height="7" fill="C"/><rect x="16" y="11" width="16" height="2.6" rx="1.3" fill="C"/><rect x="18" y="13.6" width="12" height="22" rx="2" fill="#fff" stroke="C" stroke-width="1.8"/><rect x="19.6" y="23" width="8.8" height="11.6" rx="1" fill="C" opacity=".85"/><rect x="22" y="35.6" width="4" height="3" fill="C"/><path d="M24 38.6V46.5" stroke="C" stroke-width="1.6" stroke-linecap="round"/></g>',
  cream:'<g transform="rotate(-40 24 24)"><rect x="12.5" y="3.5" width="23" height="4" rx="1" fill="C" opacity=".6"/><path d="M14 7.5h20l-2.2 24.5H16.2z" fill="C"/><rect x="18" y="14" width="12" height="9" rx="1.5" fill="#fff" opacity=".85"/><rect x="19" y="32" width="10" height="4" fill="#fff" stroke="C" stroke-width="1.6"/><rect x="19.5" y="36" width="9" height="8.5" rx="2" fill="#fff" stroke="C" stroke-width="1.6"/></g>',
  sachet:'<path d="M11 9.5l3.25-2.6 3.25 2.6 3.25-2.6 3.25 2.6 3.25-2.6 3.25 2.6 3.25-2.6 3.25 2.6V41a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="#fff" stroke="C" stroke-width="1.8" stroke-linejoin="round"/><rect x="11.9" y="22" width="24.2" height="10.5" fill="C"/><path d="M16 15.5h12" stroke="C" stroke-width="2.2" stroke-linecap="round" opacity=".5"/><path d="M16 37.5h7" stroke="C" stroke-width="2.2" stroke-linecap="round" opacity=".35"/>',
  patch:'<g transform="rotate(-15 24 24)"><rect x="7.5" y="10" width="33" height="28" rx="8" fill="#fff" stroke="C" stroke-width="1.8"/><rect x="15.5" y="16.5" width="17" height="15" rx="3.5" fill="C"/><circle cx="12" cy="15" r="1.1" fill="C" opacity=".5"/><circle cx="36" cy="15" r="1.1" fill="C" opacity=".5"/><circle cx="12" cy="33" r="1.1" fill="C" opacity=".5"/><circle cx="36" cy="33" r="1.1" fill="C" opacity=".5"/></g>',
  effervescent:'<ellipse cx="24" cy="7.5" rx="7.5" ry="3.2" fill="C"/><path d="M11 14.5h26l-3.2 26.3a3 3 0 0 1-3 2.7H17.2a3 3 0 0 1-3-2.7z" fill="#fff" stroke="C" stroke-width="1.8" stroke-linejoin="round"/><path d="M12.8 23h22.4l-2.1 17.6a1.8 1.8 0 0 1-1.8 1.6H16.7a1.8 1.8 0 0 1-1.8-1.6z" fill="C" opacity=".85"/><circle cx="19.5" cy="33" r="1.8" fill="#fff" opacity=".85"/><circle cx="26" cy="28.5" r="1.4" fill="#fff" opacity=".75"/><circle cx="28.5" cy="36" r="2" fill="#fff" opacity=".8"/><circle cx="22.5" cy="38.5" r="1.1" fill="#fff" opacity=".65"/><circle cx="24" cy="18.5" r="1.2" fill="C" opacity=".5"/><circle cx="29" cy="17.5" r=".9" fill="C" opacity=".4"/>',
  chewable:'<mask id="MID"><rect width="48" height="48" fill="#fff"/><circle cx="36" cy="13.5" r="5" fill="#000"/><circle cx="40.5" cy="20" r="4.3" fill="#000"/><circle cx="39" cy="27.5" r="3.6" fill="#000"/></mask><g mask="url(#MID)"><path d="M9 21.5v5.5c0 5.2 6.7 9.5 15 9.5s15-4.3 15-9.5v-5.5" fill="C" opacity=".6"/><ellipse cx="24" cy="21.5" rx="15" ry="9.5" fill="C"/><ellipse cx="17" cy="19" rx="4.5" ry="2" fill="#fff" opacity=".25" transform="rotate(-25 17 19)"/></g><path d="M14 40.5c1.5 1 3 1 4.5 0M24 42c1.5 1 3 1 4.5 0" stroke="C" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>',
  lozenge:'<g transform="rotate(45 24 24)"><rect x="11" y="11" width="26" height="26" rx="8" fill="C"/><rect x="16.5" y="16.5" width="15" height="15" rx="4.5" fill="#fff" opacity=".2"/></g><ellipse cx="17.5" cy="18" rx="3.6" ry="1.6" fill="#fff" opacity=".4" transform="rotate(-45 17.5 18)"/>',
  other:'<rect x="8" y="12" width="32" height="27" rx="5" fill="#fff" stroke="C" stroke-width="1.8"/><path d="M8 19h32" stroke="C" stroke-width="1.8"/><rect x="14" y="7" width="20" height="5" rx="2" fill="C" opacity=".6"/><path d="M24 24v10M19 29h10" stroke="C" stroke-width="2.6" stroke-linecap="round"/>',
  suppository:'<g transform="rotate(-35 24 24)"><path d="M13.5 41V22a6 6 0 0 1 12 0v19z" fill="C"/><path d="M16.5 23.5a3.2 3.2 0 0 1 2-3.2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/><path d="M26.5 41V25a5 5 0 0 1 10 0v16z" fill="C" opacity=".55"/></g>'
};
var artSeq=0;
/* a short message the person has to see, with one button */
function noticeSheet(title,body){openSheet(h('h2',{text:title}),h('p',{style:'margin:0;line-height:1.75;white-space:pre-line',text:body}),h('button',{type:'button',class:'btn primary block',onclick:closeSheet},L('حسنًا','OK')))}
function safeColor(c,dflt){return typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)?c:(dflt||'#0b6b63')}
function formArt(form,color){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 48 48');s.setAttribute('class','art');s.setAttribute('aria-hidden','true');
  s.innerHTML=(ART[form]||ART.pill).replace(/"C"/g,'"'+safeColor(color)+'"').replace(/MID/g,'fm'+(++artSeq));
  return s;
}

