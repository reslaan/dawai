/* ---------- ramadan ---------- */
function rmdActive(day){return Engine.rmdActive(S.ramadan,day)}
function rmdOn(){var r=S.ramadan,l=r.periods[r.periods.length-1];return !!(l&&!l[1])}
function hhmm(x){return Engine.hhmm(x)}
function rmdTimes(n){return Engine.rmdTimes(S.ramadan,n)}
function effTimes(m,day){return Engine.effTimes(S.ramadan,m,day)}
function timeChips(list){return h('div',{class:'wrap'},list.slice().sort(function(a,b){var x=mins(a),y=mins(b);if(x<300)x+=1440;if(y<300)y+=1440;return x-y}).map(function(t){return h('span',{class:'chip',text:fmtTime(t)})}))}
function rmdMeds(){return S.meds.filter(function(m){return active(m)&&m.freq.type!=='prn'&&m.times.length})}
function rmdPending(){return rmdMeds().filter(function(m){return m.rmd!=='move'&&m.rmd!=='keep'})}
/* Ramadan mode is coming or on: the time to confirm each medicine */
function rmdSoon(){var r=S.ramadan,t=today();return (r.periods||[]).some(function(p){return !p[1]||p[1]>=t})}
function openRmdMeds(){
  var meds=rmdMeds(),pend=rmdPending().length;
  var list=h('div',{class:'stack'});
  meds.forEach(function(m){
    var v=m.rmd==='move'||m.rmd==='keep'?m.rmd:'ask';
    function set(x){m.rmd=x;commit(true);openRmdMeds()}
    list.appendChild(h('div',{class:'card stack rmd-med'+(v==='ask'?' ask':'')},
      h('div',{class:'row',style:'justify-content:space-between;gap:8px'},h('b',{dir:'auto',text:m.name+(m.pid?' · '+pName(m.pid):'')}),
        h('span',{class:'st-chip '+(v==='ask'?'attn':v==='move'?'ok':'sched'),text:v==='ask'?L('بانتظار تأكيدك','Needs your OK'):v==='move'?L('ينتقل','Moves'):L('يبقى','Stays')})),
      h('div',{class:'tgrid'},h('span',{class:'small muted',text:L('عادةً','Usually')}),timeChips(m.times),h('span',{class:'small muted',text:L('في رمضان','In Ramadan')}),timeChips(rmdTimes(m.times.length))),
      h('div',{class:'row rmd-btns'},
        h('button',{type:'button',class:'btn sm '+(v==='move'?'primary':'soft'),'aria-pressed':v==='move'?'true':'false',onclick:function(){set('move')}},L('انقله إلى مواعيد رمضان','Move to Ramadan times')),
        h('button',{type:'button',class:'btn sm '+(v==='keep'?'primary':'ghost'),'aria-pressed':v==='keep'?'true':'false',onclick:function(){set('keep')}},L('أبقه على مواعيده','Keep its times')))));
  });
  openSheet(h('h2',{text:L('مواعيد الأدوية في رمضان','Medicine times in Ramadan')}),
    h('p',{class:'small muted',text:L('أكّد كل دواء بنفسك. أي دواء لم تؤكده يبقى على مواعيده المعتادة.','Confirm each medicine yourself. Any medicine you haven’t confirmed keeps its usual times.')}),
    pend?h('p',{class:'small',style:'margin:0;font-weight:600;color:var(--st-attn)',text:L(countWord(pend,'دواء واحد','دواءان','أدوية','دواءً')+' بانتظار تأكيدك',pend+' waiting for you')}):null,
    meds.length?list:h('p',{class:'muted',text:L('لا أدوية مجدولة.','No scheduled medicines.')}),
    h('p',{class:'note',text:L('أدوية السكر والإنسولين وبعض أدوية الضغط قد تحتاج تغيير الجرعة نفسها، وليس الموعد فقط. راجع طبيبك قبل رمضان.','Diabetes medicines, insulin and some blood pressure medicines may need a different dose, not just a new time. See your doctor before Ramadan.')}),
    h('button',{type:'button',class:'btn block',onclick:function(){closeSheet();render()}},L('تم','Done')));
}

