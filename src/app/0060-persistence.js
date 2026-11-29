/* ---------- persistence ---------- */
function loadLocal(){try{var s=localStorage.getItem(LS);return s?JSON.parse(s):null}catch(e){return null}}
var saveWarned=0;
function saveLocal(){Engine.invalidateLog();try{localStorage.setItem(LS,JSON.stringify(S));return true}catch(e){logErr('saveLocal: '+(e&&e.name||e),'storage');if(Date.now()-saveWarned>60000){saveWarned=Date.now();setTimeout(function(){toast(L('تعذّر حفظ آخر تعديل على الجهاز. أرسل سجل الأخطاء من القائمة ☰.','Couldn’t save the last change on this device. Send the error log from Settings.'))},50)}}}
function saveRemote(){
  if(!remoteDoc) return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(function(){try{Promise.resolve(remoteDoc.set({state:JSON.stringify(S),updated:Date.now()})).catch(function(){})}catch(e){}},800);
}
function commit(noRender){saveLocal();saveRemote();syncNative();if(!noRender) render()}

