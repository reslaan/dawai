/* ---------- symptoms and side effects ---------- */
var SYMS=[['صداع','Headache'],['دوخة','Dizziness'],['غثيان','Nausea'],['ألم بطن','Stomach pain'],['إسهال','Diarrhoea'],['إمساك','Constipation'],['طفح جلدي','Rash'],['حكة','Itching'],['تعب','Tiredness'],['أرق','Poor sleep'],['خفقان','Palpitations'],['سعال','Cough'],['ألم مفاصل','Joint pain'],['ضيق تنفس','Short of breath']];
var SEV=[[1,'خفيف','Mild'],[2,'متوسط','Moderate'],[3,'شديد','Severe']];
function sevText(n){var s=SEV.filter(function(x){return x[0]===n})[0];return s?L(s[1],s[2]):''}
function openSymptom(id,preset){
  var x=id?byId(S.symptoms,id):null,n=new Date();
  var o=x?clone(x):Object.assign({name:'',sev:1,medId:null,note:'',pid:HP},preset||{});
  if(!o._d){var at=x?new Date(x.at):n;o._d=dk(at);o._t=pad(at.getHours())+':'+pad(at.getMinutes())}
  function draw(){
    var nm=h('input',{type:'text',dir:'auto',id:'s-name',value:o.name,placeholder:L('أو اكتب العرض','Or type the symptom')});nm.addEventListener('input',function(){o.name=nm.value});
    var chipsBox=h('div',{class:'seg',role:'group','aria-label':L('أعراض شائعة','Common symptoms')});
    SYMS.forEach(function(s){var lbl=L(s[0],s[1]);chipsBox.appendChild(h('button',{type:'button','aria-pressed':o.name===lbl?'true':'false',onclick:function(){o.name=lbl;draw()}},lbl))});
    var dt=h('input',{type:'date',id:'s-date',value:o._d});dt.addEventListener('input',function(){o._d=dt.value});
    var tm=h('input',{type:'time',id:'s-time',value:o._t});tm.addEventListener('input',function(){o._t=tm.value});
    var nt=h('input',{type:'text',dir:'auto',id:'s-note',value:o.note||'',placeholder:L('مثال: بعد الجرعة بساعة','e.g. An hour after the dose')});nt.addEventListener('input',function(){o.note=nt.value});
    var meds=S.meds.filter(function(m){return (m.pid||'')===(o.pid||'')&&(active(m)||m.id===o.medId)});
    var med=getMed(o.medId),err=h('div',{class:'err',role:'alert'});
    openSheet(h('h2',{text:x?L('تعديل العرض','Edit symptom'):L('عرض أو أثر جانبي','Symptom or side effect')}),
      S.people.length?h('div',{class:'small muted',text:L('لـ ','For ')+iso(pShort(o.pid))}):null,
      chipsBox,h('div',{class:'field'},nm),
      h('div',{class:'field'},h('span',{class:'lbl',text:L('الشدة','How bad')}),segOf(SEV.map(function(s){return [s[0],L(s[1],s[2])]}),o.sev,function(v){o.sev=v;draw()})),
      o.sev===3?h('div',{class:'alert'},svg('alert'),h('div',{class:'small',text:L('الأعراض الشديدة أو المفاجئة، مثل ضيق التنفس أو تورم الوجه، تحتاج مساعدة طبية فورًا.','Severe or sudden symptoms, such as trouble breathing or a swollen face, need medical help right away.')})):null,
      meds.length?pickField('s-med',L('هل تظن أنه من دواء؟','Could it be from a medicine?'),med?med.name:L('لا أعرف','Not sure'),'',function(){
        openPicker({title:L('الدواء','Medicine'),options:[{v:'',label:L('لا أعرف','Not sure')}].concat(meds.map(function(m){return {v:m.id,label:m.name,sub:m.detail}})),cur:o.medId||'',onPick:function(v){o.medId=v||null;draw()}});
      }):null,
      h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'s-date',text:L('التاريخ','Date')}),dt),h('div',{class:'field'},h('label',{for:'s-time',text:L('الوقت','Time')}),tm)),
      h('div',{class:'field'},h('label',{for:'s-note',text:L('ملاحظة','Note')}),nt),err,
      x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){closeSheet();undoable(L('حذفت العرض','Symptom deleted'),function(){S.symptoms=S.symptoms.filter(function(y){return y.id!==x.id})})}},L('حذف','Delete')):null,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          if(!o.name.trim()){err.textContent=L('اختر العرض أو اكتبه.','Choose or type the symptom.');return}
          if(!/^\d{4}-\d\d-\d\d$/.test(o._d)||!/^\d\d:\d\d$/.test(o._t)){err.textContent=L('اختر التاريخ والوقت.','Choose the date and time.');return}
          var v={name:o.name.trim(),sev:o.sev,medId:o.medId||null,note:(o.note||'').trim(),pid:o.pid||'',at:atMs(o._d,o._t)};
          if(x) Object.assign(x,v); else {v.id=uid();S.symptoms.push(v)}
          closeSheet();commit();toast(L('سجّلت ','Logged ')+v.name);
        }},L('حفظ','Save'))));
  }
  draw();
}
function medSymptoms(m){var since=Date.now()-30*864e5;return S.symptoms.filter(function(s){return s.medId===m.id&&s.at>=since})}



