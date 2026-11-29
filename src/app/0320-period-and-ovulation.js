/* ---------- period and ovulation ----------
   One record per person: period starts (and ends), plus day notes (ovulation test, temperature).
   The next period is the last start plus the average cycle; ovulation about 14 days before it,
   or the day after a positive ovulation test; the fertile window is the 5 days before ovulation to the day after. */
var APP_VER='2.45.5',APP_DATE='2026-11-29';
curPageFn=function(){try{return tab+(tab==='health'&&healthView?'/'+healthView:'')}catch(e){return ''}};
function cycKey(pid){return pid||'_me'}
var REL_SEX={'أب':'m','زوج':'m','ابن':'m','أخ':'m','جد':'m','أم':'f','زوجة':'f','ابنة':'f','أخت':'f','جدة':'f'};
function sexOf(pid){
  var c=pid?(getPerson(pid)||{}).card:S.card;
  if(c&&(c.sex==='m'||c.sex==='f')) return c.sex;
  var p=pid?getPerson(pid):null;return p&&REL_SEX[p.rel]||'';
}
function sexName(x){return x==='m'?L('ذكر','Male'):(x==='f'?L('أنثى','Female'):'')}
/* period tracking shows only for a woman, as set in «ملفي» (or read from the family relationship) */
function cycHidden(pid){return sexOf(pid)!=='f'}
function cycOf(pid){return S.cycles[cycKey(pid)]||null}
function cycCalc(c){
  var t=today(),st=(c.starts||[]).slice().sort(function(a,b){return a.s<b.s?-1:1});
  var lens=[];for(var i=1;i<st.length;i++){var d=diffDays(st[i-1].s,st[i].s);if(d>=15&&d<=60) lens.push(d)}
  var recent=lens.slice(-6),avg=recent.length?Math.round(recent.reduce(function(a,b){return a+b},0)/recent.length):(c.len||28);
  var pls=st.filter(function(x){return x.e}).map(function(x){return diffDays(x.s,x.e)+1}).filter(function(n){return n>=1&&n<=12}).slice(-6);
  var plen=pls.length?Math.round(pls.reduce(function(a,b){return a+b},0)/pls.length):(c.plen||5);
  var past=st.filter(function(x){return x.s<=t}),last=past.length?past[past.length-1]:null;
  var r={avg:avg,plen:plen,starts:st,lens:lens,last:last,days:{}};
  function mark(k,v){r.days[k]=r.days[k]||{};r.days[k][v]=true}
  function window(ov,est){for(var j=-5;j<=1;j++) mark(addDays(ov,j),'fert');mark(ov,est?'ovEst':'ov')}
  var logs=c.logs||{};
  st.forEach(function(x,i){
    var end=x.e||(x.s===(last&&last.s)&&!x.e&&diffDays(x.s,t)<plen?t:addDays(x.s,plen-1));
    for(var d=x.s;d<=end;d=addDays(d,1)) mark(d,'per');
    var nx=st[i+1];
    if(nx&&diffDays(x.s,nx.s)>=15&&diffDays(x.s,nx.s)<=60) window(lhOv(x.s,nx.s)||addDays(nx.s,-14),true);
  });
  function lhOv(from,to){var ks=Object.keys(logs).filter(function(k){return k>=from&&(!to||k<to)&&logs[k].lh==='pos'}).sort();return ks.length?addDays(ks[0],1):null}
  Object.keys(logs).forEach(function(k){if(logs[k].lh==='pos') mark(k,'lh');if(logs[k].bbt||logs[k].note||logs[k].lh) mark(k,'log')});
  if(last){
    r.day=diffDays(last.s,t)+1;
    r.next=addDays(last.s,avg);
    if(r.next<=t) r.late=diffDays(r.next,t);
    var lh=lhOv(last.s,null);
    r.ov=lh||addDays(r.next,-14);r.ovFromLh=!!lh;
    // after a positive test the next period follows ovulation by about 14 days
    if(lh&&!r.late){r.next=addDays(lh,14);if(r.next<=t) r.late=diffDays(r.next,t)}
    r.fw=[addDays(r.ov,-5),addDays(r.ov,1)];
    window(r.ov,false);
    // the next few cycles, for the calendar
    for(var k=1;k<=6;k++){
      var ps=addDays(last.s,avg*k);if(k===1&&r.late) ps=addDays(t,1);
      for(var q=0;q<plen;q++) mark(addDays(ps,q),'pred');
      window(addDays(ps,avg-14),true);
    }
    var inPer=r.days[t]&&r.days[t].per;
    r.phase=inPer?'per':(t===r.ov?'ov':(t>=r.fw[0]&&t<=r.fw[1]?'fert':(t<r.fw[0]?'pre':'post')));
  }
  return r;
}
function cycStatus(pid){
  var c=cycOf(pid);if(!c||!c.starts||!c.starts.length) return null;
  var r=cycCalc(c),t=today();
  if(!r.last) return null;
  if(c.preg){var pi=pregInfo(c);return {k:'preg',text:L('حمل · الأسبوع ','Pregnant · week ')+pi.w+(pi.d?L(' و',' + ')+(LANG==='en'?daysText(pi.d):(pi.d===1?'يوم':(pi.d===2?'يومان':pi.d+' أيام'))):''),r:r}}
  if(r.late) return {k:'late',text:L('الدورة متأخرة ','Period late by ')+daysAcc(r.late),r:r};
  if(r.phase==='per') return {k:'per',text:L('اليوم ','Day ')+r.day+L(' من الدورة',' of your period'),r:r};
  if(cycGoal(c)==='track') return {k:'post',text:L('الدورة القادمة ','Next period ')+relDays(diffDays(t,r.next)),r:r};
  if(r.phase==='ov') return {k:'ov',text:L('يوم التبويض المتوقع اليوم','Expected ovulation today'),r:r};
  if(r.phase==='fert') return {k:'fert',text:L('نافذة الخصوبة · التبويض ','Fertile window · ovulation ')+relDays(diffDays(t,r.ov)),r:r};
  if(r.phase==='pre') return {k:'pre',text:L('نافذة الخصوبة ','Fertile window ')+relDays(diffDays(t,r.fw[0])),r:r};
  return {k:'post',text:L('الدورة القادمة ','Next period ')+relDays(diffDays(t,r.next)),r:r};
}
var cycMonth=null;
function cycWho(pid){return pid?L('دورة ','')+iso(pName(pid))+L('',"'s cycle"):L('دورتي','My cycle')}
/* how sure the prediction is, from how much past cycles vary */
function cycSpread(r){
  if(r.lens.length<2) return {k:'few',range:2,text:L('التوقع تقريبي حتى تُسجَّل دورتان على الأقل','A rough estimate until at least two cycles are logged')};
  var l=r.lens.slice(-6),mn=Math.min.apply(null,l),mx=Math.max.apply(null,l),d=mx-mn;
  if(d<=3) return {k:'good',range:1,text:L('الدقة جيدة: الدورات منتظمة ('+mn+'–'+mx+' يومًا)','Good accuracy: regular cycles ('+mn+'–'+mx+' days)')};
  if(d<=7) return {k:'mid',range:Math.min(3,Math.round(d/2)),text:L('الدقة متوسطة: الدورات تختلف بين '+mn+' و'+mx+' يومًا','Medium accuracy: cycles vary from '+mn+' to '+mx+' days')};
  return {k:'low',range:3,text:L('الدقة منخفضة: الدورات تختلف بين '+mn+' و'+mx+' يومًا، واختبار التبويض أدق','Low accuracy: cycles vary from '+mn+' to '+mx+' days; ovulation tests are more reliable')};
}
/* chance of pregnancy for a day, relative to the nearest expected ovulation */
function cycChance(r,day){
  var f=r.days[day]||{};if(f.per) return 0;
  var ovs=Object.keys(r.days).filter(function(k){return r.days[k].ov||r.days[k].ovEst}).sort();
  for(var i=0;i<ovs.length;i++){var o=ovs[i],d=diffDays(o,day);if(d>=-5&&d<=1){return d===-2||d===-1?4:(d===0||d===-3?3:(d===1?1:2))}}
  return 0;
}
function cycRing(r,size){
  var L0=Math.max(r.avg,r.day||1),C=2*Math.PI*96,pd=C/L0,ovDay=diffDays(r.last.s,r.ov)+1;
  function pos(d){var a=(-90+(d-0.5)/L0*360)*Math.PI/180;return [(120+96*Math.cos(a)).toFixed(1),(120+96*Math.sin(a)).toFixed(1)]}
  var fs=Math.max(1,ovDay-5),fl=Math.min(7,L0-fs+1),o=pos(ovDay),td=pos(Math.min(r.day,L0));
  var el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','0 0 240 240');el.setAttribute('width',size);el.setAttribute('height',size);el.setAttribute('aria-hidden','true');
  el.innerHTML='<circle cx="120" cy="120" r="96" fill="none" style="stroke:var(--ring-track)" stroke-width="18"/>'+
    '<circle cx="120" cy="120" r="96" fill="none" style="stroke:var(--cyc)" stroke-width="18" stroke-dasharray="'+(r.plen*pd-2).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 120 120)"/>'+
    (ovDay>=1&&ovDay<=L0?'<circle cx="120" cy="120" r="96" fill="none" style="stroke:var(--fert)" stroke-width="18" stroke-dasharray="'+(fl*pd-2).toFixed(1)+' '+C.toFixed(1)+'" stroke-dashoffset="'+(-((fs-1)*pd+1)).toFixed(1)+'" transform="rotate(-90 120 120)"/>'+
      '<circle cx="'+o[0]+'" cy="'+o[1]+'" r="11" style="fill:var(--accent);stroke:var(--card)" stroke-width="3"/>':'')+
    '<circle cx="'+td[0]+'" cy="'+td[1]+'" r="13" style="fill:var(--card);stroke:var(--ink)" stroke-width="4"/>';
  return el;
}
/* goal: 'track' (when is my next period) or 'ttc' (trying to conceive: fertile days first) */
function cycGoal(c){
  if(!c) return 'track';
  if(c.goal==='track'||c.goal==='ttc') return c.goal;
  var lg=c.logs||{};return Object.keys(lg).some(function(k){return lg[k].lh||lg[k].bbt})?'ttc':'track';
}
/* her own page speaks to her; a family member's page speaks about her */
function cycSelf(){return !HP}
function cw(self,other,en){return L(cycSelf()?self:other,en)}
var FLOW=[['',L('لا يوجد','None'),0],['spot',L('تبقّع','Spotting'),1],['light',L('خفيف','Light'),1],['med',L('متوسط','Medium'),2],['heavy',L('غزير','Heavy'),3]];
var MUCUS=[['dry',L('جافة','Dry')],['sticky',L('لزجة','Sticky')],['creamy',L('كريمية','Creamy')],['egg',L('شفافة مطاطية','Clear and stretchy')]];
var CSYM=[['cramps',L('تقلصات','Cramps')],['bloat',L('انتفاخ','Bloating')],['headache',L('صداع','Headache')],['back',L('ألم الظهر','Back pain')],['breast',L('ألم الثدي','Tender breasts')],['acne',L('حبوب','Acne')],['tired',L('تعب','Tiredness')],['mood',L('تقلّب المزاج','Mood swings')],['nausea',L('غثيان','Nausea')]];
function optName(list,v){var o=list.filter(function(x){return x[0]===v})[0];return o?o[1]:''}
function cycLogText(lg,goal){
  var p=[];if(!lg) return p;
  if(lg.flow) p.push(L('دورة: ','Flow: ')+optName(FLOW,lg.flow));
  if(lg.lh) p.push(L('اختبار: ','Test: ')+(lg.lh==='pos'?L('إيجابي','positive'):L('سلبي','negative')));
  if(lg.mucus) p.push(L('إفرازات ','Discharge: ')+optName(MUCUS,lg.mucus));
  (lg.sym||[]).forEach(function(s){p.push(optName(CSYM,s))});
  if(lg.bbt) p.push('⁦'+lg.bbt+'°⁩');
  if(lg.note) p.push(lg.note);
  return p;
}
function cycPhaseName(r,day){
  var f=r.days[day]||{};
  if(f.per) return L('أيام الدورة','Period');
  if(f.ov||f.ovEst) return L('يوم التبويض المتوقع','Expected ovulation');
  if(f.fert) return L('أيام الخصوبة','Fertile days');
  return '';
}
/* the cycle as a straight line: period, fertile days, ovulation, and where today is */
function cycBar(r,showFert){
  var Lc=Math.max(r.avg,r.day||1),ovDay=r.ov?diffDays(r.last.s,r.ov)+1:0,perLen=r.last&&r.last.e?diffDays(r.last.s,r.last.e)+1:r.plen;
  var bar=h('div',{class:'cbar',role:'img','aria-label':L('اليوم '+r.day+' من '+Lc,'Day '+r.day+' of '+Lc)}),segs=h('div',{class:'cbar-s'});
  for(var d=1;d<=Lc;d++){
    var k=d<=perLen?'per':(showFert&&d===ovDay?'ov':(showFert&&ovDay&&d>=ovDay-5&&d<=ovDay+1?'fert':''));
    segs.appendChild(h('span',{class:k}));
  }
  bar.appendChild(segs);
  var side=document.documentElement.getAttribute('dir')==='ltr'?'left':'right';
  var tf='transform:translateX('+(side==='right'?'50%':'-50%')+')';
  bar.appendChild(h('span',{class:'cbar-now',style:side+':'+((Math.min(r.day,Lc)-0.5)/Lc*100).toFixed(1)+'%;'+tf}));
  [1,7,14,21,Lc].filter(function(x,i,a){return a.indexOf(x)===i&&x<=Lc}).forEach(function(x){bar.appendChild(h('span',{class:'cbar-l',style:side+':'+((x-0.5)/Lc*100).toFixed(1)+'%;'+tf,text:String(x)}))});
  return bar;
}
function cycStrip(key,c,r,goal){
  var t=today(),row=h('div',{class:'cstrip'});
  for(var i=-4;i<=2;i++){(function(day){
    var f=r.days[day]||{},lg=(c.logs||{})[day],cls='cs-c';
    if(!c.preg){
      if(f.per) cls+=' per';
      else if(f.pred) cls+=' pred';
      else if(goal==='ttc'&&(f.ov||f.ovEst)) cls+=' ov';
      else if(goal==='ttc'&&f.fert) cls+=' fert';
    }
    var lab=fmtDate(day,{weekday:'long',day:'numeric',month:'long'})+(cycPhaseName(r,day)&&!c.preg&&(goal==='ttc'||f.per||f.pred)?' · '+(f.pred&&!f.per?L('دورة متوقعة','Expected period'):cycPhaseName(r,day)):'')+(lg?L(' · مسجّل',' · logged'):'');
    row.appendChild(h('button',{type:'button',class:'cs-d'+(day===t?' today':''),'aria-label':lab,disabled:day>t,onclick:function(){openCycDay(key,day)}},
      h('span',{class:'cs-w',text:day===t?L('اليوم','Today'):WDS[parseDk(day).getDay()]}),
      h('span',{class:cls,text:String(parseDk(day).getDate())}),
      h('i',{class:lg&&Object.keys(lg).length?'on':'','aria-hidden':'true'})));
  })(addDays(t,i))}
  return h('section',{class:'cyc-card strip'},row);
}
