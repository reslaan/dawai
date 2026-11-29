/* ---------- start ---------- */
S=migrate(loadLocal());
if(!S&&NB&&NB.takeLegacy){try{S=migrate(JSON.parse(NB.takeLegacy()||'null'))}catch(e){S=null}}
if(!S) S=migrate({meds:[],log:{},settings:{}});
applyPrefs();
selDay=today();
whoInit();

applyPending();
saveLocal();
render();
syncNative();
setTimeout(function(){maybeAutoBackup(false);syncAllMedPhotos()},3000);
var lastDay=today();
setInterval(function(){
  if(!sheet.hidden||tab==='settings') return;
  var t=today();if(t!==lastDay){if(selDay===lastDay) selDay=t;lastDay=t;syncNative()}
  render();
},60000);
document.addEventListener('visibilitychange',function(){if(!document.hidden) window.onNativeResume()});

/* optional private sync for the web version */
if(!NB){(async function(){
  try{
    if(!window.claude||!window.claude.use) return;
    var db=await window.claude.use('db'),user=await window.claude.use('user');
    if(!db||!user) return;
    var id=await user.id();
    var doc=db.collection('data/users/'+id).doc('meds');
    var snap=await doc.get();
    var data=snap&&(typeof snap.data==='function'?snap.data():snap);
    if(data&&data.state){
      var remote=migrate(JSON.parse(data.state));
      if(remote){S=remote;applyPrefs();saveLocal();if(sheet.hidden) render()}
    }
    remoteDoc=doc;saveRemote();
  }catch(e){}
})();}
