/* ---------- pregnancy: weeks, due date, the usual checks ---------- */
function pregInfo(c){
  var t=today(),p=c.preg||{},lmp=p.lmp;
  if(!lmp){var st=(c.starts||[]).filter(function(x){return x.s<=(p.since||t)}).sort(function(a,b){return a.s<b.s?1:-1})[0];lmp=st?st.s:(p.since||t)}
  var days=Math.max(0,diffDays(lmp,t)),due=addDays(lmp,280);
  return {lmp:lmp,due:due,days:days,w:Math.floor(days/7),d:days%7,tri:days<98?1:(days<196?2:3),left:diffDays(t,due)};
}
function pregMilestones(){return [
  [11,14,L('أشعة تحديد عمر الحمل والفحص المبكر','Dating scan and early screening')],
  [18,22,L('الأشعة التفصيلية','Detailed anomaly scan')],
  [24,28,L('تحليل سكر الحمل','Gestational diabetes test')],
  [40,40,L('موعد الولادة المتوقع','Expected due date')]
]}
function pregView(root,key,c,pid){
  var t=today(),pi=pregInfo(c),f=Math.min(1,pi.days/280),R=58,C=2*Math.PI*R;
  var dTx=pi.d?(LANG==='en'?daysText(pi.d):(pi.d===1?'يوم واحد':(pi.d===2?'يومان':pi.d+' أيام'))):'';
  var ring=h('div',{class:'pg-ring','aria-hidden':'true'});
  ring.innerHTML='<svg viewBox="0 0 140 140"><circle cx="70" cy="70" r="'+R+'" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="70" cy="70" r="'+R+'" fill="none" stroke="var(--cyc)" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+(C*f).toFixed(1)+' '+C.toFixed(1)+'"/></svg>';
  ring.appendChild(h('span',{class:'c'},h('span',{text:L('الأسبوع','Week')}),h('b',{text:String(pi.w)}),h('span',{text:pi.d?L('و','+ ')+dTx:L('تمامًا','exactly')})));
  var tri=[L('الثلث الأول','First trimester'),L('الثلث الثاني','Second trimester'),L('الثلث الثالث','Third trimester')][pi.tri-1];
  var wl=Math.ceil(pi.left/7);
  root.appendChild(h('section',{class:'cyc-card pg-card','aria-label':L('الأسبوع ','Week ')+pi.w+(pi.d?L(' و',' + ')+dTx:'')},h('div',{class:'pg-hero'},ring,
    h('div',{class:'pg-side'},h('span',{class:'pill cycp',text:tri}),h('span',{class:'small muted',text:L('موعد الولادة المتوقع','Expected due date')}),
      h('b',{class:'pg-due',text:fmtDate(pi.due,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}),
      h('span',{class:'small muted',text:pi.left>0?L('باقي ','About ')+(wl>=2?weeksGen(wl):daysText(pi.left))+L(' تقريبًا',' to go'):(pi.left===0?L('اليوم','Today'):L('تجاوزت الموعد بـ','Past the date by ')+daysText(-pi.left))})))));
  root.appendChild(h('div',{class:'msec'},h('h2',{text:L('المراجعات والفحوصات','Visits and checks')}),h('button',{type:'button',class:'btn sm ghost',onclick:function(){openAppt(null)}},svg('plus'),L('موعد','Visit'))));
  var tl=h('section',{class:'cyc-card pg-tl'}),appts=S.appts.filter(function(a){return (a.pid||'')===(pid||'')&&a.date>=pi.lmp});
  pregMilestones().forEach(function(ms){
    var s0=addDays(pi.lmp,ms[0]*7),e0=ms[0]===40?pi.due:addDays(pi.lmp,ms[1]*7+6),st=pi.w>ms[1]?'past':(pi.w>=ms[0]?'now':'up');
    var ap=appts.filter(function(a){return a.date>=s0&&a.date<=e0}).sort(function(a,b){return a.date<b.date?-1:1})[0];
    var sub;
    if(ap){var dc=getDoc(ap.doctorId);sub=cw('موعدك','موعدها','Your visit')+(dc?L(' مع ',' with ')+docName(dc):'')+' · '+fmtDate(ap.date,{weekday:'long',day:'numeric',month:'long'})}
    else if(ms[0]===40) sub=fmtDate(pi.due,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    else sub=(st==='past'?L('كان بين ','Was between '):L('بين ','Between '))+fmtDate(s0,{day:'numeric',month:'long'})+L(' و',' and ')+fmtDate(e0,{day:'numeric',month:'long'});
    tl.appendChild(h('div',{class:'ms '+st},h('span',{class:'ms-w',dir:'ltr',text:ms[0]===ms[1]?String(ms[0]):ms[0]+'–'+ms[1]}),
      h('span',{class:'info'},h('b',{text:ms[2]}),h('span',{text:sub})),st==='now'?h('span',{class:'pill cycp',text:L('الآن','Now')}):(ap&&ap.date>=t?h('span',{class:'pill',text:inText(diffDays(t,ap.date))}):null)));
  });
  root.appendChild(tl);
  root.appendChild(h('p',{class:'small muted',style:'margin:-4px 4px 0;line-height:1.6',text:L('الأسابيع تقريبية وشائعة، والطبيبة هي من تحدد المواعيد.','The weeks are approximate and common; your doctor sets the actual visits.')}));
  root.appendChild(h('div',{class:'ingwarn soft',role:'note'},svg('alert'),h('div',null,h('span',{text:cw('عند إضافة أي دواء جديد سأذكّرك بالتأكد من مناسبته للحمل مع الطبيبة أو الصيدلي.','عند إضافة أي دواء جديد لها سأذكّرك بالتأكد من مناسبته للحمل مع الطبيبة أو الصيدلي.','When a new medicine is added, I’ll remind you to check with the doctor or pharmacist that it’s safe in pregnancy.')}))));
  var cm=contraMed(c);
  if(c.contra&&c.contra.type!=='iud'&&cm&&active(cm)) root.appendChild(h('section',{class:'cyc-card'},h('b',{text:cw('ما زال تذكير وسيلة منع الحمل مفعّلًا','ما زال تذكير وسيلة منع الحمل مفعّلًا','Contraception reminders are still on')}),
    h('span',{class:'small muted',text:iso(cm.name)+' · '+packText(cm)}),h('button',{type:'button',class:'btn',onclick:function(){stopContra(key)}},L('أوقف التذكير','Stop the reminders'))));
  var qc=qadaCard(key,c,pid);if(qc) root.appendChild(qc);
  root.appendChild(h('div',{class:'two'},h('button',{type:'button',class:'btn',onclick:function(){openPregStart(key,pid)}},L('تعديل تاريخ آخر دورة','Edit the last period date')),
    h('button',{type:'button',class:'btn',onclick:function(){openPregEnd(key)}},L('انتهى الحمل','The pregnancy ended'))));
}
function openPregStart(key,pid){
  var c=S.cycles[key];if(!c) return;
  var t=today(),cur=c.preg?pregInfo(c).lmp:((c.starts||[]).slice().sort(function(a,b){return a.s<b.s?1:-1})[0]||{}).s||'';
  var o={lmp:cur},err='';
  function draw(){
    var di=h('input',{type:'date',id:'pg-lmp',value:o.lmp||'',max:t,min:addDays(t,-300)});
    var info=h('div',{class:'small muted'});
    function upd(){o.lmp=di.value;info.textContent=/^\d{4}-\d\d-\d\d$/.test(o.lmp)&&o.lmp<=t?(function(){var dd=diffDays(o.lmp,t);return L('الأسبوع '+Math.floor(dd/7)+' و'+(dd%7)+' أيام · الولادة المتوقعة ','Week '+Math.floor(dd/7)+' + '+(dd%7)+' days · due ')+fmtDate(addDays(o.lmp,280),{day:'numeric',month:'long',year:'numeric'})})():''}
    di.addEventListener('input',upd);upd();
    openSheet(h('h2',{text:c.preg?L('تاريخ آخر دورة','Last period date'):L('وضع الحمل','Pregnancy mode')}),
      h('p',{class:'muted',style:'margin:0;line-height:1.6',text:L('أول يوم في آخر دورة قبل الحمل. منه نحسب الأسابيع وموعد الولادة المتوقع، وتتوقف توقعات الدورة.','The first day of the last period before the pregnancy. Weeks and the due date are counted from it, and period predictions pause.')}),
      h('div',{class:'field'},h('label',{for:'pg-lmp',text:L('أول يوم في آخر دورة','First day of the last period')}),di),info,
      err?h('p',{class:'err',role:'alert',text:err}):null,
      h('div',{class:'two'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',onclick:function(){
        if(!/^\d{4}-\d\d-\d\d$/.test(o.lmp||'')||o.lmp>t){err=L('اختر التاريخ.','Choose the date.');draw();return}
        if(diffDays(o.lmp,t)>300){err=L('التاريخ أقدم من مدة الحمل المعتادة.','That date is longer ago than a pregnancy usually lasts.');draw();return}
        var was=!!c.preg;c.preg=c.preg||{since:t};c.preg.lmp=o.lmp;closeSheet();commit();
        if(healthView!=='cycle'){tab='health';healthView='cycle';HP=pid||'';render()}
        toast(was?L('حفظت التاريخ','Date saved'):L('بدأ وضع الحمل','Pregnancy mode on'));
      }},L('حفظ','Save'))));
  }
  draw();
}
function openPregEnd(key){
  var c=S.cycles[key];if(!c) return;
  openSheet(h('h2',{text:L('انتهى الحمل؟','Has the pregnancy ended?')}),
    h('p',{class:'muted',style:'margin:0;line-height:1.6',text:cw('تعود متابعة الدورة كما كانت، ويبقى السجل محفوظًا. عند بدء أول دورة، سجّليها لتعود التوقعات.','تعود متابعة الدورة كما كانت، ويبقى السجل محفوظًا. عند بدء أول دورة، سجّلها لتعود التوقعات.','Period tracking goes back to normal and the history stays. Log the first period when it starts so predictions come back.')}),
    h('div',{class:'two'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',onclick:function(){closeSheet();undoable(L('عادت متابعة الدورة','Period tracking resumed'),function(){c.pregEnd=today();delete c.preg})}},L('نعم، انتهى','Yes, it ended'))));
}
/* a new medicine for someone pregnant: one line to check with the doctor or pharmacist */
function pregFormNote(pid){
  var c=cycOf(pid||'');if(!c||!c.preg||cycHidden(pid||'')) return null;
  return h('div',{class:'ingwarn soft',role:'note'},svg('alert'),h('div',null,
    h('b',{text:pid?L('تأكد من مناسبته لحمل ','Check it’s safe in ')+iso(pName(pid))+L('',"'s pregnancy"):L('تأكدي من مناسبته للحمل','Check it’s safe in pregnancy')}),
    h('span',{text:pid?L('اسأل الطبيبة أو الصيدلي قبل البدء به.','Ask the doctor or pharmacist before starting it.'):L('اسألي الطبيبة أو الصيدلي قبل البدء به.','Ask your doctor or pharmacist before starting it.')})));
}

