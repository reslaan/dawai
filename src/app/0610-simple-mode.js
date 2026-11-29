/* ---------- simple mode ---------- */
var simpleSettings=false;
function renderSimple(root){
  var t=today(),doses=dosesFor(t,null);
  doses.sort(function(a,b){var x=mins(a.t),y=mins(b.t);if(x<300)x+=1440;if(y<300)y+=1440;return x-y});
  var pend=doses.filter(function(d){return !S.log[d.key]});
  root.appendChild(h('div',{class:'simple-head'},h('div',null,h('div',{class:'simple-title',text:L('أدوية اليوم','Today’s medicines')}),h('div',{class:'muted',text:pend.length?L('تبقّى ','Left: ')+dosesWord(pend.length):L('أخذت كل أدوية اليوم','All done for today')})),
    h('button',{type:'button',class:'btn ghost','aria-label':L('الإعدادات','Settings'),onclick:function(){simpleSettings=true;render()}},svg('settings'))));
  if(!doses.length) root.appendChild(h('div',{class:'card empty',style:'font-size:20px',text:L('لا أدوية اليوم','No medicines today')}));
  doses.forEach(function(d){
    var st=doseStatus(d),l=S.log[d.key],m=d.m,isTaken=st==='taken',late=st==='late'||st==='missed';
    root.appendChild(h('section',{class:'scard'+(isTaken?' taken':'')+(late?' late':'')},
      h('div',{style:'display:flex;gap:14px;align-items:center'},medThumb(m,64),
        h('div',{style:'flex:1;min-width:0'},h('div',{class:'stime',text:fmtTime(d.t)+(late?' · '+L('متأخرة','late'):'')}),h('div',{class:'sname',dir:'auto',text:m.name}),
          h('div',{class:'sdose',text:[qty(m.form,m.amount),m.food!=='any'?FOOD[m.food]:'',m.pid?pName(m.pid):''].filter(Boolean).join(' · ')}))),
      isTaken?h('div',{class:'row'},h('div',{class:'sdone'},svg('check'),L('أخذتها ','Taken at ')+fmtClock(new Date(l.at))),h('button',{type:'button',class:'btn ghost',onclick:function(){setDose(d,null)}},L('تراجع','Undo')))
        :(st==='skipped'?h('div',{class:'row'},h('span',{class:'muted',text:L('تخطيتها','Skipped')}),h('button',{type:'button',class:'btn ghost',onclick:function(){setDose(d,null)}},L('تراجع','Undo')))
        :h('button',{type:'button',class:'btn primary sbtn',onclick:function(){setDose(d,'taken')}},svg('check'),L('أخذتها','Taken')))));
  });
  S.meds.filter(function(m){return m.freq.type==='prn'&&inRange(m,t)}).forEach(function(m){
    var n=prnFor(t,m.id).length;
    root.appendChild(h('section',{class:'scard'},h('div',{style:'display:flex;gap:14px;align-items:center'},medThumb(m,56),
      h('div',{style:'flex:1;min-width:0'},h('div',{class:'stime',text:L('عند الحاجة','As needed')+(n?' · '+L('اليوم ','today ')+timesText(n):'')}),h('div',{class:'sname',dir:'auto',text:m.name}))),
      h('button',{type:'button',class:'btn sbtn',onclick:function(){takePrn(m,t)}},L('أخذت جرعة','Took a dose'))));
  });
}
function applyTextSize(){var z=parseFloat(S.settings.fs||'1')||1;try{document.body.style.zoom=z===1?'':String(z)}catch(e){}}

