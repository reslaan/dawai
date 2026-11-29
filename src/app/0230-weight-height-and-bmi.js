/* ---------- weight, height and BMI ---------- */
var bmiRange='3m';
var BMI_CATS=[{max:18.5,k:'u',n:L('نقص في الوزن','Underweight'),s:L('نقص','Under')},{max:25,k:'n',n:L('وزن طبيعي','Healthy weight'),s:L('طبيعي','Healthy')},{max:30,k:'o',n:L('وزن زائد','Overweight'),s:L('زائد','Over')},{max:1e9,k:'b',n:L('سمنة','Obesity'),s:L('سمنة','Obese')}];
function bmiCat(b){for(var i=0;i<BMI_CATS.length;i++) if(b<BMI_CATS[i].max) return BMI_CATS[i];return BMI_CATS[3]}
function fmtBmi(b){return (Math.round(b*10)/10).toFixed(1)}
function fmtKg(v){return String(Math.round(v*10)/10)}
function weightsOf(pid){return (S.readings||[]).filter(function(r){return (r.pid||'')===(pid||'')&&r.type==='weight'}).sort(function(a,b){return a.at-b.at})}
function heightOf(pid){var v=parseFloat(cardOf(pid).height);return v>=40&&v<=250?v:null}
function ageOf(pid){return ageFrom(cardOf(pid).birth)}
function ageFrom(b){b=String(b||'');var n=new Date();
  if(/^\d{4}-\d\d-\d\d$/.test(b)){var d=parseDk(b),a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate())) a--;return a<0?null:a}
  return /^\d{4}$/.test(b)?n.getFullYear()-(+b):null}
/* "34 years", or months for babies when the full date is known */
function ageText(b){b=String(b||'');var a=ageFrom(b);if(a===null) return '';
  if(a<2&&/^\d{4}-\d\d-\d\d$/.test(b)){var d=parseDk(b),n=new Date(),m=(n.getFullYear()-d.getFullYear())*12+n.getMonth()-d.getMonth()-(n.getDate()<d.getDate()?1:0);
    if(m<1) return L('حديث الولادة','Newborn');return L(countWord(m,'شهر واحد','شهران','أشهر','شهرًا'),m+(m===1?' month':' months'))}
  return L(a+' سنة',a+' years')}
function birthText(b){b=String(b||'');return /^\d{4}-\d\d-\d\d$/.test(b)?fmtDate(b,{day:'numeric',month:'long',year:'numeric'}):b}
/* why the adult categories do not apply, if they don't */
function bmiSkip(pid){var a=ageOf(pid),c=cycOf(pid);
  if(a!==null&&a<18) return L('للأطفال واليافعين يُقرأ المؤشر حسب العمر والجنس، لذا لا نصنّفه هنا. اسأل الطبيب عن نموّه.','For children and teens BMI is read by age and sex, so it is not classed here. Ask the doctor about growth.');
  if(c&&c.preg) return L('أثناء الحمل لا تنطبق تصنيفات المؤشر، ويُتابع الوزن مع الطبيب.','BMI classes do not apply in pregnancy; weight gain is followed with the doctor.');
  return null}
function bmiNow(pid){var hgt=heightOf(pid),ws=weightsOf(pid),w=ws[ws.length-1];if(!hgt||!w) return null;
  var b=w.v1/Math.pow(hgt/100,2);return {bmi:b,cat:bmiCat(b),w:w,h:hgt,skip:bmiSkip(pid)}}
