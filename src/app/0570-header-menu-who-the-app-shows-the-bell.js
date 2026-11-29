/* ---------- header: menu, who the app shows, the bell and emergency ---------- */
function myName(){var n=String(S.card.name||'').trim().split(/\s+/)[0];return n||L('أنا','Me')}
function whoInit(){var w=S.settings.who;personF=w===undefined||w==='*'?null:w;if(personF&&!getPerson(personF)) personF=null;if(!S.people.length) personF=null;HP=personF||''}
function setWho(p){personF=p;HP=p===null?'':p;S.settings.who=p===null?'*':p;commit()}
function medsCountText(pid){var n=S.meds.filter(function(m){return active(m)&&(m.pid||'')===pid}).length;return n?countWord(n,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines')):L('لا أدوية','No medicines')}
function headerFor(simple){
  var hd=document.querySelector('header'),mb=document.getElementById('menubtn'),hw=document.getElementById('hwho');
  var home=tab==='today'&&!simple;
  hd.classList.toggle('greet',home);
  mb.hidden=simple;mb.textContent='';
  if(navStack.length){mb.appendChild(svg('chev','chev back'));mb.onclick=navBack;mb.setAttribute('aria-label',L('رجوع','Back'));mb.classList.add('isback')}
  else {mb.appendChild(svg('menu'));mb.onclick=openMenu;mb.setAttribute('aria-label',L('القائمة','Menu'));mb.classList.remove('isback')}
  hw.hidden=!home;hw.textContent='';
  if(!home) return;
  var all=personF===null&&S.people.length>0,who=personF||'';
  var sub=all||who?L('تعرض أدوية','Showing'):(S.card.name?L('مرحبًا','Hello'):''),name=all?L('الجميع','Everyone'):(who?pName(who):(S.card.name?myName():L('مرحبًا بك','Welcome')));
  hw.appendChild(all?h('span',{class:'avatar all',style:'--c:var(--accent);width:46px;height:46px','aria-hidden':'true'},svg('people')):avatar(who,46));
  hw.appendChild(h('span',{class:'hw-t'},h('span',{class:'hw-s',text:sub}),h('span',{class:'hw-n'},h('span',{dir:'auto',text:name}),svg('chev','chev'))));
  hw.setAttribute('aria-label',sub+' '+name+' · '+L('تغيير','change'));hw.onclick=function(){openWho(false)};
  var ha=document.getElementById('hact'),n=todayAlerts().length;
  ha.appendChild(h('button',{type:'button',class:'hib','aria-label':L('التنبيهات','Alerts')+(n?' · '+n:''),onclick:openBell},svg('bell'),n?h('span',{class:'bdg','aria-hidden':'true',text:String(n)}):null));
  ha.appendChild(h('button',{type:'button',class:'hib sos','aria-label':L('بطاقة الطوارئ','Emergency card'),onclick:openEmergency},svg('medstar')));
}
/* one choice for the whole app: home and the medical file follow it */
function openWho(noAll){
  var cur=personF;
  function row(v,av,title,sub){
    var on=noAll?((v||'')===(HP||'')):(v===cur||(v===''&&cur===null&&!S.people.length));
    return h('button',{type:'button',role:'radio','aria-checked':on?'true':'false',class:'who-row',onclick:function(){closeSheet();if(noAll){setWho(v)} else setWho(v)}},
      av,h('span',{class:'info'},h('b',{dir:'auto',text:title}),h('span',{text:sub})),h('span',{class:'who-r','aria-hidden':'true'},on?svg('check'):null));
  }
  var list=h('div',{class:'who-list',role:'radiogroup','aria-label':L('لمن تعرض التطبيق؟','Who is the app showing?')});
  list.appendChild(row('',avatar('',46),S.card.name?String(S.card.name).trim():L('أنا','Me'),L('أنا · ','Me · ')+medsCountText('')));
  S.people.forEach(function(p){list.appendChild(row(p.id,avatar(p.id,46),p.name,[p.rel||'',medsCountText(p.id)].filter(Boolean).join(' · ')))});
  if(!noAll&&S.people.length) list.appendChild(row(null,h('span',{class:'avatar all',style:'--c:var(--accent);width:46px;height:46px','aria-hidden':'true'},svg('people')),L('الجميع','Everyone'),L('جرعات العائلة كلها في الرئيسية','The whole family’s doses on Home')));
  openSheet(h('h2',{text:L('لمن تعرض التطبيق؟','Who is the app showing?')}),
    h('p',{class:'muted',style:'margin:0;line-height:1.6',text:L('تتغير الرئيسية وملفي الطبي حسب اختيارك.','Home and the medical file follow your choice.')}),list,
    h('button',{type:'button',class:'btn soft block',onclick:function(){closeSheet();openPerson(null)}},svg('plus'),L('أضف فردًا من العائلة','Add a family member')));
}
/* the bell: what needs attention, and what's coming */
function brow(ic,c,title,sub,fn){return h('button',{type:'button',class:'mrow',onclick:fn},tile(ic,c),h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:title}),sub?h('span',{class:'sub',dir:'auto',text:sub}):null),svg('chev','chev'))}
function openBell(){
  var t=today(),al=todayAlerts(),up=[];
  S.appts.filter(function(a){var n=diffDays(t,a.date);return n>=0&&n<=14&&(personF===null||(a.pid||'')===personF)}).sort(function(a,b){return apptAt(a)-apptAt(b)}).forEach(function(a){
    up.push(brow('steth','var(--tl-visit)',(a.pid?pName(a.pid)+' · ':'')+L('موعد ','Visit ')+relDays(diffDays(t,a.date))+' · '+fmtTime(a.time),linkLine(a.doctorId,a.hospitalId)||'',function(){closeSheet();tab='health';healthView='appts';HP=a.pid||'';render();window.scrollTo(0,0)}));
  });
  labDue().forEach(function(r){if(r.dl>0&&r.dl<=30) up.push(brow('repeat','var(--accent)',L('تحليل «','')+r.title+L('»',' test'),L('بعد ','in ')+daysText(r.dl),function(){closeSheet();tab='health';healthView='profile';render();window.scrollTo(0,0)}))});
  var box=h('div',{class:'stack',style:'gap:10px'});al.forEach(function(a){box.appendChild(a)});
  openSheet(h('h2',{text:L('التنبيهات','Alerts')}),
    al.length?h('h3',{class:'bell-h',text:L('يحتاج إلى انتباه','Needs attention')}):null,al.length?box:null,
    up.length?h('h3',{class:'bell-h',text:L('قادم','Coming up')}):null,up.length?h('div',{class:'ilist'},up):null,
    !al.length&&!up.length?h('div',{class:'card empty',text:L('لا تنبيهات الآن.','Nothing needs attention right now.')}):null);
}
/* the side menu: me, the family, settings */
var drawer=document.getElementById('drawer'),dpanel=document.getElementById('dpanel'),drawerFocus=null,menuReturn=false;
function closeMenu(){if(drawer.hidden) return;drawer.hidden=true;document.body.style.overflow='';if(drawerFocus&&drawerFocus.focus) try{drawerFocus.focus()}catch(e){}}
function toSettings(id){closeMenu();navFromMenu=true;tab='settings';render();var el=id&&document.getElementById(id);if(el) el.scrollIntoView({block:'start'}); else window.scrollTo(0,0)}
function drawMenu(){
  dpanel.textContent='';
  function row(ic,label,val,fn){return h('button',{type:'button',class:'dm-row',onclick:fn},svg(ic),h('span',{class:'pl',text:label}),val?h('span',{class:'dv',text:val}):null)}
  function sheetFrom(fn){return function(){menuReturn=true;fn();if(!sheet.hidden) sheet.classList.add('overdrawer'); else closeMenu()}}
  var th=S.settings.theme||'auto',fs=S.settings.fs||'1',ne=errList().length;
  if(NB&&NB.nativeErrors){try{ne+=JSON.parse(NB.nativeErrors()).length}catch(e){}}
  var THN={auto:L('تلقائي','Auto'),light:L('فاتح','Light'),dark:L('داكن','Dark')},FSN={'1':L('عادي','Normal'),'1.15':L('كبير','Large'),'1.3':L('أكبر','Larger')};
  dpanel.appendChild(h('div',{class:'dm-me'},
    h('button',{type:'button',class:'dm-meb',onclick:function(){closeMenu();navFromMenu=true;if(S.people.length&&personF) setWho('');HP='';tab='health';healthView='profile';render();window.scrollTo(0,0)}},avatar('',56),
      h('span',{class:'info'},h('b',{dir:'auto',text:S.card.name?String(S.card.name).trim():L('أنا','Me')}),h('span',{class:'lnk',text:L('عرض ملفي الطبي','Open my medical file')}))),
    h('button',{type:'button',class:'iconbtn','aria-label':L('إغلاق','Close'),onclick:closeMenu},svg('x'))));
  var fam=h('div',{class:'dm-fam'});
  S.people.forEach(function(p){fam.appendChild(h('button',{type:'button',class:'dm-p',onclick:sheetFrom(function(){openPerson(p.id)})},avatar(p.id,36),h('span',{dir:'auto',text:p.name})))});
  fam.appendChild(h('button',{type:'button',class:'dm-p add',onclick:sheetFrom(function(){openPerson(null)})},h('span',{class:'addic'},svg('plus')),h('span',{text:L('أضف فردًا','Add someone')})));
  dpanel.appendChild(h('h3',{class:'dm-h',text:L('العائلة','Family')}));dpanel.appendChild(fam);
  dpanel.appendChild(h('h3',{class:'dm-h',text:L('الإعدادات','Settings')}));
  dpanel.appendChild(h('div',{class:'dm-list'},
    row('globe',L('اللغة','Language'),LANG==='en'?'English':'العربية',function(){choose(L('اللغة','Language'),[['ar','العربية'],['en','English']],LANG,function(v){S.settings.lang=v;setLang(v);commit()})}),
    h('label',{class:'dm-row dm-sw',for:'dmdark'},svg('moon'),h('span',{class:'pl',text:L('الوضع الليلي','Dark mode')}),
      h('span',{class:'switch'},h('input',{type:'checkbox',id:'dmdark',role:'switch',checked:isDark(),onchange:function(e){S.settings.theme=e.target.checked?'dark':'light';applyTheme();commit(true)}}))),
    row('textsize',L('حجم الخط','Text size'),FSN[fs]||'',function(){choose(L('حجم الخط','Text size'),[['1',FSN['1']],['1.15',FSN['1.15']],['1.3',FSN['1.3']]],fs,function(v){S.settings.fs=v;applyTextSize();commit()})}),
    row('bell',L('التذكيرات','Reminders'),NB?(S.settings.remind?((function(){var n=0;try{n=hcProblems(hcRead()).length}catch(e){}return n?hcCount(n):L('مفعّلة','On')})()):L('متوقفة','Off')):'',sheetFrom(function(){openSetSheet(L('التذكيرات','Reminders'),remSection)})),
    NB?row('lock',L('خصوصية الإشعارات','Notification privacy'),NPRIV()[S.settings.npriv||'full'][0],function(){var o=NPRIV();choose(L('خصوصية الإشعارات','Notification privacy'),['full','hide','secret'].map(function(k){return [k,o[k][0],o[k][1]]}),S.settings.npriv||'full',function(v){S.settings.npriv=v;commit(true);drawMenu()})}):null,
    row('night',L('وضع رمضان','Ramadan mode'),rmdOn()?L('مفعّل','On'):L('متوقف','Off'),sheetFrom(function(){openSetSheet(L('وضع رمضان','Ramadan mode'),rmdSection)})),
    row('eye',L('الوضع المبسّط','Simple mode'),S.settings.simple?L('مفعّل','On'):L('متوقف','Off'),sheetFrom(openSimpleAsk)),
    row('cloud',L('النسخ والبيانات','Backup and data'),NB&&NB.lockState?L('النسخ، القفل، الحذف','Backup, lock, delete'):L('النسخ، الحذف','Backup, delete'),sheetFrom(function(){openSetSheet(L('النسخ والبيانات','Backup and data'),dataSection)})),
    row('report',L('سجل الأخطاء','Error log'),ne?String(ne):L('لا أخطاء','None'),sheetFrom(openErrLog)),
    row('info',L('عن التطبيق','About'),APP_VER,sheetFrom(function(){openSheet(h('h2',{text:L('دوائي','Dawai')}),aboutSection(),
      medNotice(),
      h('p',{class:'muted',style:'margin:0;line-height:1.7;display:none',text:L('التطبيق يساعدك على التذكير والتسجيل، ولا يغني عن تعليمات الطبيب أو الصيدلي. بياناتك محفوظة على جهازك.','The app helps you remember and keep records; it doesn’t replace your doctor’s or pharmacist’s advice. Your data stays on your device.')}),
      h('button',{type:'button',class:'btn primary block',onclick:closeSheet},L('تم','Done')))})),
    null));
  dpanel.appendChild(h('p',{class:'dm-note',text:L('التطبيق يساعدك على التذكير والتسجيل، ولا يغني عن تعليمات الطبيب أو الصيدلي.','The app helps you remember and keep records; it does not replace your doctor’s or pharmacist’s advice.')}));
}
function openMenu(instant){
  menuReturn=false;drawerFocus=document.activeElement;drawer.classList.toggle('instant',!!instant);drawMenu();
  drawer.hidden=false;document.body.style.overflow='hidden';
  var f=dpanel.querySelector('button');if(f) f.focus();
}
drawer.addEventListener('click',function(e){if(e.target===drawer) closeMenu()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!e.defaultPrevented&&!drawer.hidden&&sheet.hidden&&pkEl.hidden) closeMenu()});


