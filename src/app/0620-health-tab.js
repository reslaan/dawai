/* ---------- health tab ---------- */
var healthView='profile';
function openEmergency(){
  if(!cardFilled()){openCardEdit();return}
  openSheet(cardBody(true),h('div',{class:'row'},h('button',{type:'button',class:'btn',onclick:openCardEdit},L('تعديل','Edit')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:closeSheet},L('تم','Done'))));
}
function subTitle(t){var el=document.getElementById('title');el.textContent=t;el.classList.toggle('long',t.length>11);document.getElementById('hact').textContent=''}
function renderHealth(root){
  var ha=document.getElementById('hact');
  if(S.people.length) ha.appendChild(personBtn(false,HP,setWho));
  if(healthView==='fertguide'){
    subTitle(L('إرشادات الخصوبة','Fertility guide'));
    root.appendChild(backBar(guideBack==='settings'?L('الإعدادات','Settings'):L('الدورة والتبويض','Period & ovulation'),function(){if(guideBack==='settings'){tab='settings';healthView='profile'} else healthView='cycle';render();window.scrollTo(0,0)}));
    fertGuide(root);return;
  }
  if((healthView==='cycle'||healthView==='cyclecal')&&cycHidden(HP)) healthView='profile';
  if(healthView==='cyclecal'){
    subTitle(L('التقويم والسجل','Calendar & history'));
    root.appendChild(backBar(cycWho(HP),function(){healthView='cycle';render();window.scrollTo(0,0)}));
    cycleCalView(root);return;
  }
  if(healthView==='cycle'){
    var cpg=cycOf(HP);subTitle(cpg&&cpg.preg?(HP?L('حمل ','')+iso(pName(HP))+L('',"'s pregnancy"):L('الحمل','Pregnancy')):cycWho(HP));
    if(S.people.length) document.getElementById('hact').appendChild(personBtn(false,HP,setWho));
    root.appendChild(backBar(L('ملفي الطبي','Medical file'),function(){healthView='profile';render();window.scrollTo(0,0)}));
    cycleView(root);return;
  }
  if(healthView==='wplans'){
    subTitle(L('خطط الوزن','Weight plans'));
    root.appendChild(backBar(L('الوزن والكتلة','Weight & BMI'),function(){healthView='bmi';render();window.scrollTo(0,0)}));
    wplansView(root);return;
  }
  if(healthView==='wplan'){
    subTitle(L('تفاصيل الخطة','Plan details'));
    root.appendChild(backBar(L('خطط الوزن','Weight plans'),function(){healthView='wplans';render();window.scrollTo(0,0)}));
    wplanView(root);return;
  }
  if(healthView==='wtips'){
    subTitle(L('نصائح الوزن','Weight tips'));
    root.appendChild(backBar(L('الوزن والكتلة','Weight & BMI'),function(){healthView='bmi';render();window.scrollTo(0,0)}));
    tipsView(root);return;
  }
  if(healthView==='bmi'){
    subTitle(L('الوزن والكتلة','Weight & BMI'));
    if(S.people.length) document.getElementById('hact').appendChild(personBtn(false,HP,setWho));
    root.appendChild(backBar(L('الخدمات','Services'),function(){tab='services';healthView='profile';render();window.scrollTo(0,0)}));
    bmiView(root);return;
  }
  if(healthView==='record'){
    subTitle(L('السجل','Record'));
    document.getElementById('hact').appendChild(h('button',{type:'button',class:'iconbtn','aria-label':L('بحث في السجل','Search the record'),'aria-pressed':recFind||recQ?'true':'false',onclick:function(){recFind=!(recFind||recQ);if(!recFind) recQ='';render();if(recFind){var q=document.getElementById('rec-q');if(q) q.focus()}}},svg('search')));
    if(S.people.length) document.getElementById('hact').appendChild(personBtn(false,HP,setWho));
    root.appendChild(backBar(L('ملفي الطبي','Medical file'),function(){healthView='profile';render();window.scrollTo(0,0)}));
    recordView(root);return;
  }
  if(healthView==='hospitals'){
    var oh=hospOpen?getHosp(hospOpen):null;
    if(oh){
      subTitle(oh.name);
      root.appendChild(backBar(L('المستشفيات','Hospitals'),function(){hospOpen=null;render();window.scrollTo(0,0)}));
      hospitalDetail(root,oh);return;
    }
    hospOpen=null;
    subTitle(L('المستشفيات والأطباء','Hospitals & doctors'));
    root.appendChild(backBar(L('ملفي الطبي','Medical file'),function(){healthView='profile';render();window.scrollTo(0,0)}));
    hospitalsView(root);return;
  }
  if(healthView==='results'||healthView==='appts'){
    subTitle(healthView==='appts'?L('المواعيد','Visits'):(labKind==='readings'?L('القراءات','Readings'):L('النتائج','Results')));
    if(S.people.length) document.getElementById('hact').appendChild(personBtn(false,HP,setWho));
    root.appendChild(backBar(L('ملفي الطبي','Medical file'),function(){healthView='profile';render();window.scrollTo(0,0)}));
    if(healthView==='results') resultsView(root); else apptsView(root);
    return;
  }
  healthView='profile';profileView(root);
}
var resTab='tests';
function backBar(label,fn){return h('button',{type:'button',class:'backbar',onclick:fn},svg('chev','chev back'),h('span',{text:label}))}
/* Results: one filter row (all, lab tests, imaging, readings); the values of repeated tests sit on top */
function resultsView(root){
  if(resTab==='readings'||labKind==='readings'){labKind='readings';resTab='readings'} else resTab='tests';
  var row=h('div',{class:'chips-row'});
  [['all',L('الكل','All')],['lab',L('تحاليل','Lab tests')],['scan',L('أشعة','Imaging')],['readings',L('القراءات','Readings')]].forEach(function(o){
    row.appendChild(h('button',{type:'button',class:'fchip','aria-pressed':labKind===o[0]?'true':'false',onclick:function(){labKind=o[0];resTab=o[0]==='readings'?'readings':'tests';render()}},o[1]));
  });
  var hs=S.hospitals.filter(function(x){return S.labs.some(function(l){return mine(l)&&l.hospitalId===x.id})});
  if(labKind!=='readings'&&hs.length>1){
    var sel=getHosp(labHosp);
    row.appendChild(h('button',{type:'button',class:'fchip drop','aria-pressed':sel?'true':'false',onclick:function(){
      openPicker({title:L('المستشفى','Hospital'),options:[{v:'',label:L('كل المستشفيات','All hospitals')}].concat(hs.map(function(x){return {v:x.id,label:x.name}})),cur:labHosp,onPick:function(v){labHosp=v;render()}});
    }},h('span',{dir:'auto',text:sel?(sel.name.length>14?sel.name.slice(0,13)+'…':sel.name):L('مستشفى','Hospital')}),svg('chev','chev down')));
  }
  root.appendChild(row);
  if(labKind==='readings'){readingsView(root);return}
  if(labKind!=='scan') valueStrip(root);
  var lrc=labRepeatCard();if(lrc) root.appendChild(lrc);
  labsView(root);
}
/* small cards for values seen in more than one test: tap for the full history */
function valueStrip(root){
  var map=labSeries(),keys=Object.keys(map).filter(function(k){return map[k].length>=1});
  if(!keys.length) return;
  keys.sort(function(a,b){var x=map[a],y=map[b];return (y.length>1)-(x.length>1)||(x[x.length-1].date<y[y.length-1].date?1:-1)});
  var box=h('div',{class:'vstrip'});
  keys.forEach(function(k){
    var s=map[k],last=s[s.length-1],prev=s.length>1?s[s.length-2]:null,d=prev?last.v-prev.v:null;
    box.appendChild(h('button',{type:'button',class:'vcard',onclick:function(){openTrendSheet(k)}},
      h('span',{class:'vk',text:analyteName(k)}),
      h('span',{class:'vv'+(last.flag?' '+last.flag:'')},h('b',{dir:'ltr',text:fmtNum(last.v)}),h('small',{dir:'ltr',text:last.unit==='million/mL'?L('مليون/مل','million/mL'):last.unit})),
      h('span',{class:'vd',text:d===null?fmtDate(last.date,{day:'numeric',month:'short'}):(d===0?L('بدون تغيير','No change'):(d>0?'↑ ':'↓ ')+fmtNum(Math.abs(Math.round(d*100)/100)))}),
      s.length>1?miniSpark(s.map(function(x){return x.v})):null));
  });
  root.appendChild(h('section',{class:'group'},h('h3',{class:'ghead'},h('span',{style:'flex:1',text:L('قيمك','Your values')}),h('span',{class:'small muted',text:L('اضغط للتفاصيل','Tap for details')})),box));
}
function openTrendSheet(k){
  var tmp=h('div',{class:'stack'});openTrend=k;trendsView(tmp,k);
  openSheet(tmp);
}
var medsTab='list';
/* "My meds" is the list; adherence opens from a small card on top of it */
function renderCabinet(root){
  document.getElementById('title').textContent=L('صيدلية المنزل','Home pharmacy');
  root.appendChild(backBar(L('أدويتي','My meds'),function(){medsTab='list';render();window.scrollTo(0,0)}));
  root.appendChild(h('p',{class:'muted',style:'margin:-4px 0 0',text:L('كل العبوات عندك، ومتى تنتهي صلاحيتها.','Every pack you have, and when it expires.')}));
  var ms=cabinetMeds(),G={act:[],soon:[],ok:[],none:[]};
  ms.forEach(function(m){var b=boxInfo(m);(G[b.st==='bad'||b.st==='act'?'act':b.st]).push({m:m,b:b})});
  ['act','soon','ok'].forEach(function(k){G[k].sort(function(a,b){return a.b.end<b.b.end?-1:1})});
  root.appendChild(h('div',{class:'cab-stats'},
    [['act',L('تحتاج إجراء','Need action'),'var(--bad)'],['soon',L('تنتهي قريبًا','Expire soon'),'var(--warn)'],['ok',L('سليمة','Fine'),'var(--ink)']].map(function(c){
      return h('div',{class:'cab-stat'},h('b',{style:'color:'+(G[c[0]].length?c[2]:'var(--muted)'),text:String(G[c[0]].length)}),h('span',{text:c[1]}))})));
  function row(x){
    var m=x.m,b=x.b,ids=medIngIds(m),bad=b.st==='bad'||b.st==='act';
    return h('div',{class:'mrow2 cab-row'+(bad?' bad':'')},
      h('button',{type:'button',class:'cab-main',onclick:function(){openMed(m)}},medThumb(m,44),
        h('span',{class:'mc-i'},h('span',{class:'mc-n'},h('b',{dir:'auto',text:m.name}),m.detail?h('span',{class:'mc-d',dir:'auto',text:m.detail}):null),
          h('span',{class:'mc-s',text:ids.length?ids.map(ingLabel).join(' + '):FORMS[m.form].label}),
          h('span',{class:'cab-st '+b.st,text:boxLine(m,b)}),openBar(b,m)),
        svg('chev','chev')),
      bad?h('div',{class:'cab-act'},h('button',{type:'button',class:'btn sm soft',onclick:function(){openBoxEdit(m,true)}},svg('box'),L('عبوة جديدة','New pack')),
        h('button',{type:'button',class:'btn sm ghost',onclick:function(){packGone(m)}},L('تخلّصت منها','Thrown away'))):null);
  }
  [['act',L('تحتاج إجراء','Need action'),'bad'],['soon',L('تنتهي خلال شهرين','Expire within two months'),'warn'],['ok',L('سليمة','Fine'),''],['none',L('بدون تاريخ انتهاء','No expiry date'),'']].forEach(function(g){
    if(!G[g[0]].length) return;
    root.appendChild(h('div',{class:'cab-h '+g[2],text:g[1]}));
    if(g[0]==='none') root.appendChild(h('p',{class:'hint',style:'margin:-4px 4px 2px',text:L('اضغط على الدواء ثم «العبوة»، وأضف تاريخ الانتهاء من العلبة.','Tap a medicine, then “Pack”, and add the expiry date from the box.')}));
    var l=h('div',{class:'mlist'});G[g[0]].forEach(function(x){l.appendChild(row(x))});root.appendChild(l);
  });
  root.appendChild(h('button',{type:'button',class:'cab-add',onclick:function(){openForm(null,{prn:true})}},svg('plus'),L('أضف دواءً «عند الحاجة» للصيدلية','Add an “as needed” medicine')));
}
function renderMedsTab(root){
  if(medsTab==='cabinet'){renderCabinet(root);return}
  if(medsTab==='adherence'){
    document.getElementById('title').textContent=L('الالتزام','Adherence');
    root.appendChild(backBar(L('أدويتي','My meds'),function(){medsTab='list';render();window.scrollTo(0,0)}));
    renderHistory(root);return;
  }
  var t=today(),tot={taken:0,total:0},spark=[];
  for(var i=6;i>=0;i--){var st=dayStats(addDays(t,-i));tot.taken+=st.taken;tot.total+=st.total;spark.push(st.total?st.taken/st.total:null)}
  var actM=S.meds.filter(active),fam=actM.filter(function(m){return m.pid}).length;
  if(actM.length||tot.total){
    var bars=h('span',{class:'adh-bars','aria-hidden':'true'});
    spark.forEach(function(v){bars.appendChild(h('i',{class:v===null?'none':(v>=1?'ok':(v>=.5?'part':'miss')),style:'height:'+(v===null?4:Math.max(4,Math.round(v*22)))+'px'}))});
    root.appendChild(h('div',{class:'mstats'},
      h('div',{class:'mstat'},h('span',{class:'k',text:L('الحالية','Current')}),h('span',{class:'v'},h('b',{text:String(actM.length)}),h('span',{text:actM.length===1?L(' دواء',' medicine'):(actM.length===2?L(' دواءان',' medicines'):L(actM.length<=10?' أدوية':' دواءً',' medicines'))})),
        h('span',{class:'s',text:fam?L('منها '+fam+' للعائلة','incl. '+fam+' for family'):''})),
      tot.total?h('button',{type:'button',class:'mstat',onclick:function(){medsTab='adherence';render();window.scrollTo(0,0)}},
        h('span',{class:'k',text:L('الالتزام · 7 أيام','Adherence · 7 days')}),
        h('span',{class:'v'},h('b',{class:'acc',dir:'ltr',text:Math.round(tot.taken/tot.total*100)+'%'}),bars),
        h('span',{class:'s',text:L('أخذت '+tot.taken+' من '+tot.total+' جرعة','Took '+tot.taken+' of '+tot.total+' doses')}))
      :h('div',{class:'mstat'},h('span',{class:'k',text:L('الالتزام','Adherence')}),h('span',{class:'s',style:'margin-top:6px',text:L('يظهر بعد أول جرعات تسجّلها','Shows once you log some doses')}))));
  }
  renderMeds(root);
}

