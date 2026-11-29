/* ---------- making up Ramadan fasts missed during the period ---------- */
var HJF;
function hijriOf(dk){
  try{
    if(HJF===undefined){HJF=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});if(String(HJF.resolvedOptions().calendar).indexOf('islamic')<0) HJF=null}
    if(!HJF) return null;
    var p={};HJF.formatToParts(new Date(dk+'T12:00:00Z')).forEach(function(x){p[x.type]=x.value});
    var r={y:parseInt(p.year,10),m:parseInt(p.month,10),d:parseInt(p.day,10)};return r.y&&r.m?r:null;
  }catch(e){HJF=null;return null}
}
var rmdInfoC={};
/* the most recent Ramadan that has started (dates), and when the next one starts */
function ramadanInfo(t){
  if(rmdInfoC.t===t) return rmdInfoC.v;
  var res=null;
  if(hijriOf(t)){
    var d=t,i=0;while(i<420&&hijriOf(d).m!==9){d=addDays(d,-1);i++}
    if(i<420){
      var s=d,e=d,k=0;while(k<31&&hijriOf(addDays(s,-1)).m===9){s=addDays(s,-1);k++}
      k=0;while(k<31&&hijriOf(addDays(e,1)).m===9){e=addDays(e,1);k++}
      var n=addDays(s,330);k=0;while(k<60&&hijriOf(n).m!==9){n=addDays(n,1);k++}
      res={y:hijriOf(s).y,s:s,e:e,next:n,ongoing:t<=e};
    }
  }
  rmdInfoC={t:t,v:res};return res;
}
function qadaInfo(c){
  var t=today(),R=ramadanInfo(t);if(!R||R.ongoing) return null;
  var r=cycCalc(c),plen=r.plen||5,miss=[];
  (c.starts||[]).forEach(function(st){var e=st.e||addDays(st.s,plen-1);if(e<R.s||st.s>R.e) return;for(var d=st.s;d<=e;d=addDays(d,1)) if(d>=R.s&&d<=R.e&&miss.indexOf(d)<0) miss.push(d)});
  miss.sort();
  var q=(c.qada||{})[R.y]||{},adj=+q.adj||0,n=Math.max(0,miss.length+adj),done=(q.done||[]).filter(function(x){return x>R.e}).sort();
  return {R:R,miss:miss,adj:adj,n:n,done:done,left:Math.max(0,n-done.length),eid:addDays(R.e,1)};
}
function qadaRanges(Q){
  var out=[],cur=null;
  Q.miss.forEach(function(d){if(cur&&addDays(cur[1],1)===d) cur[1]=d;else{cur=[d,d];out.push(cur)}});
  return out.map(function(g){var a=diffDays(Q.R.s,g[0])+1,b=diffDays(Q.R.s,g[1])+1;
    return (a===b?L(a+' رمضان',a+' Ramadan'):L('من '+a+' إلى '+b+' رمضان',a+'–'+b+' Ramadan'))+' ('+(a===b?fmtDate(g[0],{day:'numeric',month:'long'}):fmtDate(g[0],{day:'numeric'})+'–'+fmtDate(g[1],{day:'numeric',month:'long'}))+')'}).join(L('، ',', '));
}
function qadaSet(c,Q,fn){c.qada=c.qada||{};var q=c.qada[Q.R.y]=c.qada[Q.R.y]||{adj:0,done:[]};q.done=q.done||[];fn(q)}
function qadaDoneText(n){return n?cw('قضيتِ ','قضت ','Made up ')+daysAcc(n):cw('لم تقضي شيئًا بعد','لم تقضِ شيئًا بعد','None made up yet')}
function qadaCard(key,c,pid){
  if(c.qadaOff) return null;
  var Q=qadaInfo(c);if(!Q||(!Q.n&&!Q.adj&&!Q.done.length)) return null;
  var t=today(),doneToday=Q.done.indexOf(t)>=0,canFast=Q.left>0&&!doneToday&&t!==Q.eid&&t<Q.R.next;
  var dots=h('div',{class:'qd-dots','aria-hidden':'true'});
  for(var i=0;i<Math.min(Q.n,30);i++) dots.appendChild(h('i',{class:i<Q.done.length?'on':''},i<Q.done.length?svg('check'):null));
  var card=h('section',{class:'cyc-card qd-card'},
    h('div',{class:'qd-head'},tile('moon','#7c3aed'),h('span',{class:'info'},h('b',{class:'nm',text:L('قضاء رمضان ','Ramadan make-up · ')+Q.R.y}),
      h('span',{class:'sub',text:(Q.n?daysText(Q.n)+L(' بسبب الدورة',' missed for the period'):L('لا أيام','No days'))+' · '+qadaDoneText(Q.done.length)}))),
    Q.n?dots:null,
    h('div',{class:'qd-foot'},h('b',{text:Q.left?L('تبقّى ','Left: ')+daysText(Q.left):cw('أتممتِ القضاء','أتمّت القضاء','All made up')}),
      h('span',{class:'muted',text:L('قبل رمضان القادم (نحو ','Before next Ramadan (around ')+fmtDate(Q.R.next,{day:'numeric',month:'long'})+')'})),
    h('div',{class:'ch-btns'},
      canFast?h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){undoable(cw('سجّلت يوم قضاء','سجّلت يوم قضاء','Make-up day logged'),function(){qadaSet(c,Q,function(q){if(q.done.indexOf(t)<0) q.done.push(t)})})}},svg('check'),cw('صمتُ يوم قضاء اليوم','صامت يوم قضاء اليوم','Fasted a make-up day today')):
        (doneToday?h('span',{class:'small',style:'flex:1;color:var(--good);font-weight:600;align-self:center',text:cw('سجّلتِ صيام اليوم','سُجّل صيام اليوم','Today’s fast is logged')}):null),
      h('button',{type:'button',class:'btn',style:canFast||doneToday?'':'flex:1',onclick:function(){openQada(key)}},L('التفاصيل','Details'))));
  return card;
}
function openQada(key){
  var c=S.cycles[key];if(!c) return;
  var adding=false,addV='',lf=lastFocus,first=true;
  function draw(){
    var Q=qadaInfo(c);if(!Q){closeSheet();return}
    var sc=panel.scrollTop,t=today();
    function setAdj(dx){var nv=Q.n+dx;if(nv<0||nv>30) return;qadaSet(c,Q,function(q){q.adj=(+q.adj||0)+dx});commit();draw()}
    var src=Q.miss.length?qadaRanges(Q)+L(' · من الدورة',' · from the period log'):L('لا أيام مسجّلة في رمضان','No logged days in Ramadan');
    if(Q.adj) src+=cw(' · عدّلتِ العدد ',' · عُدّل العدد ',' · adjusted by ')+(Q.adj>0?'+':'−')+Math.abs(Q.adj);
    var dl=h('div',{class:'qd-list'});
    Q.done.forEach(function(d,i){dl.appendChild(h('div',{class:'qd-row'},h('span',{text:fmtDate(d,{weekday:'long',day:'numeric',month:'long'})}),
      h('span',{class:'qd-n'},svg('check'),L('يوم '+(i+1),'Day '+(i+1))),
      h('button',{type:'button',class:'iconbtn','aria-label':L('إزالة ','Remove ')+fmtDate(d,{day:'numeric',month:'long'}),onclick:function(){qadaSet(c,Q,function(q){q.done=q.done.filter(function(x){return x!==d})});commit();draw()}},svg('x'))))});
    if(!Q.done.length) dl.appendChild(h('div',{class:'qd-row muted',text:qadaDoneText(0)}));
    var addBox=null;
    if(adding){
      var di=h('input',{type:'date',id:'qd-add',value:addV,min:addDays(Q.R.e,2),max:t});di.addEventListener('input',function(){addV=di.value});
      addBox=h('div',{class:'trow',style:'align-items:flex-end'},h('div',{class:'field',style:'flex:1'},h('label',{for:'qd-add',text:L('يوم القضاء','Make-up day')}),di),
        h('button',{type:'button',class:'btn primary',onclick:function(){
          if(!/^\d{4}-\d\d-\d\d$/.test(addV)||addV>t||addV<addDays(Q.R.e,2)){toast(L('اختر يومًا بعد العيد وحتى اليوم.','Pick a day after Eid, up to today.'));return}
          if(Q.done.indexOf(addV)<0) qadaSet(c,Q,function(q){q.done.push(addV)});adding=false;addV='';commit();draw()}},L('أضف','Add')));
    }
    openSheet(h('h2',{text:L('قضاء رمضان ','Ramadan make-up · ')+Q.R.y}),
      h('p',{class:'muted',style:'margin:0;line-height:1.6',text:cw('حسبتها من أيام الدورة المسجّلة في رمضان. إذا كان العدد غير دقيق، عدّليه.','حسبتها من أيام الدورة المسجّلة في رمضان. إذا كان العدد غير دقيق، عدّله.','Counted from the period days logged in Ramadan. If the number is off, adjust it.')}),
      h('div',{class:'qd-box'},h('div',{class:'qd-step'},h('span',{class:'muted',text:L('أيام الإفطار','Days missed')}),
        h('span',{class:'stepper'},h('button',{type:'button',class:'iconbtn','aria-label':L('أنقص يومًا','One less'),disabled:Q.n<=0,onclick:function(){setAdj(-1)}},svg('minus')),h('b',{'aria-live':'polite',text:String(Q.n)}),
          h('button',{type:'button',class:'iconbtn','aria-label':L('زد يومًا','One more'),disabled:Q.n>=30,onclick:function(){setAdj(1)}},svg('plus')))),
        h('div',{class:'qd-src',text:src})),
      h('h3',{class:'cyc-h',text:cw('الأيام التي قضيتِها','الأيام التي قضتها','Days made up')}),dl,addBox,
      h('div',{class:'two'},adding?h('span'):h('button',{type:'button',class:'btn',onclick:function(){adding=true;draw();var x=document.getElementById('qd-add');if(x) x.focus()}},svg('plus'),L('أضف يومًا سابقًا','Add an earlier day')),
        h('button',{type:'button',class:'btn primary',onclick:closeSheet},L('تم','Done'))),
      h('p',{class:'small muted',style:'margin:0;line-height:1.6',text:L('التواريخ بتقويم أم القرى وقد تختلف يومًا عن رؤية الهلال في بلدك.','Dates follow the Umm al-Qura calendar and may differ by a day from the moon sighting where you live.')}));
    if(!first){panel.scrollTop=sc;lastFocus=lf}first=false;
  }
  draw();
}
function qadaInfoItems(push){
  Object.keys(S.cycles||{}).forEach(function(key){
    var c=S.cycles[key],pid=key==='_me'?'':key;if(!c||c.qadaOff||cycHidden(pid)) return;
    var Q=qadaInfo(c);if(!Q||!Q.left) return;var who=pid?' ('+pName(pid)+')':'';
    [30,7].forEach(function(n){push('qada|'+key+'|'+Q.R.y+'|'+n,atMs(addDays(Q.R.next,-n),'20:00'),L('رمضان بعد ','Ramadan in ')+(n===30?L('شهر تقريبًا','about a month'):L('أسبوع','a week'))+who,L('تبقّى من القضاء ','Make-up days left: ')+daysText(Q.left))});
  });
}

