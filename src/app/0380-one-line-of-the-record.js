/* ---------- one line of the record ---------- */
function evInfo(e){
  var t=today(),o={sub:[],body:null,when:''};
  if(e.lab){
    var l=e.lab;o.title=l.title;o.icon=e.kind==='lab'?'tube':'xray';o.kindLbl=e.kind==='lab'?L('تحليل','Lab test'):L('أشعة','Imaging');
    var ll=linkLine(l.doctorId,l.hospitalId);if(ll) o.sub.push(ll);
    o.open=function(){openLabHistory(l.id)};
  } else if(e.sym){
    var sy=e.sym,sm=getMed(sy.medId);o.icon='alert';o.title=sy.name;
    o.sub.push(L('عرض','Symptom')+' · '+sevText(sy.sev));o.sub.push(fmtClock(new Date(sy.at)));if(sm) o.sub.push(L('مع ','with ')+sm.name);
    if(sy.note) o.body=sy.note;
    o.open=function(){openSymptom(sy.id)};
  } else if(e.plan){
    var pl=e.plan;o.icon='plan';o.title=pl.name;o.sub.push(L('خطة علاجية','Treatment plan'));
    if(pl.conds&&pl.conds.length) o.sub.push(pl.conds.join(L('، ',', ')));
    var pm=planMeds(pl);if(pm.length) o.body=pm.map(function(m){return m.name}).join(L('، ',', '));
    o.open=function(){openPlan(pl.id)};
  } else if(e.med){
    var m=e.med,nm=m.name+(m.detail?' '+m.detail:'');o.icon=m.form||'pill';o.title=nm;
    o.slim={start:L('بداية ','Started '),pause:L('إيقاف مؤقت: ','Paused: '),resume:L('استئناف ','Resumed '),end:L('نهاية ','Ended ')}[e.what]+iso(nm);
    if(e.what==='start'){var dl=linkLine(m.doctorId,m.hospitalId);o.sub.push(schedText(m));if(dl) o.sub.push(dl)}
    if(e.date>t) o.when=fmtDate(e.date,{weekday:'long',day:'numeric',month:'long'})+' · '+relDays(diffDays(t,e.date));
    o.open=function(){openForm(m.id)};
  } else {
    var a=e.appt,dd=getDoc(a.doctorId),hh=getHosp(a.hospitalId);o.icon='steth';
    o.title=dd?docName(dd):(a.reason||L('زيارة','Visit'));o.slim=dd?L('زيارة ','Visit to ')+docName(dd):(a.reason||L('زيارة','Visit'));
    if(dd&&dd.specialty) o.sub.push(dd.specialty);if(hh) o.sub.push(hh.name);if(dd&&a.reason) o.sub.push(a.reason);
    if(a.date>t) o.when=fmtDate(a.date,{weekday:'long',day:'numeric',month:'long'})+(a.time?' · '+fmtTime(a.time):'')+' · '+relDays(diffDays(t,a.date));
    if(a.notes) o.body=a.notes;
    o.open=function(){openAppt(a.id)};
  }
  return o;
}
function recText(e){
  var o=evInfo(e),x=[o.title,o.slim||'',o.sub.join(' '),typeof o.body==='string'?o.body:''];
  if(e.lab){x.push((e.lab.values||[]).map(function(v){return analyteName(v.k)}).join(' '));x.push(e.lab.result||'')}
  return x.join(' ');
}
function slimEv(e,up){
  var o=evInfo(e);
  return h('button',{type:'button',class:'rslim'+(up?' up':''),style:'--c:var(--tl-'+e.kind+')',onclick:o.open},
    h('span',{class:'tlc-ic','aria-hidden':'true'},svg(o.icon)),
    h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:o.slim||o.title}),
      (up&&o.when)||o.sub.length?h('span',{class:'sub',dir:'auto',text:(up&&o.when?[o.when]:[]).concat(o.sub).join(' · ')}):null,
      typeof o.body==='string'&&!up?h('span',{class:'sub',dir:'auto',text:o.body}):null,
      up?null:h('span',{class:'vh',text:fmtDate(e.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})})),
    svg('chev','chev'));
}
function labValRows(l,max){
  var vals=l.values||[];if(!vals.length) return null;
  var it=vals.map(function(x){return {x:x,st:valStat(l,x)}}).sort(function(a,b){return statRank(b.st.k)-statRank(a.st.k)});
  var rest=it.slice(max),box=h('div',{class:'vrows'});
  it.slice(0,max).forEach(function(o){
    box.appendChild(h('div',{class:'vrow'},h('span',{class:'vk',dir:'auto',text:analyteName(o.x.k)}),wasEl(l,o.x,o.st),
      h('b',{dir:'ltr'},fmtNum(o.x.v),o.x.unit?h('small',{text:' '+unitTxt(o.x.unit)}):null),statPill(o.st.k)));
  });
  if(rest.length){
    var allN=rest.every(function(o){return o.st.k==='N'}),n=rest.length,txt;
    if(allN) txt=n===1?L('و','And ')+analyteName(rest[0].x.k)+L(' طبيعي',' is normal'):(n===2?L('وقيمتين طبيعيتين','And 2 normal values'):L('و'+n+' قيم طبيعية','And '+n+' normal values'));
    else txt=n===1?L('وقيمة أخرى','And 1 more value'):(n===2?L('وقيمتين أخريين','And 2 more values'):L('و'+n+' قيم أخرى','And '+n+' more values'));
    box.appendChild(h('div',{class:'vmore',text:txt}));
  }
  return box;
}
function labEvCard(e){
  var l=e.lab,o=evInfo(e),g=groupOf(l.id),n=g?g.items.length:1,pos=g?n-g.items.indexOf(l):1,files=l.files||[],imp=l.kind==='lab'&&(l.values||[]).length?'':labImpression(l);
  var thumb=files.length
    ?h('button',{type:'button',class:'rc-th','aria-label':L('عرض التقرير','View the report'),onclick:function(ev){ev.stopPropagation();openViewer(files,0,l.title,recFileSub(l),{lab:l})}},docThumb(files[0],'sm',58,{pages:true}))
    :h('button',{type:'button',class:'docadd sm','aria-label':L('أضف صورة التقرير أو ملف PDF','Add a photo of the report or a PDF'),onclick:function(ev){ev.stopPropagation();pickReport(l)}},svg('camera'),h('span',null,L('أضف','Add'),h('br'),L('التقرير','report')));
  return h('div',{class:'rcard',style:'--c:var(--tl-'+e.kind+')',onclick:o.open},
    h('div',{class:'rc-top'},
      h('button',{type:'button',class:'rc-main',onclick:function(ev){ev.stopPropagation();o.open()}},
        h('span',{class:'rc-tags'},h('span',{class:'ktag',text:o.kindLbl}),n>1&&pos>1?h('span',{class:'rc-n',text:L('المرة '+pos,'Time '+pos)}):null),
        h('span',{class:'rc-title',dir:'auto',text:l.title}),
        o.sub.length?h('span',{class:'rc-sub',dir:'auto',text:o.sub.join(' · ')}):null,
        h('span',{class:'vh',text:fmtDate(l.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})})),
      thumb),
    labValRows(l,3),
    imp?h('div',{class:'rc-imp',dir:'auto',text:imp}):null);
}
function monthSum(c){
  var p=[];
  if(c.lab) p.push(countWord(c.lab,L('تحليل','1 test'),L('تحليلين','2 tests'),L('تحاليل','tests'),L('تحليلًا','tests')));
  if(c.scan) p.push(countWord(c.scan,L('أشعة','1 scan'),L('أشعتين','2 scans'),L('أشعة','scans'),L('أشعة','scans')));
  var nm=Object.keys(c.meds).length;if(nm) p.push(countWord(nm,L('دواء','1 medicine'),L('دواءين','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines')));
  if(c.visit) p.push(countWord(c.visit,L('زيارة','1 visit'),L('زيارتين','2 visits'),L('زيارات','visits'),L('زيارةً','visits')));
  if(c.sym) p.push(countWord(c.sym,L('عرض','1 symptom'),L('عرضين','2 symptoms'),L('أعراض','symptoms'),L('عرضًا','symptoms')));
  return p.join(' · ');
}
function recFiles(){
  var out=[];
  S.labs.filter(mine).forEach(function(l){(l.files||[]).forEach(function(a,k){out.push({lab:l,a:a,k:k})})});
  return out.sort(function(x,y){return x.lab.date<y.lab.date?1:(x.lab.date>y.lab.date?-1:x.k-y.k)});
}
/* in «ملفي»: the latest three, and the way in */
