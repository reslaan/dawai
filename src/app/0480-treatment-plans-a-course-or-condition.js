/* ---------- treatment plans: a course or condition with its medicines together ---------- */
function getPlan(id){return byId(S.plans,id)}
function planMeds(p){return S.meds.filter(function(m){return m.planId===p.id})}
function planOpen(p){return !p.done&&(!p.end||p.end>=today())}
function planAdherence(p){
  var meds=planMeds(p).filter(function(m){return m.freq.type!=='prn'});if(!meds.length) return null;
  var t=today(),from=p.start&&p.start>addDays(t,-29)?p.start:addDays(t,-29),r={taken:0,total:0};
  for(var d=from;d<=t;d=addDays(d,1)) meds.forEach(function(m){var s=dayStats(d,m.id);r.taken+=s.taken;r.total+=s.total});
  return r.total?Math.round(r.taken/r.total*100):null;
}
function choosePlan(cur,cb){
  var opts=[{v:'',label:L('بدون خطة','No plan')}].concat(S.plans.filter(function(p){return planOpen(p)||p.id===cur}).map(function(p){return {v:p.id,label:p.name,sub:(p.conds||[]).join('، ')}}));
  openPicker({title:L('الخطة العلاجية','Treatment plan'),options:opts,cur:cur||'',onPick:function(v){cb(v||null)},
    add:{label:L('خطة جديدة','New plan'),draw:function(panel,done,back){
      var a=inField('pk-pn',L('اسم الخطة','Plan name'),'',L('مثال: علاج التهاب الجيوب','e.g. Sinusitis treatment')),
          b=inField('pk-pc',L('الأمراض (افصل بينها بفاصلة)','Conditions (separate with commas)'),'',L('مثال: التهاب الجيوب، حساسية','e.g. Sinusitis, allergy')),
          err=h('div',{class:'err',role:'alert'});
      panel.appendChild(h('div',{class:'stack'},a[0],b[0],err,h('div',{class:'row'},
        h('button',{type:'button',class:'btn',onclick:back},L('رجوع','Back')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          if(!a[1].value.trim()){err.textContent=L('اكتب اسم الخطة.','Enter the plan name.');return}
          var p={id:uid(),name:a[1].value.trim(),conds:splitConds(b[1].value),doctorId:null,hospitalId:null,start:today(),end:null,note:'',done:false};
          S.plans.push(p);saveLocal();done(p.id);
        }},L('إضافة','Add')))));
      setTimeout(function(){a[1].focus()},50);
    }}});
}
function splitConds(v){return String(v||'').split(/[،,\n]/).map(function(x){return x.trim()}).filter(Boolean).slice(0,8)}
function openPlan(id,draft){
  var x=id?getPlan(id):null;
  var o=draft||(x?clone(x):{name:'',conds:[],doctorId:null,hospitalId:null,start:today(),end:null,note:'',done:false});
  if(!o._meds) o._meds=x?planMeds(x).map(function(m){return m.id}):[];
  if(o._condText===undefined) o._condText=(o.conds||[]).join('، ');
  var nm=h('input',{type:'text',dir:'auto',id:'p-name',value:o.name,placeholder:L('مثال: علاج السكري، علاج التهاب الحلق','e.g. Diabetes care, sore throat course')});nm.addEventListener('input',function(){o.name=nm.value});
  var cd=h('input',{type:'text',dir:'auto',id:'p-conds',value:o._condText,placeholder:L('مثال: سكري النوع الثاني، ضغط','e.g. Type 2 diabetes, hypertension')});cd.addEventListener('input',function(){o._condText=cd.value});
  var st=h('input',{type:'date',id:'p-start',value:o.start||''});st.addEventListener('input',function(){o.start=st.value});
  var en=h('input',{type:'date',id:'p-end',value:o.end||''});en.addEventListener('input',function(){o.end=en.value||null});
  var nt=h('input',{type:'text',dir:'auto',id:'p-note',value:o.note||'',placeholder:L('مثال: مراجعة بعد أسبوعين','e.g. Follow-up in two weeks')});nt.addEventListener('input',function(){o.note=nt.value});
  var d=getDoc(o.doctorId),hs=getHosp(o.hospitalId),err=h('div',{class:'err',role:'alert'});
  var cands=S.meds.filter(function(m){return (active(m)||o._meds.indexOf(m.id)>=0)&&(!m.planId||m.planId===id||o._meds.indexOf(m.id)>=0)});
  var medBox=h('div',{class:'lgroup'});
  cands.forEach(function(m){
    medBox.appendChild(h('label',{class:'switch lrow',for:'pm-'+m.id},h('span',{style:'display:flex;gap:10px;align-items:center;min-width:0'},medIcon(m),h('span',{class:'pl',dir:'auto',text:m.name})),
      h('input',{type:'checkbox',id:'pm-'+m.id,checked:o._meds.indexOf(m.id)>=0,onchange:function(e){
        var i=o._meds.indexOf(m.id);if(e.target.checked&&i<0) o._meds.push(m.id);else if(!e.target.checked&&i>=0) o._meds.splice(i,1);
      }})));
  });
  openSheet(h('h2',{text:x?L('تعديل الخطة','Edit plan'):L('خطة علاجية جديدة','New treatment plan')}),
    h('p',{class:'small muted',text:L('اجمع أدوية علاج أو مرض معيّن معًا، لتتابعها وحدةً واحدة.','Group the medicines for one course or condition so you can follow them together.')}),
    h('div',{class:'field'},h('label',{for:'p-name',text:L('اسم الخطة','Plan name')}),nm),
    h('div',{class:'field'},h('label',{for:'p-conds',text:L('المرض أو الأمراض','Condition or conditions')}),cd,h('span',{class:'hint',text:L('افصل بين الأمراض بفاصلة.','Separate conditions with commas.')})),
    pickField('p-doc',L('الطبيب','Doctor'),d?docName(d):L('بدون','None'),d?[d.specialty,hs?hs.name:''].filter(Boolean).join(' · '):'',function(){
      chooseDoctor(L('الطبيب','Doctor'),o.doctorId,o.hospitalId,function(did,hid){o.doctorId=did;o.hospitalId=did?(hid||null):o.hospitalId;openPlan(id,o)});
    }),
    h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'p-start',text:L('البداية','Start')}),st),h('div',{class:'field'},h('label',{for:'p-end',text:L('النهاية (اختياري)','End (optional)')}),en)),
    h('div',{class:'field'},h('label',{for:'p-note',text:L('ملاحظة','Note')}),nt),
    cands.length?h('div',{class:'field'},h('span',{class:'lbl',text:L('أدوية هذه الخطة','Medicines in this plan')}),medBox):h('p',{class:'small muted',text:L('بعد الحفظ يمكنك إضافة أدوية جديدة إلى هذه الخطة.','After saving you can add new medicines to this plan.')}),
    err,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        if(!o.name.trim()){err.textContent=L('اكتب اسم الخطة.','Enter the plan name.');return}
        if(o.end&&o.start&&o.end<o.start){err.textContent=L('تاريخ النهاية قبل البداية.','The end date is before the start.');return}
        var v={name:o.name.trim(),conds:splitConds(o._condText),doctorId:o.doctorId||null,hospitalId:o.hospitalId||null,start:o.start||today(),end:o.end||null,note:(o.note||'').trim()};
        var p=x;if(p) Object.assign(p,v); else {p=Object.assign({id:uid(),done:false,pid:tab==='health'?HP:''},v);S.plans.push(p)}
        S.meds.forEach(function(m){
          var inP=o._meds.indexOf(m.id)>=0;
          if(inP){m.planId=p.id;if(!m.doctorId&&p.doctorId){m.doctorId=p.doctorId;m.hospitalId=p.hospitalId}}
          else if(m.planId===p.id) m.planId=null;
        });
        S.settings.groupBy='plan';
        closeSheet();commit();toast(x?L('حفظت الخطة','Plan saved'):L('أضفت خطة ','Added plan ')+iso(p.name));
      }},L('حفظ','Save'))));
  if(!x&&!o.name) setTimeout(function(){nm.focus()},50);
}
function planDays(p){
  if(!p.start||!p.end) return null;
  var t=today(),len=diffDays(p.start,p.end)+1,day=Math.min(len,Math.max(0,diffDays(p.start,t)+1)),open=planOpen(p);
  var lt,rt='';
  if(!open){lt=L('انتهت','Ended');rt=fmtDate(p.start,{day:'numeric',month:'short'})+' – '+fmtDate(p.end,{day:'numeric',month:'short'})}
  else if(day<1){lt=L('تبدأ ','Starts ')+fmtDate(p.start,{weekday:'long',day:'numeric',month:'long'})}
  else {lt=L('اليوم '+day+' من '+len,'Day '+day+' of '+len);rt=day===len?L('آخر يوم اليوم','Last day today'):L('تنتهي ','Ends ')+fmtDate(p.end,{weekday:'long',day:'numeric',month:'long'})}
  var bar;
  if(len<=21){bar=h('div',{class:'pc-seg','aria-hidden':'true'});for(var i=1;i<=len;i++) bar.appendChild(h('i',{class:!open||i<day?'on':(i===day?'now':null)}))}
  else bar=h('span',{class:'mbar'},h('span',{style:'width:'+Math.round((open?day:len)/len*100)+'%'}));
  return h('div',{class:'pc-days'},h('div',{class:'pc-dl'},h('b',{text:lt}),rt?h('span',{text:rt}):null),bar);
}
function planToday(meds){
  var r={tot:0,tk:0,late:0,next:null,nextN:0};
  meds.forEach(function(m){if(!active(m)) return;medToday(m).forEach(function(d){
    r.tot++;var x=doseStatus(d);if(x==='taken') r.tk++;
    else if(x==='late'||x==='missed') r.late++;
    else if(x==='due'||x==='upcoming'){if(!r.next||d.t<r.next){r.next=d.t;r.nextN=1}else if(d.t===r.next) r.nextN++}
  })});
  return r;
}
function planCard(p,meds){
  var t=today(),open=planOpen(p),fs=(S.settings.planFold||{})[p.id],fold=fs===undefined?true:!!fs,d=getDoc(p.doctorId),hs=getHosp(p.hospitalId);
  meds=meds||[];
  function setFold(v){S.settings.planFold=S.settings.planFold||{};S.settings.planFold[p.id]=!!v;commit()}
  var top=h('div',{class:'pc-top'},
    h('div',{class:'pc-h'},h('span',{class:'pc-ic','aria-hidden':'true'},svg('plan')),
      h('div',{class:'pc-t'},h('h2',{dir:'auto',text:p.name}),h('div',{class:'sub',dir:'auto',text:[d?docName(d):'',hs?hs.name:''].filter(Boolean).join(' · ')||L('خطة علاجية','Treatment plan')})),
      h('button',{type:'button',class:'iconbtn pc-more','aria-label':L('خيارات الخطة','Plan options'),onclick:function(){openPlanMenu(p.id)}},svg('more'))),
    planDays(p));
  var ch=[];
  if(p.note) ch.push(h('span',{class:'pc-chip',dir:'auto'},svg('note'),p.note));
  (p.conds||[]).filter(function(c){return normQ(String(c).trim())!==normQ(String(p.name||'').trim())}).forEach(function(c){ch.push(h('span',{class:'pc-chip',dir:'auto',text:c}))});
  var td=planToday(meds);
  if(open&&td.tot) ch.push(h('span',{class:'pc-chip acc'},svg('check'),td.tk===td.tot?L('اكتملت جرعات اليوم','All of today’s doses done'):L('جرعات اليوم: '+td.tk+' من '+td.tot,'Today: '+td.tk+' of '+td.tot+' doses')));
  if(!open){var adh=planAdherence(p);if(adh!==null) ch.push(h('span',{class:'pc-chip',text:L('الالتزام ','Adherence ')+ltr(adh+'%')}))}
  if(ch.length) top.appendChild(h('div',{class:'pc-chips'},ch));
  var card=h('section',{class:'pcard'+(open?'':' done')},top);
  if(!meds.length){
    card.appendChild(h('p',{class:'pc-empty',text:L('لا أدوية حالية في هذه الخطة.','No current medicines in this plan.')}));
    if(open) card.appendChild(h('div',{class:'pc-foot'},h('button',{type:'button',onclick:function(){openForm(null,{planId:p.id})}},svg('plus'),L('إضافة دواء للخطة','Add a medicine to the plan'))));
    return card;
  }
  if(fold){
    var stack=h('span',{class:'pc-stack','aria-hidden':'true'});meds.slice(0,4).forEach(function(m){stack.appendChild(medThumb(m,34))});
    if(meds.length>4) stack.appendChild(h('span',{class:'pc-more-n',text:'+'+(meds.length-4)}));
    var nx=open?(td.late?L('جرعات متأخرة: ','Late doses: ')+td.late:td.next?L('التالية ','Next ')+fmtTime(td.next)+' · '+countWord(td.nextN,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines')):(td.tot?L('اكتملت جرعات اليوم','All of today’s doses done'):'')):L('انتهت هذه الخطة','This plan has ended');
    card.appendChild(h('button',{type:'button',class:'pc-sum','aria-expanded':'false',onclick:function(){setFold(false)}},stack,
      h('span',{class:'pc-st'},h('b',{text:countWord(meds.length,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines'))}),nx?h('span',{class:td.late&&open?'warn':null,text:nx}):null),
      h('span',{class:'pc-show'},L('عرض','Show'),svg('chev','chev down'))));
    return card;
  }
  meds.forEach(function(m){card.appendChild(medRowC(m))});
  card.appendChild(h('div',{class:'pc-foot'},
    open?h('button',{type:'button',onclick:function(){openForm(null,{planId:p.id})}},svg('plus'),L('إضافة دواء','Add medicine')):null,
    h('button',{type:'button',class:'mut','aria-expanded':'true',onclick:function(){setFold(true)}},L('إخفاء','Hide'),svg('chev','chev up'))));
  return card;
}
function openPlanMenu(id){
  var p=getPlan(id);if(!p) return;
  var d=getDoc(p.doctorId),hs=getHosp(p.hospitalId),meds=planMeds(p),open=planOpen(p),adh=planAdherence(p),t=today();
  var dur=p.start?fmtDate(p.start,{day:'numeric',month:'short'})+(p.end?' – '+fmtDate(p.end,{day:'numeric',month:'short'})+' · '+daysText(diffDays(p.start,p.end)+1):L(' · مستمرة',' · ongoing')):'';
  var conds=(p.conds||[]).filter(function(c){return normQ(String(c).trim())!==normQ(String(p.name||'').trim())}).join('، ');
  var kv=h('div',{class:'pm-kv'});
  [[L('الطبيب','Doctor'),d?docName(d):''],[L('المستشفى','Hospital'),hs?hs.name:''],[L('المدة','Duration'),dur],[L('الأمراض','Conditions'),conds],[L('ملاحظة','Note'),p.note||''],[L('الالتزام','Adherence'),adh!==null?ltr(adh+'%'):'']].forEach(function(r){
    if(r[1]) kv.appendChild(h('div',{class:'pm-r'},h('span',{text:r[0]}),h('b',{dir:'auto',text:r[1]})));
  });
  function act(ic,label,sub,fn,danger){return h('button',{type:'button',class:'pm-a'+(danger?' danger':''),onclick:fn},h('span',{class:'pm-ai','aria-hidden':'true'},svg(ic)),h('span',{class:'pm-at'},h('b',{text:label}),sub?h('span',{text:sub}):null),danger?null:svg('chev','chev'))}
  openSheet(
    h('div',{class:'pm-h'},h('span',{class:'pc-ic','aria-hidden':'true'},svg('plan')),h('div',{style:'min-width:0'},h('h2',{dir:'auto',text:p.name}),h('div',{class:'small muted',text:L('خطة علاجية · ','Treatment plan · ')+countWord(meds.length,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines'))+(open?'':L(' · منتهية',' · ended'))}))),
    kv.childNodes.length?kv:null,
    h('div',{class:'pm-acts'},
      open?act('plus',L('إضافة دواء للخطة','Add a medicine to the plan'),'',function(){closeSheet();openForm(null,{planId:p.id})}):null,
      act('pencil',L('تعديل الخطة','Edit plan'),L('الاسم، الطبيب، المدة، الملاحظة','Name, doctor, dates, note'),function(){closeSheet();openPlan(p.id)}),
      open?act('stop',L('إنهاء الخطة','End plan'),L('تتوقف تذكيرات أدويتها من اليوم','Its medicines stop reminding from today'),function(){
        closeSheet();undoable(L('أنهيت الخطة وأدويتها','Plan and its medicines ended'),function(){p.done=true;p.end=p.end&&p.end<t?p.end:t;planMeds(p).forEach(function(m){if(!m.end||m.end>t) m.end=t})});
      },true):null));
}
function planHeader(p,meds){
  var d=getDoc(p.doctorId),hs=getHosp(p.hospitalId),adh=planAdherence(p),t=today(),open=planOpen(p),ck='endp:'+p.id;
  var dates=(p.start?fmtDate(p.start,{day:'numeric',month:'short'}):'')+(p.end?' – '+fmtDate(p.end,{day:'numeric',month:'short'}):'');
  var acts=h('div',{class:'wrap'},
    open?h('button',{type:'button',class:'btn sm soft',onclick:function(){openForm(null,{planId:p.id})}},svg('plus'),L('دواء','Medicine')):null,
    h('button',{type:'button',class:'btn sm',onclick:function(){openPlan(p.id)}},L('تعديل','Edit')));
  if(open){
    acts.appendChild(h('button',{type:'button',class:'btn sm ghost',onclick:function(){
      undoable(L('أنهيت الخطة وأدويتها','Plan and its medicines ended'),function(){p.done=true;p.end=p.end&&p.end<t?p.end:t;planMeds(p).forEach(function(m){if(!m.end||m.end>t) m.end=t})});
    }},L('إنهاء الخطة','End plan')));
  }
  var day=null,len=null;
  if(p.start&&p.end){len=diffDays(p.start,p.end)+1;day=Math.min(len,Math.max(0,diffDays(p.start,t)+1))}
  var tag=open&&day?L('يوم '+day+' من '+len,'Day '+day+' of '+len):(adh!==null?L('التزام ','Adherence ')+adh+'%':null);
  return h('section',{class:'plan'},
    h('div',{class:'plan-h'},tile('plan','var(--accent)'),
      h('div',{style:'flex:1;min-width:0'},h('h2',{dir:'auto',text:p.name}),
        h('div',{class:'sub',dir:'auto',text:[d?docName(d):'',hs?hs.name:'',day?'':dates].filter(Boolean).join(' · ')})),
      tag?h('span',{class:'ptag',text:tag}):null),
    open&&day?h('div',{class:'track ptrack'},h('div',{class:'fill',style:'width:'+Math.round(day/len*100)+'%'})):null,
    (function(){var cs=(p.conds||[]).filter(function(c){return normQ(String(c).trim())!==normQ(String(p.name||'').trim())});return cs.length?chips(cs,'pill'):null})(),
    p.note?h('p',{class:'small muted',dir:'auto',text:p.note}):null,
    meds&&!meds.length?h('p',{class:'small muted',text:L('لا أدوية حالية في هذه الخطة.','No current medicines in this plan.')}):null,
    acts);
}
