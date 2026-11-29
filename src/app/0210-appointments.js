/* ---------- appointments ---------- */
function apptAt(a){return atMs(a.date,a.time||'09:00')}
function openAppt(id,draft){
  var x=id?byId(S.appts,id):null;
  var o=draft||(x?clone(x):{date:addDays(today(),7),time:'09:00',doctorId:null,hospitalId:null,reason:'',note:'',r1d:true,r2h:true});
  var dt=h('input',{type:'date',id:'a-date',value:o.date});dt.addEventListener('input',function(){o.date=dt.value});
  var tm=h('input',{type:'time',id:'a-time',value:o.time});tm.addEventListener('input',function(){o.time=tm.value});
  var rs=h('input',{type:'text',dir:'auto',id:'a-reason',value:o.reason,placeholder:L('مثال: مراجعة السكر، عيادة العيون','e.g. Diabetes follow-up, eye clinic')});rs.addEventListener('input',function(){o.reason=rs.value});
  var nt=h('input',{type:'text',dir:'auto',id:'a-note',value:o.note||'',placeholder:L('مثال: صائم 8 ساعات قبل التحليل','e.g. Fast 8 hours before the blood test')});nt.addEventListener('input',function(){o.note=nt.value});
  var qa=h('textarea',{id:'a-q',rows:'3',dir:'auto',placeholder:L('سؤال في كل سطر، مثال: هل أوقف الدواء بعد انتهائه؟','One question per line, e.g. Should I stop after the course?')});qa.value=o.q||'';qa.addEventListener('input',function(){o.q=qa.value});
  var vn=h('textarea',{id:'a-vn',rows:'3',dir:'auto',placeholder:L('مثال: زاد جرعة الميتفورمين، وطلب تحليل بعد 3 أشهر','e.g. Raised the metformin dose; wants a test in 3 months')});vn.value=o.notes||'';vn.addEventListener('input',function(){o.notes=vn.value});
  var isPast=o.date&&o.date<=today();
  var d=getDoc(o.doctorId),hs=getHosp(o.hospitalId),err=h('div',{class:'err',role:'alert'});
  openSheet(h('h2',{text:x?L('تعديل الموعد','Edit appointment'):L('موعد مراجعة','New appointment')}),
    h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'a-date',text:L('التاريخ','Date')}),dt),h('div',{class:'field'},h('label',{for:'a-time',text:L('الوقت','Time')}),tm)),
    pickField('a-doc',L('الطبيب','Doctor'),d?docName(d):L('بدون','None'),d?d.specialty:'',function(){
      chooseDoctor(L('الطبيب','Doctor'),o.doctorId,o.hospitalId,function(did,hid){o.doctorId=did;if(did) o.hospitalId=hid||o.hospitalId;openAppt(id,o)});
    }),
    pickField('a-hosp',L('المستشفى','Hospital'),hs?hs.name:L('بدون','None'),hs?hs.city:'',function(){
      chooseHospital(L('المستشفى','Hospital'),o.hospitalId,function(hid){o.hospitalId=hid;openAppt(id,o)});
    }),
    h('div',{class:'field'},h('label',{for:'a-reason',text:L('السبب أو العيادة','Reason or clinic')}),rs),
    h('div',{class:'field'},h('label',{for:'a-note',text:L('ملاحظة','Note')}),nt),
    h('div',{class:'field'},h('label',{for:'a-q',text:L('أسئلتي للطبيب','My questions for the doctor')}),qa),
    isPast||o.notes?h('div',{class:'field'},h('label',{for:'a-vn',text:L('ماذا قال الطبيب','What the doctor said')}),vn):null,
    h('div',{class:'lgroup'},
      h('label',{class:'switch lrow',for:'a-r1'},h('span',{class:'pl',text:L('ذكّرني قبلها بيوم','Remind me a day before')}),h('input',{type:'checkbox',id:'a-r1',checked:o.r1d,onchange:function(e){o.r1d=e.target.checked}})),
      h('label',{class:'switch lrow',for:'a-r2'},h('span',{class:'pl',text:L('ذكّرني قبلها بساعتين','Remind me 2 hours before')}),h('input',{type:'checkbox',id:'a-r2',checked:o.r2h,onchange:function(e){o.r2h=e.target.checked}}))),
    err,
    x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){closeSheet();undoable(L('حذفت الموعد','Appointment deleted'),function(){S.appts=S.appts.filter(function(y){return y.id!==x.id})})}},L('حذف الموعد','Delete appointment')):null,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        if(!/^\d{4}-\d\d-\d\d$/.test(o.date)){err.textContent=L('اختر تاريخ الموعد.','Choose the date.');return}
        if(!/^\d\d:\d\d$/.test(o.time)){err.textContent=L('اختر وقت الموعد.','Choose the time.');return}
        var v={date:o.date,time:o.time,doctorId:o.doctorId||null,hospitalId:o.hospitalId||null,reason:o.reason.trim(),note:(o.note||'').trim(),q:(o.q||'').trim(),notes:(o.notes||'').trim(),r1d:!!o.r1d,r2h:!!o.r2h};
        if(x) Object.assign(x,v); else {v.id=uid();v.pid=HP;S.appts.push(v)}
        closeSheet();commit();toast(x?L('حفظت التعديلات','Changes saved'):L('أضفت الموعد','Appointment added'));
      }},L('حفظ','Save'))));
}
function apptCard(a,past){
  var d=getDoc(a.doctorId),hs=apptHosp(a),dd=parseDk(a.date),ck='dela:'+a.id;
  return h('article',{class:'card stack tap',style:past?'opacity:.8':null,onclick:function(e){if(e.target.closest('button,a')) return;openAppt(a.id)}},
    h('div',{class:'apt'},
      h('div',{class:'dt'},h('span',{text:WDS[dd.getDay()]}),h('b',{text:dd.getDate()}),h('span',{text:dd.toLocaleDateString(LANG==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{month:'short'})})),
      h('div',{style:'min-width:0;flex:1'},
        h('div',{class:'nm'},fmtTime(a.time),h('span',{class:'pill'+(past?' plain':''),text:relDays(diffDays(today(),a.date))})),
        d?h('div',{dir:'auto',style:'font-weight:500',text:docName(d)+(d.specialty?' · '+d.specialty:'')}):null,
        hs?h('div',{class:'sub',dir:'auto'},hs.name,hs.phone?' · ':'',telLink(hs.phone)):null,
        a.reason?h('div',{class:'sub',dir:'auto',text:a.reason}):null,
        a.note?h('p',{class:'note',dir:'auto',text:a.note}):null)),
    a.q?h('div',null,h('div',{class:'small muted',text:L('أسئلتي','My questions')}),h('ul',{class:'qlist',dir:'auto'},a.q.split('\n').filter(function(x){return x.trim()}).map(function(x){return h('li',{text:x.trim()})}))):null,
    a.notes?h('div',null,h('div',{class:'small muted',text:L('ماذا قال الطبيب','What the doctor said')}),h('div',{class:'vnote',dir:'auto',text:a.notes})):null,
    past&&!a.notes?h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){openAppt(a.id)}},svg('plus'),L('سجّل ما قاله الطبيب','Add what the doctor said')):null);
}
function apptsView(root){
  var t=today(),now=Date.now();
  var up=S.appts.filter(function(a){return mine(a)&&apptAt(a)>=now-3*3600000}).sort(function(a,b){return apptAt(a)-apptAt(b)});
  var past=S.appts.filter(function(a){return mine(a)&&apptAt(a)<now-3*3600000}).sort(function(a,b){return apptAt(b)-apptAt(a)});
  if(!up.length) root.appendChild(h('div',{class:'card empty'},h('p',{text:L('لا مواعيد قادمة.','No upcoming appointments.')}),h('button',{type:'button',class:'btn primary',style:'margin-top:12px',onclick:function(){openAppt(null)}},svg('plus'),L('موعد مراجعة','New appointment'))));
  up.forEach(function(a){root.appendChild(apptCard(a,false))});
  if(past.length){
    var det=h('details',null,h('summary',{text:L('مواعيد سابقة (','Past appointments (')+past.length+')'}));
    var box=h('div',{class:'stack'});past.forEach(function(a){box.appendChild(apptCard(a,true))});
    det.appendChild(box);root.appendChild(det);
  }
  // prescriptions to renew
  var rx=S.meds.filter(function(m){return active(m)&&m.rxEnd&&mine(m)}).sort(function(a,b){return a.rxEnd<b.rxEnd?-1:1});
  if(rx.length){
    var c=h('section',{class:'card stack'},h('h2',{text:L('الوصفات','Prescriptions')}));
    rx.forEach(function(m){
      var n=diffDays(t,m.rxEnd);
      c.appendChild(h('div',{class:'detail-row'},h('span',{dir:'auto'},m.name,h('br'),h('span',{class:'small muted',dir:'auto',text:linkLine(m.doctorId,m.hospitalId)})),
        h('span',{class:n<0?'pill bad':(n<=7?'pill warn':'pill plain'),text:n<0?L('انتهت','Ended'):fmtDate(m.rxEnd,{day:'numeric',month:'short'})})));
    });
    root.appendChild(c);
  }
}