function cycleView(root){
  var key=cycKey(HP),c=cycOf(HP),t=today();
  if(!c||!c.starts||!c.starts.length){cycSetup(root,key);return}
  document.getElementById('hact').appendChild(h('button',{type:'button',class:'iconbtn','aria-label':L('إعدادات المتابعة','Tracking settings'),onclick:function(){openCycSettings(key)}},svg('more')));
  var r=cycCalc(c),sp=cycSpread(r),goal=cycGoal(c),openPer=r.last&&!r.last.e&&r.days[t]&&r.days[t].per;
  var lgT=(c.logs||{})[t]||{},yest=(c.logs||{})[addDays(t,-1)]||{};
  function calRow(){return h('button',{type:'button',class:'mrow solo',onclick:function(){healthView='cyclecal';cycSel=null;render();window.scrollTo(0,0)}},tile('today','var(--accent)'),
    h('span',{class:'info'},h('span',{class:'nm',text:L('التقويم والسجل','Calendar and history')}),h('span',{class:'sub',text:cw('كل الأيام التي سجّلتِها','كل الأيام المسجّلة','Every day you logged')})),svg('chev','chev'))}
  if(c.preg){pregView(root,key,c,HP);root.appendChild(calRow());return}
  root.appendChild(cycStrip(key,c,r,goal));
  // what matters today, in one card
  var hero=h('section',{class:'cyc-card chero'}),k,big,sub,bigCls='';
  var ovIn=r.ov?diffDays(t,r.ov):null,nextIn=diffDays(t,r.next);
  if(r.late){
    k=L('اليوم ','Day ')+r.day;big=L('الدورة متأخرة ','Period late by ')+daysAcc(r.late);bigCls='cyc';
    sub=L('كانت متوقعة ','It was due ')+fmtDate(r.next,{weekday:'long',day:'numeric',month:'long'});
  } else if(r.days[t]&&r.days[t].per){
    k=L('اليوم '+r.day+' من '+r.avg,'Day '+r.day+' of '+r.avg);big=cw('دورتك: اليوم ','دورتها: اليوم ','Period: day ')+r.day;bigCls='cyc';
    var pe=r.last.e||addDays(r.last.s,r.plen-1);sub=pe>=t?L('تنتهي تقريبًا ','Should end around ')+fmtDate(pe,{weekday:'long',day:'numeric',month:'long'}):L('أطول من المعتاد قليلًا','A bit longer than usual');
  } else if(goal==='ttc'){
    var ch=cycChance(r,t),chT=cycChance(r,addDays(t,1));
    k=L('اليوم '+r.day+' من '+r.avg,'Day '+r.day+' of '+r.avg)+(cycPhaseName(r,t)?' · '+cycPhaseName(r,t):(ovIn>0?L(' · قبل التبويض',' · before ovulation'):L(' · بعد التبويض',' · after ovulation')));
    if(ch===4) big=L('أعلى فرصة للحمل اليوم','Highest chance of pregnancy today');
    else if(chT===4) big=L('أعلى فرصة للحمل بدءًا من الغد','Highest chance of pregnancy from tomorrow');
    else if(ovIn===0) big=L('اليوم يوم التبويض المتوقع','Today is the expected ovulation day');
    else if(ch>=2) big=L('فرصة عالية للحمل اليوم','High chance of pregnancy today');
    else if(ovIn>0&&r.fw&&r.fw[0]>t) big=L('أيام الخصوبة تبدأ ','Fertile days start ')+relDays(diffDays(t,r.fw[0]));
    else big=L('الدورة القادمة ','Next period ')+relDays(nextIn);
    bigCls='acc';
    sub=r.ov>=t||r.ovFromLh?L('التبويض المتوقع ','Expected ovulation ')+fmtDate(r.ov,{weekday:'long',day:'numeric',month:'long'})+(r.ovFromLh?L(' · من اختبار التبويض الإيجابي',' · from your positive ovulation test'):''):
      L('الدورة القادمة تقريبًا ','Next period around ')+fmtDate(r.next,{weekday:'long',day:'numeric',month:'long'});
  } else {
    k=L('اليوم '+r.day+' من '+r.avg,'Day '+r.day+' of '+r.avg);
    var rg=sp.range;
    hero.appendChild(h('span',{class:'ch-k',text:k}));
    hero.appendChild(h('div',{class:'ch-count'},h('span',{text:L('الدورة القادمة','Next period')}),nextIn>0?h('b',{text:String(nextIn)}):null,h('span',{class:'u',text:nextIn>1?(nextIn<=10?L('أيام','days'):L('يومًا','days')):(nextIn===1?L('غدًا','tomorrow'):L('اليوم','today'))})));
    sub=L('تقريبًا ','Around ')+fmtDate(r.next,{weekday:'long',day:'numeric',month:'long'})+(rg?' ('+fmtDate(addDays(r.next,-rg),{day:'numeric'})+'–'+fmtDate(addDays(r.next,rg),{day:'numeric',month:'long'})+')':'');
    k=null;big=null;
  }
  if(k) hero.appendChild(h('span',{class:'ch-k',text:k}));
  if(big) hero.appendChild(h('b',{class:'ch-big '+bigCls,text:big}));
  hero.appendChild(h('span',{class:'ch-s',text:sub}));
  if(!r.late) hero.appendChild(cycBar(r,goal==='ttc'));
  if(!r.late&&goal==='ttc') hero.appendChild(h('div',{class:'legend'},h('span',null,h('i',{class:'lg per'}),L('الدورة','Period')),h('span',null,h('i',{class:'lg fert'}),L('أيام الخصوبة','Fertile days')),h('span',null,h('i',{class:'lg ov'}),L('التبويض المتوقع','Expected ovulation')),h('span',null,h('i',{class:'lg now'}),L('اليوم','Today'))));
  if(!r.late&&sp.k!=='good') hero.appendChild(h('div',{class:'cyc-acc acc-'+sp.k},svg('info'),h('span',{text:sp.text})));
  var testDays=goal==='ttc'&&ovIn!==null&&ovIn>=-1&&ovIn<=6&&!(r.days[t]&&r.days[t].per);
  var btns=h('div',{class:'ch-btns'});
  if(openPer) btns.appendChild(h('button',{type:'button',class:'btn perbtn',style:'flex:1',onclick:function(){var o2=c.starts.filter(function(x){return x.s===r.last.s})[0];if(o2){o2.e=t;commit();toast(L('سجّلت نهاية الدورة','Period end logged'))}}},svg('drop'),cw('انتهت دورتي','انتهت الدورة','My period ended')));
  else {
    if(testDays&&!lgT.lh) btns.appendChild(h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){openCycDay(key,t,'lh')}},svg('test'),cw('سجّلي اختبار اليوم','سجّل اختبار اليوم','Log today’s test')));
    btns.appendChild(h('button',{type:'button',class:'btn perbtn',style:testDays&&!lgT.lh?'':'flex:1',onclick:function(){startPeriod(key,t)}},svg('drop'),cw('بدأت دورتي','بدأت الدورة','My period started')));
  }
  hero.appendChild(btns);
  root.appendChild(hero);
  // late: a pregnancy test is the useful next step
  if(r.late){
    var neg=c.negTest&&c.negTest>=r.next;
    root.appendChild(h('section',{class:'cyc-card'},
      h('h2',{class:'cyc-h',text:neg?L('كان الاختبار سلبيًا ','The test was negative ')+relDays(diffDays(t,c.negTest)):cw('هل أجريتِ اختبار حمل؟','هل أجرت اختبار حمل؟','Done a pregnancy test?')}),
      h('p',{class:'small',style:'margin:0;color:var(--muted);line-height:1.6',text:neg?cw('إذا لم تبدأ الدورة خلال أيام، فكرّري الاختبار. وإذا استمر التأخير أسبوعًا، فراجعي الطبيبة.','إذا لم تبدأ الدورة خلال أيام، فيُكرَّر الاختبار. وإذا استمر التأخير أسبوعًا، فالأفضل مراجعة الطبيبة.','If it doesn’t start in a few days, test again. If it’s a week late, see a doctor.'):L('يكون اختبار الحمل المنزلي أدق بدءًا من أول يوم تأخير، والأفضل إجراؤه صباحًا.','A home pregnancy test is most reliable from the first day of a missed period, best in the morning.')}),
      h('div',{class:'two'},
        h('button',{type:'button',class:'btn primary',onclick:function(){undoable(L('سجّلت الحمل، وأوقفت التوقعات','Pregnancy logged; predictions paused'),function(){c.preg={since:t,lmp:r.last.s}})}},L('إيجابي · حامل','Positive · pregnant')),
        h('button',{type:'button',class:'btn',onclick:function(){c.negTest=t;commit();toast(L('سجّلت النتيجة','Result logged'))}},L('سلبي','Negative')))));
  }
  var ctc=contraCard(key,c,HP);if(ctc) root.appendChild(ctc);
  var qdc=qadaCard(key,c,HP);if(qdc) root.appendChild(qdc);
  // today, at a glance; tap to log
  root.appendChild(h('div',{class:'msec'},h('h2',{text:cw('سجّلي اليوم','تسجيل اليوم','Log today')}),h('span',{class:'small muted',text:cw('أو اضغطي أي يوم في الأعلى','أو اضغط أي يوم في الأعلى','or tap any day above')})));
  var tiles=h('div',{class:'qtiles'});
  function qt(ic,col,label,val,on,focus){tiles.appendChild(h('button',{type:'button',class:'qtile'+(on?' on':''),style:'--c:'+col,onclick:function(){openCycDay(key,t,focus)}},h('span',{class:'qt-i'},svg(ic)),h('span',{class:'qt-l',text:label}),h('b',{class:'qt-v',dir:'auto',text:val})))}
  qt('drop','var(--cyc)',L('الدورة','Period'),lgT.flow?optName(FLOW,lgT.flow):(r.days[t]&&r.days[t].per?L('من أيام الدورة','Period day'):L('لا يوجد','None')),!!lgT.flow||!!(r.days[t]&&r.days[t].per),'flow');
  if(goal==='ttc') qt('test','var(--accent)',L('اختبار التبويض','Ovulation test'),lgT.lh?(lgT.lh==='pos'?L('إيجابي اليوم','Positive today'):L('سلبي اليوم','Negative today')):(yest.lh==='pos'?L('إيجابي أمس','Positive yesterday'):L('لم يُسجَّل','Not logged')),!!lgT.lh||yest.lh==='pos','lh');
  var sy=[lgT.mucus&&goal==='ttc'?optName(MUCUS,lgT.mucus):''].concat((lgT.sym||[]).map(function(s){return optName(CSYM,s)})).filter(Boolean);
  qt('spark','var(--warn)',goal==='ttc'?L('الأعراض والإفرازات','Symptoms and discharge'):L('الأعراض','Symptoms'),sy.length?sy.slice(0,2).join(L('، ',', '))+(sy.length>2?' +'+(sy.length-2):''):L('لم يُسجَّل','Not logged'),sy.length>0,'sym');
  if(goal==='ttc') qt('thermo','var(--accent)',L('الحرارة الصباحية','Morning temperature'),lgT.bbt?'⁦'+lgT.bbt+'°⁩':L('لم تُسجَّل','Not logged'),!!lgT.bbt,'bbt');
  root.appendChild(tiles);
  // morning temperature for this cycle
  var temps=Object.keys(c.logs||{}).filter(function(x){return x>=r.last.s&&x<=t&&c.logs[x].bbt}).sort();
  if(temps.length&&goal==='ttc'){
    var vals=temps.map(function(x){return c.logs[x].bbt}),cover=Math.max.apply(null,vals.slice(0,6));
    var shift=null;for(var q=6;q+2<vals.length;q++){if(vals[q]>cover&&vals[q+1]>cover&&vals[q+2]>cover){shift=temps[q];break}}
    root.appendChild(h('section',{class:'cyc-card'},h('div',{class:'row'},h('h2',{class:'cyc-h',text:L('الحرارة الصباحية','Morning temperature')}),h('span',{class:'small muted',text:L('ترتفع بعد التبويض','Rises after ovulation')})),
      temps.length<3?h('div',{class:'bbt-few'},h('div',{class:'bbt-dots'},[0,1,2].map(function(i){return h('i',{class:i<temps.length?'on':''})})),
        h('div',{class:'small',text:cw('سجّلي حرارتك الصباحية 3 أيام على الأقل ليظهر الرسم.','سجّل حرارتها الصباحية 3 أيام على الأقل ليظهر الرسم.','Log the morning temperature on at least 3 days to see the chart.')})):bbtChart(r,temps,vals,cover),
      temps.length<3?null:h('div',{class:'small',style:'color:var(--muted)',text:shift?L('ارتفعت 3 أيام فوق الخط من ','Above the line for 3 days from ')+fmtDate(shift,{day:'numeric',month:'long'})+L('، فالتبويض حدث غالبًا قبلها بيوم.',', so ovulation most likely happened the day before.'):L('عندما ترتفع 3 أيام فوق الخط الأساسي، يتأكد حدوث التبويض.','Three days above the baseline confirms ovulation has happened.')})));
  }
  // the cycle in numbers
  var rl=r.lens.slice(-6),reg=rl.length>=2?(Math.max.apply(null,rl)-Math.min.apply(null,rl)<=7?L('منتظمة نسبيًا','Fairly regular'):L('غير منتظمة','Irregular')):'';
  root.appendChild(h('section',{class:'cyc-card'},
    h('div',{class:'row'},h('h2',{class:'cyc-h',text:cw('دورتك','دورتها','Your cycle')}),reg?h('span',{class:'small',style:'color:var(--accent);font-weight:600',text:reg}):null),
    h('div',{class:'cstats'},
      h('div',null,h('b',{text:String(r.avg)}),h('span',{text:L('متوسط الطول','Average length')})),
      h('div',null,h('b',{text:String(r.plen)}),h('span',{text:L('أيام الدورة','Period days')})),
      h('div',null,h('b',{dir:'ltr',text:rl.length>=2?Math.min.apply(null,rl)+'–'+Math.max.apply(null,rl):'—'}),h('span',{text:rl.length>=2?L('آخر '+(rl.length+1)+' دورات','Last '+(rl.length+1)+' cycles'):L('تحتاج دورتين','Needs 2 cycles')})))));
  if(goal==='track') root.appendChild(h('button',{type:'button',class:'goalnote',onclick:function(){openCycSettings(key)}},svg('info'),h('span',{text:L('الهدف: متابعة الدورة. تظهر أيام الخصوبة في التقويم فقط.','Goal: tracking the period. Fertile days show only in the calendar.')}),h('b',{text:L('تغيير','Change')})));
  root.appendChild(calRow());
  root.appendChild(guideRow('cycle'));
  root.appendChild(h('p',{class:'note',text:L('التوقعات تقديرية مبنية على الدورات السابقة وتختلف من شهر لآخر، ولا تصلح وسيلةً لمنع الحمل.','Predictions are estimates from past cycles and vary month to month; they are not a method of contraception.')}));
}
/* first time: the goal, the last start date, and two numbers */
function cycSetup(root,key){
  var t=today(),o={goal:'',s:'',len:28,plen:5},other=false;
  var box=h('div',{class:'stack'});root.appendChild(box);
  function draw(){
    box.textContent='';
    box.appendChild(h('p',{class:'muted',style:'margin:0;line-height:1.6',text:cw('سؤالان وتبدئين. يمكنك تعديل كل شيء لاحقًا.','سؤالان وتبدأ المتابعة. يمكن تعديل كل شيء لاحقًا.','Two questions and you’re set. Everything can be changed later.')}));
    box.appendChild(h('h2',{class:'cyc-h',text:L('ما الهدف؟','What’s the goal?')}));
    [['track','drop','var(--cyc)',L('متابعة الدورة','Track the period'),cw('معرفة موعد دورتي وتسجيل أعراضي','معرفة موعد الدورة وتسجيل الأعراض','Know when it’s coming and log symptoms')],
     ['ttc','heart','var(--accent)',L('محاولة الحمل','Trying to conceive'),L('أيام الخصوبة ووقت التبويض','Fertile days and ovulation timing')]].forEach(function(g){
      box.appendChild(h('button',{type:'button',class:'goalcard','aria-pressed':o.goal===g[0]?'true':'false',style:'--c:'+g[2],onclick:function(){o.goal=g[0];draw()}},
        h('span',{class:'gc-i'},svg(g[1])),h('span',{class:'info'},h('b',{text:g[3]}),h('span',{text:g[4]})),h('span',{class:'gc-r','aria-hidden':'true'},o.goal===g[0]?svg('check'):null)));
    });
    box.appendChild(h('h2',{class:'cyc-h',text:cw('متى بدأت آخر دورة؟','متى بدأت آخر دورة؟','When did the last period start?')}));
    var dc=h('div',{class:'datechips'});
    for(var i=0;i<35;i++){(function(day){
      dc.appendChild(h('button',{type:'button','aria-pressed':o.s===day?'true':'false','aria-label':fmtDate(day,{weekday:'long',day:'numeric',month:'long'}),onclick:function(){o.s=day;other=false;draw()}},
        h('span',{text:i===0?L('اليوم','Today'):(i===1?L('أمس','Yest.'):WDS[parseDk(day).getDay()])}),h('b',{text:String(parseDk(day).getDate())})));
    })(addDays(t,-i))}
    box.appendChild(dc);
    var d1=h('input',{type:'date',id:'cy-start',value:o.s,max:t});d1.addEventListener('input',function(){o.s=d1.value});
    box.appendChild(other?h('div',{class:'field'},h('label',{for:'cy-start',text:L('التاريخ','Date')}),d1)
      :h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){other=true;draw()}},svg('today'),cw('قبل أكثر من 5 أسابيع؟ اختاري التاريخ','قبل أكثر من 5 أسابيع؟ اختر التاريخ','More than 5 weeks ago? Pick the date')));
    if(o.s) box.appendChild(h('div',{class:'small muted',text:L('بدأت ','Started ')+fmtDate(o.s,{weekday:'long',day:'numeric',month:'long'})}));
    function stepper(label,kk,mn,mx,unit){
      return h('div',{class:'stepper'},h('span',{text:label}),h('span',{class:'st-c'},
        h('button',{type:'button','aria-label':L('أقل','Less'),onclick:function(){o[kk]=Math.max(mn,o[kk]-1);draw()}},svg('minus')),
        h('b',null,String(o[kk]),h('small',{text:' '+unit(o[kk])})),
        h('button',{type:'button','aria-label':L('أكثر','More'),onclick:function(){o[kk]=Math.min(mx,o[kk]+1);draw()}},svg('plus'))));
    }
    box.appendChild(stepper(L('طول الدورة عادةً','Usual cycle length'),'len',18,45,function(n){return n<=10?L('أيام','days'):L('يومًا','days')}));
    box.appendChild(stepper(L('كم يومًا تستمر','How many days it lasts'),'plen',1,12,function(n){return n<=10?L('أيام','days'):L('يومًا','days')}));
    box.appendChild(h('p',{class:'hint',text:cw('لستِ متأكدة؟ اتركيها كما هي، وستُعدَّل تلقائيًا بعد بضع دورات.','لست متأكدًا؟ اتركها كما هي، وستُعدَّل تلقائيًا بعد بضع دورات.','Not sure? Leave them; they adjust after a few cycles.')}));
    box.appendChild(guideRow('cycle'));
    box.appendChild(h('button',{type:'button',class:'btn primary block big',onclick:function(){
      if(!o.goal){toast(cw('اختاري الهدف أولًا.','اختر الهدف أولًا.','Choose the goal first.'));return}
      if(!o.s||o.s>t){toast(cw('اختاري متى بدأت آخر دورة.','اختر متى بدأت آخر دورة.','Choose when the last period started.'));return}
      S.cycles[key]={starts:[{s:o.s,e:null}],len:o.len,plen:o.plen,logs:{},remFert:true,remPer:true,goal:o.goal};
      if(diffDays(o.s,t)>=o.plen) S.cycles[key].starts[0].e=addDays(o.s,o.plen-1);
      commit();window.scrollTo(0,0);
    }},cw('ابدئي المتابعة','بدء المتابعة','Start tracking')));
  }
  draw();
}
/* the month: tap a day to see what was logged, right under the calendar */
var cycSel=null;
function cycleCalView(root){
  var key=cycKey(HP),c=cycOf(HP),t=today();
  if(!c||!c.starts||!c.starts.length){healthView='cycle';render();return}
  var r=cycCalc(c),sp=cycSpread(r),goal=cycGoal(c);
  if(!cycMonth) cycMonth=t.slice(0,7);
  if(!cycSel) cycSel=t;
  var y=+cycMonth.slice(0,4),m=+cycMonth.slice(5,7),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate();
  var cal=h('div',{class:'ccal2'});
  WDS.forEach(function(w){cal.appendChild(h('div',{class:'hd',text:w}))});
  for(var i=0;i<first.getDay();i++) cal.appendChild(h('span'));
  for(var dnum=1;dnum<=days;dnum++){
    (function(kd,dn){
      var f=r.days[kd]||{},lg=(c.logs||{})[kd],cls=[];
      if(!c.preg||kd<=t){
        if(f.per) cls.push('per'); else if(f.pred&&!c.preg) cls.push('pred');
        else if(!c.preg&&(f.ov||f.ovEst)) cls.push('ov');
        else if(!c.preg&&f.fert) cls.push('fert');
        if(kd<t&&!f.per&&(f.fert||f.ov||f.ovEst)) cls.push('old');
      }
      if(kd===t) cls.push('today');if(kd===cycSel) cls.push('sel');
      var lab=fmtDate(kd,{weekday:'long',day:'numeric',month:'long'})+(f.per?L(' · دورة',' · period'):(f.pred?L(' · دورة متوقعة',' · expected period'):''))+(f.ov||f.ovEst?L(' · تبويض متوقع',' · expected ovulation'):(f.fert?L(' · خصوبة',' · fertile'):''))+(lg?L(' · مسجّل',' · logged'):'');
      cal.appendChild(h('button',{type:'button',class:cls.join(' '),'aria-label':lab,'aria-pressed':kd===cycSel?'true':'false',onclick:function(){cycSel=kd;render()}},
        h('span',{text:dn}),lg&&Object.keys(lg).length?h('i',{class:lg.lh==='pos'?'lh':'','aria-hidden':'true'}):null));
    })(y+'-'+pad(m)+'-'+pad(dnum),dnum);
  }
  function shift(n){var d=new Date(y,m-1+n,1);cycMonth=d.getFullYear()+'-'+pad(d.getMonth()+1);render()}
  root.appendChild(h('section',{class:'cyc-card'},
    h('div',{class:'row'},h('button',{type:'button',class:'iconbtn','aria-label':L('الشهر السابق','Previous month'),onclick:function(){shift(-1)}},svg('chev','chev back')),
      h('h2',{class:'cyc-h',text:fmtMonth(cycMonth)}),
      h('button',{type:'button',class:'iconbtn','aria-label':L('الشهر التالي','Next month'),onclick:function(){shift(1)}},svg('chev','chev'))),
    cal,
    h('div',{class:'legend'},h('span',null,h('i',{class:'lg per'}),L('الدورة','Period')),h('span',null,h('i',{class:'lg pred'}),L('متوقعة','Expected')),
      h('span',null,h('i',{class:'lg fert'}),L('أيام الخصوبة','Fertile days')),h('span',null,h('i',{class:'lg ov'}),L('التبويض المتوقع','Expected ovulation')),h('span',null,h('i',{class:'lg dot'}),L('مسجّل','Logged')))));
  // the chosen day
  var sel=cycSel,f=r.days[sel]||{},lg=(c.logs||{})[sel],dayN=null;
  var st=c.starts.filter(function(x){return x.s<=sel}).sort(function(a,b){return a.s<b.s?1:-1})[0];if(st) dayN=diffDays(st.s,sel)+1;
  var items=cycLogText(lg,goal);
  root.appendChild(h('section',{class:'cyc-card'},
    h('div',{class:'row'},h('div',null,h('b',{style:'font-size:16px',text:fmtDate(sel,{weekday:'long',day:'numeric',month:'long'})}),
      h('div',{class:'small muted',text:[dayN&&dayN<=60?L('اليوم ','Day ')+dayN:'',f.per?L('أيام الدورة','Period'):(f.pred?L('دورة متوقعة','Expected period'):cycPhaseName(r,sel))].filter(Boolean).join(' · ')})),
      sel<=t?h('div',{class:'wrap',style:'gap:6px;justify-content:flex-end'},periodAt(c,sel)?h('button',{type:'button',class:'btn sm ghost',onclick:function(){openPeriodEdit(key,periodAt(c,sel).s)}},L('تعديل الدورة','Edit period')):null,h('button',{type:'button',class:'btn sm soft',onclick:function(){openCycDay(key,sel)}},items.length?L('تعديل اليوم','Edit day'):L('تسجيل','Log'))):null),
    items.length?h('div',{class:'cchips2'},items.map(function(x){return h('span',{dir:'auto',text:x})})):h('div',{class:'small muted',text:sel>t?L('يوم قادم','A coming day'):L('لا يوجد تسجيل لهذا اليوم','Nothing logged for this day')})));
  // the last six cycles: period part and the rest
  var hist=h('div',{class:'hbars2'}),rows=r.starts.slice().reverse().slice(0,6);
  var lens=rows.map(function(x){var nx=r.starts[r.starts.indexOf(x)+1];return nx?diffDays(x.s,nx.s):null});
  var mxl=Math.max.apply(null,lens.filter(Boolean).concat([r.avg,30,diffDays(rows[0].s,t)+1]));
  rows.forEach(function(x,i){
    var len=lens[i],cur=len===null,v=cur?diffDays(x.s,t)+1:len,pl=x.e?diffDays(x.s,x.e)+1:Math.min(v,r.plen);
    hist.appendChild(h('button',{type:'button',class:'hb2','aria-label':fmtDate(x.s,{day:'numeric',month:'long',year:'numeric'})+' · '+(cur?L('الدورة الحالية، اليوم ','current cycle, day ')+v:daysText(len)),onclick:function(){openPeriodEdit(key,x.s)}},
      h('span',{class:'d',text:fmtDate(x.s,{day:'numeric',month:'short'})}),
      h('span',{class:'tr'},h('span',{class:'p',style:'width:'+(pl/mxl*100).toFixed(1)+'%'}),h('span',{class:'r'+(cur?' cur':''),style:'width:'+(Math.max(0,v-pl)/mxl*100).toFixed(1)+'%'})),
      h('b',{text:cur?'—':String(len)})));
  });
  root.appendChild(h('section',{class:'cyc-card'},
    h('div',{class:'row'},h('h2',{class:'cyc-h',text:L('آخر الدورات','Recent cycles')}),h('span',{class:'small muted',text:L('المتوسط ','Average ')+daysText(r.avg)})),
    hist,h('div',{class:'small muted',text:L('اضغط على أي دورة لتعديل تاريخها.','Tap a period to fix its dates.')}),h('div',{class:'small',style:'color:var(--muted);border-top:1px solid var(--line);padding-top:8px',text:sp.text}),
    h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){
      var d=h('input',{type:'date',id:'cy-add',max:t});
      openSheet(h('h2',{text:L('إضافة دورة سابقة','Add a past period')}),h('div',{class:'field'},h('label',{for:'cy-add',text:L('تاريخ البداية','Start date')}),d),
        h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){if(!d.value) return;closeSheet();startPeriod(key,d.value)}},L('إضافة','Add'))));
    }},svg('plus'),L('إضافة دورة سابقة','Add a past period'))));
}
function openCycSettings(key){
  var c=S.cycles[key],pid=key==='_me'?'':key;
  function sw(id,label,sub,on,fn){return h('label',{class:'switch lrow',for:id},h('span',null,h('span',{class:'pl',text:label}),sub?h('span',{class:'ps',text:sub}):null),h('input',{type:'checkbox',id:id,checked:on,onchange:function(e){fn(e.target.checked);commit(true)}}))}
  function draw(){
    var rows=[],goal=cycGoal(c);
    if(c){
      rows.push(h('div',{class:'lrow',style:'flex-direction:column;align-items:stretch;gap:8px;cursor:default'},h('span',{class:'pl',text:L('الهدف','Goal')}),
        segOf([['track',L('متابعة الدورة','Track the period')],['ttc',L('محاولة الحمل','Trying to conceive')]],goal,function(v){c.goal=v;commit();draw()})));
      if(goal==='ttc') rows.push(sw('cs-fw',L('تذكير قبل أيام الخصوبة','Reminder before the fertile days'),L('الساعة 8 مساءً قبلها بيوم','8 pm the day before'),c.remFert!==false&&c.remind!==false,function(v){c.remFert=v;delete c.remind}));
      rows.push(sw('cs-per',L('تذكير قبل الدورة','Reminder before a period'),L('قبلها بيومين','Two days before'),c.remPer!==false&&c.remind!==false,function(v){c.remPer=v;delete c.remind}));
      rows.push(lrow(L('وسيلة منع الحمل','Contraception'),c.contra&&c.contra.type?contraName(c.contra):L('لا يوجد','None'),function(){openContra(key,pid)}));
      rows.push(lrow(L('وضع الحمل','Pregnancy mode'),c.preg?L('مفعّل','On'):'',function(){openPregStart(key,pid)}));
      if(ramadanInfo(today())){
        rows.push(sw('cs-qd',L('قضاء رمضان','Ramadan make-up'),L('يحسب أيام الإفطار من الدورة المسجّلة في رمضان','Counts the missed days from periods logged in Ramadan'),!c.qadaOff,function(v){if(v) delete c.qadaOff;else c.qadaOff=true;setTimeout(function(){render();draw()},0)}));
        var Qs=c.qadaOff?null:qadaInfo(c);
        if(Qs) rows.push(lrow(L('أيام القضاء','Make-up days'),Qs.n?L('تبقّى ','Left: ')+daysText(Qs.left):L('لا أيام','None'),function(){openQada(key)}));
      }
      var ln=h('input',{type:'number',id:'cs-len',inputmode:'numeric',min:'18',max:'45',value:String(c.len||28),style:'max-width:90px'});
      ln.addEventListener('change',function(){var v=Math.round(+ln.value);if(v>=18&&v<=45){c.len=v;commit(true)}});
      rows.push(h('label',{class:'lrow',for:'cs-len'},h('span',null,h('span',{class:'pl',text:L('طول الدورة المعتاد','Usual cycle length')}),h('span',{class:'ps',text:L('يُستخدم حتى تُسجَّل دورتان، ثم يُحسب منهما','Used until two cycles are logged, then worked out from them')})),ln));
      rows.push(h('button',{type:'button',class:'lrow danger',onclick:function(){closeSheet();undoable(L('أوقفت المتابعة وحذفت السجل','Tracking stopped and history deleted'),function(){delete S.cycles[key]})}},h('span',{class:'pl',text:L('إيقاف المتابعة وحذف السجل','Stop tracking and delete history')})));
    }
    openSheet(h('h2',{text:L('إعدادات المتابعة','Tracking settings')}),h('div',{class:'lgroup'},rows));
  }
  draw();
}
/* one day: flow, ovulation test, discharge, symptoms, temperature, note */
function openCycDay(key,day,focus){
  var c=S.cycles[key];if(!c) return;
  c.logs=c.logs||{};
  var t=today(),goal=cycGoal(c),lg=clone(c.logs[day]||{});lg.sym=(lg.sym||[]).slice();
  var r=cycCalc(c),f=r.days[day]||{};
  var start=periodAt(c,day);
  var st=c.starts.filter(function(x){return x.s<=day}).sort(function(a,b){return a.s<b.s?1:-1})[0],dayN=st?diffDays(st.s,day)+1:null;
  var bbt=h('input',{type:'number',id:'cy-bbt',inputmode:'decimal',step:'0.01',min:'34',max:'40',value:lg.bbt||'',placeholder:'36.50',dir:'ltr'});
  var nt=h('input',{type:'text',id:'cy-note',dir:'auto',value:lg.note||'',placeholder:L('اختياري','Optional')});
  function opts(list,cur,fn,multi,note){
    var g=h('div',{class:'copts',role:'group'});
    list.forEach(function(o){
      var on=multi?cur.indexOf(o[0])>=0:cur===o[0];
      g.appendChild(h('button',{type:'button','aria-pressed':on?'true':'false',onclick:function(){fn(o[0]);draw()}},on?svg('check'):null,o[1],note&&note[o[0]]?h('small',{text:note[o[0]]}):null));
    });
    return g;
  }
  function sec(title,body,id,extra){return h('div',{class:'csec',id:id||null},h('div',{class:'csec-h'},h('b',{text:title}),extra||null),body)}
  function draw(){
    var flow=h('div',{class:'cflow',role:'group','aria-label':L('الدورة','Period')});
    FLOW.forEach(function(o){
      var on=(lg.flow||'')===o[0];
      flow.appendChild(h('button',{type:'button',class:o[0]?null:'none','aria-pressed':on?'true':'false',onclick:function(){lg.flow=o[0]||undefined;if(!lg.flow) delete lg.flow;draw()}},
        h('span',{class:'cf-d','aria-hidden':'true'},o[2]?Array.apply(null,Array(o[2])).map(function(){return svg('drop')}):'—'),h('span',{text:o[1]})));
    });
    var body=[
      h('div',{class:'cday-h'},
        h('button',{type:'button',class:'iconbtn','aria-label':L('اليوم السابق','Previous day'),onclick:function(){save(true);openCycDay(key,addDays(day,-1))}},svg('chev','chev back')),
        h('div',{class:'cday-t'},h('b',{text:fmtDate(day,{weekday:'long',day:'numeric',month:'long'})}),
          h('span',{text:[dayN&&dayN<=60?L('اليوم '+dayN+' من الدورة','Cycle day '+dayN):'',f.per?L('أيام الدورة','Period'):(goal==='ttc'?cycPhaseName(r,day):'')].filter(Boolean).join(' · ')})),
        h('button',{type:'button',class:'iconbtn','aria-label':L('اليوم التالي','Next day'),disabled:day>=t,onclick:function(){save(true);openCycDay(key,addDays(day,1))}},svg('chev','chev'))),
      sec(L('الدورة','Period'),flow,'cy-flow',start?h('button',{type:'button',class:'btn sm soft',onclick:function(){save(true);openPeriodEdit(key,start.s)}},svg('pencil'),L('تعديل الدورة','Edit period')):null),
      start?h('div',{class:'small',style:'color:var(--cyc-ink);margin-top:-8px',text:(start.s===day?L('بداية دورة','Period start'):L('من دورة بدأت ','Part of a period that started ')+fmtDate(start.s,{day:'numeric',month:'long'}))+(start.e?L(' · انتهت ',' · ended ')+fmtDate(start.e,{day:'numeric',month:'long'}):'')}):null
    ];
    if(goal==='ttc'){
      body.push(sec(L('اختبار التبويض','Ovulation test'),opts([['',L('بدون اختبار','No test')],['neg',L('سلبي','Negative')],['pos',L('إيجابي','Positive')]],lg.lh||'',function(v){if(v) lg.lh=v; else delete lg.lh}),'cy-lh'));
      if(lg.lh==='pos') body.push(h('p',{class:'hint',style:'margin-top:-8px',text:L('يحدث التبويض غالبًا خلال 24–36 ساعة من النتيجة الإيجابية، لذا يكون هذا اليوم والغد أعلى فرصة.','Ovulation usually follows within 24–36 hours, so this day and the next are the best chance.')}));
      body.push(sec(L('الإفرازات','Discharge'),opts(MUCUS,lg.mucus||'',function(v){if(lg.mucus===v) delete lg.mucus; else lg.mucus=v},false,{egg:L('علامة خصوبة','fertile sign')}),'cy-mucus'));
    }
    body.push(sec(L('الأعراض','Symptoms'),opts(CSYM,lg.sym,function(v){var i=lg.sym.indexOf(v);if(i>=0) lg.sym.splice(i,1); else lg.sym.push(v)},true),'cy-sym'));
    body.push(h('div',{class:'two'},
      goal==='ttc'?h('div',{class:'field',id:'cy-bbtf'},h('label',{for:'cy-bbt',text:L('الحرارة الصباحية (°م)','Morning temperature (°C)')}),bbt):null,
      h('div',{class:'field',style:goal==='ttc'?'':'grid-column:1/-1'},h('label',{for:'cy-note',text:L('ملاحظة','Note')}),nt)));
    body.push(h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){save(false)}},L('حفظ','Save'))));
    openSheet.apply(null,body);
  }
  function save(quiet){
    var v={};
    if(lg.flow) v.flow=lg.flow;if(lg.lh) v.lh=lg.lh;if(lg.mucus) v.mucus=lg.mucus;if(lg.sym&&lg.sym.length) v.sym=lg.sym.slice();
    var b=parseFloat(bbt.value);if(b>=34&&b<=40) v.bbt=Math.round(b*100)/100;
    if(nt.value.trim()) v.note=nt.value.trim();
    var before=JSON.stringify(c.logs[day]||{});
    if(Object.keys(v).length) c.logs[day]=v; else delete c.logs[day];
    // bleeding on a day outside a logged period starts one; inside the days after a start, it extends it
    var msg=L('حفظت','Saved');
    if(v.flow&&v.flow!=='spot'&&!(f.per&&!f.pred)){
      var prev=c.starts.filter(function(x){return x.s<=day}).sort(function(a,b){return a.s<b.s?1:-1})[0];
      if(prev&&diffDays(prev.s,day)<10){if(prev.e&&prev.e<day) prev.e=day}
      else {
        var nx=c.starts.filter(function(x){return x.s>day}).sort(function(a,b){return a.s<b.s?-1:1})[0];
        if(nx&&diffDays(day,nx.s)<10){nx.s=day}
        else {c.starts.push({s:day,e:null});c.starts.sort(function(a,b){return a.s<b.s?-1:1});msg=L('حفظت، وسجّلت بداية دورة في هذا اليوم','Saved, and logged a period start on this day')}
      }
    }
    if(quiet&&before===JSON.stringify(c.logs[day]||{})) return;
    if(!quiet) closeSheet();
    commit();
    if(!quiet) toast(msg);
  }
  draw();
  if(focus){setTimeout(function(){var el=document.getElementById({flow:'cy-flow',lh:'cy-lh',sym:goal==='ttc'?'cy-mucus':'cy-sym',bbt:'cy-bbtf'}[focus]);if(el) el.scrollIntoView({block:'center'})},60)}
}

