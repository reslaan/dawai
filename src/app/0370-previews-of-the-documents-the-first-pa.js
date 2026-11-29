/* ---------- previews of the documents: the first page of a PDF, or the photo ---------- */
var pdfDocs={},pdfThumbs={},thumbQ=Promise.resolve();
function pdfDocOf(a){
  if(!pdfDocs[a.id]){
    pdfDocs[a.id]=fileBlob(a).then(function(b){if(!b) throw new Error('missing');return pdfOpen(b)});
    pdfDocs[a.id].catch(function(){delete pdfDocs[a.id]});
  }
  return pdfDocs[a.id];
}
function pdfPages(a){return pdfDocOf(a).then(function(d){return d.numPages})}
function pdfThumb(a,page,w){
  var key=a.id+'#'+page+'#'+w;if(pdfThumbs[key]) return pdfThumbs[key];
  // one page at a time, so a long record doesn't load every PDF at once
  var p=thumbQ.then(function(){return pdfDocOf(a)}).then(function(doc){
    if(page>doc.numPages) return null;
    return doc.getPage(page).then(function(pg){
      var v1=pg.getViewport({scale:1}),k=(w*Math.min(2,window.devicePixelRatio||1))/v1.width,v=pg.getViewport({scale:k});
      var c=document.createElement('canvas');c.width=Math.max(1,Math.round(v.width));c.height=Math.max(1,Math.round(v.height));
      var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
      return pg.render({canvasContext:x,viewport:v}).promise.then(function(){return c.toDataURL('image/jpeg',0.82)});
    });
  });
  thumbQ=p.catch(function(){});
  pdfThumbs[key]=p;p.catch(function(){delete pdfThumbs[key]});
  return p;
}
function docThumb(a,cls,w,o){
  o=o||{};var page=o.page||1;
  var box=h('span',{class:'dthumb'+(cls?' '+cls:'')}),im=h('img',{alt:'',draggable:'false'});box.appendChild(im);
  function none(){box.classList.add('none');if(!box.querySelector('svg')) box.appendChild(svg(isPdf(a)?'report':'image'))}
  if(isPdf(a)){
    pdfThumb(a,page,w).then(function(u){if(u) im.src=u; else none()}).catch(none);
    if(page===1&&o.badge!==false) box.appendChild(h('span',{class:'dt-b',text:'PDF'}));
    if(o.pages) pdfPages(a).then(function(n){if(n>1) box.appendChild(h('span',{class:'dt-n',text:countWord(n,L('صفحة','1 page'),L('صفحتين','2 pages'),L('صفحات','pages'),L('صفحة','pages'))}))}).catch(function(){});
  } else if(a._blob) im.src=URL.createObjectURL(a._blob);
  else fileUrl(a.id).then(function(u){if(u) im.src=u; else none()}).catch(none);
  return box;
}
/* attach more photos or PDFs to a result that's already saved */
function addLabFiles(l,fs,done){
  if(!fs||!fs.length) return;
  toast(L('جارٍ حفظ الملف…','Saving the file…'));
  Promise.all(fs.map(function(f){
    var img=/^image\//.test(f.type);
    return (img?imgFromFile(f,2400).catch(function(){return f}):Promise.resolve(f)).then(function(b){
      var id=uid();
      return putFile(id,b).then(function(){return {id:id,name:f.name||'',type:img?(b.type||'image/jpeg'):(f.type||'application/pdf'),size:b.size}});
    });
  })).then(function(list){
    var x=getLab(l.id);if(!x) return;
    x.files=(x.files||[]).concat(list);
    x.files=x.files.map(function(a,i){var c=Object.assign({},a),n=plainFileName(a,x.title,x.date);c.name=x.files.length>1&&n!==a.name?n.replace(/(\.[a-z0-9]+)$/i,' ('+(i+1)+')$1'):n;return c});
    commit();toast(list.length>1?L('أضفت الملفات','Files added'):L('أضفت الملف','File added'));
    if(done) done();
  },function(){toast(L('تعذّر حفظ الملف على هذا الجهاز.','Couldn’t store the file on this device.'))});
}
function pickReport(l,done){pickFiles(false,function(fs){addLabFiles(l,fs,done)})}

