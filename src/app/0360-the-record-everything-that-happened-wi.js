/* ---------- the record: everything that happened, with the reports themselves ---------- */
var recTab='events',recF='all',recFF='all',recQ='',recFind=false,recMore=40,recUpAll=false;
function normQ(x){return String(x||'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْ]/g,'')}
function unitTxt(u){return u==='million/mL'?L('مليون/مل','million/mL'):u}
/* the normal range printed in the report, kept with the value or read again from the report text */
var refCache={};
function valRef(l,x){
  if(x.lo!=null||x.hi!=null){var lo0=x.lo!=null?x.lo:null,hi0=x.hi!=null?x.hi:null;return refOk(x.v,lo0,hi0)?{lo:lo0,hi:hi0}:null}
  if(!l||!l.result) return null;
  var c=refCache[l.id];
  if(!c||c.src!==l.result){
    c={src:l.result,map:{}};
    parseValues(l.result).forEach(function(y){if(y.lo!=null||y.hi!=null) c.map[y.k]={lo:y.lo!=null?y.lo:null,hi:y.hi!=null?y.hi:null}});
    refCache[l.id]=c;
  }
  return c.map[x.k]||null;
}
/* H high, h slightly high, L low, l slightly low, N within range, null when the report gives no range or mark */
function valStat(l,x){
  var r=valRef(l,x),lo=r?r.lo:null,hi=r?r.hi:null,v=x.v,k=x.flag||null;
  if(!k&&hi!==null&&v>hi) k='H';
  if(!k&&lo!==null&&v<lo) k='L';
  if(k==='H'&&hi!==null&&hi>0&&v<=hi*1.1) k='h';
  if(k==='L'&&lo!==null&&lo>0&&v>=lo*0.9) k='l';
  if(!k&&r) k='N';
  return {k:k,lo:lo,hi:hi};
}
function statRank(k){return {H:4,L:4,h:3,l:3,N:1}[k]||0}
function statClass(k){return k==='H'||k==='L'?'bad':(k==='h'||k==='l'?'warn':(k==='N'?'ok':''))}
var STAT_TXT={H:['مرتفع','High'],h:['مرتفع قليلًا','Slightly high'],L:['منخفض','Low'],l:['منخفض قليلًا','Slightly low'],N:['طبيعي','Normal']};
function statPill(k){return k?h('span',{class:'spill '+statClass(k),text:L(STAT_TXT[k][0],STAT_TXT[k][1])}):null}
/* the same value the last time this test was done */
function prevOf(l,k){
  var g=groupOf(l.id);if(!g) return null;
  var ix=g.items.indexOf(l),older=ix>=0?g.items.slice(ix+1):g.items.filter(function(x){return x.date<l.date});
  for(var i=0;i<older.length;i++){var y=(older[i].values||[]).filter(function(z){return z.k===k})[0];if(y) return {v:y.v,date:older[i].date,lab:older[i]}}
  return null;
}
/* "was 7.9": green when it moved toward the normal range, amber when it moved away */
function wasEl(l,x,st,long){
  var p=prevOf(l,x.k);if(!p||p.v===x.v) return null;
  var better=null;
  if(st&&(st.lo!==null||st.hi!==null)){
    var dist=function(v){return st.hi!==null&&v>st.hi?v-st.hi:(st.lo!==null&&v<st.lo?st.lo-v:0)};
    var a=dist(p.v),b=dist(x.v);better=b<a?true:(b>a?false:null);
  }
  var when=long?L(' في ',' in ')+fmtDate(p.date,p.date.slice(0,4)===l.date.slice(0,4)?{month:'long'}:{month:'long',year:'numeric'}):'';
  return h('span',{class:'was'+(better===true?' better':(better===false?' worse':'')),text:(x.v>p.v?'↑ ':'↓ ')+L('كان ','was ')+fmtNum(p.v)+when});
}
function labImpression(l){
  var t=String(l.result||''),m=t.match(/(?:impression|conclusion|opinion|الانطباع|الخلاصة|الاستنتاج|الرأي)\s*[:：-]?\s*([\s\S]{4,400})/i);
  if(m){var tx=m[1].split('\n').filter(function(x){return x.trim()}).slice(0,3).join(' ').trim();return tx.length>220?tx.slice(0,217)+'…':tx}
  if(l.kind!=='lab'&&t.trim()&&t.trim().length<=160) return t.trim();
  return '';
}
function labShort(l){
  var vals=(l.values||[]).map(function(x){return {x:x,st:valStat(l,x)}}).sort(function(a,b){return statRank(b.st.k)-statRank(a.st.k)});
  if(vals.length) return vals.slice(0,2).map(function(o){return analyteName(o.x.k)+' '+fmtNum(o.x.v)+(o.st.k==='H'||o.st.k==='h'?' ↑':(o.st.k==='L'||o.st.k==='l'?' ↓':''))}).join(' · ');
  var imp=labImpression(l);if(imp) return imp.length>60?imp.slice(0,58)+'…':imp;
  var hs=getHosp(l.hospitalId);return hs?hs.name:'';
}
function recFileSub(l,short){
  var hs=getHosp(l.hospitalId);
  return [fmtDate(l.date,short?{day:'numeric',month:'short'}:{day:'numeric',month:'long',year:'numeric'}),hs?hs.name:''].filter(Boolean).join(' · ');
}

