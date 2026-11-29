/* ---------- shared helpers ---------- */
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function byId(list,id){if(!id) return null;for(var i=0;i<list.length;i++) if(list[i].id===id) return list[i];return null}
function getDoc(id){return byId(S.doctors,id)}
function getHosp(id){return byId(S.hospitals,id)}
function docName(d){var n=d.name.trim();return /^(د\.?\s|دكتور|dr\.?\s)/i.test(n)?n:(LANG==='en'?'Dr. ':'د. ')+n}
function curPlaces(d){return (d.places||[]).filter(function(p){return !p.to&&getHosp(p.h)})}
function pastPlaces(d){return (d.places||[]).filter(function(p){return p.to&&getHosp(p.h)})}
function docHosp(d){var c=curPlaces(d);return c.length?c[0].h:null}
/* "Dr. X (specialty) · Hospital" for a record that keeps its own doctor and hospital */
function linkLine(docId,hospId){
  var d=getDoc(docId),hs=getHosp(hospId);
  return [d?docName(d)+(d.specialty?' ('+d.specialty+')':''):'',hs?hs.name:''].filter(Boolean).join(' · ');
}
function apptHosp(a){return getHosp(a.hospitalId)}
function fmtMonth(ym){var p=ym.split('-');return new Date(+p[0],+p[1]-1,1).toLocaleDateString(LANG==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{month:'long',year:'numeric'})}
function expiryDay(ym){var p=ym.split('-');return dk(new Date(+p[0],+p[1],0))}
function relDays(n){
  if(n===0) return L('اليوم','today');
  if(n===1) return L('غدًا','tomorrow');
  if(n===-1) return L('أمس','yesterday');
  if(n>1) return LANG==='en'?'in '+n+' days':(n===2?'بعد يومين':'بعد '+daysText(n));
  return LANG==='en'?(-n)+' days ago':'قبل '+daysGen(-n);
}
function telLink(phone){
  if(!phone) return null;
  return NB?h('a',{class:'tel',href:'tel:'+String(phone).replace(/[^\d+]/g,''),dir:'ltr'},phone):h('span',{class:'tel',dir:'ltr',text:phone});
}
function alertBox(kind,title,sub,btn,fn){
  return h('div',{class:'alert'+(kind==='info'?' info':''),'data-t':title},svg(kind==='info'?'info':'alert'),
    h('div',null,h('div',{style:'font-weight:600',dir:'auto',text:title}),sub?h('div',{class:'small',dir:'auto',text:sub}):null),
    btn?h('button',{type:'button',class:'btn sm',onclick:fn},btn):null);
}
function chips(list,cls){return h('div',{class:'wrap'},list.map(function(t){return h('span',{class:cls||'chip',dir:'auto',text:t})}))}

