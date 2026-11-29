/* ---------- report for the doctor ---------- */
function reportHtml(span,person,sel){
  var en=LANG==='en',t=today(),from=span.from,to=span.to,days=diffDays(from,to)+1;
  person=person||'';
  var allMeds=repMeds(span,person);
  var meds=sel?allMeds.filter(function(m){return sel.meds[m.id]}):allMeds;
  var others=sel&&sel.others?allMeds.filter(function(m){return !sel.meds[m.id]&&active(m)}):[];
  var me=true,isP=function(x){return (x.pid||'')===person};
  var c=Object.assign({},cardOf(person)||{});
  if(sel){
    if(!sel.allergies) c.allergies='';
    c.conditions=splitConds(c.conditions).filter(function(x){return sel.conds[x]}).join('، ');
    c.contactName=c.contactName&&sel.basic?c.contactName:'';c.contactPhone=c.contactPhone&&sel.basic?c.contactPhone:'';
    if(!sel.basic){c.birth='';c.blood=''}
  }
  var who=c.name||(person?pName(person):'');
  var doc=sel&&sel.doc?getDoc(sel.doc):null;
  var title=doc?L('تقرير للطبيب: ','Report for ')+docName(doc)+(doc.specialty?' ('+doc.specialty+')':''):L('تقرير الأدوية والحالة الصحية','Medication and health report');
  var css='*{box-sizing:border-box}body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,"Noto Naskh Arabic",sans-serif;color:#111;margin:0;padding:22px;font-size:12pt;line-height:1.5;background:#fff}'+
    'h1{font-size:19pt;margin:0 0 2px;color:#0b6b63}h2{font-size:13.5pt;margin:22px 0 8px;color:#0b6b63;border-bottom:2px solid #0b6b63;padding-bottom:3px}'+
    'table{width:100%;border-collapse:collapse;margin:4px 0}th,td{border:1px solid #c9d4d2;padding:5px 7px;text-align:start;vertical-align:top;font-size:10.5pt}'+
    'th{background:#eef3f2;font-weight:600}.muted{color:#555}.num{font-variant-numeric:tabular-nums;white-space:nowrap}.kv td:first-child{width:30%;color:#444}'+
    '.big{font-size:16pt;font-weight:700}.foot{margin-top:24px;font-size:9.5pt;color:#555;border-top:1px solid #ccc;padding-top:8px}@page{size:A4;margin:12mm}';
  var x='<!DOCTYPE html><html lang="'+LANG+'" dir="'+(en?'ltr':'rtl')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+css+'</style></head><body>';
  x+='<h1>'+esc(title)+'</h1><div class="muted">'+(who?esc(who)+' · ':'')+esc(L('من ','From '))+esc(fmtDate(from,{day:'numeric',month:'long',year:'numeric'}))+esc(L(' إلى ',' to '))+esc(fmtDate(to,{day:'numeric',month:'long',year:'numeric'}))+'</div>';
  if(cardFilled(c)){
    x+='<h2>'+esc(L('معلومات المريض','Patient information'))+'</h2><table class="kv">';
    [[L('الاسم','Name'),c.name],[L('الجنس','Sex'),sel&&!sel.basic?'':sexName(sexOf(person))],[L('تاريخ الميلاد','Date of birth'),birthText(c.birth)],[L('فصيلة الدم','Blood type'),c.blood?ltr(c.blood):''],[L('الحساسية','Allergies'),c.allergies],[L('الأمراض المزمنة','Conditions'),c.conditions],[L('للتواصل','Contact'),[c.contactName,c.contactPhone].filter(Boolean).join(' · ')]].forEach(function(r){
      if(r[1]) x+='<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>';
    });
    x+='</table>';
  }
  var tot={taken:0,total:0};
  x+='<h2>'+esc(L('الأدوية','Medicines'))+'</h2>';
  if(!meds.length) x+='<p class="muted">'+esc(L('لا أدوية.','No medicines.'))+'</p>';
  else{
    x+='<table><tr><th>'+esc(L('الدواء','Medicine'))+'</th><th>'+esc(L('الجرعة','Dose'))+'</th><th>'+esc(L('المواعيد','Schedule'))+'</th><th>'+esc(L('الطبيب والمستشفى','Doctor and hospital'))+'</th><th>'+esc(L('الالتزام','Adherence'))+'</th></tr>';
    meds.forEach(function(m){
      var r={taken:0,total:0};
      if(m.freq.type!=='prn') for(var i=0;i<days;i++){var s=dayStats(addDays(from,i),m.id);r.taken+=s.taken;r.total+=s.total}
      tot.taken+=r.taken;tot.total+=r.total;
      var prnN=0;if(m.freq.type==='prn') for(var j=0;j<days;j++) prnN+=prnFor(addDays(from,j),m.id).length;
      var sched=schedText(m)+(m.freq.type!=='prn'?' · '+m.times.map(fmtTime).join('، '):'');
      var status=pausedNow(m)?L('موقوف','Paused'):(m.end?courseText(m):L('منذ ','Since ')+fmtDate(m.start,{day:'numeric',month:'short',year:'numeric'}));
      x+='<tr><td><b>'+esc(m.name)+'</b>'+(m.detail?'<br>'+esc(m.detail):'')+'<br><span class="muted">'+esc(status)+'</span></td><td>'+esc(qty(m.form,m.amount))+(m.food!=='any'?'<br>'+esc(FOOD[m.food]):'')+'</td><td>'+esc(sched)+'</td><td>'+esc(linkLine(m.doctorId,m.hospitalId)||'—')+'</td><td class="num">'+
        (m.freq.type==='prn'?esc(L('عند الحاجة: ','As needed: ')+prnN+L(' مرة',' times')):(r.total?Math.round(r.taken/r.total*100)+'% ('+r.taken+'/'+r.total+')':'—'))+'</td></tr>';
    });
    x+='</table>';
    var pls=S.plans.filter(function(p){return planMeds(p).some(function(m){return meds.indexOf(m)>=0})});
    if(pls.length){
      x+='<h2>'+esc(L('الخطط العلاجية','Treatment plans'))+'</h2><table><tr><th>'+esc(L('الخطة','Plan'))+'</th><th>'+esc(L('الأمراض','Conditions'))+'</th><th>'+esc(L('الطبيب','Doctor'))+'</th><th>'+esc(L('الأدوية','Medicines'))+'</th></tr>';
      pls.forEach(function(p){x+='<tr><td><b>'+esc(p.name)+'</b><br><span class="muted">'+esc((p.start?fmtDate(p.start,{day:'numeric',month:'short',year:'numeric'}):'')+(p.end?' – '+fmtDate(p.end,{day:'numeric',month:'short',year:'numeric'}):''))+'</span></td><td>'+esc((p.conds||[]).join('، ')||'—')+'</td><td>'+esc(linkLine(p.doctorId,p.hospitalId)||'—')+'</td><td>'+esc(planMeds(p).map(function(m){return m.name}).join('، '))+'</td></tr>'});
      x+='</table>';
    }
    if(tot.total&&(!sel||sel.adh)) x+='<p><span class="big num">'+Math.round(tot.taken/tot.total*100)+'%</span> '+esc(L('الالتزام العام بالجرعات المجدولة خلال الفترة','overall adherence to scheduled doses in this period'))+' ('+tot.taken+'/'+tot.total+')</p>';
  }
  var cy=cycOf(person);
  if(cy&&cy.starts&&cy.starts.length&&(!sel||sel.cycle)){
    var cr=cycCalc(cy),lgs=cy.logs||{},pos=Object.keys(lgs).filter(function(k){return lgs[k].lh==='pos'}).sort().reverse().slice(0,4);
    x+='<h2>'+esc(L('الدورة والتبويض','Menstrual cycle and ovulation'))+'</h2><table class="kv">';
    [[L('متوسط طول الدورة','Average cycle length'),daysText(cr.avg)+(cr.lens.length<2?L(' (تقديري)',' (estimate)'):L(' · من ',' · from ')+countWord(Math.min(cr.lens.length,6),L('دورة','1 cycle'),L('دورتين','2 cycles'),L('دورات','cycles'),L('دورة','cycles')))],
     [L('مدة الدورة','Period length'),daysText(cr.plen)],
     [L('أقصر وأطول دورة','Shortest and longest cycle'),cr.lens.length?daysText(Math.min.apply(null,cr.lens))+' – '+daysText(Math.max.apply(null,cr.lens)):'—'],
     [L('آخر دورة','Last period'),cr.last?fmtDate(cr.last.s,{day:'numeric',month:'long',year:'numeric'}):'—'],
     [L('اختبار تبويض إيجابي','Positive ovulation tests'),pos.length?pos.map(function(k){return fmtDate(k,{day:'numeric',month:'short'})}).join('، '):'—'],
     [L('الدورة القادمة المتوقعة','Next period expected'),cr.late?L('متأخرة ','Late by ')+daysAcc(cr.late):fmtDate(cr.next,{day:'numeric',month:'long'})]].forEach(function(rw){x+='<tr><td>'+esc(rw[0])+'</td><td>'+esc(rw[1])+'</td></tr>'});
    x+='</table>'+cycReportExtra(cy,cr,from,to,en);
    x+='<table><tr><th>'+esc(L('بداية الدورة','Period start'))+'</th><th>'+esc(L('مدتها','Days'))+'</th><th>'+esc(L('طول الدورة','Cycle length'))+'</th><th>'+esc(L('غزير','Heavy'))+'</th></tr>';
    var inR=cr.starts.filter(function(st0){return st0.s>=from&&st0.s<=to});
    (inR.length>=2?inR:cr.starts.slice(-8)).slice().reverse().slice(0,24).forEach(function(st0){var nx=cr.starts[cr.starts.indexOf(st0)+1];
      x+='<tr><td class="num">'+esc(fmtDate(st0.s,{day:'numeric',month:'short',year:'numeric'}))+'</td><td class="num">'+(st0.e?diffDays(st0.s,st0.e)+1:'—')+'</td><td class="num">'+(nx?diffDays(st0.s,nx.s):esc(L('الحالية','current')))+'</td><td class="num">'+heavyDays(cy,st0)+'</td></tr>'});
    x+='</table>';
  }
  if(others.length){
    // a specialist still needs the full list to check interactions: names and doses only
    x+='<h2>'+esc(L('أدوية أخرى يتناولها المريض','Other medicines the patient takes'))+'</h2><table><tr><th>'+esc(L('الدواء','Medicine'))+'</th><th>'+esc(L('الجرعة والمواعيد','Dose and schedule'))+'</th></tr>';
    others.forEach(function(m){x+='<tr><td><b>'+esc(m.name)+'</b>'+(m.detail?' '+esc(m.detail):'')+'</td><td>'+esc(qty(m.form,m.amount)+' · '+schedText(m))+'</td></tr>'});
    x+='</table>';
  }
  if(me){
    var rs=S.readings.filter(function(r){return isP(r)&&r.at>=atMs(from,'00:00')&&r.at<=atMs(to,'23:59')&&(!sel||sel.rt[r.type])}).sort(function(a,b){return a.at-b.at});
    if(rs.length){
      x+='<h2>'+esc(L('القراءات','Readings'))+'</h2><table><tr><th>'+esc(L('النوع','Type'))+'</th><th>'+esc(L('العدد','Count'))+'</th><th>'+esc(L('المتوسط','Average'))+'</th><th>'+esc(L('الأدنى – الأعلى','Lowest – highest'))+'</th><th>'+esc(L('آخر قراءة','Latest'))+'</th></tr>';
      Object.keys(RT).forEach(function(k){
        var l=rs.filter(function(r){return r.type===k});if(!l.length) return;
        var a1=l.reduce(function(s,r){return s+r.v1},0)/l.length,mn=Math.min.apply(null,l.map(function(r){return r.v1})),mx=Math.max.apply(null,l.map(function(r){return r.v1}));
        var avg=k==='bp'?Math.round(a1)+'/'+Math.round(l.reduce(function(s,r){return s+r.v2},0)/l.length):fmtNum(Math.round(a1*10)/10);
        x+='<tr><td>'+esc(rtName(k))+' <span class="muted">('+esc(rtUnit(k))+')</span></td><td class="num">'+l.length+'</td><td class="num">'+esc(avg)+'</td><td class="num">'+esc(fmtNum(mn)+' – '+fmtNum(mx))+'</td><td class="num">'+esc(rVal(l[l.length-1]))+'</td></tr>';
      });
      x+='</table><table><tr><th>'+esc(L('التاريخ','Date'))+'</th><th>'+esc(L('النوع','Type'))+'</th><th>'+esc(L('القيمة','Value'))+'</th><th>'+esc(L('ملاحظة','Note'))+'</th></tr>';
      rs.slice(-25).reverse().forEach(function(r){
        x+='<tr><td class="num">'+esc(fmtDate(dk(new Date(r.at)),{day:'numeric',month:'short'})+' '+fmtClock(new Date(r.at)))+'</td><td>'+esc(rtName(r.type))+'</td><td class="num">'+esc(rVal(r))+'</td><td>'+esc([r.ctx?L(CTX[r.ctx][0],CTX[r.ctx][1]):'',r.note].filter(Boolean).join(' · '))+'</td></tr>';
      });
      x+='</table>';
    }
    var labs=S.labs.filter(function(l){return isP(l)&&l.date>=addDays(t,-365)&&(!sel||sel.labs[labKey(l,person)])}).sort(function(a,b){return a.date<b.date?1:-1}).slice(0,30);
    if(labs.length){
      x+='<h2>'+esc(L('التحاليل والأشعة (آخر سنة)','Lab tests and imaging (last year)'))+'</h2><table><tr><th>'+esc(L('التاريخ','Date'))+'</th><th>'+esc(L('الفحص','Test'))+'</th><th>'+esc(L('المكان','Where'))+'</th><th>'+esc(L('النتيجة','Result'))+'</th></tr>';
      labs.forEach(function(l){var hs=getHosp(l.hospitalId);
        x+='<tr><td class="num">'+esc(fmtDate(l.date,{day:'numeric',month:'short',year:'numeric'}))+'</td><td>'+esc(l.title)+'<br><span class="muted">'+esc(l.kind==='lab'?L('تحليل','Lab'):L('أشعة','Imaging'))+'</span></td><td>'+esc(hs?hs.name:'—')+'</td><td style="white-space:pre-wrap">'+esc(l.result||'—')+'</td></tr>';
      });
      x+='</table>';
    }
    var syms=S.symptoms.filter(function(x){return isP(x)&&x.at>=atMs(from,'00:00')&&x.at<=atMs(to,'23:59')&&(!sel||(sel.syms&&(!x.medId||sel.meds[x.medId])))}).sort(function(a,b){return b.at-a.at});
    if(syms.length){
      x+='<h2>'+esc(L('الأعراض والآثار الجانبية','Symptoms and side effects'))+'</h2><table><tr><th>'+esc(L('التاريخ','Date'))+'</th><th>'+esc(L('العرض','Symptom'))+'</th><th>'+esc(L('الشدة','Severity'))+'</th><th>'+esc(L('الدواء المشتبه','Suspected medicine'))+'</th></tr>';
      syms.slice(0,30).forEach(function(y){var mm=getMed(y.medId);x+='<tr><td class="num">'+esc(fmtDate(dk(new Date(y.at)),{day:'numeric',month:'short'})+' '+fmtClock(new Date(y.at)))+'</td><td>'+esc(y.name)+(y.note?'<br><span class="muted">'+esc(y.note)+'</span>':'')+'</td><td>'+esc(sevText(y.sev))+'</td><td>'+esc(mm?mm.name:'—')+'</td></tr>'});
      x+='</table>';
    }
    var up=S.appts.filter(function(a){return isP(a)&&a.date>=t&&(!sel||(sel.appts&&(!sel.doc||a.doctorId===sel.doc)))}).sort(function(a,b){return apptAt(a)-apptAt(b)});
    if(up.length){
      x+='<h2>'+esc(L('المواعيد القادمة','Upcoming appointments'))+'</h2><table>';
      up.forEach(function(a){var d=getDoc(a.doctorId),hs=apptHosp(a);
        x+='<tr><td class="num">'+esc(fmtDate(a.date,{weekday:'short',day:'numeric',month:'short'})+' '+fmtTime(a.time))+'</td><td>'+esc([d?docName(d):'',hs?hs.name:'',a.reason].filter(Boolean).join(' · '))+(a.q?'<br><span class="muted">'+esc(L('أسئلتي: ','My questions: ')+a.q.split('\n').filter(function(y){return y.trim()}).join(' · '))+'</span>':'')+'</td></tr>';
      });
      x+='</table>';
    }
  }
  x+='<div class="foot">'+esc(L('أُعدّ هذا التقرير من تطبيق دوائي في ','Generated by the Dawai app on '))+esc(fmtDate(t,{day:'numeric',month:'long',year:'numeric'}))+'. '+esc(L('البيانات مسجّلة من المريض نفسه.','The data was entered by the patient.'))+'</div></body></html>';
  return x;
}
var repRange={k:30,from:'',to:''},repPerson=null;
/* extra cycle details for the doctor: a chart of cycle lengths, heavy days, repeating symptoms, contraception, pregnancy */
function heavyDays(cy,st0){var n=0,e=st0.e||addDays(st0.s,9);for(var d=st0.s;d<=e;d=addDays(d,1)){var lg=(cy.logs||{})[d];if(lg&&lg.flow==='heavy') n++}return n}
function symPatterns(cy,from,to){
  var starts=(cy.starts||[]).map(function(x){return x.s}).sort(),lg=cy.logs||{},R={};
  Object.keys(lg).forEach(function(k){if(k<from||k>to) return;(lg[k].sym||[]).forEach(function(sy){
    var nx=starts.filter(function(s0){return s0>k})[0],pv=starts.filter(function(s0){return s0<=k}).pop()||'';
    var r=R[sy]=R[sy]||{n:0,cyc:{},pre:[]};r.n++;r.cyc[pv]=1;if(nx&&diffDays(k,nx)<=7) r.pre.push(diffDays(k,nx));
  })});
  return Object.keys(R).map(function(k){var r=R[k],nc=Object.keys(r.cyc).length,pre=r.pre.sort(function(a,b){return a-b}),med=pre.length?pre[Math.floor(pre.length/2)]:null;
    return {k:k,n:r.n,cycles:nc,before:pre.length*2>=r.n&&med?med:null}}).sort(function(a,b){return b.cycles-a.cycles||b.n-a.n});
}
function symPatternText(p,rec){
  var b='';
  if(rec&&p.before) b=LANG==='en'?', usually '+daysText(p.before)+' before the period':(p.before===1?'، غالبًا قبل الدورة بيوم':(p.before===2?'، غالبًا قبل الدورة بيومين':'، غالبًا قبل الدورة بـ'+p.before+' أيام'));
  return optName(CSYM,p.k)+' ('+(rec?countWord(p.cycles,L('دورة واحدة','1 cycle'),L('دورتان','2 cycles'),L('دورات','cycles'),L('دورة','cycles')):timesText(p.n))+b+')';
}
function cycReportExtra(cy,cr,from,to,en){
  var x='',st=cr.starts.filter(function(s0){return s0.s>=from&&s0.s<=to}),lens=[];
  var src=st.length>=2?st:cr.starts.slice(-7);
  src.forEach(function(s0){var i=cr.starts.indexOf(s0),nx=cr.starts[i+1];if(nx) lens.push({s:s0.s,n:diffDays(s0.s,nx.s)})});
  lens=lens.slice(-12);
  if(lens.length>=2){
    var W=520,H=150,bw=Math.min(40,Math.floor((W-20)/lens.length)-8),mx=Math.max(40,Math.max.apply(null,lens.map(function(l){return l.n})));
    var svg='<svg width="100%" viewBox="0 0 '+W+' '+(H+34)+'" xmlns="http://www.w3.org/2000/svg" style="max-width:560px;display:block;margin:8px 0">';
    lens.forEach(function(l,i){var gap=(W-lens.length*bw)/(lens.length+1),xx=en?gap+i*(bw+gap):W-(gap+i*(bw+gap))-bw,hh=Math.round(l.n/mx*H);
      var col=l.n>35||l.n<21?'#c2410c':'#e11d48';
      svg+='<rect x="'+xx+'" y="'+(H-hh+14)+'" width="'+bw+'" height="'+hh+'" rx="5" fill="'+col+'"/><text x="'+(xx+bw/2)+'" y="'+(H-hh+10)+'" font-size="12" text-anchor="middle" font-weight="700" fill="#111">'+l.n+'</text><text x="'+(xx+bw/2)+'" y="'+(H+30)+'" font-size="11" text-anchor="middle" fill="#555">'+esc(fmtDate(l.s,{month:'short'}))+'</text>'});
    svg+='</svg>';
    x+='<div class="muted" style="margin-top:10px">'+esc(L('طول الدورة بالأيام (البرتقالي: أقصر من 21 أو أطول من 35)','Cycle length in days (orange: under 21 or over 35)'))+'</div>'+svg;
  }
  var rows=[],hv=src.map(function(s0){return heavyDays(cy,s0)}).filter(function(n,i){return i<src.length});
  if(hv.some(function(n){return n>0})){var hav=Math.round(hv.reduce(function(a,b){return a+b},0)/hv.length*10)/10;
    rows.push([L('أيام النزيف الغزير','Heavy flow days'),hav===Math.round(hav)?daysText(hav)+L(' في كل دورة',' per period'):L('نحو '+hav+' يوم في كل دورة','About '+hav+' days per period')])}
  var sp=symPatterns(cy,from,to),rec=sp.filter(function(p){return p.cycles>=2}).slice(0,4);
  if(rec.length) rows.push([L('أعراض متكررة','Recurring symptoms'),rec.map(function(p){return symPatternText(p,true)}).join(L('، ',', '))]);
  else if(sp.length) rows.push([L('أعراض مسجّلة','Logged symptoms'),sp.slice(0,4).map(function(p){return symPatternText(p,false)}).join(L('، ',', '))]);
  var ct=cy.contra;if(ct&&ct.type) rows.push([L('وسيلة منع الحمل','Contraception'),contraName(ct)+(ct.type==='iud'&&ct.fit?L(' · رُكّب في ',' · fitted ')+fmtDate(ct.fit,{day:'numeric',month:'long',year:'numeric'}):'')+(ct.type==='iud'&&ct.until?L(' · التغيير ',' · change ')+fmtDate(ct.until,{month:'long',year:'numeric'}):'')]);
  if(cy.preg){var pi=pregInfo(cy);rows.push([L('الحمل','Pregnancy'),L('الأسبوع ','Week ')+pi.w+(pi.d?L(' و',' + ')+(LANG==='en'?daysText(pi.d):(pi.d===1?'يوم واحد':(pi.d===2?'يومان':pi.d+' أيام'))):'')+L(' · الولادة المتوقعة ',' · due ')+fmtDate(pi.due,{day:'numeric',month:'long',year:'numeric'})])}
  if(rows.length){x+='<table class="kv">';rows.forEach(function(r){x+='<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>'});x+='</table>'}
  return x;
}
/* the report period: a preset, or any range the user picks, however old */
function repSpan(){var t=today();if(repRange.k==='c'&&repRange.from) return {from:repRange.from,to:repRange.to&&repRange.to<t?repRange.to:t};var d=+repRange.k||30;return {from:addDays(t,-(d-1)),to:t}}
function repMeds(span,person){var from=span.from,to=span.to,t=today();return S.meds.filter(function(m){return (m.pid||'')===(person||'')&&(m.start||'')<=to&&((to>=t&&(active(m)||pausedNow(m)))||!m.end||m.end>=from)})}
function labKey(l,person){var gs=labGroups(S.labs.filter(function(x){return (x.pid||'')===(person||'')}));for(var i=0;i<gs.length;i++) if(gs[i].items.indexOf(l)>=0) return gs[i].id;return l.id}
var repSel=null;
/* who the report is for decides what's ticked: a doctor's own medicines, tests and conditions, everything else off.
   Allergies and the names of other medicines stay on: any doctor needs them to prescribe safely. */
