/* ---------- views ---------- */
function render(){
  var titles={today:L('الرئيسية','Home'),meds:L('أدويتي','My meds'),health:L('ملفي الطبي','Medical file'),services:L('الخدمات','Services'),history:L('السجل','History'),settings:L('الإعدادات','Settings')};
  document.getElementById('title').textContent=titles[tab];document.getElementById('title').classList.remove('long');
  document.getElementById('subtitle').textContent='';
  var root=document.getElementById('view');root.textContent='';document.getElementById('hact').textContent='';
  var simple=!!S.settings.simple;
  if(tab==='settings'&&!simple){tab='today';document.getElementById('title').textContent=L('الرئيسية','Home')}
  document.body.classList.toggle('simple',simple);
  navTrack(simple);
  headerFor(simple);
  document.body.classList.toggle('hasback',navStack.length>0);
  if(simple){
    if(simpleSettings){
      document.getElementById('title').textContent=L('الإعدادات','Settings');
      root.appendChild(h('button',{type:'button',class:'btn',style:'align-self:flex-start',onclick:function(){simpleSettings=false;render()}},L('رجوع','Back')));
      renderSettings(root);
    } else {document.getElementById('title').textContent='';document.getElementById('subtitle').textContent=fmtDate(today(),{weekday:'long',day:'numeric',month:'long'});renderSimple(root)}
    return;
  }
  if(tab==='today') renderToday(root);
  else if(tab==='meds') renderMedsTab(root);
  else if(tab==='health') renderHealth(root);
  else if(tab==='services') renderServices(root);
  else {tab='today';renderToday(root)}
  var nav=document.getElementById('nav');nav.textContent='';
  var NIC={today:'home',meds:'meds',health:'file',services:'grid'};
  TABS.forEach(function(t,i){
    if(i===2) nav.appendChild(h('button',{type:'button',class:'navadd',id:'fab','aria-label':L('إضافة','Add'),onclick:openAdd},h('span',{class:'navadd-b'},svg('plus'))));
    nav.appendChild(h('button',{type:'button','aria-current':tab===t[0]?'page':null,onclick:function(){go(t[0])}},svg(NIC[t[0]]),t[1]));
  });
  if(sheetRedraw&&!sheet.hidden) sheetRedraw();
  if(!drawer.hidden) drawMenu();
}
function rowFade(r){var left=r.scrollWidth-r.clientWidth-Math.abs(r.scrollLeft);r.classList.toggle('more',left>4)}
var fadeQ=0;function fadeAll(){fadeQ=0;Array.prototype.forEach.call(document.querySelectorAll('.chips-row'),rowFade)}
document.addEventListener('scroll',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('chips-row')) rowFade(t)},true);
if(window.MutationObserver) new MutationObserver(function(){if(!fadeQ) fadeQ=requestAnimationFrame(fadeAll)}).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener('resize',fadeAll);
function go(t){
  navReset=true;
  tab=t;confirmKey=null;
  if(t==='today') selDay=today();
  if(t==='meds') medsTab='list';
  if(t==='health'){healthView='profile';hospOpen=null;recQ='';recFind=false;recMore=40;HP=personF||''}
  if(t!=='health'){idShown=false;cardsOpen=false}
  if(typeof closePicker==='function') closePicker();
  render();window.scrollTo(0,0);
}

function demoBanner(root){
  if(!S.meds.some(function(m){return m.demo})&&!S.doctors.some(function(m){return m.demo})) return;
  root.appendChild(h('div',{class:'alert info'},svg('info'),
    h('div',null,h('div',{style:'font-weight:600',text:L('هذه أدوية تجريبية للتوضيح','These are sample medicines')}),h('div',{class:'small muted',text:L('جرّب التطبيق عليها، ثم احذفها وأضف أدويتك.','Try the app with them, then delete them and add your own.')})),
    h('button',{type:'button',class:'btn sm',onclick:function(){
      var ids={};S.meds.forEach(function(m){if(m.demo) ids[m.id]=1});
      S.meds=S.meds.filter(function(m){return !m.demo});
      ['hospitals','doctors','appts','readings','labs','plans'].forEach(function(k){S[k]=S[k].filter(function(x){return !x.demo})});
      Object.keys(S.log).forEach(function(k){if(ids[k.split('|')[1]]) delete S.log[k]});
      commit();toast(L('حذفت الأمثلة. أضف دواءك الأول من «أدويتي».','Samples deleted. Add your first medicine from “My meds”.'));
    }},L('احذفها','Delete them'))));
}