function healthyRange(hgt){var m=Math.pow(hgt/100,2);return [Math.round(18.5*m*10)/10,Math.round(24.9*m*10)/10]}
/* units: weights are stored in kg and heights in cm; only the display changes */
function imperial(){return S.settings.units==='imperial'}
function wU(kg){return imperial()?kg*2.20462:kg}
function wFrom(v){return imperial()?v/2.20462:v}
function wUnit(){return imperial()?L('رطل','lb'):L('كجم','kg')}
function fmtW(kg){return String(Math.round(wU(kg)*10)/10)}
function wText(kg){return fmtW(kg)+' '+wUnit()}
function hText(cm){if(!imperial()) return Math.round(cm)+' '+L('سم','cm');var t=Math.round(cm/2.54),f=Math.floor(t/12);return f+'′ '+(t-f*12)+'″'}
/* height entry: cm, or feet + inches */
function heightInput(idp,cm){
  if(!imperial()){var i=h('input',{type:'number',inputmode:'decimal',id:idp,value:cm?String(Math.round(cm)):'',placeholder:'170'});
    return {el:h('div',{class:'field'},h('label',{for:idp,text:L('الطول (سم)','Height (cm)')}),i),input:i,get:function(){return i.value===''?NaN:parseFloat(i.value)}}}
  var t=cm?Math.round(cm/2.54):null,ft=h('input',{type:'number',inputmode:'numeric',id:idp,value:t?String(Math.floor(t/12)):'',placeholder:'5','aria-label':L('قدم','Feet')}),
      inch=h('input',{type:'number',inputmode:'numeric',id:idp+'i',value:t?String(t%12):'',placeholder:'7','aria-label':L('إنش','Inches')});
  return {el:h('div',{class:'field'},h('label',{for:idp,text:L('الطول (قدم وإنش)','Height (feet and inches)')}),h('div',{class:'two'},ft,inch)),input:ft,inputs:[ft,inch],
    get:function(){if(ft.value==='') return NaN;return ((+ft.value||0)*12+(+inch.value||0))*2.54}}
}
var HEIGHT_ERR=function(){return imperial()?L('اكتب الطول بالقدم والإنش، مثل 5 و7.','Enter your height in feet and inches, like 5 and 7.'):L('اكتب الطول بالسنتيمتر، مثل 170.','Enter your height in centimetres, like 170.')};
function bmiGauge(b){
  var lo=15,hi=40,pos=function(x){return Math.max(0,Math.min(100,(x-lo)/(hi-lo)*100))};
  var bar=h('div',{class:'bg-bar'});
  [[15,18.5,'u'],[18.5,25,'n'],[25,30,'o'],[30,40,'b']].forEach(function(z){bar.appendChild(h('span',{class:'bg-s',style:'inset-inline-start:'+pos(z[0])+'%;width:'+(pos(z[1])-pos(z[0]))+'%;background:var(--bmi-'+z[2]+')'}))});
  bar.appendChild(h('span',{class:'bg-m',style:'inset-inline-start:'+pos(b)+'%'}));
  var ticks=h('div',{class:'bg-t'});[18.5,25,30].forEach(function(x){ticks.appendChild(h('span',{style:'inset-inline-start:'+pos(x)+'%',text:String(x)}))});
  var labs=h('div',{class:'bg-l'});[[15,18.5],[18.5,25],[25,30],[30,40]].forEach(function(z,i){labs.appendChild(h('span',{style:'inset-inline-start:'+((pos(z[0])+pos(z[1]))/2)+'%',text:BMI_CATS[i].s}))});
  return h('div',{class:'bgauge','aria-hidden':'true'},ticks,bar,labs);
}
function rangeText(w,hgt){
  var r=healthyRange(hgt),t=h('div',{class:'bmi-note'});
  t.appendChild(document.createTextNode(L('الوزن الطبيعي لطولك ','The healthy weight for your height is ')));t.appendChild(h('b',{dir:'ltr',text:fmtW(r[0])+' – '+fmtW(r[1])}));t.appendChild(document.createTextNode(' '+wUnit()+'. '));
  if(w>r[1]){t.appendChild(document.createTextNode(L('باقٍ ','')));t.appendChild(h('b',{text:wText(w-r[1])}));t.appendChild(document.createTextNode(L(' لتصل إليه.',' above it.')))}
  else if(w<r[0]){t.appendChild(document.createTextNode(L('ينقصك ','')));t.appendChild(h('b',{text:wText(r[0]-w)}));t.appendChild(document.createTextNode(L(' لتصل إليه.',' below it.')))}
  else t.appendChild(document.createTextNode(L('وزنك ضمن هذا النطاق.','You are within it.')));
  return t;
}
/* kg per week over the last ~4 weeks, or null when there is too little to say */
function weightRate(ws){
  var now=Date.now(),rec=ws.filter(function(r){return r.at>=now-35*864e5});if(rec.length<2) return null;
  var f=rec[0],l=rec[rec.length-1],days=(l.at-f.at)/864e5;if(days<7) return null;
  return (l.v1-f.v1)/(days/7);
}
function monthYear(ms){return fmtDate(dk(new Date(ms)),{month:'long',year:'numeric'})}
function goalOf(pid){var g=cardOf(pid).wgoal;return g&&g.target>0&&g.mode?g:null}
function weightChart(ws,hgt,goal){
  var now=Date.now(),span={'1m':31,'3m':92,'1y':366,all:1e6}[bmiRange],pts=ws.filter(function(r){return r.at>=now-span*864e5});
  var box=h('section',{class:'card bmi-chart'});
  var d=pts.length>1?Math.round((pts[pts.length-1].v1-pts[0].v1)*100)/100:null;
  box.appendChild(h('div',{class:'row'},h('h2',{text:L('الوزن','Weight')}),d===null?null:h('span',{class:'bmi-d'+(d<0?' dn':d>0?' up':''),text:Math.abs(d)<0.05?L('بدون تغيير','No change'):(d<0?'↓ ':'↑ ')+wText(Math.abs(d))+' '+({'1m':L('خلال شهر','in a month'),'3m':L('خلال 3 أشهر','in 3 months'),'1y':L('خلال سنة','in a year'),all:L('منذ البداية','overall')}[bmiRange])})));
  box.appendChild(segOf([['1m',L('شهر','Month')],['3m',L('3 أشهر','3 months')],['1y',L('سنة','Year')],['all',L('الكل','All')]],bmiRange,function(v){bmiRange=v;render()}));
  if(pts.length<2){box.appendChild(h('p',{class:'muted',style:'margin:6px 0',text:L('سجّل وزنك مرة أخرى في هذه الفترة لترى التغيّر.','Log your weight again in this period to see the change.')}));return box}
  var vals=pts.map(function(r){return r.v1}),mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals),lim=healthyRange(hgt),lines=[];
  var showLim=null;[lim[1],lim[0]].forEach(function(x){if(showLim===null&&x>=mn-3&&x<=mx+3) showLim=x});
  if(showLim!==null) lines.push({v:showLim,c:'lim',t:(showLim===lim[1]?L('حد الوزن الطبيعي ','Healthy limit '):L('أدنى الوزن الطبيعي ','Healthy minimum '))+fmtW(showLim)});
  if(goal&&goal.mode!=='keep'&&goal.target>=mn-5&&goal.target<=mx+5&&Math.abs(goal.target-(showLim||-99))>0.3) lines.push({v:goal.target,c:'goal',t:L('هدفك ','Goal ')+fmtW(goal.target)});
  lines.forEach(function(x){mn=Math.min(mn,x.v);mx=Math.max(mx,x.v)});
  if(mx-mn<2){var c=(mx+mn)/2;mn=c-1;mx=c+1}var pad=(mx-mn)*.15;mn-=pad;mx+=pad;
  var W=330,H=140,t0=pts[0].at,t1=pts[pts.length-1].at;
  function X(t){var f=(t-t0)/(t1-t0||1);return LANG==='en'?10+f*(W-20):W-10-f*(W-20)}
  function Y(v){return 8+(mx-v)/(mx-mn)*(H-16)}
  var line=pts.map(function(r){return X(r.at).toFixed(1)+','+Y(r.v1).toFixed(1)}).join(' ');
  var svgEl=document.createElementNS('http://www.w3.org/2000/svg','svg');svgEl.setAttribute('viewBox','0 0 '+W+' '+H);svgEl.setAttribute('class','bmi-svg');svgEl.setAttribute('aria-hidden','true');
  var last=pts[pts.length-1],html='';
  lines.forEach(function(x){html+='<line class="'+x.c+'" x1="0" x2="'+W+'" y1="'+Y(x.v).toFixed(1)+'" y2="'+Y(x.v).toFixed(1)+'"/>'});
  html+='<polygon class="ar" points="'+X(t0).toFixed(1)+','+H+' '+line+' '+X(t1).toFixed(1)+','+H+'"/><polyline class="l1" points="'+line+'"/>';
  pts.forEach(function(r,i){if(i<pts.length-1) html+='<circle class="pt" cx="'+X(r.at).toFixed(1)+'" cy="'+Y(r.v1).toFixed(1)+'" r="3"/>'});
  html+='<circle class="end" cx="'+X(last.at).toFixed(1)+'" cy="'+Y(last.v1).toFixed(1)+'" r="5"/>';
  svgEl.innerHTML=html;
  var wrap=h('div',{class:'bmi-plot',role:'img','aria-label':L('الوزن من ','Weight from ')+fmtW(pts[0].v1)+L(' إلى ',' to ')+wText(last.v1)},svgEl);
  lines.forEach(function(x){wrap.appendChild(h('span',{class:'bmi-lim '+x.c,style:'top:'+(Y(x.v)/H*100+2)+'%',text:x.t}))});
  box.appendChild(wrap);
  var o={month:'short'};if(bmiRange==='1m') o.day='numeric';if(bmiRange==='all'||bmiRange==='1y') o.year='2-digit';
  box.appendChild(h('div',{class:'bmi-ax'},h('span',{text:fmtDate(dk(new Date(t0)),o)}),h('span',{text:fmtDate(dk(new Date(t1)),o)})));
  return box;
}
/* ---- alerts that only appear when something happened ---- */
function weightAlerts(pid){
  var c=cardOf(pid),ws=weightsOf(pid),seen=c.wseen||{},out=[],now=Date.now();
  var l=ws[ws.length-1];
  if(l&&l.at>=now-7*864e5&&seen.rapid!==l.id){
    var prior=ws.filter(function(r){return r.at<l.at&&r.at>=l.at-7*864e5});
    if(prior.length){var mn=Math.min.apply(null,prior.map(function(r){return r.v1}));
      if(l.v1-mn>=2) out.push({k:'rapid',id:l.id,ic:'alert',cls:'warn',title:L('زاد وزنك ','You gained ')+wText(l.v1-mn)+L(' خلال أسبوع',' in a week'),
        body:L('الزيادة السريعة قد تكون احتباس سوائل. إذا صاحبها تورم في القدمين أو ضيق في النفس فتواصل مع طبيبك.','Fast gain can be fluid. If you also have swollen feet or shortness of breath, contact your doctor.')})}
  }
  var best=null;
  S.meds.forEach(function(m){
    if((m.pid||'')!==(pid||'')||!m.start||(seen.med||{})[m.id]) return;
    var st=parseDk(m.start).getTime();if(st>now-28*864e5||st<now-365*864e5) return;
    var before=ws.filter(function(r){return r.at<=st+864e5&&r.at>=st-60*864e5}).pop(),after=ws.filter(function(r){return r.at>=st+21*864e5}).pop();
    if(!before||!after) return;var d=after.v1-before.v1;
    if(Math.abs(d)>=2&&Math.abs(d)/before.v1>=0.03&&(!best||st>best.st)) best={m:m,d:d,st:st};
  });
  if(best) out.push({k:'med',id:best.m.id,ic:'pill',cls:'info',title:L('تغيّر وزنك منذ بدأت «','Your weight changed since you started ')+iso(best.m.name)+L('»',''),
    body:(best.d<0?L('نقص ','Down '):L('زاد ','Up '))+wText(Math.abs(best.d))+L(' منذ ',' since ')+fmtDate(best.m.start,{day:'numeric',month:'long'})+L('. أحيانًا يكون للأدوية أثر على الوزن، فاذكر ذلك لطبيبك في الزيارة القادمة.','. Medicines sometimes affect weight, so mention it to your doctor at the next visit.'),report:true});
  return out;
}
function dismissAlert(pid,a){var c=cardOf(pid);c.wseen=c.wseen||{};if(a.k==='rapid') c.wseen.rapid=a.id;else{c.wseen.med=c.wseen.med||{};c.wseen.med[a.id]=true}commit()}
function goalCard(now,ws){
  var g=goalOf(HP),cur=now.w.v1,r=healthyRange(now.h);
  if(!g) return h('button',{type:'button',class:'card wgoal-add',onclick:function(){openGoal()}},tile('flag','#0b6b63'),h('span',{class:'info'},h('b',{text:L('حدّد هدفًا لوزنك','Set a weight goal')}),h('span',{class:'muted',text:L('نتابع تقدّمك ونقدّر متى تصل.','We follow your progress and estimate when you will get there.')})),svg('chev','chev'));
  var box=h('section',{class:'card wgoal'});
  var modeT={lose:L('إنقاص ','Lose ')+wText(g.pace||0.5)+L(' أسبوعيًا',' a week'),gain:L('زيادة ','Gain ')+wText(g.pace||0.25)+L(' أسبوعيًا',' a week'),keep:L('الحفاظ على وزنك','Keep your weight')}[g.mode];
  box.appendChild(h('div',{class:'wg-top'},tile('flag','#0b6b63'),h('span',{class:'info'},h('b',{text:g.mode==='keep'?L('هدفك ','Goal ')+wText(g.target)+L(' تقريبًا',' or so'):L('هدفك ','Goal ')+wText(g.target)}),h('span',{class:'muted',text:modeT})),
    h('button',{type:'button',class:'btn sm ghost',onclick:function(){openGoal()}},L('تعديل','Edit'))));
  var rate=weightRate(ws);
  if(g.mode==='keep'){
    var off=cur-g.target,ok=Math.abs(off)<=2;
    box.appendChild(h('div',{class:'bmi-note'},ok?L('وزنك ثابت قريب من هدفك. استمر على عاداتك.','Your weight is steady near your goal. Keep it up.'):
      (off>0?L('زاد وزنك ','You are ')+wText(off)+L(' عن هدفك. ارجع لعاداتك قبل أن تزيد أكثر.',' above your goal. Get back to your habits before it grows.'):L('نقص وزنك ','You are ')+wText(-off)+L(' عن هدفك.',' below your goal.'))));
    return box;
  }
  var dir=g.mode==='lose'?-1:1,total=Math.abs(g.target-g.start),done=dir*(cur-g.start),left=dir*(g.target-cur);
  if(left<=0.05){box.appendChild(h('div',{class:'bmi-note ok'},h('b',{text:L('وصلت إلى هدفك. ','You reached your goal. ')}),L('يمكنك أن تجعل هدفك الآن الحفاظ على هذا الوزن.','You can switch your goal to keeping this weight.')));
    box.appendChild(h('button',{type:'button',class:'btn soft',onclick:function(){var c=cardOf(HP);c.wgoal={mode:'keep',target:Math.round(cur*10)/10,start:cur,startAt:Date.now()};commit()}},L('اجعل هدفي الحفاظ عليه','Make keeping it my goal')));return box}
  var pc=total>0?Math.max(0,Math.min(1,done/total)):0;
  box.appendChild(h('div',{class:'wg-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(pc*100)),'aria-label':L('التقدّم نحو الهدف','Progress to goal')},h('span',{style:'width:'+(pc*100)+'%'})));
  box.appendChild(h('div',{class:'wg-row'},h('span',null,L('قطعت ','Done '),h('b',{text:fmtW(Math.max(0,done))}),L(' من ',' of ')+wText(total)),h('span',{class:'muted'},L('باقٍ ','Left '),h('b',{class:'ink',text:wText(left)}))));
  var note;
  if(rate!==null&&dir*rate>=0.05){var wk=left/Math.abs(rate);note=L('معدلك آخر 4 أسابيع ','Your pace over 4 weeks is ')+(rate<0?'−':'+')+wText(Math.abs(rate))+L(' أسبوعيًا. ',' a week. ')+(wk<=260?L('بهذا المعدل تصل تقريبًا في ','At this pace you will get there around ')+monthYear(Date.now()+wk*7*864e5)+'.':'')}
  else if(rate!==null&&dir*rate<-0.05) note=L('وزنك يتحرك عكس هدفك في آخر 4 أسابيع. ألقِ نظرة على النصائح.','Your weight has moved away from your goal over the last 4 weeks. Have a look at the tips.');
  else {var wk2=left/(g.pace||0.5);note=L('بالسرعة التي اخترتها تصل تقريبًا في ','At the pace you chose you will get there around ')+monthYear(Date.now()+wk2*7*864e5)+'.'}
  box.appendChild(h('div',{class:'bmi-note wg-n'},svg('clock'),h('span',{text:note})));
  return box;
}
function tipsModeFor(now){var g=goalOf(HP);if(now&&now.skip) return 'keep';if(g) return g.mode;if(!now) return 'keep';return now.cat.k==='u'?'gain':now.cat.k==='n'?'keep':'lose'}
var tipsMode=null;
function bmiView(root){
  var hgt=heightOf(HP),ws=weightsOf(HP),now=bmiNow(HP);
  if(!now){bmiStart(root,hgt,ws);return}
  var w=now.w,prev=ws.length>1?ws[ws.length-2]:null,skip=now.skip;
  weightAlerts(HP).forEach(function(a){
    root.appendChild(h('section',{class:'walert '+a.cls},svg(a.ic),h('div',{class:'info'},h('b',{text:a.title}),h('span',{text:a.body}),
      h('div',{class:'row'},h('button',{type:'button',class:'btn sm ghost',onclick:function(){dismissAlert(HP,a)}},L('فهمت','Got it')),
        a.report?h('button',{type:'button',class:'btn sm ghost',onclick:function(){repPerson=HP;openReport()}},L('تقرير للطبيب','Doctor report')):null))));
  });
  root.appendChild(h('section',{class:'card bmi-hero'},
    h('div',{class:'row'},h('span',{class:'muted',text:L('مؤشر كتلة الجسم','Body mass index')}),h('span',{class:'small muted',text:relDays(diffDays(today(),dk(new Date(w.at))))})),
    h('div',{class:'bmi-big'},h('b',{dir:'ltr',text:fmtBmi(now.bmi)}),skip?null:h('span',{class:'bmi-pill',style:'--c:var(--bmi-'+now.cat.k+')',text:now.cat.n})),
    skip?h('div',{class:'bmi-note',text:skip}):bmiGauge(now.bmi),
    skip?null:rangeText(w.v1,hgt)));
  if(!skip) root.appendChild(goalCard(now,ws));
  wpSection(root);
  var dlt=prev?Math.round((w.v1-prev.v1)*100)/100:null;
  root.appendChild(h('div',{class:'bmi-stats'},
    h('button',{type:'button',class:'bmi-st',onclick:function(){openWeight(w.id)}},h('span',{class:'row'},tile('scale','#0b6b63')),h('span',{class:'muted',text:L('الوزن','Weight')}),
      h('span',null,h('b',{dir:'ltr',text:fmtW(w.v1)}),' ',h('span',{class:'muted',text:wUnit()})),
      h('span',{class:'bmi-d'+(dlt<0?' dn':dlt>0?' up':''),text:dlt===null?L('أول قياس','First entry'):Math.abs(dlt)<0.05?L('مثل آخر قياس','Same as last time'):(dlt<0?'↓ ':'↑ ')+fmtW(Math.abs(dlt))+L(' عن آخر قياس',' since last')})),
    h('button',{type:'button',class:'bmi-st',onclick:function(){openHeight()}},h('span',{class:'row'},tile('ruler','#7c3aed'),h('span',{class:'lnk',text:L('تعديل','Edit')})),h('span',{class:'muted',text:L('الطول','Height')}),
      h('span',null,h('b',{dir:'ltr',text:imperial()?hText(hgt):String(Math.round(hgt))}),imperial()?null:' ',imperial()?null:h('span',{class:'muted',text:L('سم','cm')})),
      h('span',{class:'bmi-d',text:cardOf(HP).heightAt?L('سُجّل في ','Set ')+fmtDate(cardOf(HP).heightAt,{month:'long',year:'numeric'}):''}))));
  var tm=tipsModeFor(now),tn=TIPS[tm].length;
  root.appendChild(h('button',{type:'button',class:'card tips-in',onclick:function(){tipsMode=tm;healthView='wtips';render();window.scrollTo(0,0)}},tile('bulb','#b45309'),
    h('span',{class:'info'},h('b',{text:{lose:L('نصائح لإنقاص الوزن','Tips to lose weight'),gain:L('نصائح لزيادة الوزن','Tips to gain weight'),keep:L('نصائح للحفاظ على وزنك','Tips to keep your weight')}[tm]}),
      h('span',{class:'muted',text:L(countWord(tn,'نصيحة واحدة','نصيحتان','نصائح','نصيحة')+' عملية، ومتى تراجع الطبيب',tn+' practical tips, and when to see a doctor')})),svg('chev','chev')));
  root.appendChild(weightChart(ws,hgt,skip?null:goalOf(HP)));
  var list=h('section',{class:'card bmi-list'},h('div',{class:'row'},h('h2',{text:L('آخر القياسات','Recent entries')}),
    ws.length>4?h('button',{type:'button',class:'btn sm ghost',onclick:function(){healthView='results';labKind='readings';resTab='readings';render();window.scrollTo(0,0)}},L('الكل ('+ws.length+')','All ('+ws.length+')')):null));
  ws.slice(-4).reverse().forEach(function(r){
    var ix=ws.indexOf(r),pr=ix>0?ws[ix-1]:null,dd=pr?Math.round((r.v1-pr.v1)*100)/100:null;
    list.appendChild(h('button',{type:'button',class:'bmi-row',onclick:function(){openWeight(r.id)}},h('span',{class:'bmi-rd',text:fmtDate(dk(new Date(r.at)),{day:'numeric',month:'long'})}),
      dd===null||Math.abs(dd)<0.05?h('span'):h('span',{class:'bmi-d'+(dd<0?' dn':' up'),dir:'ltr',text:(dd<0?'↓ ':'↑ ')+fmtW(Math.abs(dd))}),
      h('span',{class:'bmi-rv'},h('b',{dir:'ltr',text:fmtW(r.v1)}),' ',h('span',{class:'muted',text:wUnit()}))));
  });
  root.appendChild(list);
  root.appendChild(weightSettings());
  root.appendChild(h('p',{class:'small muted',style:'margin:0 4px;line-height:1.7',text:L('المؤشر تقدير عام للبالغين، ولا يفرّق بين العضل والدهون.','BMI is a rough guide for adults and does not tell muscle from fat.')}));
  root.appendChild(h('div',{class:'bmi-cta'},h('button',{type:'button',class:'btn primary block',onclick:function(){openWeight()}},svg('plus'),L('سجّل وزنك','Log your weight'))));
}
function wdLong(i){var d=new Date(2024,0,7+i);return d.toLocaleDateString(LOC,{weekday:'long'})}
function weightSettings(){
  var c=cardOf(HP),rm=c.wrem||{},on=!!rm.on,day=rm.day==null?5:rm.day,tm=rm.time||'08:00';
  var sw=h('input',{type:'checkbox',id:'wrem',role:'switch',checked:on,onchange:function(e){var cc=cardOf(HP);cc.wrem={on:e.target.checked,day:day,time:tm};commit()}});
  return h('section',{class:'card wset'},
    h('div',{class:'ws-row'},svg('bell'),h('button',{type:'button',class:'info',disabled:!on,onclick:function(){openWeightRem()}},h('b',{text:L('تذكير بالوزن','Weigh-in reminder')}),
      h('span',{class:'muted',text:on?L('كل '+WDS[day],'Every '+wdLong(day))+' · '+fmtTime(tm):L('مرة أسبوعيًا، في اليوم والوقت الذي تختاره','Once a week, on the day and time you choose')})),
      h('label',{class:'switch','aria-label':L('تذكير بالوزن','Weigh-in reminder')},sw)),
    h('div',{class:'ws-row'},svg('scale'),h('b',{class:'info',text:L('الوحدات','Units')}),
      segOf([['metric',L('كجم · سم','kg · cm')],['imperial',L('رطل · قدم','lb · ft')]],imperial()?'imperial':'metric',function(v){S.settings.units=v;commit()})));
}
function openWeightRem(){
  var c=cardOf(HP),rm=c.wrem||{on:true,day:5,time:'08:00'},o={day:rm.day==null?5:rm.day,time:rm.time||'08:00'};
  var tm=h('input',{type:'time',id:'wr-t',value:o.time});tm.addEventListener('input',function(){o.time=tm.value});
  var days=h('div',{class:'wr-days',role:'group','aria-label':L('اليوم','Day')});
  [6,0,1,2,3,4,5].forEach(function(i){days.appendChild(h('button',{type:'button','aria-pressed':o.day===i?'true':'false',onclick:function(e){o.day=i;Array.prototype.forEach.call(days.children,function(b){b.setAttribute('aria-pressed','false')});e.currentTarget.setAttribute('aria-pressed','true')}},WDS[i]))});
  openSheet(h('h2',{text:L('تذكير بالوزن','Weigh-in reminder')}),
    h('p',{class:'small muted',style:'margin:0',text:L('القياس في نفس اليوم والوقت كل أسبوع، قبل الفطور، يجعل المقارنة أدق.','Weighing on the same day and time each week, before breakfast, makes the comparison fairer.')}),
    h('div',{class:'field'},h('span',{class:'lbl',text:L('اليوم','Day')}),days),
    h('div',{class:'field'},h('label',{for:'wr-t',text:L('الوقت','Time')}),tm),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
      if(!/^\d\d:\d\d$/.test(o.time)) return;c.wrem={on:true,day:o.day,time:o.time};closeSheet();commit();toast(L('سيصلك التذكير كل '+WDS[o.day],'You will be reminded every '+wdLong(o.day)))}},L('حفظ','Save'))));
}
function weightRemItems(push){
  ['' ].concat(S.people.map(function(p){return p.id})).forEach(function(pid){
    var rm=cardOf(pid).wrem;if(!rm||!rm.on) return;
    var t=today(),who=pid?' ('+pName(pid)+')':'';
    for(var i=0;i<56;i++){var d=addDays(t,i);if(parseDk(d).getDay()!==rm.day) continue;
      push('wt|'+(pid||'_me')+'|'+d,atMs(d,rm.time||'08:00'),L('وقت قياس الوزن','Time to weigh in')+who,L('قِس وزنك قبل الفطور، ثم سجّله في «الوزن والكتلة».','Weigh yourself before breakfast, then log it in Weight & BMI.'))}
  });
}
function numIn(id,val,ph){return h('input',{type:'number',inputmode:'decimal',id:id,value:val==null?'':String(val),placeholder:ph||''})}
function bmiStart(root,hgt,ws){
  var lw=ws[ws.length-1];
  root.appendChild(h('div',{class:'bmi-intro'},h('span',{class:'bi-ic'},svg('scale')),h('h2',{text:L('تابع وزنك ومؤشر كتلتك','Track your weight and BMI')}),
    h('p',{class:'muted',text:L('أدخل طولك مرة واحدة، ثم سجّل وزنك متى شئت. نحسب المؤشر ونرسم تغيّره مع الوقت.','Enter your height once, then log your weight whenever you like. We work out the BMI and chart it over time.')})));
  var hi=heightInput('bmi-h',hgt),wi=numIn('bmi-w',lw?fmtW(lw.v1):'',imperial()?'154':'70'),err=h('div',{class:'err',role:'alert'});
  root.appendChild(h('section',{class:'card stack'},hi.el,
    h('div',{class:'field'},h('label',{for:'bmi-w',text:L('الوزن','Weight')+' ('+wUnit()+')'}),wi),err,
    h('button',{type:'button',class:'btn primary block',onclick:function(){
      var hv=hi.get(),wv=wFrom(parseFloat(wi.value));
      if(!(hv>=40&&hv<=250)){err.textContent=HEIGHT_ERR();hi.input.focus();return}
      if(!(wv>=2&&wv<=400)){err.textContent=L('تأكد من رقم الوزن.','Check the weight.');wi.focus();return}
      var c=cardOf(HP);c.height=Math.round(hv*10)/10;c.heightAt=today();
      if(!lw||Math.abs(lw.v1-wv)>0.04) S.readings.push({id:uid(),pid:HP,type:'weight',v1:Math.round(wv*100)/100,v2:null,v3:null,ctx:null,note:'',at:Date.now()});
      commit();toast(L('حفظت الطول والوزن','Height and weight saved'));
    }},L('احسب وابدأ المتابعة','Work it out and start'))));
  root.appendChild(h('div',{class:'seg-wrap'},segOf([['metric',L('كجم · سم','kg · cm')],['imperial',L('رطل · قدم','lb · ft')]],imperial()?'imperial':'metric',function(v){S.settings.units=v;commit()})));
  root.appendChild(h('p',{class:'small muted',style:'margin:0 4px;line-height:1.7',text:L('المؤشر تقدير عام للبالغين، ولا يفرّق بين العضل والدهون. للأطفال واليافعين يُقرأ حسب العمر، وأثناء الحمل يُتابع الوزن مع الطبيب.','BMI is a rough guide for adults and does not tell muscle from fat. For children it is read by age, and in pregnancy weight is followed with the doctor.')}));
}
function openHeight(){
  var c=cardOf(HP),hi=heightInput('bmi-h2',c.height),err=h('div',{class:'err',role:'alert'});
  openSheet(h('h2',{text:L('الطول','Height')}),hi.el,err,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
      var v=hi.get();if(!(v>=40&&v<=250)){err.textContent=HEIGHT_ERR();return}
      c.height=Math.round(v*10)/10;c.heightAt=today();closeSheet();commit();toast(L('حفظت الطول','Height saved'))}},L('حفظ','Save'))));
  setTimeout(function(){hi.input.focus()},50);
}
/* new entry, or edit/delete an existing one */
function openWeight(id){
  var ws=weightsOf(HP),x=id?byId(S.readings,id):null,lw=ws[ws.length-1],c=cardOf(HP),n=x?new Date(x.at):new Date();
  var start=x?x.v1:(lw?lw.v1:70);
  var o={date:dk(n),time:pad(n.getHours())+':'+pad(n.getMinutes())};
  var big=h('input',{type:'number',inputmode:'decimal',class:'bmi-in',id:'bmi-v',step:'0.1',value:fmtW(start),'aria-label':L('الوزن','Weight')+' ('+wUnit()+')'});
  var prev=h('div',{class:'bmi-prev'}),err=h('div',{class:'err',role:'alert'}),hi=heightInput('bmi-hh',c.height);
  function upd(){var v=wFrom(parseFloat(big.value)),hv=hi.get();prev.textContent='';prev.hidden=true;
    if(v>=2&&v<=400&&hv>=40&&hv<=250){var b=v/Math.pow(hv/100,2),k=bmiCat(b),sk=bmiSkip(HP);prev.hidden=false;prev.style.setProperty('--c','var(--bmi-'+k.k+')');
      prev.textContent=L('مؤشر الكتلة ','BMI ')+(x?'':L('سيصبح ','will be '))+fmtBmi(b)+(sk?'':' · '+k.n)}}
  function step(d){var v=parseFloat(big.value);if(!(v>0)) v=wU(start);big.value=String(Math.round((v+d)*10)/10);upd()}
  big.addEventListener('input',upd);(hi.inputs||[hi.input]).forEach(function(i){i.addEventListener('input',upd)});
  var dt=h('input',{type:'date',id:'bmi-d',value:o.date,max:today()}),tm=h('input',{type:'time',id:'bmi-t',value:o.time});
  dt.addEventListener('input',function(){o.date=dt.value});tm.addEventListener('input',function(){o.time=tm.value});
  var stepv=imperial()?0.2:0.1;
  openSheet(h('h2',{text:x?L('تعديل الوزن','Edit weight'):L('سجّل وزنك','Log your weight')}),
    h('div',{class:'bmi-step'},h('button',{type:'button',class:'bmi-sb','aria-label':L('زيادة ','Add ')+stepv,onclick:function(){step(stepv)}},svg('plus')),
      h('div',{class:'bmi-val'},big,h('span',{class:'muted',text:wUnit()})),
      h('button',{type:'button',class:'bmi-sb','aria-label':L('إنقاص ','Take away ')+stepv,onclick:function(){step(-stepv)}},svg('minus'))),
    lw&&!x?h('p',{class:'small muted',style:'text-align:center;margin:0',text:L('آخر قياس ','Last ')+wText(lw.v1)+' · '+fmtDate(dk(new Date(lw.at)),{day:'numeric',month:'long'})}):null,
    h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'bmi-d',text:L('التاريخ','Date')}),dt),h('div',{class:'field'},h('label',{for:'bmi-t',text:L('الوقت','Time')}),tm)),
    hi.el,prev,err,
    x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){closeSheet();var keep=clone(x);S.readings=S.readings.filter(function(y){return y.id!==x.id});commit();
      toast(L('حذفت القياس','Entry deleted'),L('تراجع','Undo'),function(){S.readings.push(keep);commit()})}},svg('trash'),L('حذف','Delete')):null,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
      var v=wFrom(parseFloat(big.value)),hv=hi.get();
      if(!(v>=2&&v<=400)){err.textContent=L('تأكد من رقم الوزن.','Check the weight.');return}
      if(!isNaN(hv)&&!(hv>=40&&hv<=250)){err.textContent=HEIGHT_ERR();return}
      if(!/^\d{4}-\d\d-\d\d$/.test(o.date)||!/^\d\d:\d\d$/.test(o.time)){err.textContent=L('اختر التاريخ والوقت.','Choose the date and time.');return}
      if(hv&&Math.abs(hv-(c.height||0))>0.5){c.height=Math.round(hv*10)/10;c.heightAt=today()}
      var val=Math.round(v*100)/100;
      if(x){x.v1=val;x.at=atMs(o.date,o.time)} else S.readings.push({id:uid(),pid:HP,type:'weight',v1:val,v2:null,v3:null,ctx:null,note:'',at:atMs(o.date,o.time)});
      closeSheet();commit();toast(L('حفظت الوزن','Weight saved'))}},L('حفظ','Save'))));
  upd();
}
/* ---- goal ---- */
var PACES={lose:[0.25,0.5,0.75],gain:[0.25,0.5]};
function openGoal(){
  var now=bmiNow(HP);if(!now) return;
  var c=cardOf(HP),g=goalOf(HP),cur=now.w.v1,r=healthyRange(now.h),under=cur<=r[0];
  function defTarget(m){if(m==='lose') return Math.max(r[0],cur>r[1]?Math.max(r[1],cur-10):cur-2);if(m==='gain') return cur<r[0]?r[0]:cur+3;return cur}
  var o={mode:g?g.mode:(under?'gain':now.cat.k==='n'?'keep':'lose')};
  o.target=g&&g.mode===o.mode?g.target:defTarget(o.mode);o.pace=g&&g.pace?g.pace:0.5;if(under&&o.mode==='lose'){o.mode='gain';o.target=defTarget('gain')}
  function draw(){
    var inc=imperial()?1/2.20462:0.5;
    var big=h('input',{type:'number',inputmode:'decimal',class:'bmi-in',id:'wg-v',step:'0.5',value:fmtW(o.target),'aria-label':L('الوزن الذي تريده','Target weight')+' ('+wUnit()+')'});
    var info=h('span',{class:'muted'}),eta=h('div',{class:'bmi-note'}),err=h('div',{class:'err',role:'alert'});
    function upd(){var t=wFrom(parseFloat(big.value));info.textContent=wUnit()+(t>0?' · '+L('المؤشر ','BMI ')+fmtBmi(t/Math.pow(now.h/100,2)):'');
      eta.textContent='';if(!(t>0)) return;
      if(o.mode==='keep'){eta.textContent=L('نتابع وزنك وننبهك إذا ابتعدت عنه أكثر من ','We will tell you if you move more than ')+wText(2)+'.';return}
      var left=o.mode==='lose'?cur-t:t-cur;if(left<=0) return;var wk=Math.ceil(left/o.pace);
      eta.appendChild(document.createTextNode(L('تصل تقريبًا في ','You would get there around ')));eta.appendChild(h('b',{text:monthYear(Date.now()+wk*7*864e5)}));
      eta.appendChild(document.createTextNode(' ('+L(countWord(wk,'أسبوع واحد','أسبوعان','أسابيع','أسبوعًا'),wk+' weeks')+'). '+(o.mode==='lose'?L('الإنقاص الآمن بين ربع كيلو وكيلو في الأسبوع.','A safe pace is a quarter to one kilo a week.'):L('الزيادة الصحية بين ربع ونصف كيلو في الأسبوع.','A healthy pace is a quarter to half a kilo a week.'))))}
    big.addEventListener('input',function(){o.target=wFrom(parseFloat(big.value));upd()});
    function step(d){var v=parseFloat(big.value)||wU(o.target);big.value=String(Math.round((v+d)*10)/10);o.target=wFrom(parseFloat(big.value));upd()}
    var modes=[['lose',L('إنقاص','Lose')],['keep',L('الحفاظ','Keep')],['gain',L('زيادة','Gain')]].filter(function(m){return !(under&&m[0]==='lose')});
    var paces=o.mode==='keep'?null:h('div',{class:'wg-paces',role:'group','aria-label':L('السرعة','Pace')});
    if(paces) PACES[o.mode].forEach(function(p){paces.appendChild(h('button',{type:'button','aria-pressed':Math.abs(o.pace-p)<0.01?'true':'false',onclick:function(){o.pace=p;draw()}},h('b',{dir:'ltr',text:imperial()?String(Math.round(p*2.20462*2)/2):String(p)}),h('span',{text:wUnit()+L('/أسبوع','/week')})))});
    if(o.mode!=='keep'&&PACES[o.mode].indexOf(o.pace)<0) o.pace=0.5;
    openSheet(h('h2',{text:L('هدف الوزن','Weight goal')}),
      segOf(modes,o.mode,function(v){o.mode=v;o.target=defTarget(v);if(v==='gain'&&o.pace>0.5) o.pace=0.5;draw()}),
      under?h('p',{class:'small muted',style:'margin:0',text:L('وزنك أقل من الطبيعي لطولك، لذا لا نقترح هدفًا للإنقاص.','Your weight is below the healthy range for your height, so we do not offer a weight-loss goal.')}):null,
      o.mode==='keep'?h('p',{class:'small muted',style:'margin:0;text-align:center',text:L('الوزن الذي تريد الحفاظ عليه','The weight you want to keep')}):
      h('p',{class:'small muted',style:'margin:0;text-align:center',text:L('الوزن الذي تريده','The weight you want')}),
      h('div',{class:'bmi-step'},h('button',{type:'button',class:'bmi-sb','aria-label':L('زيادة','More'),onclick:function(){step(imperial()?1:0.5)}},svg('plus')),
        h('div',{class:'bmi-val'},big,info),h('button',{type:'button',class:'bmi-sb','aria-label':L('إنقاص','Less'),onclick:function(){step(imperial()?-1:-0.5)}},svg('minus'))),
      paces?h('div',{class:'field'},h('span',{class:'lbl',text:L('بأي سرعة؟','How fast?')}),paces):null,
      eta,err,
      g?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){delete c.wgoal;closeSheet();commit();toast(L('حذفت الهدف','Goal removed'))}},svg('trash'),L('حذف الهدف','Remove goal')):null,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var t=wFrom(parseFloat(big.value));
        if(!(t>=2&&t<=400)){err.textContent=L('تأكد من رقم الوزن.','Check the weight.');return}
        if(o.mode==='lose'&&t<r[0]-0.05){err.textContent=L('هذا الهدف أقل من الوزن الطبيعي لطولك. اختر ','That is below the healthy weight for your height. Choose ')+wText(r[0])+L(' أو أكثر.',' or more.');return}
        if(o.mode==='lose'&&t>=cur){err.textContent=L('اختر وزنًا أقل من وزنك الحالي ','Choose a weight below your current ')+wText(cur)+'.';return}
        if(o.mode==='gain'&&t<=cur){err.textContent=L('اختر وزنًا أكثر من وزنك الحالي ','Choose a weight above your current ')+wText(cur)+'.';return}
        c.wgoal={mode:o.mode,target:Math.round(t*100)/100,pace:o.mode==='keep'?null:o.pace,start:g&&g.mode===o.mode&&g.start?g.start:cur,startAt:g&&g.mode===o.mode&&g.startAt?g.startAt:Date.now()};
        closeSheet();commit();toast(L('حفظت الهدف','Goal saved'))}},L('حفظ الهدف','Save goal'))));
    upd();
  }
  draw();
}
/* ---- tips ---- */
var TIPS={
 lose:[['cup','#0369a1',L('استبدل المشروبات المحلاة','Swap sugary drinks'),L('العصائر والمشروبات الغازية والقهوة المحلاة سعرات كثيرة لا تُشبع. اشرب الماء أو القهوة والشاي بلا سكر.','Juice, soft drinks and sweet coffee add calories that do not fill you. Drink water, or coffee and tea without sugar.')],
  ['plate','#15803d',L('نصف طبقك خضار','Half your plate vegetables'),L('املأ نصف الطبق بالخضار، وربعه بروتين، وربعه نشويات. تأكل أقل وتشبع أكثر.','Fill half the plate with vegetables, a quarter with protein and a quarter with starch. You eat less and feel fuller.')],
  ['egg','#b45309',L('بروتين في كل وجبة','Protein at every meal'),L('البيض والبقول والسمك والدجاج تُشبعك وقتًا أطول وتحفظ عضلاتك أثناء النزول.','Eggs, beans, fish and chicken keep you full longer and protect your muscle while you lose.')],
  ['walk','#7c3aed',L('امشِ 30 دقيقة يوميًا','Walk 30 minutes a day'),L('150 دقيقة حركة في الأسبوع تساعد على النزول والمحافظة عليه. ابدأ بعشر دقائق بعد كل وجبة.','150 minutes of activity a week helps you lose and keep it off. Start with ten minutes after each meal.')],
  ['moon','#4f46e5',L('نم 7 ساعات على الأقل','Sleep at least 7 hours'),L('قلة النوم تزيد الجوع والرغبة في الحلويات.','Short sleep makes you hungrier and craving sweets.')],
  ['clock','#0b6b63',L('كل ببطء وبلا شاشة','Eat slowly, away from screens'),L('يحتاج الشبع نحو 20 دقيقة ليصل. الأكل أمام الشاشة يجعلك تأكل أكثر دون أن تنتبه.','Fullness takes about 20 minutes to arrive. Eating in front of a screen makes you eat more without noticing.')],
  ['scale','#0b6b63',L('زن نفسك مرة أسبوعيًا','Weigh yourself weekly'),L('في نفس اليوم والوقت، قبل الفطور. الوزن يتذبذب يوميًا بسبب الماء، فلا تقلق من تغيّر يوم واحد.','Same day and time, before breakfast. Weight swings daily with water, so do not worry about one day.')]],
 gain:[['plate','#15803d',L('وجبات صغيرة متكررة','Small, frequent meals'),L('5 إلى 6 وجبات صغيرة أسهل من 3 كبيرة إذا كانت شهيتك ضعيفة.','Five or six small meals are easier than three big ones when your appetite is low.')],
  ['nut','#b45309',L('أضف سعرات مفيدة','Add good calories'),L('المكسرات وزبدة الفول السوداني والتمر وزيت الزيتون والأفوكادو ترفع السعرات بكمية صغيرة.','Nuts, peanut butter, dates, olive oil and avocado add calories in a small amount.')],
  ['cup','#0369a1',L('اشرب سعراتك','Drink your calories'),L('الحليب كامل الدسم والعصائر المخفوقة بالموز والشوفان. واشرب الماء بعد الأكل لا قبله.','Whole milk and smoothies with banana and oats. Drink water after meals, not before.')],
  ['dumb','#7c3aed',L('تمارين المقاومة','Strength training'),L('مرتين إلى ثلاث في الأسبوع، ليذهب الوزن الزائد إلى العضل لا إلى الدهون فقط.','Two or three times a week, so the extra weight goes to muscle, not only fat.')],
  ['egg','#b45309',L('بروتين في كل وجبة','Protein at every meal'),L('البيض واللبن والبقول واللحوم تبني العضل وتساعد على زيادة صحية.','Eggs, yoghurt, beans and meat build muscle and help you gain healthily.')]],
 keep:[['scale','#0b6b63',L('زن نفسك مرة أسبوعيًا','Weigh yourself weekly'),L('ملاحظة الزيادة مبكرًا، كيلو أو اثنين، أسهل بكثير من تداركها بعد أشهر.','Catching a kilo or two early is far easier than fixing it months later.')],
  ['walk','#7c3aed',L('ابقَ متحركًا','Stay active'),L('150 دقيقة حركة في الأسبوع، ولو مشيًا، تحافظ على وزنك وقلبك.','150 minutes of activity a week, even walking, keeps your weight and heart in shape.')],
  ['plate','#15803d',L('وجبات منتظمة','Regular meals'),L('تخطي الوجبات يجعلك تأكل أكثر لاحقًا. ثلاث وجبات متوازنة أسهل للمحافظة.','Skipping meals makes you eat more later. Three balanced meals are easier to keep up.')],
  ['cup','#0369a1',L('انتبه للمشروبات','Watch your drinks'),L('العصائر والمشروبات المحلاة أسهل طريق لسعرات زائدة لا تشعر بها.','Juice and sweet drinks are the easiest way to add calories you do not notice.')],
  ['moon','#4f46e5',L('نوم كافٍ','Enough sleep'),L('7 ساعات أو أكثر تساعد على ضبط الشهية.','Seven hours or more helps keep your appetite steady.')]]};