function repDefaults(docId,person){
  var c=cardOf(person),d=docId?getDoc(docId):null,spec=d&&d.specialty?d.specialty.trim():'';
  function mineDoc(x){if(!d) return true;if(x.doctorId===d.id) return true;var o=getDoc(x.doctorId);return !!(spec&&o&&o.specialty&&o.specialty.trim()===spec)}
  var sel={doc:docId||'',meds:{},labs:{},conds:{},rt:{},allergies:true,basic:true,others:!!d,syms:true,appts:true,adh:true,
    cycle:!!cycOf(person)&&!!d&&/نساء|ولاد|خصوب|عقم|أنابيب|انابيب|gyn|obst|fertil|ivf|repro/i.test(spec)};
  repMeds(repSpan(),person).forEach(function(m){var pl=getPlan(m.planId);sel.meds[m.id]=mineDoc(m)||!!(pl&&mineDoc(pl))});
  labGroups(S.labs.filter(function(l){return (l.pid||'')===(person||'')})).forEach(function(g){sel.labs[g.id]=!d||g.items.some(mineDoc)});
  var planConds=[];S.plans.forEach(function(p){if(mineDoc(p)) planConds=planConds.concat(p.conds||[])});
  splitConds(c.conditions).forEach(function(x){sel.conds[x]=!d||planConds.indexOf(x)>=0});
  Object.keys(RT).forEach(function(k){sel.rt[k]=!d});
  return sel;
}
function openReport(){
  if(repPerson===null||(repPerson&&!getPerson(repPerson))) repPerson=HP;
  if(!repSel) repSel=repDefaults('',repPerson);
  var sel=repSel,person=repPerson,c=cardOf(person);
  function reopen(){var st=panel.scrollTop;openReport();panel.scrollTop=st}
  function tick(on,label,sub,fn){
    return h('button',{type:'button',class:'rxrow tickrow','aria-pressed':on?'true':'false',onclick:function(){fn(!on);reopen()}},
      h('span',{class:'chk','aria-hidden':'true'},svg('check')),h('span',{class:'info'},h('span',{class:'pl',dir:'auto',text:label}),sub?h('span',{class:'sub',dir:'auto',text:sub}):null));
  }
  function block(title,rows,all){
    if(!rows.length) return null;
    return h('section',{class:'repblock'},h('div',{class:'row'},h('h3',{text:title}),all?h('button',{type:'button',class:'btn sm ghost',onclick:function(){all();reopen()}},L('الكل','All')):null),h('div',{class:'ilist'},rows));
  }
  var d=sel.doc?getDoc(sel.doc):null;
  var docOpts=[{v:'',label:L('تقرير كامل','Full report'),sub:L('كل أدويتك ونتائجك','All your medicines and results')}].concat(S.doctors.map(function(x){
    var n=S.meds.filter(function(m){return m.doctorId===x.id}).length+S.labs.filter(function(l){return l.doctorId===x.id}).length;
    return {v:x.id,label:docName(x),sub:[x.specialty,n?countWord(n,L('سجل واحد','1 record'),L('سجلان','2 records'),L('سجلات','records'),L('سجلًا','records')):''].filter(Boolean).join(' · ')};
  }));
  var span=repSpan(),meds=repMeds(span,person),lf=span.from<addDays(today(),-365)?span.from:addDays(today(),-365),gs=labGroups(S.labs.filter(function(l){return (l.pid||'')===(person||'')&&l.date>=lf&&l.date<=span.to}));
  var conds=splitConds(c.conditions),rts=Object.keys(RT).filter(function(k){return S.readings.some(function(r){return r.type===k&&(r.pid||'')===(person||'')})});
  var nMed=meds.filter(function(m){return sel.meds[m.id]}).length,nLab=gs.filter(function(g){return sel.labs[g.id]}).length;
  openSheet(h('h2',{text:L('تقرير للطبيب','Report for your doctor')}),
    h('p',{class:'small muted',text:L('اختر الطبيب، وسأحدد لك أدويته وتحاليله وأمراضه. يمكنك إضافة أي شيء أو إزالته قبل الإنشاء.','Pick the doctor and I’ll tick their medicines, tests and conditions. Add or remove anything before creating it.')}),
    pickField('rep-doc',L('لمن التقرير؟','Who is it for?'),d?docName(d):L('تقرير كامل','Full report'),d?(d.specialty||''):L('كل أدويتك ونتائجك','All your medicines and results'),function(){
      openPicker({title:L('لمن التقرير؟','Who is it for?'),options:docOpts,cur:sel.doc,onPick:function(v){repSel=repDefaults(v,person);openReport()}});
    }),
    h('div',{class:'two'},
      h('div',{class:'field'},h('span',{class:'lbl',text:L('المدة','Period')}),segOf([[30,L('شهر','1 month')],[90,L('3 أشهر','3 months')],[365,L('سنة','1 year')],['c',L('أخرى','Custom')]],repRange.k,function(v){repRange.k=v;if(v==='c'&&!repRange.from){repRange.from=addDays(today(),-179);repRange.to=today()}openReport()}),
        repRange.k==='c'?h('div',{class:'two',style:'margin-top:8px'},
          h('div',{class:'field'},h('label',{for:'rep-from',text:L('من','From')}),(function(){var i=h('input',{type:'date',id:'rep-from',value:repRange.from,max:today()});i.addEventListener('change',function(){if(i.value){repRange.from=i.value;if(repRange.to&&repRange.to<i.value) repRange.to=i.value;reopen()}});return i})()),
          h('div',{class:'field'},h('label',{for:'rep-to',text:L('إلى','To')}),(function(){var i=h('input',{type:'date',id:'rep-to',value:repRange.to||today(),min:repRange.from,max:today()});i.addEventListener('change',function(){repRange.to=i.value||today();reopen()});return i})())):null,
        h('span',{class:'hint',text:L('من ','From ')+fmtDate(span.from,{day:'numeric',month:'long',year:'numeric'})+L(' إلى ',' to ')+fmtDate(span.to,{day:'numeric',month:'long',year:'numeric'})})),
      S.people.length?h('div',{class:'field'},h('span',{class:'lbl',text:L('لمن','For whom')}),segOf([['',pShort('')]].concat(S.people.map(function(p){return [p.id,p.name]})),repPerson,function(v){repPerson=v;repSel=repDefaults(sel.doc,v);openReport()})):null),
    block(L('معلوماتك','About you'),[
      tick(sel.basic,L('العمر وفصيلة الدم ورقم للتواصل','Age, blood type and a contact'),'',function(v){sel.basic=v}),
      c.allergies?tick(sel.allergies,L('الحساسية','Allergies'),c.allergies,function(v){sel.allergies=v}):null].filter(Boolean).concat(conds.map(function(x){return tick(sel.conds[x],x,L('مرض مزمن','Condition'),function(v){sel.conds[x]=v})}))),
    block(L('الأدوية','Medicines')+' ('+nMed+')',meds.map(function(m){return tick(sel.meds[m.id],m.name+(m.detail?' '+m.detail:''),[linkLine(m.doctorId,m.hospitalId),getPlan(m.planId)?getPlan(m.planId).name:''].filter(Boolean).join(' · ')||L('بدون طبيب','No doctor'),function(v){sel.meds[m.id]=v})})
      .concat([nMed<meds.length?tick(sel.others,L('أسماء أدويتي الأخرى فقط','Just the names of my other medicines'),L('يحتاجها أي طبيب ليتأكد من عدم وجود تداخل بين الأدوية','Any doctor needs these to check for interactions'),function(v){sel.others=v}):null,
        tick(sel.adh,L('نسبة الالتزام بالجرعات','Dose adherence'),'',function(v){sel.adh=v})].filter(Boolean)),
      function(){var on=meds.some(function(m){return !sel.meds[m.id]});meds.forEach(function(m){sel.meds[m.id]=on})}),
    block(L('التحاليل والأشعة','Tests and imaging')+' ('+nLab+')',gs.map(function(g){var l=g.items[0];return tick(sel.labs[g.id],g.title,[fmtDate(l.date,{day:'numeric',month:'short',year:'numeric'}),g.items.length>1?timesDone(g.items.length):'',linkLine(l.doctorId,l.hospitalId)].filter(Boolean).join(' · '),function(v){sel.labs[g.id]=v})}),
      function(){var on=gs.some(function(g){return !sel.labs[g.id]});gs.forEach(function(g){sel.labs[g.id]=on})}),
    block(L('القراءات','Readings'),rts.map(function(k){return tick(sel.rt[k],rtName(k),'',function(v){sel.rt[k]=v})})),
    block(L('أخرى','Other'),[cycOf(person)&&!cycHidden(person)?tick(sel.cycle,L('الدورة والتبويض','Period and ovulation'),L('طول الدورة وتواريخها واختبارات التبويض','Cycle length, dates and ovulation tests'),function(v){sel.cycle=v}):null,tick(sel.syms,L('الأعراض والآثار الجانبية','Symptoms and side effects'),d?L('المرتبطة بالأدوية المختارة','Linked to the chosen medicines'):'',function(v){sel.syms=v}),
      tick(sel.appts,d?L('مواعيدي القادمة معه','My upcoming visits with this doctor'):L('المواعيد القادمة','Upcoming appointments'),'',function(v){sel.appts=v})].filter(Boolean)),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var html=reportHtml(repSpan(),repPerson,sel);
        if(NB&&NB.printReport){try{NB.printReport(html,d?L('تقرير ','Report ')+docName(d):L('تقرير دوائي','Dawai report'));closeSheet();toast(L('اختر «حفظ كملف PDF» أو طابعة.','Choose “Save as PDF” or a printer.'));return}catch(e){}}
        var fr=h('iframe',{class:'preview',title:L('معاينة التقرير','Report preview')});fr.setAttribute('srcdoc',html);
        openSheet(h('h2',{text:L('معاينة التقرير','Report preview')}),fr,
          h('p',{class:'small muted',text:L('لحفظه PDF أو طباعته، أنشئ التقرير من تطبيق أندرويد.','To save it as a PDF or print it, create the report in the Android app.')}),
          h('button',{type:'button',class:'btn',onclick:openReport},L('العودة إلى الاختيار','Back to choices')));
      }},svg('report'),L('إنشاء التقرير','Create report'))));
}

