/* ---------- notifications for visits, prescriptions, expiry ---------- */
function infoItems(now){
  var out=[];
  function push(k,at,t,b){if(at>now) out.push({k:k,at:at,t:t,b:b,kind:'info'})}
  Object.keys(S.cycles||{}).forEach(function(key){
    var c=S.cycles[key],pid=key==='_me'?'':key;if(!c||c.remind===false||c.preg||!c.starts||!c.starts.length||cycHidden(pid)) return;
    var r=cycCalc(c);if(!r.last) return;var who=pid?' ('+pName(pid)+')':'';
    if(c.remFert!==false&&cycGoal(c)==='ttc'&&!r.late&&r.fw[0]>today()) push('cyc|'+key+'|fw|'+r.fw[0],atMs(addDays(r.fw[0],-1),'20:00'),L('تبدأ نافذة الخصوبة غدًا','Fertile window starts tomorrow')+who,L('التبويض المتوقع ','Expected ovulation ')+fmtDate(r.ov,{weekday:'long',day:'numeric',month:'long'}));
    if(c.remPer!==false&&!r.late) push('cyc|'+key+'|per|'+r.next,atMs(addDays(r.next,-2),'20:00'),L('الدورة متوقعة بعد يومين','Period expected in two days')+who,fmtDate(r.next,{weekday:'long',day:'numeric',month:'long'}));
  });
  S.appts.forEach(function(a){
    var at=apptAt(a),d=getDoc(a.doctorId),hs=apptHosp(a);
    var body=[d?docName(d):'',hs?hs.name:'',a.reason,a.note].filter(Boolean).join(' · ');
    if(a.r1d) push('appt|'+a.id+'|1d',at-864e5,L('موعدك غدًا ','Appointment tomorrow ')+fmtTime(a.time),body);
    if(a.r2h) push('appt|'+a.id+'|2h',at-2*3600000,L('موعدك بعد ساعتين','Appointment in 2 hours'),body);
  });
  contraInfo(push);qadaInfoItems(push);weightRemItems(push);wpRemItems(push);
  labDue().forEach(function(x){if(x.due) push('lab|'+x.r.id+'|'+x.due,atMs(x.due,'10:00'),L('حان موعد تحليل «','Time for your ')+x.title+L('»',' test'),L('آخر نتيجة كانت في ','Your last result was on ')+fmtDate(x.last,{day:'numeric',month:'long',year:'numeric'}))});
  S.meds.forEach(function(m){
    if(!active(m)) return;
    if(m.rxEnd){
      push('rx|'+m.id+'|7',atMs(addDays(m.rxEnd,-7),'10:00'),L('جدّد وصفة ','Renew the prescription for ')+iso(m.name),L('تنتهي الوصفة بعد أسبوع. ','The prescription ends in a week. ')+linkLine(m.doctorId,m.hospitalId));
      push('rx|'+m.id+'|1',atMs(addDays(m.rxEnd,-1),'10:00'),L('وصفة ','Prescription for ')+iso(m.name)+L(' تنتهي غدًا',' ends tomorrow'),linkLine(m.doctorId,m.hospitalId));
    }
    var ob=boxInfo(m);if(ob.openEnd) push('open|'+m.id+'|'+ob.openEnd,atMs(ob.openEnd,'10:00'),L('آخر يوم لاستخدام ','Last day to use ')+iso(m.name),L('انتهت مدة استخدامها بعد الفتح. استبدلها بعبوة جديدة غدًا.','Its use-by after opening ends today. Switch to a new pack tomorrow.'));
    if(m.expiry){
      var ed=expiryDay(m.expiry);
      push('exp|'+m.id+'|30',atMs(addDays(ed,-30),'10:00'),L('صلاحية ','Pack of ')+iso(m.name)+L(' تنتهي بعد شهر',' expires in a month'),L('خطّط لشراء عبوة جديدة.','Plan for a new pack.'));
    }
  });
  return out;
}