function doseRow(d,future){
  var st=doseStatus(d),l=S.log[d.key],m=d.m;
  var pill=null;
  if(st==='taken') pill=h('span',{class:'pill good',text:L('أُخذت ','Taken ')+fmtClock(new Date(l.at))});
  else if(st==='skipped') pill=h('span',{class:'pill plain',text:L('تخطيت','Skipped')});
  else if(st==='late') pill=h('span',{class:'pill warn',text:L('متأخرة','Late')});
  else if(st==='missed') pill=h('span',{class:'pill bad',text:L('فاتت','Missed')});
  var cls='dose'+(st==='taken'?' taken':'')+(st==='skipped'?' skipped':'')+(st==='late'?' late':'')+(st==='missed'?' missed':'');
  if(st==='taken') pill=null;
  var sub=[packNote(m,d.day)||qty(m.form,m.amount),m.food!=='any'?FOOD[m.food]:'',m.pid?L('لـ ','for ')+iso(pName(m.pid)):''].filter(Boolean).join(' · ');
  var main=h('button',{type:'button',class:'main','aria-label':m.name+' '+fmtTime(d.t)+' · '+L('خيارات','options'),onclick:function(){openDose(d,future)}},
    medThumb(m,42),
    h('span',{class:'info'},h('span',{class:'nm',dir:'auto'},m.name,pill),
      st==='taken'?h('span',{class:'sub ok',text:L('أُخذت ','Taken ')+fmtClock(new Date(l.at))}):h('span',{class:'sub',style:'display:block'},h('b',{class:'dtime',text:fmtTime(d.t)}),sub?' · '+sub:'')));
  var chk=h('button',{type:'button',class:'chk','aria-pressed':st==='taken'?'true':'false',disabled:future,
      'aria-label':(st==='taken'?L('إلغاء تسجيل ','Unlog '):L('سجّلت أخذ ','I took '))+m.name+' '+fmtTime(d.t),
      onclick:function(){setDose(d,(st==='taken'||st==='skipped')?null:'taken')}},
    st==='skipped'?svg('skip'):svg('check'));
  return h('div',{class:cls},main,chk);
}
function openDose(d,future){
  var st=doseStatus(d),l=S.log[d.key],m=d.m;
  function act(v){closeSheet();setDose(d,v)}
  openSheet(
    h('div',{style:'display:flex;gap:14px;align-items:center'},medThumb(m,56),h('div',{style:'min-width:0'},
      h('h2',{dir:'auto',text:m.name}),h('div',{class:'sub',text:[fmtTime(d.t),packNote(m,d.day)||doseText(m),m.food!=='any'?FOOD[m.food]:'',m.pid?L('لـ ','for ')+iso(pName(m.pid)):''].filter(Boolean).join(' · ')}))),
    l?h('p',{class:'small',style:'color:'+(l.s==='taken'?'var(--good)':'var(--muted)'),text:l.s==='taken'?L('أُخذت الساعة ','Taken at ')+fmtClock(new Date(l.at)):L('تخطيتها','Skipped')}):null,
    m.note?h('p',{class:'note',dir:'auto',text:m.note}):null,
    m.contra&&/^pill/.test(m.freq.kind||'')&&(st==='late'||st==='missed')?h('p',{class:'small muted',style:'line-height:1.6',text:L('إذا فاتت حبة، اتبع نشرة الدواء أو اسأل الصيدلي؛ التعليمات تختلف حسب نوع الحبوب.','If a pill is missed, follow the leaflet or ask a pharmacist; the advice differs by pill type.')}):null,
    future?h('p',{class:'small muted',text:L('هذه جرعة في يوم قادم.','This dose is on a coming day.')}):
    h('div',{class:'stack'},
      l?h('button',{type:'button',class:'btn block',onclick:function(){act(null)}},L('تراجع عن التسجيل','Undo')):
        h('button',{type:'button',class:'btn primary block big',onclick:function(){act('taken')}},svg('check'),L('أخذتها الآن','Taken now')),
      l&&l.s==='taken'?h('button',{type:'button',class:'btn block',onclick:function(){openTakenTime({key:d.key,day:d.day,m:m,sched:d.t})}},svg('clock'),L('تعديل وقت الأخذ','Change the time taken')):null,
      !l||l.s==='skipped'?h('button',{type:'button',class:'btn block',onclick:function(){openTakenTime({key:d.key,day:d.day,m:m,sched:d.t})}},svg('clock'),L('أخذتها في وقت آخر','I took it at another time')):null,
      !l?h('button',{type:'button',class:'btn block',onclick:function(){act('skipped')}},svg('skip'),L('تخطي هذه الجرعة','Skip this dose')):null),
    h('button',{type:'button',class:'btn ghost block',onclick:function(){sheetNav=true;openMed(m)}},L('تفاصيل الدواء','Medicine details')));
}

function schedText(m){
  var f=m.freq,s;
  if(f.type==='prn') return L('عند الحاجة','As needed');
  if(f.type==='weekdays') s=f.days.length===7?L('يوميًا','Daily'):f.days.slice().sort().map(function(i){return WD[i]}).join(L('، ',', '));
  else if(f.type==='interval') s=everyText(f.every);
  else if(f.type==='cycle') return packText(m);
  else s=L('يوميًا','Daily');
  return s+' · '+timesText(m.times.length);
}
function courseText(m){
  var t=today();
  if(m.start>t) return L('يبدأ ','Starts ')+fmtDate(m.start);
  if(!m.end) return L('مستمر','Ongoing');
  var total=diffDays(m.start,m.end)+1;
  if(t>m.end) return m.stopped?L('أنهيته في ','Ended on ')+fmtDate(m.stopped):L('انتهى في ','Ended ')+fmtDate(m.end);
  return L('اليوم '+(diffDays(m.start,t)+1)+' من '+total,'Day '+(diffDays(m.start,t)+1)+' of '+total);
}

