/* ---------- home screen widget data ---------- */
function widgetData(){
  var t=today(),ds=dosesFor(t,null).filter(function(d){return occurs(d.m,t)||S.log[d.key]});
  var done=ds.filter(function(d){return S.log[d.key]}).length;
  var pend=ds.filter(function(d){return !S.log[d.key]}).slice(0,8).map(function(d){
    return {k:d.key,n:d.m.name,tm:fmtTime(d.t),at:d.at,b:doseText(d.m)};
  });
  // the first dose tomorrow, for the "all done" state
  var tm=addDays(t,1),nx=dosesFor(tm,null).filter(function(d){return occurs(d.m,tm)})[0];
  return {day:t,done:done,total:ds.length,pending:pend,date:fmtDate(t,{weekday:'long',day:'numeric',month:'long'}),
    tom:nx?{n:nx.m.name,tm:fmtTime(nx.t)}:null,
    lbl:{next:L('الجرعة التالية','Next dose'),late:L('متأخرة','Late'),taken:L('أخذتها','Taken'),none:L('لا جرعات متبقية اليوم','No more doses today'),
      today:L('اليوم','Today'),open:L('افتح التطبيق','Open the app'),of:L(' من ',' of ')}};
}

