/* ---------- hooks for the Android shell ---------- */
setTimeout(function(){window.onShared&&window.onShared()},400);
document.addEventListener('drop',function(e){var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA')) e.preventDefault()},true);
document.addEventListener('dragstart',function(e){var t=e.target;if(!(t&&t.getAttribute&&t.getAttribute('draggable')==='true')) e.preventDefault()},true);
window.onLockChanged=function(on){
  toast(on?L('أصبح التطبيق يطلب بصمتك أو رمز الجوال عند فتحه.','The app now asks for your fingerprint or PIN when you open it.')
    :(window._lockWant?L('لم يُفعَّل القفل، لأن التأكيد لم يتم.','The lock wasn’t turned on because it wasn’t confirmed.'):L('ألغيت قفل التطبيق.','App lock is off.')));
  window._lockWant=false;
  render();
};
window.onNativeResume=function(){applyPending();syncNative();maybeAutoBackup(false);if(!sheet.hidden&&panel.querySelector('[data-hc]')){openHealthCheck();return}if(sheet.hidden&&!(tab==='settings'&&confirmKey==='import')) render()};
if(location.hostname==='localhost') window.__adw={rr:function(w,c,b){return regionRead(w,c,b)},sk:function(c){return estimateSkew(c)},lm:function(c,m,R,C){return lightMap(c,m,R,C)},owj:function(w,c,p){return ocrWordsJoined(w,c,p)},ocr:function(){return getOcr()},load:function(u){return loadImage(u)},turn:function(c,r){return turnCanvas(c,r)},pass:function(w,c,p){return ocrPass(w,c,p)},enh:function(c){return enhance(c)},detect:function(u){return detectBox(u)},box:async function(u){var w=await getOcr();return readBoxOcr(w,u)},readLocal:function(u,t){return readLocal(u,t)},setF:function(v){F=v}};
window.onBack=function(){
  if(cropEl){cropEl.remove();cropEl=null;return true}
  if(!pkEl.hidden&&viewEl){closePicker();return true}
  if(viewEl){closeViewer();return true}
  if(S.settings.simple&&simpleSettings&&sheet.hidden&&pkEl.hidden){simpleSettings=false;render();return true}
  if(!pkEl.hidden){closePicker();return true}
  if(!sheet.hidden){sheetBack();return true}
  if(!drawer.hidden){closeMenu();return true}
  if(navStack.length&&navBack()) return true;
  if(tab!=='today'){go('today');return true}
  if(selDay!==today()){selDay=today();render();return true}
  return false;
};

