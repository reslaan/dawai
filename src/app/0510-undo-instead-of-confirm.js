/* ---------- undo instead of confirm ---------- */
function undoable(msg,mutate,fileIds){
  var snap=JSON.stringify(S);
  mutate();commit();
  var timer=setTimeout(function(){(fileIds||[]).forEach(function(id){delFile(id).catch(function(){})})},7000);
  toast(msg,L('تراجع','Undo'),function(){clearTimeout(timer);S=migrate(JSON.parse(snap));applyPrefs();commit()});
}

