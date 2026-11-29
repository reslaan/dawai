/* ---------- readings ---------- */
var RT={
  sugar:{ar:'السكر',en:'Blood sugar',ua:'ملجم/دل',ue:'mg/dL'},
  bp:{ar:'الضغط',en:'Blood pressure',ua:'مم زئبق',ue:'mmHg'},
  weight:{ar:'الوزن',en:'Weight',ua:'كجم',ue:'kg'}
};
var CTX={fasting:['صائم','Fasting'],before:['قبل الأكل','Before a meal'],after:['بعد الأكل بساعتين','2 h after a meal'],random:['عشوائي','Random']};
function rtName(t){return L(RT[t].ar,RT[t].en)}
function rtUnit(t){return t==='weight'?wUnit():L(RT[t].ua,RT[t].ue)}
function rVal(r){return r.type==='bp'?r.v1+'/'+r.v2+(r.v3?' · '+L('نبض ','pulse ')+r.v3:''):r.type==='weight'?fmtW(r.v1):fmtNum(r.v1)}
var readType='sugar';
function sparkline(list,type){
  var pts=list.slice(-14);if(pts.length<2) return null;
  var vals=[];pts.forEach(function(r){vals.push(r.v1);if(type==='bp'&&r.v2) vals.push(r.v2)});
  var mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);if(mx===mn){mx+=1;mn-=1}
  var W=300,H=56,P=6;
  function xy(i,v){return [P+(W-2*P)*i/(pts.length-1),H-P-(H-2*P)*(v-mn)/(mx-mn)]}
  function line(key){return pts.map(function(r,i){var p=xy(i,r[key]);return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' ')}
  var s='<line class="gd" x1="0" x2="'+W+'" y1="'+(H-P)+'" y2="'+(H-P)+'"/>';
  if(type!=='bp'){var l=line('v1');s+='<polygon class="ar" points="'+P+','+(H-P)+' '+l+' '+(W-P)+','+(H-P)+'"/>'}
  s+='<polyline class="l1" points="'+line('v1')+'"/>';
  if(type==='bp') s+='<polyline class="l2" points="'+line('v2')+'"/>';
  var e=xy(pts.length-1,pts[pts.length-1].v1);s+='<circle cx="'+e[0].toFixed(1)+'" cy="'+e[1].toFixed(1)+'" r="3.5" fill="var(--accent)"/>';
  var el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','0 0 '+W+' '+H);el.setAttribute('preserveAspectRatio','none');el.setAttribute('class','spark');el.setAttribute('role','img');
  el.setAttribute('aria-label',rtName(type)+': '+pts.map(rVal).join('، '));
  el.innerHTML=s;return el;
}
function openReading(type,id){
  var x=id?byId(S.readings,id):null,n=new Date();
  var o=x?{type:x.type,v1:x.type==='weight'?fmtW(x.v1):String(x.v1),v2:x.v2==null?'':String(x.v2),v3:x.v3==null?'':String(x.v3),ctx:x.ctx||'random',note:x.note||'',date:dk(new Date(x.at)),time:pad(new Date(x.at).getHours())+':'+pad(new Date(x.at).getMinutes())}
        :{type:type||'sugar',v1:'',v2:'',v3:'',ctx:'fasting',note:'',date:dk(n),time:pad(n.getHours())+':'+pad(n.getMinutes())};
  function num(id,key,ph){var i=h('input',{type:'number',inputmode:'decimal',id:id,value:o[key],placeholder:ph||''});i.addEventListener('input',function(){o[key]=i.value});return i}
  function draw(){
    var fields;
    if(o.type==='bp') fields=h('div',{class:'stack'},h('div',{class:'two'},
        h('div',{class:'field'},h('label',{for:'r-v1',text:L('الانقباضي (العلوي)','Systolic (top)')}),num('r-v1','v1','120')),
        h('div',{class:'field'},h('label',{for:'r-v2',text:L('الانبساطي (السفلي)','Diastolic (bottom)')}),num('r-v2','v2','80'))),
        h('div',{class:'field'},h('label',{for:'r-v3',text:L('النبض (اختياري)','Pulse (optional)')}),num('r-v3','v3','72')));
    else fields=h('div',{class:'field'},h('label',{for:'r-v1',text:rtName(o.type)+' ('+rtUnit(o.type)+')'}),num('r-v1','v1',o.type==='sugar'?'110':'70'));
    var dt=h('input',{type:'date',id:'r-date',value:o.date});dt.addEventListener('input',function(){o.date=dt.value});
    var tm=h('input',{type:'time',id:'r-time',value:o.time});tm.addEventListener('input',function(){o.time=tm.value});
    var nt=h('input',{type:'text',dir:'auto',id:'r-note',value:o.note,placeholder:L('مثال: بعد الرياضة','e.g. After exercise')});nt.addEventListener('input',function(){o.note=nt.value});
    var err=h('div',{class:'err',role:'alert'});
    openSheet(h('h2',{text:x?L('تعديل القراءة','Edit reading'):L('قراءة جديدة','New reading')}),
      x?null:segOf(Object.keys(RT).map(function(k){return [k,rtName(k)]}),o.type,function(v){o.type=v;draw()}),
      fields,
      o.type==='sugar'?h('div',{class:'field'},h('span',{class:'lbl',text:L('وقت القياس','When measured')}),segOf(Object.keys(CTX).map(function(k){return [k,L(CTX[k][0],CTX[k][1])]}),o.ctx,function(v){o.ctx=v;draw()})):null,
      h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'r-date',text:L('التاريخ','Date')}),dt),h('div',{class:'field'},h('label',{for:'r-time',text:L('الوقت','Time')}),tm)),
      h('div',{class:'field'},h('label',{for:'r-note',text:L('ملاحظة','Note')}),nt),err,
      x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){closeSheet();var keep=clone(x);S.readings=S.readings.filter(function(y){return y.id!==x.id});commit();toast(L('حذفت القراءة','Reading deleted'),L('تراجع','Undo'),function(){S.readings.push(keep);commit()})}},L('حذف القراءة','Delete reading')):null,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          var v1=parseFloat(o.v1),v2=parseFloat(o.v2),v3=o.v3===''?null:parseFloat(o.v3);if(o.type==='weight') v1=Math.round(wFrom(v1)*100)/100;
          var lim={sugar:[20,700],weight:[2,400],bp:[50,280]}[o.type];
          if(!(v1>=lim[0]&&v1<=lim[1])){err.textContent=L('القيمة خارج المدى المعقول. تأكد من الرقم.','That value is out of a sensible range. Check the number.');return}
          if(o.type==='bp'&&!(v2>=25&&v2<=180&&v2<v1)){err.textContent=L('تأكد من الرقم السفلي للضغط.','Check the bottom blood pressure number.');return}
          if(v3!==null&&!(v3>=25&&v3<=250)){err.textContent=L('تأكد من رقم النبض.','Check the pulse number.');return}
          if(!/^\d{4}-\d\d-\d\d$/.test(o.date)||!/^\d\d:\d\d$/.test(o.time)){err.textContent=L('اختر التاريخ والوقت.','Choose the date and time.');return}
          var v={type:o.type,v1:v1,v2:o.type==='bp'?v2:null,v3:o.type==='bp'?v3:null,ctx:o.type==='sugar'?o.ctx:null,note:o.note.trim(),at:atMs(o.date,o.time)};
          if(x) Object.assign(x,v); else {v.id=uid();v.pid=HP;S.readings.push(v)}
          readType=o.type;closeSheet();commit();toast(L('حفظت القراءة','Reading saved'));
        }},L('حفظ','Save'))));
    if(!x) setTimeout(function(){var i=document.getElementById('r-v1');if(i) i.focus()},50);
  }
  draw();
}
