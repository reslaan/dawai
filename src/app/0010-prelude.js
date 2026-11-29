/* error log: kept on this device only, so a problem can be reported precisely */
var ERRK='dawai-errlog',curPageFn=null;
function errList(){try{return JSON.parse(localStorage.getItem(ERRK)||'[]')}catch(e){return []}}
function logErr(msg,where,stack){
  try{
    var a=errList(),m=String(msg||'').slice(0,300),w=String(where||'').slice(0,120),last=a[a.length-1],now=Date.now();
    if(last&&last.m===m&&last.w===w&&now-last.t<60000){last.n=(last.n||1)+1;last.t=now}
    else a.push({t:now,m:m,w:w,s:String(stack||'').split('\n').slice(0,4).join('\n').slice(0,600),v:typeof APP_VER==='string'?APP_VER:'',p:curPageFn?curPageFn():''});
    while(a.length>60) a.shift();
    localStorage.setItem(ERRK,JSON.stringify(a));
  }catch(e){}
}
window.addEventListener('error',function(e){if(!e||!e.message) return;logErr(e.message,(e.filename||'').split('/').pop()+':'+(e.lineno||0)+':'+(e.colno||0),e.error&&e.error.stack)});
window.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;logErr(r&&r.message?r.message:String(r),'promise',r&&r.stack)});

