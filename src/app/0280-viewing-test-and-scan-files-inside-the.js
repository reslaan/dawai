/* ---------- viewing test and scan files inside the app ---------- */
function fileBlob(a){return a._blob?Promise.resolve(a._blob):getFile(a.id)}
/* A scrollable, pinch-zoomable pane that shows one photo or PDF. */
function zoomPane(){
  var scroll=h('div',{class:'vw-scroll',dir:'ltr'}),inner=h('div',{class:'vw-inner'});scroll.appendChild(inner);
  var z=1,pdf=null,level=1,pts={},pinch=null,lastTap=0,url=null,timer=null,token=0;
  function setZoom(nz,cx,cy){
    nz=Math.max(1,Math.min(5,nz));if(Math.abs(nz-z)<0.001) return;
    var r=scroll.getBoundingClientRect();if(cx==null){cx=r.width/2;cy=r.height/2}
    var px=(scroll.scrollLeft+cx)/z,py=(scroll.scrollTop+cy)/z;
    z=nz;inner.style.width=(z*100)+'%';
    scroll.scrollLeft=px*z-cx;scroll.scrollTop=py*z-cy;
    if(pdf){clearTimeout(timer);timer=setTimeout(function(){var lv=Math.min(3,Math.ceil(z));if(lv!==level){level=lv;drawPdf()}},350)}
  }
  async function drawPdf(){
    var my=++token,doc=pdf,n=Math.min(doc.numPages,30),dpr=window.devicePixelRatio||1,w=scroll.clientWidth||360;
    var canv=inner.querySelectorAll('canvas');
    for(var i=1;i<=n;i++){
      if(my!==token) return;
      var pg=await doc.getPage(i),v1=pg.getViewport({scale:1}),k=Math.min(3000/v1.width,(w*dpr*level)/v1.width),v=pg.getViewport({scale:k});
      var c=canv[i-1]||h('canvas',{class:'vw-page'});
      if(!canv[i-1]){inner.appendChild(c);if(n>1) inner.appendChild(h('div',{class:'vw-pn',text:L('صفحة ','Page ')+i+L(' من ',' of ')+n}))}
      var off=document.createElement('canvas');off.width=Math.round(v.width);off.height=Math.round(v.height);
      var x=off.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,off.width,off.height);
      await pg.render({canvasContext:x,viewport:v}).promise;
      if(my!==token) return;
      c.width=off.width;c.height=off.height;c.getContext('2d').drawImage(off,0,0);
    }
  }
  function load(a){
    token++;pdf=null;level=1;z=1;inner.style.width='100%';inner.textContent='';scroll.scrollTop=0;scroll.scrollLeft=0;
    if(url){URL.revokeObjectURL(url);url=null}
    inner.appendChild(h('div',{class:'vw-wait'},h('span',{class:'spin','aria-hidden':'true'})));
    return fileBlob(a).then(function(b){
      inner.textContent='';
      if(!b){inner.appendChild(h('div',{class:'vw-wait',text:L('الملف غير موجود على هذا الجهاز.','This file isn’t on this device.')}));return}
      if(isPdf(a)||isPdf(b)) return pdfOpen(b).then(function(d){pdf=d;return drawPdf()});
      url=URL.createObjectURL(b);inner.appendChild(h('img',{class:'vw-img',src:url,alt:a.name||'',draggable:'false'}));
    }).catch(function(){inner.textContent='';inner.appendChild(h('div',{class:'vw-wait',text:L('تعذّر فتح الملف.','Couldn’t open the file.')}))});
  }
  scroll.addEventListener('pointerdown',function(e){
    pts[e.pointerId]={x:e.clientX,y:e.clientY,t:Date.now(),x0:e.clientX,y0:e.clientY};
    var ids=Object.keys(pts);
    if(ids.length===2){var a=pts[ids[0]],b=pts[ids[1]],r=scroll.getBoundingClientRect();pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:z,cx:(a.x+b.x)/2-r.left,cy:(a.y+b.y)/2-r.top}}
  });
  scroll.addEventListener('pointermove',function(e){
    if(!pts[e.pointerId]) return;pts[e.pointerId].x=e.clientX;pts[e.pointerId].y=e.clientY;
    var ids=Object.keys(pts);
    if(pinch&&ids.length===2){e.preventDefault();var a=pts[ids[0]],b=pts[ids[1]];setZoom(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,pinch.cx,pinch.cy)}
    else if(ids.length===1&&z>1&&e.pointerType!=='touch'){var p=pts[e.pointerId];scroll.scrollLeft-=e.movementX;scroll.scrollTop-=e.movementY}
  });
  function up(e){
    var p=pts[e.pointerId];delete pts[e.pointerId];
    if(Object.keys(pts).length<2) pinch=null;
    if(!p||e.type==='pointercancel') return;
    if(Date.now()-p.t<300&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<10){
      var now=Date.now(),r=scroll.getBoundingClientRect();
      if(now-lastTap<320){setZoom(z>1.2?1:2.5,e.clientX-r.left,e.clientY-r.top);lastTap=0} else lastTap=now;
    }
  }
  scroll.addEventListener('pointerup',up);scroll.addEventListener('pointercancel',up);
  scroll.addEventListener('wheel',function(e){if(!e.ctrlKey) return;e.preventDefault();var r=scroll.getBoundingClientRect();setZoom(z*(e.deltaY<0?1.15:0.87),e.clientX-r.left,e.clientY-r.top)},{passive:false});
  return {el:scroll,load:load,zoom:function(f){setZoom(z*f)},reset:function(){setZoom(1)},free:function(){token++;if(url) URL.revokeObjectURL(url)}};
}
var viewEl=null,viewPanes=[];
function closeViewer(){if(!viewEl) return;viewPanes.forEach(function(p){p.free()});viewPanes=[];viewEl.remove();viewEl=null;document.body.style.overflow=''}
function viewerShell(title,sub){
  closeViewer();
  viewEl=h('div',{class:'viewer',role:'dialog','aria-modal':'true','aria-label':title});
  viewEl.appendChild(h('div',{class:'vw-top'},
    h('button',{type:'button',class:'btn sm vw-b','aria-label':L('إغلاق','Close'),onclick:closeViewer},'✕'),
    h('div',{class:'vw-t'},h('div',{class:'vw-tt',dir:'auto',text:title}),sub?h('div',{class:'vw-ts',dir:'auto',text:sub}):null),
    h('span',{class:'vw-slot'})));
  document.body.appendChild(viewEl);document.body.style.overflow='hidden';
  return viewEl;
}
function shareFile(a){
  fileBlob(a).then(function(b){
    if(!b) return;
    if(NB&&NB.openFile){sendToNative(a,b);return}
    var u=URL.createObjectURL(b),k=h('a',{href:u,download:a.name||'file'});document.body.appendChild(k);k.click();k.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
  });
}
/* files: attachments of one test; i: which one to show first */
function openViewer(files,i,title,sub,ctx){
  if(!files||!files.length) return;
  i=Math.max(0,Math.min(files.length-1,i||0));
  var el=viewerShell(title||files[i].name||L('ملف','File'),sub),pane=zoomPane();viewPanes=[pane];
  var slot=el.querySelector('.vw-slot');
  slot.appendChild(h('button',{type:'button',class:'btn sm vw-b',onclick:function(){shareFile(files[i])}},NB&&NB.openFile?L('فتح بتطبيق آخر','Open in…'):L('تنزيل','Download')));
  el.appendChild(pane.el);
  var count=h('span',{class:'vw-c'}),strip=h('div',{class:'vw-strip'});
  function show(n){
    i=(n+files.length)%files.length;pane.load(files[i]);
    count.textContent=files.length>1?(i+1)+' / '+files.length:'';
    Array.prototype.forEach.call(strip.children,function(c,k){c.setAttribute('aria-current',k===i?'true':'false')});
  }
  if(files.length>1) files.forEach(function(a,k){
    var b=h('button',{type:'button',class:'vw-th','aria-label':(k+1)+' / '+files.length,onclick:function(){show(k)}});
    if(isPdf(a)){var pi=h('img',{alt:''});b.appendChild(pi);pdfThumb(a,1,44).then(function(u){if(u) pi.src=u; else {pi.remove();b.appendChild(svg('report'))}}).catch(function(){pi.remove();b.appendChild(svg('report'))})}
    else {var im=h('img',{alt:''});fileUrl(a.id).then(function(u){if(u) im.src=u});if(a._blob) im.src=URL.createObjectURL(a._blob);b.appendChild(im)}
    strip.appendChild(b);
  });
  el.appendChild(h('div',{class:'vw-bot'},
    files.length>1?h('button',{type:'button',class:'btn sm vw-b','aria-label':L('السابق','Previous'),onclick:function(){show(i-1)}},'‹'):null,
    strip,count,
    files.length>1?h('button',{type:'button',class:'btn sm vw-b','aria-label':L('التالي','Next'),onclick:function(){show(i+1)}},'›'):null,
    h('span',{style:'flex:1'}),
    h('button',{type:'button',class:'btn sm vw-b','aria-label':L('تصغير','Zoom out'),onclick:function(){pane.zoom(0.7)}},'−'),
    h('button',{type:'button',class:'btn sm vw-b','aria-label':L('تكبير','Zoom in'),onclick:function(){pane.zoom(1.4)}},'+')));
  if(ctx&&ctx.lab){var vp=viewerValues(ctx.lab,ctx.inSheet);if(vp) el.appendChild(vp)}
  show(i);
}
/* under a report: what was read from it, and a way to the result */
function viewerValues(l,inSheet){
  var vals=(l.values||[]).slice(),imp=labImpression(l);
  if(!vals.length&&!imp&&inSheet) return null;
  var st=vals.map(function(x){return valStat(l,x)}),out=st.filter(function(x){return x.k&&x.k!=='N'}).length,known=st.some(function(x){return x.k});
  var order=vals.map(function(x,k){return k}).sort(function(a,b){return statRank(st[b].k)-statRank(st[a].k)});
  return h('div',{class:'vw-vals'},
    vals.length?h('div',{class:'vw-vh'},h('b',{text:L('القيم من هذا التقرير','Values from this report')}),known?h('span',{text:out?L(out+' من '+vals.length+' خارج الطبيعي',out+' of '+vals.length+' out of range'):L('كلها طبيعية','All in range')}):null):null,
    vals.length?h('div',{class:'vw-vchips'},order.map(function(k){var x=vals[k];
      return h('span',{class:'vw-vchip '+statClass(st[k].k)},analyteName(x.k),h('b',{dir:'ltr',text:fmtNum(x.v)+(x.unit==='%'?'%':'')}))})):null,
    !vals.length&&imp?h('div',{class:'vw-imp',dir:'auto',text:imp}):null,
    inSheet?null:h('button',{type:'button',class:'vw-open',onclick:function(){closeViewer();openLabHistory(l.id)}},L('فتح النتيجة','Open the result')));
}
/* two results one above the other, each with its own zoom */
function openCompare(group,aId,bId){
  var withFiles=group.items.filter(function(l){return l.files&&l.files.length});
  if(withFiles.length<2) return;
  var sel=[getLab(aId)||withFiles[0],getLab(bId)||withFiles[1]];
  var el=viewerShell(L('مقارنة: ','Compare: ')+group.title,L('قرّب كل صورة بإصبعين، واضغط على التاريخ لتغييره.','Pinch each one to zoom; tap the date to change it.'));
  var box=h('div',{class:'vw-cmp'});el.appendChild(box);
  [0,1].forEach(function(k){
    var pane=zoomPane();viewPanes.push(pane);
    var head=h('button',{type:'button',class:'vw-ch'});
    function set(l){
      sel[k]=l;head.textContent='';
      head.appendChild(h('b',{text:fmtDate(l.date,{day:'numeric',month:'short',year:'numeric'})}));
      var vs=(l.values||[]).slice(0,3).map(function(x){return analyteName(x.k)+' '+fmtNum(x.v)+(x.flag?(x.flag==='H'?'↑':'↓'):'')}).join(' · ');
      if(vs) head.appendChild(h('span',{dir:'auto',text:vs}));
      head.appendChild(svg('down','dn'));
      pane.load(l.files[0]);
    }
    head.addEventListener('click',function(){
      openPicker({title:L('اختر النتيجة','Choose the result'),options:withFiles.map(function(l){return {v:l.id,label:fmtDate(l.date,{day:'numeric',month:'long',year:'numeric'}),sub:getHosp(l.hospitalId)?getHosp(l.hospitalId).name:''}}),cur:sel[k].id,onPick:function(v){set(getLab(v))}});
    });
    box.appendChild(h('div',{class:'vw-half'},head,pane.el));
    set(sel[k]);
  });
}
function getLab(id){return id?byId(S.labs,id):null}