function bbtChart(r,keys,vals,cover){
  var W=330,H=110,mn=Math.min.apply(null,vals.concat([cover]))-0.2,mx=Math.max.apply(null,vals.concat([cover]))+0.25;
  var ovDay=r.ov?diffDays(r.last.s,r.ov)+1:14,n=Math.max(ovDay+4,keys.length?diffDays(r.last.s,keys[keys.length-1])+3:1,10);
  function X(k){var d=diffDays(r.last.s,k);return (W-28-(d/(n-1||1))*(W-40)).toFixed(1)}
  function Y(v){return (8+(mx-v)/(mx-mn)*(H-24)).toFixed(1)}
  var pts=keys.map(function(k,i){return X(k)+','+Y(vals[i])}).join(' ');
  var el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.setAttribute('viewBox','0 0 '+W+' '+H);el.setAttribute('width','100%');el.setAttribute('height',H);
  el.setAttribute('role','img');el.setAttribute('aria-label',L('الحرارة الصباحية في هذه الدورة','Morning temperatures this cycle'));
  el.innerHTML='<text x="'+W+'" y="14" font-size="12" text-anchor="end" style="fill:var(--muted)">'+mx.toFixed(1)+'</text><text x="'+W+'" y="'+(H-6)+'" font-size="12" text-anchor="end" style="fill:var(--muted)">'+mn.toFixed(1)+'</text>'+
    '<line x1="0" y1="'+Y(cover)+'" x2="'+(W-30)+'" y2="'+Y(cover)+'" style="stroke:var(--warn)" stroke-width="1.5" stroke-dasharray="4 4"/>'+
    '<polyline points="'+pts+'" fill="none" style="stroke:var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>'+
    keys.map(function(k,i){return '<circle cx="'+X(k)+'" cy="'+Y(vals[i])+'" r="'+(i===keys.length-1?4.5:2.5)+'" style="fill:var(--accent);stroke:var(--card)" stroke-width="1.5"/>'}).join('');
  return el;
}
var guideBack='cycle';
function guideRow(from){
  return h('button',{type:'button',class:'mrow solo',onclick:function(){guideBack=from;tab='health';healthView='fertguide';render();window.scrollTo(0,0)}},tile('info','#0E7490'),
    h('span',{class:'info'},h('span',{class:'nm',text:L('إرشادات التبويض والخصوبة','Ovulation and fertility guide')}),h('span',{class:'sub',text:L('معلومات من مصادر طبية موثوقة','From trusted medical sources')})),svg('chev','chev'));
}
var GUIDE=[
  ['drop',['نافذة الخصوبة: 6 أيام فقط','The fertile window is just 6 days'],[
    ['أعلى فرصة للحمل في الأيام الخمسة قبل التبويض ويوم التبويض نفسه.','Pregnancy is most likely in the five days before ovulation and on the day itself.'],
    ['الحيوانات المنوية تعيش داخل الجسم حتى 5 أيام، أما البويضة فتعيش 12–24 ساعة فقط بعد خروجها.','Sperm can live up to 5 days inside the body; the egg lives only 12–24 hours after release.'],
    ['لذلك تحدث أغلب حالات الحمل من جماع في اليومين أو الأيام الثلاثة التي تسبق التبويض، لا بعده.','So most pregnancies come from sex in the two or three days before ovulation, not after it.']]],
  ['today',['كم مرة وأي توقيت؟','How often, and when?'],[
    ['الجماع كل يوم أو يومين خلال نافذة الخصوبة كافٍ، وكل يومين أو ثلاثة يعطي فرصة قريبة من كل يوم.','Every day or two during the fertile window is enough; every two to three days works about as well as daily.'],
    ['الانقطاع الطويل لا يزيد الفرصة، والانتظام أفضل من التركيز على يوم واحد.','Long breaks don’t raise the chance; being regular beats aiming at one exact day.'],
    ['لا يكون التبويض دائمًا في اليوم 14؛ فهو يحدث تقريبًا قبل الدورة القادمة بـ14 يومًا، لذا يختلف حسب طول الدورة.','Ovulation isn’t always on day 14; it comes about 14 days before the next period, so it depends on your cycle length.']]],
  ['tube',['اختبار التبويض (LH)','Ovulation tests (LH)'],[
    ['يرتفع هرمون LH قبل التبويض بيوم إلى يومين، ويكشف الاختبار هذا الارتفاع في البول.','LH rises one to two days before ovulation, and the test picks up that rise in urine.'],
    ['ابدؤوا الاختبار قبل التبويض المتوقع بـ5–6 أيام، وفي الوقت نفسه تقريبًا كل يوم.','Start 5–6 days before your expected ovulation, at about the same time each day.'],
    ['أول نتيجة إيجابية تعني أن اليوم والغد أفضل وقت. سجّلوها في التطبيق لتُعدَّل التوقعات.','The first positive means today and tomorrow are the best time. Log it here and the predictions adjust.']]],
  ['health',['الحرارة الصباحية والإفرازات','Morning temperature and discharge'],[
    ['ترتفع الحرارة نحو نصف درجة بعد التبويض، فهي تؤكد حدوثه ولا تنبّه إليه مسبقًا.','Temperature rises about half a degree after ovulation, so it confirms it happened rather than predicting it.'],
    ['تُقاس فور الاستيقاظ وقبل النهوض من السرير، وفي الوقت نفسه كل يوم.','Take it as soon as you wake, before getting up, at the same time every day.'],
    ['الإفرازات الشفافة المطاطية مثل بياض البيض علامة على قرب التبويض.','Clear, stretchy discharge like raw egg white is a sign ovulation is near.']]],
  ['plus',['قبل الحمل','Before pregnancy'],[
    ['يُنصح بحمض الفوليك قبل محاولة الحمل بشهر على الأقل، والجرعة المعتادة 400 ميكروجرام يوميًا. اسألوا الطبيبة عن الجرعة المناسبة.','Folic acid is advised from at least a month before trying; the usual dose is 400 micrograms a day. Ask your doctor what’s right for you.'],
    ['تأكدوا من التطعيمات، مثل الحصبة الألمانية، قبل الحمل.','Check your vaccinations, such as rubella, before pregnancy.'],
    ['من الطبيعي ألّا يحدث الحمل في الشهر الأول: يحدث الحمل لنحو 70% من الأزواج خلال 3 أشهر، و80% خلال 6 أشهر، و90% خلال سنة.','It’s normal not to conceive in the first month: about 70% of couples do within 3 months, 80% within 6 and 90% within a year.']]],
  ['steth',['متى تراجعون الطبيب؟','When to see a doctor'],[
    ['بعد سنة من المحاولة المنتظمة إذا كان عمر الزوجة أقل من 35، وبعد 6 أشهر إذا كان 35 أو أكثر، وفورًا إذا تجاوز 40.','After a year of regular trying if she is under 35, after 6 months if 35 or over, and straight away if over 40.'],
    ['ولا تنتظروا إذا كانت الدورة غير منتظمة (أقصر من 25 يومًا أو أطول من 35)، أو تغيب، أو يوجد نزيف بين الدورات، أو مشكلة معروفة لدى أحد الطرفين.','Don’t wait if cycles are irregular (shorter than 25 or longer than 35 days), missing, with bleeding between periods, or if either partner has a known problem.']]],
  ['people',['للرجل','For men'],[
    ['يكون للرجل دور في قرابة نصف حالات تأخر الحمل، لذا يُفضَّل أن يُفحص الطرفان معًا.','Men play a part in about half of cases of trouble conceiving, so both partners should be checked.'],
    ['تحتاج الحيوانات المنوية نحو 74 يومًا لتتكوّن، لذا يظهر أثر أي تغيير في نمط الحياة في التحليل بعد 3 أشهر تقريبًا.','Sperm take about 74 days to form, so a lifestyle change shows in a semen test after about 3 months.'],
    ['قد يؤثر المرض أو الحرارة العالية أو بعض الأدوية خلال الأشهر الثلاثة التي تسبق التحليل في نتيجته، فاذكرها لطبيبك.','Illness, a high fever or some medicines in the 3 months before a test can affect the result, so tell your doctor.'],
    ['ابتعد عن التدخين، وحافظ على وزن صحي، وتجنّب تعريض الخصيتين للحرارة، مثل الساونا والجاكوزي ووضع الحاسوب المحمول على الحِجر.','Avoid smoking, keep a healthy weight, and avoid heat on the testicles such as saunas, hot tubs and a laptop on your lap.']]]
];
function fertGuide(root){
  root.appendChild(h('p',{class:'small muted',text:L('ملخص مبسّط من جهات طبية معروفة، ولا يغني عن استشارة الطبيب.','A plain summary from well-known medical bodies. It doesn’t replace your doctor’s advice.')}));
  GUIDE.forEach(function(g,i){
    root.appendChild(h('details',{class:'guide',open:i===0?true:null},
      h('summary',null,h('span',{class:'gic','aria-hidden':'true'},svg(g[0])),h('span',{class:'pl',text:L(g[1][0],g[1][1])}),svg('chev','chev')),
      h('ul',null,g[2].map(function(p){return h('li',{text:L(p[0],p[1])})}))));
  });
}
function periodAt(c,day){
  var p=c.starts.filter(function(x){return x.s<=day}).sort(function(a,b){return a.s<b.s?1:-1})[0];
  if(!p) return null;return day<=(p.e||addDays(p.s,(c.plen||5)-1))?p:null;
}
function periodRange(p){return fmtDate(p.s,{day:'numeric',month:'long'})+(p.e?' – '+fmtDate(p.e,{day:'numeric',month:'long'}):'')}
/* fix a period's dates when the start or end was logged by mistake */
function openPeriodEdit(key,s0){
  var c=S.cycles[key];if(!c) return;
  var p=c.starts.filter(function(x){return x.s===s0})[0];if(!p) return;
  var t=today(),others=c.starts.filter(function(x){return x!==p});
  var latest=!others.some(function(x){return x.s>p.s});
  var sd=h('input',{type:'date',id:'pe-s',value:p.s,max:t}),ed=h('input',{type:'date',id:'pe-e',value:p.e||'',min:p.s,max:t});
  sd.addEventListener('change',function(){ed.min=sd.value||''});
  var err=h('div',{class:'err',role:'alert'});
  function save(){
    var a=sd.value,b=ed.value||null;err.textContent='';
    if(!a){err.textContent=L('اختر تاريخ البداية.','Choose the start date.');return}
    if(a>t){err.textContent=L('لا يمكن أن تبدأ الدورة في يوم قادم.','A period can’t start on a future day.');return}
    if(b&&b<a){err.textContent=L('تاريخ النهاية قبل البداية.','The end date is before the start.');return}
    if(b&&diffDays(a,b)>14){err.textContent=L('المدة أطول من 15 يومًا. تأكّد من التاريخين.','That’s longer than 15 days. Check the dates.');return}
    if(others.some(function(x){return Math.abs(diffDays(x.s,a))<10})){err.textContent=L('هذا التاريخ قريب جدًا من دورة أخرى مسجّلة.','This date is too close to another logged period.');return}
    var nx=others.filter(function(x){return x.s>a}).sort(function(x,y){return x.s<y.s?-1:1})[0];
    if(nx&&b&&b>=nx.s){err.textContent=L('النهاية تتجاوز بداية الدورة التالية.','The end runs into the next period.');return}
    if(a===p.s&&b===(p.e||null)){closeSheet();return}
    closeSheet();
    undoable(L('عدّلت تاريخ الدورة','Period dates updated'),function(){p.s=a;p.e=b;c.starts.sort(function(x,y){return x.s<y.s?-1:1});if(cycSel&&cycSel<a&&cycSel>=s0) cycSel=a});
  }
  openSheet(h('h2',{text:L('تعديل الدورة','Edit period')}),
    h('p',{class:'hint',text:L('صحّح تاريخ البداية أو النهاية إذا سُجّل بالخطأ، وتُعاد التوقعات تلقائيًا.','Fix the start or end date if it was logged by mistake. Predictions update automatically.')}),
    h('div',{class:'two'},
      h('div',{class:'field'},h('label',{for:'pe-s',text:L('تاريخ البداية','Start date')}),sd),
      h('div',{class:'field'},h('label',{for:'pe-e',text:L('تاريخ النهاية','End date')}),ed)),
    h('p',{class:'hint',text:latest?L('اترك النهاية فارغة إذا لم تنتهِ الدورة بعد.','Leave the end empty if it hasn’t ended yet.'):L('إذا تركت النهاية فارغة تُحسب من المدة المعتادة.','If you leave the end empty, your usual length is used.')}),
    err,
    h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){confirmPeriodDelete(key,p.s)}},svg('trash'),L('حذف هذه الدورة','Delete this period')),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:save},L('حفظ','Save'))));
}
function confirmPeriodDelete(key,s0){
  var c=S.cycles[key];if(!c) return;
  var p=c.starts.filter(function(x){return x.s===s0})[0];if(!p) return;
  openSheet(h('div',{class:'cdel'},h('span',{class:'cdel-ic','aria-hidden':'true'},svg('trash')),
      h('h2',{text:L('حذف هذه الدورة؟','Delete this period?')}),
      h('p',{class:'cdel-d',text:periodRange(p)}),
      h('p',{class:'muted',text:L('سيُحذف تاريخ هذه الدورة من السجل وتُعاد التوقعات. ما سجّلته في الأيام من أعراض واختبارات يبقى كما هو.','This period’s dates are removed and predictions update. What you logged on those days, like symptoms and tests, stays.')})),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:function(){openPeriodEdit(key,s0)}},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn danger solid',style:'flex:1',onclick:function(){closeSheet();undoable(L('حذفت الدورة','Period deleted'),function(){c.starts=c.starts.filter(function(x){return x!==p})})}},L('حذف الدورة','Delete period'))));
}
function startPeriod(key,day){
  var c=S.cycles[key];if(!c) return;
  if(c.starts.some(function(x){return x.s===day})){toast(L('مسجّلة من قبل','Already logged'));return}
  // a start within a few days after the previous one is the same period
  var prev=c.starts.filter(function(x){return x.s<day}).sort(function(a,b){return a.s<b.s?1:-1})[0];
  if(prev&&diffDays(prev.s,day)<10){toast(L('هذا اليوم داخل دورة مسجّلة','This day is inside a logged period'));return}
  if(prev&&!prev.e) prev.e=addDays(prev.s,Math.min(c.plen||5,diffDays(prev.s,day))-1);
  undoable(L('سجّلت بداية الدورة','Period start logged'),function(){c.starts.push({s:day,e:null});c.starts.sort(function(a,b){return a.s<b.s?-1:1})});
}
function profileView(root){
  var c=cardOf(HP),i=c.ins||{},t=today();
  root.appendChild(profileHead());
  var g=h('div',{class:'mft'});
  function ft(ic,col,title,sub,fn){g.appendChild(h('button',{type:'button',class:'mft-t',onclick:fn},tile(ic,col),h('span',{class:'mft-x'},h('b',{text:title}),sub?h('span',{dir:'auto',text:sub}):null)))}
  function go2(v,extra){return function(){if(extra) extra();healthView=v;confirmKey=null;render();window.scrollTo(0,0)}}
  var nl=S.labs.filter(mine).length;
  ft('flask','#0369a1',L('النتائج','Results'),nl?countWord(nl,L('نتيجة واحدة','1 result'),L('نتيجتان','2 results'),L('نتائج','results'),L('نتيجة','results')):L('لا نتائج بعد','None yet'),go2('results',function(){labKind='all';resTab='tests'}));
  var na=S.appts.filter(function(a){return mine(a)&&apptAt(a)>Date.now()-3600000}).sort(function(a,b){return apptAt(a)-apptAt(b)})[0];
  ft('steth','var(--tl-visit)',L('المواعيد','Visits'),na?L('القادم ','Next ')+relDays(diffDays(t,na.date)):L('لا مواعيد قادمة','None coming'),go2('appts'));
  ft('hosp','#7c3aed',L('الأطباء والمستشفيات','Doctors & hospitals'),S.hospitals.length||S.doctors.length?[S.hospitals.length?countWord(S.hospitals.length,L('مستشفى واحد','1 hospital'),L('مستشفيان','2 hospitals'),L('مستشفيات','hospitals'),L('مستشفى','hospitals')):'',S.doctors.length?countWord(S.doctors.length,L('طبيب واحد','1 doctor'),L('طبيبان','2 doctors'),L('أطباء','doctors'),L('طبيبًا','doctors')):''].filter(Boolean).join(' · '):L('أضف مستشفاك','Add your hospital'),go2('hospitals',function(){hospOpen=null}));
  var rd=(S.readings||[]).filter(mine).sort(function(a,b){return (a.at||0)<(b.at||0)?1:-1})[0];
  ft('pulse','#b42318',L('القراءات','Readings'),rd&&rd.at?L('آخرها ','Last ')+fmtDate(dk(new Date(rd.at)),{day:'numeric',month:'short'}):L('ضغط · سكر · وزن','BP · sugar · weight'),go2('results',function(){labKind='readings';resTab='readings'}));
  var ne=recEvents().length;
  ft('clock','#0b6b63',L('السجل','Record'),ne?countWord(ne,L('حدث واحد','1 event'),L('حدثان','2 events'),L('أحداث','events'),L('حدثًا','events')):L('كل شيء في مكان واحد','Everything in one place'),go2('record',function(){recTab='events';recF='all';recMore=40}));
  if(!cycHidden(HP)){var cs=cycStatus(HP);ft('drop','var(--cyc)',L('الدورة والتبويض','Period & ovulation'),cs?cs.text:L('ابدئي المتابعة','Start tracking'),go2('cycle'))}
  else ft('report','#57534e',L('تقرير للطبيب','Doctor report'),L('أدويتك ونتائجك في ملف','Medicines and results in one file'),openReport);
  root.appendChild(walletSection());
  var ro=S.settings.recOpen!==false;
  var sec=h('section',{class:'wallet recsec'+(ro?' open':'')});
  sec.appendChild(h('button',{type:'button',class:'wl-head','aria-expanded':ro?'true':'false',onclick:function(){S.settings.recOpen=!ro;commit()}},
    h('span',{class:'wl-ic rec'},svg('health')),h('span',{class:'info'},h('b',{text:L('سجلّي الطبي','My medical record')}),h('span',{text:ro?L('اضغط لإخفائه','Tap to hide'):L('النتائج، المواعيد، الأطباء، القراءات، السجل','Results, visits, doctors, readings, record')})),
    h('span',{class:'wl-chev'},svg('chev','chev'+(ro?' open':'')))));
  if(ro) sec.appendChild(h('div',{class:'wl-body'},g));
  root.appendChild(sec);
}
