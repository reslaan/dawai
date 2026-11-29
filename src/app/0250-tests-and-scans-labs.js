/* ---------- tests and scans (labs) ---------- */
var IDB=null;
function idb(){
  if(IDB) return IDB;
  IDB=new Promise(function(ok,no){
    try{
      var r=indexedDB.open('med-files',1);
      r.onupgradeneeded=function(){r.result.createObjectStore('files')};
      r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)};
    }catch(e){no(e)}
  });
  IDB.catch(function(){IDB=null});
  return IDB;
}
function fileOp(mode,fn){return idb().then(function(db){return new Promise(function(ok,no){var tx=db.transaction('files',mode),st=tx.objectStore('files'),res=fn(st);tx.oncomplete=function(){ok(res&&res.result!==undefined?res.result:res)};tx.onerror=function(){no(tx.error)}})})}
function putFile(id,blob){return fileOp('readwrite',function(st){return st.put(blob,id)})}
function getFile(id){return fileOp('readonly',function(st){return st.get(id)})}
function delFile(id){return fileOp('readwrite',function(st){return st.delete(id)})}
function clearFiles(){return fileOp('readwrite',function(st){return st.clear()})}
var thumbCache={};
function fileUrl(id){
  if(thumbCache[id]) return Promise.resolve(thumbCache[id]);
  return getFile(id).then(function(b){if(!b) return null;thumbCache[id]=URL.createObjectURL(b);return thumbCache[id]});
}
function imgFromFile(file,max){
  return new Promise(function(ok,no){
    var u=URL.createObjectURL(file),i=new Image();
    i.onload=function(){
      var k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
      c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);
      c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);
      c.toBlob(function(b){b?ok(b):no(new Error('blob'))},'image/jpeg',0.86);
    };
    i.onerror=function(){URL.revokeObjectURL(u);no(new Error('img'))};i.src=u;
  });
}
function pickFiles(capture,cb){
  var inp=h('input',{type:'file',accept:capture?'image/*':'image/*,application/pdf',style:'display:none'});
  if(capture) inp.setAttribute('capture','environment'); else inp.multiple=true;
  inp.addEventListener('change',function(){var fs=Array.prototype.slice.call(inp.files||[]);inp.remove();if(fs.length) cb(fs)});
  document.body.appendChild(inp);inp.click();
}
function openAttachment(a,list){openViewer(list||[a],list?list.indexOf(a):0)}
function openAttachmentOld(a){
  getFile(a.id).then(function(b){
    if(!b){toast(L('الملف غير موجود على هذا الجهاز.','This file isn’t on this device.'));return}
    if(/^image\//.test(a.type)){
      var u=URL.createObjectURL(b);
      openSheet(h('img',{src:u,alt:a.name,style:'width:100%;border-radius:12px;background:#fff'}),
        NB&&NB.openFile?h('button',{type:'button',class:'btn',onclick:function(){sendToNative(a,b)}},L('فتح في تطبيق آخر','Open in another app')):null);
    } else if(NB&&NB.openFile) sendToNative(a,b);
    else toast(L('افتح ملفات PDF من تطبيق أندرويد.','Open PDF files from the Android app.'));
  }).catch(function(){toast(L('تعذّر فتح الملف.','Couldn’t open the file.'))});
}
function sendToNative(a,b){
  var r=new FileReader();
  r.onload=function(){try{NB.openFile(a.name,a.type,String(r.result).split(',')[1])}catch(e){toast(L('تعذّر فتح الملف.','Couldn’t open the file.'))}};
  r.readAsDataURL(b);
}
function attachThumb(a,onRemove,list){
  var box=h('button',{type:'button',class:'chip',style:'display:inline-flex;align-items:center;gap:6px;padding:4px 10px;min-height:40px;border:0',onclick:function(){openViewer(list||[a],list?list.indexOf(a):0)}});
  if(/^image\//.test(a.type)){
    var im=h('img',{alt:'',style:'width:32px;height:32px;object-fit:cover;border-radius:6px;background:var(--line)'});
    if(a._blob) im.src=URL.createObjectURL(a._blob); else fileUrl(a.id).then(function(u){if(u) im.src=u}).catch(function(){});
    box.appendChild(im);
  } else box.appendChild(svg('report'));
  box.appendChild(h('span',{dir:'auto',style:'max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',text:a.name}));
  if(!onRemove) return box;
  return h('span',{class:'wrap',style:'align-items:center;gap:2px'},box,h('button',{type:'button',class:'btn sm ghost','aria-label':L('إزالة ','Remove ')+a.name,onclick:onRemove},'×'));
}
