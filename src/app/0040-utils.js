/* ---------- utils ---------- */
/* dates live in the engine (src/engine/dates.ts) */
function pad(n){return Engine.pad(n)}
function dk(d){return Engine.dk(d)}
function today(){return Engine.dk()}
function parseDk(k){return Engine.parseDk(k)}
function addDays(k,n){return Engine.addDays(k,n)}
function diffDays(a,b){return Engine.diffDays(a,b)}
function atMs(k,t){return Engine.atMs(k,t)}
function mins(t){return Engine.mins(t)}
function fmtTime(t){var p=t.split(':');return fmtClock(new Date(2000,0,1,+p[0],+p[1]))}
function fmtClock(d){return d.toLocaleTimeString(LOC,{hour:'numeric',minute:'2-digit',hour12:true}).replace(/[ \u202f]/g,'\u00a0')}
function ltr(s){return '\u2066'+s+'\u2069'}
function iso(s){return s?(LANG==='en'?'\u200e':'\u200f')+'\u2068'+s+'\u2069':s}
/* Date fields: the phone decides the order of a native date field (often month/day/year).
   Keep the native picker, hide its text and show the value as day/month/year on top. */
var VALDESC=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
function hm(v){return /^\d{1,2}:\d{2}/.test(v||'')?fmtTime(v.slice(0,5)):''}
function dmy(v){var p=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return p?p[3]+'/'+p[2]+'/'+p[1]:''}
function dateField(inp){
  if(inp._dmy) return;inp._dmy=true;
  var wrap=document.createElement('span');wrap.className='dwrap';
  var lab=document.createElement('span');lab.className='dfmt';lab.setAttribute('aria-hidden','true');lab.dir='rtl';
  var txt=document.createElement('span');txt.dir=inp.type==='time'?'auto':'ltr';lab.appendChild(txt);lab.appendChild(svg(inp.type==='time'?'clock':'today'));
  if(inp.parentNode){inp.parentNode.insertBefore(wrap,inp);wrap.appendChild(inp);wrap.appendChild(lab)}
  var isT=inp.type==='time';
  function upd(){var v=VALDESC.get.call(inp),t=isT?hm(v):dmy(v);txt.textContent=t||(isT?'--:--':L('يوم/شهر/سنة','dd/mm/yyyy'));lab.classList.toggle('empty',!t)}
  // a tap anywhere on the field opens the calendar (on computers only the hidden icon would)
  inp.addEventListener('click',function(){try{if(inp.showPicker) inp.showPicker()}catch(e){}});
  Object.defineProperty(inp,'value',{configurable:true,get:function(){return VALDESC.get.call(this)},set:function(v){VALDESC.set.call(this,v);upd()}});
  inp.addEventListener('input',upd);inp.addEventListener('change',upd);
  upd();
}
function dateFields(root){if(root&&root.querySelectorAll) root.querySelectorAll('input[type=date],input[type=time]').forEach(dateField)}
new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType!==1) return;if(n.matches&&n.matches('input[type=date],input[type=time]')) dateField(n); else dateFields(n)})})}).observe(document.documentElement,{childList:true,subtree:true});
function fmtDate(k,opt){return parseDk(k).toLocaleDateString(LANG==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',opt||{day:'numeric',month:'long'})}
function fmtNum(n){return String(Math.round(n*100)/100)}
function uid(){return 'm'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)}
function clone(o){return JSON.parse(JSON.stringify(o))}

function svg(name,cls){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ic'+(cls?' '+cls:''));s.setAttribute('aria-hidden','true');
  s.innerHTML=IC[name]||'';return s;
}
function h(tag,attrs){
  var n=document.createElement(tag);
  if(attrs) for(var k in attrs){
    var v=attrs[k];
    if(v===null||v===undefined||v===false) continue;
    if(k==='class') n.className=v;
    else if(k==='text') n.textContent=v;
    else if(k==='style') n.setAttribute('style',v);
    else if(k.slice(0,2)==='on') n.addEventListener(k.slice(2),v);
    else if(k==='value') n.value=v;
    else if(k==='checked') n.checked=!!v;
    else n.setAttribute(k,v===true?'':v);
  }
  for(var i=2;i<arguments.length;i++) add(n,arguments[i]);
  return n;
}
function add(n,c){
  if(c===null||c===undefined||c===false) return;
  if(Array.isArray(c)) c.forEach(function(x){add(n,x)});
  else n.appendChild(typeof c==='string'||typeof c==='number'?document.createTextNode(String(c)):c);
}
function medIcon(m){
  return h('span',{class:'medic',style:'background:'+m.color+'1f'},formArt(m.form,m.color));
}

