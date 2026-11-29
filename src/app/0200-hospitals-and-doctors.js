/* ---------- hospitals and doctors ---------- */
function openAddDoctor(hospId){
  openPicker({title:L('طبيب جديد','New doctor'),options:[],_adding:true,onPick:function(v){
      var d=getDoc(String(v).split('@')[0]);if(d){commit();toast(L('أضفت ','Added ')+docName(d))}},
    add:{label:'',draw:function(p,done){addDoctorForm(p,done,closePicker,hospId)}}});
}
function openHospital(id){
  var x=id?getHosp(id):null,o=x?clone(x):{name:'',city:'',phone:'',note:''};
  var a=inField('h-name',L('اسم المستشفى أو المركز','Hospital or clinic name'),o.name),b=inField('h-city',L('المدينة','City'),o.city),
      c=inField('h-phone',L('الهاتف','Phone'),o.phone,'','tel'),err=h('div',{class:'err',role:'alert'}),
      mr=inField('h-mrn',L('رقم ملفك الطبي','Your file number'),o.mrn||'',L('مثال: 553201','e.g. 553201')),
      lc=inField('h-loc',L('رابط الموقع (اختياري)','Map link (optional)'),o.loc||'',L('الصق رابط المستشفى من خرائط جوجل','Paste the hospital’s Google Maps link'));
  mr[1].setAttribute('dir','ltr');lc[1].setAttribute('dir','ltr');lc[1].setAttribute('inputmode','url');
  var del=null;
  if(x){
    del=h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){
      closeSheet();
      undoable(L('حذفت المستشفى','Hospital deleted'),function(){
        S.hospitals=S.hospitals.filter(function(y){return y.id!==x.id});
        S.doctors.forEach(function(d){d.places=(d.places||[]).filter(function(p){return p.h!==x.id})});
        ['meds','appts','labs','plans'].forEach(function(k){S[k].forEach(function(r){if(r.hospitalId===x.id) r.hospitalId=null})});
      });
    }},L('حذف المستشفى','Delete hospital'));
  }
  openSheet(h('h2',{text:x?L('تعديل المستشفى','Edit hospital'):L('مستشفى جديد','New hospital')}),a[0],h('div',{class:'two'},b[0],c[0]),mr[0],h('span',{class:'hint',style:'margin-top:-10px',text:L('رقم الملف الذي يطلبه الاستقبال في هذا المستشفى.','The file number reception asks for at this hospital.')}),lc[0],err,del,
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        if(!a[1].value.trim()){err.textContent=L('اكتب اسم المستشفى.','Enter the hospital name.');return}
        var v={name:a[1].value.trim(),city:b[1].value.trim(),phone:c[1].value.trim(),mrn:mr[1].value.trim(),loc:lc[1].value.trim()};
        if(x) Object.assign(x,v); else {v.id=uid();v.note='';S.hospitals.push(v)}
        closeSheet();commit();toast(x?L('حفظت التعديلات','Changes saved'):L('أضفت ','Added ')+v.name);
      }},L('حفظ','Save'))));
  if(!x) setTimeout(function(){a[1].focus()},50);
}
function placeText(p){
  var hs=getHosp(p.h);if(!hs) return '';
  var f=p.from?fmtDate(p.from,{month:'short',year:'numeric'}):'',t=p.to?fmtDate(p.to,{month:'short',year:'numeric'}):'';
  return hs.name+(p.to?(f?' ('+f+' – '+t+')':' ('+L('حتى ','until ')+t+')'):(f?' · '+L('منذ ','since ')+f:''));
}
/* a doctor's page: where they work now and before, what they prescribed, and moving to another hospital */
function openDoctorSheet(id,editing){
  var d=getDoc(id);if(!d) return;
  if(editing){
    var a=inField('d-name',L('اسم الطبيب','Doctor’s name'),d.name),b=inField('d-spec',L('التخصص','Specialty'),d.specialty),
        c=inField('d-phone',L('هاتف العيادة','Clinic phone'),d.phone,'','tel'),err=h('div',{class:'err',role:'alert'});
    openSheet(h('h2',{text:L('تعديل الطبيب','Edit doctor')}),a[0],b[0],c[0],err,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:function(){openDoctorSheet(id)}},L('رجوع','Back')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          if(!a[1].value.trim()){err.textContent=L('اكتب اسم الطبيب.','Enter the doctor’s name.');return}
          d.name=a[1].value.trim();d.specialty=b[1].value.trim();d.phone=c[1].value.trim();commit();openDoctorSheet(id);toast(L('حفظت التعديلات','Changes saved'));
        }},L('حفظ','Save'))));
    return;
  }
  var cp=curPlaces(d),pp=pastPlaces(d);
  var meds=S.meds.filter(function(m){return m.doctorId===d.id});
  var places=h('div',{class:'stack'});
  cp.forEach(function(p){
    places.appendChild(h('div',{class:'row'},h('span',{dir:'auto',style:'font-weight:500',text:placeText(p)}),
      h('button',{type:'button',class:'btn sm ghost',onclick:function(){p.to=addDays(today(),-1)<(p.from||'')?today():addDays(today(),-1);commit();openDoctorSheet(id);toast(L('سجّلت أنه ترك ','Marked as having left ')+getHosp(p.h).name)}},L('ترك','Left'))));
  });
  if(!cp.length) places.appendChild(h('p',{class:'small muted',text:L('لا يعمل في مستشفى مسجّل حاليًا.','Not at any saved hospital right now.')}));
  pp.forEach(function(p){places.appendChild(h('div',{class:'small muted',dir:'auto',text:L('سابقًا: ','Before: ')+placeText(p)}))});
  function move(addOnly){
    chooseHospital(addOnly?L('يعمل أيضًا في','Also works at'):L('انتقل إلى','Moved to'),'',function(hid){
      if(!hid) return;
      var t=today();
      if(!addOnly) curPlaces(d).forEach(function(p){p.to=addDays(t,-1)<(p.from||'')?t:addDays(t,-1)});
      d.places.push({h:hid,from:t,to:null});
      commit();openDoctorSheet(id);
      toast(addOnly?L('أضفت المستشفى إلى الطبيب','Hospital added for this doctor'):L('سجّلت الانتقال. الأدوية والسجلات السابقة تبقى مع المستشفى القديم.','Move saved. Earlier medicines and records stay with the old hospital.'));
    },false);
  }
  var ck='deld:'+d.id;
  openSheet(
    h('div',{class:'row'},h('div',{style:'min-width:0'},h('h2',{dir:'auto',text:docName(d)}),d.specialty?h('div',{class:'muted',dir:'auto',text:d.specialty}):null,d.phone?h('div',null,telLink(d.phone)):null),
      h('button',{type:'button',class:'btn sm',onclick:function(){openDoctorSheet(id,true)}},L('تعديل','Edit'))),
    h('section',{class:'stack'},h('h3',{text:L('يعمل في','Works at')}),places,
      h('div',{class:'wrap'},
        h('button',{type:'button',class:'btn sm',onclick:function(){move(false)}},L('انتقل إلى مستشفى آخر','Moved to another hospital')),
        h('button',{type:'button',class:'btn sm ghost',onclick:function(){move(true)}},svg('plus'),L('يعمل أيضًا في مستشفى آخر','Also works elsewhere')))),
    h('section',{class:'stack'},h('h3',{text:L('الأدوية التي وصفها','Medicines prescribed')}),
      meds.length?chips(meds.map(function(m){var hs=getHosp(m.hospitalId);return m.name+(hs?' · '+hs.name:'')})):h('p',{class:'small muted',text:L('لا شيء بعد.','None yet.')})),
    h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){
      closeSheet();
      undoable(L('حذفت الطبيب','Doctor deleted'),function(){
        S.doctors=S.doctors.filter(function(x){return x.id!==d.id});
        ['meds','appts','labs','plans'].forEach(function(k){S[k].forEach(function(r){if(r.doctorId===d.id) r.doctorId=null})});
      });
    }},L('حذف الطبيب','Delete doctor')));
}
var hospOpen=null,hospTab='list';
var HOSP_COLORS=['#0B6B63','#0369A1','#7C3AED','#C2410C','#BE123C','#4D7C0F','#A16207','#0E7490'];
function hospColor(hs){var i=S.hospitals.indexOf(hs);return HOSP_COLORS[(i<0?0:i)%HOSP_COLORS.length]}
function hospMono(hs){
  var skip=/^(مستشفى|المستشفى|مستشفيات|مركز|مجمع|مجمّع|عيادة|عيادات|مدينة|hospitals?|medical|clinics?|center|centre|the|dr\.?)$/i;
  var w=String(hs.name||'').split(/\s+/).filter(function(x){return x&&!skip.test(x)})[0]||hs.name||'?';
  if(/^ال/.test(w)&&w.length>3) w=w.slice(2);
  return w.charAt(0).toUpperCase();
}
function hospMark(hs,size){
  var c=hospColor(hs);
  return h('span',{class:'hmono','aria-hidden':'true',style:'--c:'+c+(size?';width:'+size+'px;height:'+size+'px;font-size:'+Math.round(size*0.44)+'px;border-radius:'+Math.round(size*0.3)+'px':'')},hospMono(hs));
}
function mapUrl(hs){return hs.loc&&/^https?:\/\//i.test(hs.loc)?hs.loc:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(hs.name+(hs.city?' '+hs.city:''))}
function hospRecs(hs){
  var t=today();
  return {meds:S.meds.filter(function(m){return m.hospitalId===hs.id&&active(m)}),labs:S.labs.filter(function(l){return l.hospitalId===hs.id}),
    appts:S.appts.filter(function(a){return a.hospitalId===hs.id}).sort(function(a,b){return apptAt(b)-apptAt(a)}),
    next:S.appts.filter(function(a){return a.hospitalId===hs.id&&a.date>=t}).sort(function(a,b){return apptAt(a)-apptAt(b)})[0]||null};
}
function countWord(n,one,two,few,many){return LANG==='en'?(n===1&&/^\d/.test(one)?one:n+' '+(n===1?one:few)):(n===1?one:(n===2?two:(n<=10?n+' '+few:n+' '+many)))}
function callBtn(phone,label){
  if(!phone) return null;
  return h('a',{class:'callbtn',href:'tel:'+String(phone).replace(/[^\d+]/g,''),'aria-label':label},svg('phone'));
}
function nextVisitText(a){
  var t=today();
  return fmtDate(a.date,{weekday:'long',day:'numeric',month:'long'})+' · '+fmtTime(a.time||'09:00')+(a.date===t?L(' · اليوم',' · today'):'');
}
function hospitalsView(root){
  var segs=segOf([['list',L('المستشفيات','Hospitals')+' · '+S.hospitals.length],['doctors',L('الأطباء','Doctors')+' · '+S.doctors.length]],hospTab,function(v){hospTab=v;render()});
  segs.classList.add('segc');root.appendChild(segs);
  if(!S.hospitals.length&&!S.doctors.length){
    root.appendChild(h('div',{class:'card empty',text:L('أضف المستشفيات التي تراجعها، وأضف تحت كل مستشفى أطباءه. وعندما تختار طبيبًا لدواء أو موعد، يُربط مستشفاه تلقائيًا.','Add the hospitals you visit and their doctors. Then choosing a doctor for a medicine or visit links the hospital automatically.')}));
  }
  if(hospTab==='doctors'){doctorsView(root);return}
  var t=today();
  var nx=S.appts.filter(function(a){return a.date>=t&&apptAt(a)>Date.now()-3600000}).sort(function(a,b){return apptAt(a)-apptAt(b)})[0];
  if(nx){
    var nd=getDoc(nx.doctorId),nh=getHosp(nx.hospitalId),dd=parseDk(nx.date);
    root.appendChild(h('button',{type:'button',class:'nextvisit',onclick:function(){if(nh){hospOpen=nh.id;render();window.scrollTo(0,0)} else openAppt(nx.id)}},
      h('span',{class:'vc-date','aria-hidden':'true'},h('small',{text:WDS[dd.getDay()]}),h('b',{text:dd.getDate()})),
      h('span',{class:'info'},h('span',{class:'k',text:L('موعدك القادم · ','Your next visit · ')+relDays(diffDays(t,nx.date))}),
        h('span',{class:'nm',dir:'auto',text:fmtTime(nx.time||'09:00')+(nd?' · '+docName(nd):'')}),
        h('span',{class:'sub',dir:'auto',text:[nh?nh.name:'',nd&&nd.specialty?nd.specialty:''].filter(Boolean).join(' · ')})),
      svg('chev','chev')));
  }
  S.hospitals.forEach(function(hs){
    var r=hospRecs(hs),docs=S.doctors.filter(function(d){return curPlaces(d).some(function(p){return p.h===hs.id})});
    var stats=[r.meds.length?countWord(r.meds.length,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines')):'',
      r.labs.length?countWord(r.labs.length,L('تحليل واحد','1 test'),L('تحليلان','2 tests'),L('تحاليل','tests'),L('تحليلًا','tests')):'',
      r.appts.length?countWord(r.appts.length,L('زيارة','1 visit'),L('زيارتان','2 visits'),L('زيارات','visits'),L('زيارةً','visits')):''].filter(Boolean).join(' · ');
    var sub=[hs.city,docs.length?countWord(docs.length,L('طبيب واحد','1 doctor'),L('طبيبان','2 doctors'),L('أطباء','doctors'),L('طبيبًا','doctors')):''].filter(Boolean).join(' · ');
    function open(){hospOpen=hs.id;render();window.scrollTo(0,0)}
    root.appendChild(h('section',{class:'hcard'},
      h('div',{class:'hc-top'},
        h('button',{type:'button',class:'hc-main',onclick:open},hospMark(hs,46),
          h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:hs.name}),sub?h('span',{class:'sub',dir:'auto',text:sub}):null)),
        callBtn(hs.phone,L('اتصال بـ','Call ')+hs.name)),
      (hs.mrn||stats)?h('div',{class:'hc-meta'},
        hs.mrn?h('button',{type:'button',class:'mrnchip','aria-label':L('نسخ رقم الملف ','Copy file number ')+hs.mrn,onclick:function(){copyPlain(hs.mrn,L('نسخت رقم الملف','File number copied'))}},
          h('span',{class:'k',text:L('ملف','File')}),h('b',{dir:'ltr',text:hs.mrn}),svg('copy')):null,
        stats?h('span',{class:'hc-stats',text:stats}):null):null,
      r.next?h('button',{type:'button',class:'hc-next',onclick:open},svg('today'),L('موعد ','Visit ')+nextVisitText(r.next)):null));
  });
  root.appendChild(h('button',{type:'button',class:'dashadd',onclick:function(){openHospital(null)}},svg('plus'),L('أضف مستشفى','Add a hospital')));
}
function doctorsView(root){
  var t=today();
  if(!S.doctors.length){root.appendChild(h('button',{type:'button',class:'dashadd',onclick:function(){openAddDoctor('')}},svg('plus'),L('أضف طبيبًا','Add a doctor')));return}
  var q=h('input',{type:'search',id:'doc-q',placeholder:L('ابحث باسم الطبيب أو التخصص','Search by name or specialty'),'aria-label':L('بحث في الأطباء','Search doctors')});
  root.appendChild(h('label',{class:'searchbox',for:'doc-q'},svg('search'),q));
  var specs={},order=[];
  S.doctors.slice().sort(function(a,b){return a.name.localeCompare(b.name,'ar')}).forEach(function(d){
    var k=(d.specialty||'').trim()||L('بدون تخصص','No specialty');if(!specs[k]){specs[k]=[];order.push(k)}specs[k].push(d);
  });
  order.sort(function(a,b){return a===L('بدون تخصص','No specialty')?1:(b===L('بدون تخصص','No specialty')?-1:a.localeCompare(b,'ar'))});
  var blocks=[];
  order.forEach(function(k,gi){
    var list=h('div',{class:'ilist'});
    specs[k].forEach(function(d){
      var cur=curPlaces(d).map(function(p){return getHosp(p.h).name}),past=pastPlaces(d).map(function(p){return getHosp(p.h).name});
      var nMed=S.meds.filter(function(m){return m.doctorId===d.id&&active(m)}).length,nLab=S.labs.filter(function(l){return l.doctorId===d.id}).length;
      var nx=S.appts.filter(function(a){return a.doctorId===d.id&&a.date>=t}).sort(function(a,b){return apptAt(a)-apptAt(b)})[0];
      var sub=[cur.length?cur.join('، '):(past.length?past.join('، ')+L(' سابقًا',' (before)'):L('بدون مستشفى','No hospital')),
        nMed?countWord(nMed,L('دواء واحد','1 medicine'),L('دواءان','2 medicines'),L('أدوية','medicines'),L('دواءً','medicines')):'',
        nLab?countWord(nLab,L('تحليل واحد','1 test'),L('تحليلان','2 tests'),L('تحاليل','tests'),L('تحليلًا','tests')):''].filter(Boolean).join(' · ');
      var phone=d.phone||(curPlaces(d)[0]?getHosp(curPlaces(d)[0].h).phone:'');
      var row=h('div',{class:'drow','data-q':(d.name+' '+(d.specialty||'')+' '+cur.join(' ')).toLowerCase()},
        h('button',{type:'button',class:'drow-main',onclick:function(){openDoctorSheet(d.id)}},
          h('span',{class:'avatar',style:'--c:'+HOSP_COLORS[gi%HOSP_COLORS.length]+';width:42px;height:42px;font-size:17px','aria-hidden':'true',text:d.name.replace(/^(د\.?\s*|dr\.?\s*)/i,'').trim().charAt(0)}),
          h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:docName(d)}),h('span',{class:'sub',dir:'auto',text:sub}),
            nx?h('span',{class:'pill',text:L('موعد ','Visit ')+fmtDate(nx.date,{weekday:'short',day:'numeric',month:'short'})+' '+fmtTime(nx.time||'09:00')}):null)),
        callBtn(phone,L('اتصال بـ','Call ')+docName(d)));
      list.appendChild(row);
    });
    var blk=h('section',{class:'group'},h('h3',{class:'ghead'},h('span',{text:k})),list);
    blocks.push(blk);root.appendChild(blk);
  });
  var none=h('div',{class:'card empty',hidden:true,text:L('لا يوجد طبيب بهذا الاسم.','No doctor matches.')});root.appendChild(none);
  q.addEventListener('input',function(){
    var v=q.value.trim().toLowerCase(),any=false;
    blocks.forEach(function(b){var vis=0;b.querySelectorAll('.drow').forEach(function(r){var ok=!v||r.getAttribute('data-q').indexOf(v)>=0;r.hidden=!ok;if(ok) vis++});b.hidden=!vis;if(vis) any=true});
    none.hidden=any;
  });
  root.appendChild(h('button',{type:'button',class:'dashadd',onclick:function(){openAddDoctor('')}},svg('plus'),L('أضف طبيبًا','Add a doctor')));
}
function hospitalDetail(root,hs){
  var r=hospRecs(hs),t=today();
  var dates=r.meds.map(function(m){return m.start}).concat(S.meds.filter(function(m){return m.hospitalId===hs.id}).map(function(m){return m.start}),r.labs.map(function(l){return l.date}),r.appts.filter(function(a){return a.date<=t}).map(function(a){return a.date})).filter(Boolean).sort();
  var since=dates.length?dates[0].slice(0,4):'';
  root.appendChild(h('section',{class:'hhero'},hospMark(hs,72),h('h2',{dir:'auto',text:hs.name}),
    h('div',{class:'sub',text:[hs.city,since?L('تراجعه منذ ','Visiting since ')+since:''].filter(Boolean).join(' · ')})));
  var acts=h('div',{class:'hqas'});
  acts.appendChild(hs.phone?h('a',{class:'hqa',href:'tel:'+String(hs.phone).replace(/[^\d+]/g,'')},svg('phone'),L('اتصال','Call')):
    h('button',{type:'button',class:'hqa',onclick:function(){openHospital(hs.id);toast(L('أضف رقم المستشفى لتتصل به بضغطة','Add the hospital’s number to call it in one tap'))}},svg('phone'),L('اتصال','Call')));
  acts.appendChild(h('a',{class:'hqa',href:mapUrl(hs),target:'_blank',rel:'noopener'},svg('pin'),L('الموقع','Map')));
  acts.appendChild(h('button',{type:'button',class:'hqa',onclick:function(){openAppt(null,{date:addDays(t,7),time:'09:00',doctorId:null,hospitalId:hs.id,reason:'',note:'',r1d:true,r2h:true})}},svg('calplus'),L('موعد','Visit')));
  acts.appendChild(h('button',{type:'button',class:'hqa',onclick:function(){openHospital(hs.id)}},svg('pencil'),L('تعديل','Edit')));
  root.appendChild(acts);
  root.appendChild(hs.mrn?h('section',{class:'mrncard'},
      h('span',{class:'info'},h('span',{class:'k',text:L('رقم ملفك الطبي','Your file number')}),h('b',{dir:'ltr',text:hs.mrn})),
      h('button',{type:'button',class:'btn sm',onclick:function(){copyPlain(hs.mrn,L('نسخت رقم الملف','File number copied'))}},L('نسخ','Copy'))):
    h('button',{type:'button',class:'mrow solo',onclick:function(){openHospital(hs.id)}},tile('card','#475569'),h('span',{class:'info'},h('span',{class:'nm',text:L('رقم ملفك الطبي','Your file number')}),h('span',{class:'sub',text:L('أضفه لتنسخه بسرعة عند الاستقبال','Add it to copy at reception')})),svg('chev','chev')));
  var docs=S.doctors.filter(function(d){return curPlaces(d).some(function(p){return p.h===hs.id})});
  var before=S.doctors.filter(function(d){return docs.indexOf(d)<0&&pastPlaces(d).some(function(p){return p.h===hs.id})});
  var dl=h('div',{class:'ilist'});
  docs.forEach(function(d){
    var nx=S.appts.filter(function(a){return a.doctorId===d.id&&a.date>=t}).sort(function(a,b){return apptAt(a)-apptAt(b)})[0];
    dl.appendChild(h('button',{type:'button',class:'mrow',onclick:function(){openDoctorSheet(d.id)}},
      h('span',{class:'avatar',style:'--c:'+hospColor(hs)+';width:40px;height:40px;font-size:17px','aria-hidden':'true',text:d.name.replace(/^(د\.?\s*|dr\.?\s*)/i,'').trim().charAt(0)}),
      h('span',{class:'info'},h('span',{class:'nm',dir:'auto',text:docName(d)}),h('span',{class:'sub',dir:'auto',text:[d.specialty,nx?L('موعد ','Visit ')+nextVisitText(nx):''].filter(Boolean).join(' · ')})),svg('chev','chev')));
  });
  if(!docs.length) dl.appendChild(h('div',{class:'mrow',style:'color:var(--muted)'},L('لم تضف أطباء لهذا المستشفى بعد.','No doctors added for this hospital yet.')));
  root.appendChild(h('section',{class:'group'},h('div',{class:'row'},h('h3',{class:'ghead',style:'margin:0'},h('span',{text:L('الأطباء','Doctors')})),
    h('button',{type:'button',class:'btn sm ghost',onclick:function(){openAddDoctor(hs.id)}},svg('plus'),L('طبيب','Doctor'))),dl,
    before.length?h('p',{class:'note',dir:'auto',text:L('عملوا هنا سابقًا: ','Worked here before: ')+before.map(docName).join('، ')}):null));
  function rec(ic,col,title,sub,n,fn){return h('button',{type:'button',class:'mrow',onclick:fn},tile(ic,col),h('span',{class:'info'},h('span',{class:'nm',text:title}),h('span',{class:'sub',dir:'auto',text:sub})),h('b',{class:'reccount',text:String(n)}),svg('chev','chev'))}
  var upN=r.appts.filter(function(a){return a.date>=t}).length;
  root.appendChild(h('section',{class:'group'},h('h3',{class:'ghead'},h('span',{text:L('سجلّك في هذا المستشفى','Your record here')})),h('div',{class:'ilist'},
    rec('meds','var(--tl-med)',L('الأدوية الحالية','Current medicines'),r.meds.length?r.meds.slice(0,2).map(function(m){return m.name}).join('، ')+(r.meds.length>2?L(' وغيرها',' and more'):''):L('لا توجد أدوية من هنا','None from here'),r.meds.length,function(){
      if(!r.meds.length){openForm(null);return}
      openSheet(h('h2',{dir:'auto',text:L('أدوية من ','Medicines from ')+hs.name}),medList(r.meds));
    }),
    rec('steth','var(--tl-visit)',L('الزيارات','Visits'),r.appts.length?(upN?countWord(upN,L('موعد قادم','1 upcoming'),L('موعدان قادمان','2 upcoming'),L('مواعيد قادمة','upcoming'),L('موعدًا قادمًا','upcoming')):L('آخرها ','Last ')+fmtDate(r.appts[0].date,{day:'numeric',month:'short',year:'numeric'})):L('لا توجد زيارات مسجّلة','No visits recorded'),r.appts.length,function(){
      if(!r.appts.length){openAppt(null,{date:addDays(t,7),time:'09:00',doctorId:null,hospitalId:hs.id,reason:'',note:'',r1d:true,r2h:true});return}
      var l=h('div',{class:'ilist'});
      r.appts.forEach(function(a){var d=getDoc(a.doctorId);l.appendChild(h('button',{type:'button',class:'mrow',onclick:function(){openAppt(a.id)}},tile('steth',a.date>=t?'var(--tl-visit)':'#8aa19c'),
        h('span',{class:'info'},h('span',{class:'nm',text:fmtDate(a.date,{weekday:'short',day:'numeric',month:'long',year:'numeric'})+' · '+fmtTime(a.time||'09:00')}),h('span',{class:'sub',dir:'auto',text:[d?docName(d):'',a.reason].filter(Boolean).join(' · ')})),svg('chev','chev')))});
      openSheet(h('h2',{dir:'auto',text:L('زياراتك في ','Your visits at ')+hs.name}),l);
    }),
    rec('tube','var(--tl-lab)',L('التحاليل والأشعة','Tests and imaging'),r.labs.length?L('آخرها ','Latest ')+fmtDate(r.labs.slice().sort(function(a,b){return a.date<b.date?1:-1})[0].date,{day:'numeric',month:'short',year:'numeric'}):L('لا يوجد شيء من هنا بعد','Nothing from here yet'),r.labs.length,function(){
      if(!r.labs.length){openLab(null,'lab',{hospitalId:hs.id});return}
      healthView='results';labKind='all';resTab='tests';labHosp=hs.id;hospOpen=null;render();window.scrollTo(0,0);
    }))));
}
/* in the medicine form */
function doctorField(){
  var d=getDoc(F.doctorId),hs=getHosp(F.hospitalId);
  var out=[pickField('f-doc',L('الطبيب الذي وصفه','Prescribed by'),d?docName(d):L('بدون','None'),d?[d.specialty,hs?hs.name:''].filter(Boolean).join(' · '):'',function(){
    chooseDoctor(L('الطبيب الذي وصفه','Prescribed by'),F.doctorId,F.hospitalId,function(did,hid){F.doctorId=did;F.hospitalId=did?(hid||null):F.hospitalId;drawForm()});
  })];
  if(!d) out.push(pickField('f-hosp',L('المستشفى','Hospital'),hs?hs.name:L('بدون','None'),'',function(){
    chooseHospital(L('المستشفى','Hospital'),F.hospitalId,function(hid){F.hospitalId=hid;drawForm()});
  }));
  return out;
}
function groupMeds(list,gb){
  if(gb==='none') return [[null,list]];
  var keyOf=gb==='person'?function(m){return m.pid||''}:(gb==='doctor'?function(m){return getDoc(m.doctorId)?m.doctorId:''}:function(m){return getHosp(m.hospitalId)?m.hospitalId:''});
  var labelOf=gb==='person'?personLabel:(gb==='doctor'?function(k){var d=getDoc(k);return d?docName(d)+(d.specialty?' · '+d.specialty:''):L('بدون طبيب','No doctor')}:function(k){return k?getHosp(k).name:L('بدون مستشفى','No hospital')});
  var order=[],map={};
  list.forEach(function(m){var k=keyOf(m);if(!map[k]){map[k]=[];order.push(k)}map[k].push(m)});
  order.sort(function(a,b){return (a==='')-(b==='')});
  return order.map(function(k){return [labelOf(k),map[k]]});
}