function tipsView(root){
  var now=bmiNow(HP),under=now&&now.bmi<18.5,skip=now&&now.skip;
  if(!tipsMode||(tipsMode==='lose'&&(under||skip))) tipsMode=tipsModeFor(now);
  var modes=[['lose',L('إنقاص','Lose')],['gain',L('زيادة','Gain')],['keep',L('الحفاظ','Keep')]].filter(function(m){return !(m[0]==='lose'&&(under||skip))&&!(m[0]==='gain'&&skip)});
  root.appendChild(segOf(modes,tipsMode,function(v){tipsMode=v;render()}));
  var r=now?healthyRange(now.h):null,intro;
  if(skip) intro=skip;
  else if(tipsMode==='lose') intro=now?L('وزنك ','You weigh ')+wText(now.w.v1)+(now.w.v1>r[1]?L('، والطبيعي لطولك حتى ',', and the healthy weight for your height goes up to ')+wText(r[1]):'')+L('. هدف آمن: نصف كيلو في الأسبوع.','. A safe aim is half a kilo a week.'):L('هدف آمن: نصف كيلو في الأسبوع.','A safe aim is half a kilo a week.');
  else if(tipsMode==='gain') intro=L('خطوات لزيادة صحية تذهب إلى العضل لا إلى الدهون فقط.','Steps for healthy gain that goes to muscle, not only fat.');
  else intro=L('عادات بسيطة تساعدك على البقاء في وزنك.','Simple habits that help you stay where you are.');
  root.appendChild(h('p',{style:'margin:0 4px;line-height:1.75',text:intro}));
  var card=h('section',{class:'card tips'});
  TIPS[tipsMode].forEach(function(t){card.appendChild(h('div',{class:'tip'},h('span',{class:'tip-i',style:'--c:'+t[1],'aria-hidden':'true'},svg(t[0])),h('div',{class:'info'},h('b',{text:t[2]}),h('span',{text:t[3]}))))});
  root.appendChild(card);
  var doc={lose:L('راجع الطبيب قبل البدء إذا كان عندك سكري أو أمراض قلب أو كلى، أو كنت تأخذ أدوية قد تتأثر بتغيّر الوزن.','See your doctor first if you have diabetes, heart or kidney disease, or take medicines that can be affected by weight change.'),
    gain:L('إذا نقص وزنك دون أن تقصد (5% أو أكثر خلال 6 أشهر)، فراجع الطبيب قبل أي خطة لزيادته.','If you lost weight without trying (5% or more in 6 months), see your doctor before any plan to gain.'),
    keep:L('راجع الطبيب إذا تغيّر وزنك كثيرًا دون سبب واضح، زيادة أو نقصًا.','See your doctor if your weight changes a lot, up or down, for no clear reason.')}[tipsMode];
  root.appendChild(h('section',{class:'tip-doc'},svg('steth'),h('div',{class:'info'},h('b',{text:L('متى تراجع الطبيب؟','When to see a doctor')}),h('span',{text:doc}))));
}
function readingsView(root){
  var all=S.readings.filter(mine).sort(function(a,b){return a.at-b.at});
  Object.keys(RT).forEach(function(t){
    var list=all.filter(function(r){return r.type===t}),last=list[list.length-1];
    var wk=list.filter(function(r){return r.at>=Date.now()-7*864e5});
    var avg=wk.length?Math.round(wk.reduce(function(s,r){return s+r.v1},0)/wk.length*10)/10:null;
    var avg2=t==='bp'&&wk.length?Math.round(wk.reduce(function(s,r){return s+r.v2},0)/wk.length):null;
    var card=h('section',{class:'card stack'},
      h('div',{class:'row'},h('div',null,h('h2',{text:rtName(t)}),h('span',{class:'small muted',text:rtUnit(t)})),
        h('button',{type:'button',class:'btn sm soft',onclick:function(){openReading(t)}},svg('plus'),L('قراءة','Reading'))));
    if(last){
      card.appendChild(h('div',{class:'row'},
        h('div',null,h('div',{class:'bigval',text:rVal(last)}),h('div',{class:'small muted',text:fmtDate(dk(new Date(last.at)),{day:'numeric',month:'short'})+' · '+fmtClock(new Date(last.at))+(last.ctx?' · '+L(CTX[last.ctx][0],CTX[last.ctx][1]):'')})),
        avg!==null?h('div',{style:'text-align:end'},h('div',{class:'small muted',text:L('متوسط 7 أيام','7-day average')}),h('div',{style:'font-weight:600',class:'num',text:t==='bp'?Math.round(avg)+'/'+avg2:fmtNum(avg)})):null));
      var sp=sparkline(list,t);if(sp) card.appendChild(sp);
      card.appendChild(h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start','aria-expanded':readType===t?'true':'false',onclick:function(){readType=readType===t?null:t;render()}},readType===t?L('إخفاء السجل','Hide history'):L('كل القراءات (','All readings (')+list.length+(readType===t?'':')')));
      if(readType===t){
        var box=h('div',null);
        list.slice().reverse().slice(0,40).forEach(function(r){
          box.appendChild(h('button',{type:'button',class:'detail-row',style:'width:100%;text-align:start',onclick:function(){openReading(null,r.id)}},
            h('span',null,h('b',{class:'num',text:rVal(r)}),' ',h('span',{class:'muted small',text:fmtDate(dk(new Date(r.at)),{day:'numeric',month:'short'})+' '+fmtClock(new Date(r.at))+(r.ctx?' · '+L(CTX[r.ctx][0],CTX[r.ctx][1]):'')+(r.note?' · '+r.note:'')})),
            svg('chev','chev')));
        });
        card.appendChild(box);
      }
    } else card.appendChild(h('p',{class:'small muted',text:L('لا توجد قراءات بعد.','No readings yet.')}));
    root.appendChild(card);
  });
  root.appendChild(h('p',{class:'note',text:L('سجّل القراءات كما تظهر في جهازك. طبيبك هو من يحدد المعدل المناسب لك.','Log readings exactly as your device shows them. Your doctor decides the right range for you.')}));
}

