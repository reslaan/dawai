/* ---------- toast ---------- */
var toastTimer=null;
function hideToast(now){
  var t=document.getElementById('toast');clearTimeout(toastTimer);
  if(t.hidden) return;
  if(now){t.hidden=true;t.classList.remove('out');t.style.transform='';return}
  t.classList.add('out');
  toastTimer=setTimeout(function(){t.hidden=true;t.classList.remove('out');t.style.transform=''},260);
}
function toast(text,btn,fn){
  var t=document.getElementById('toast'),b=document.getElementById('toast-btn');
  document.getElementById('toast-text').textContent=text;
  b.textContent=btn||'';b.hidden=!btn;
  b.onclick=function(){hideToast(true);if(fn) fn()};
  clearTimeout(toastTimer);t.classList.remove('out');t.style.transform='';
  // restart the slide-in when one notice replaces another
  t.hidden=true;void t.offsetWidth;t.hidden=false;
  toastTimer=setTimeout(function(){hideToast()},btn?5000:3500);
  if(!t._swipe){
    t._swipe=true;var y0=null;
    t.addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
    t.addEventListener('touchmove',function(e){if(y0===null) return;var dy=Math.min(0,e.touches[0].clientY-y0);t.style.transform='translateY('+dy+'px)'},{passive:true});
    t.addEventListener('touchend',function(e){if(y0===null) return;var dy=(e.changedTouches[0]||{}).clientY-y0;y0=null;if(dy<-24) hideToast(); else t.style.transform=''});
  }
}

