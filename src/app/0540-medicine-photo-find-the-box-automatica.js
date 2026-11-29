/* ---------- medicine photo: find the box automatically, and let the person crop by hand ---------- */
/* Finds the object that stands out from the background (the box) by comparing each pixel with the
   colours along the photo's edges, then keeps the largest connected region. Returns null when unsure. */
async function detectBox(src){
  var img=await loadImage(src),W=img.naturalWidth,H=img.naturalHeight;
  var k=160/Math.max(W,H),w=Math.max(8,Math.round(W*k)),hh=Math.max(8,Math.round(H*k));
  var c=document.createElement('canvas');c.width=w;c.height=hh;var x=c.getContext('2d');x.drawImage(img,0,0,w,hh);
  var d=x.getImageData(0,0,w,hh).data,bins={},B=[];
  function px(i){return [d[i*4],d[i*4+1],d[i*4+2]]}
  for(var yy=0;yy<hh;yy++) for(var xx=0;xx<w;xx++){
    if(xx>2&&yy>2&&xx<w-3&&yy<hh-3) continue;
    var p=px(yy*w+xx),key=(p[0]>>4)+'_'+(p[1]>>4)+'_'+(p[2]>>4);
    if(!bins[key]){bins[key]=[0,0,0,0];B.push(bins[key])}
    var b=bins[key];b[0]+=p[0];b[1]+=p[1];b[2]+=p[2];b[3]++;
  }
  var edge=2*(w+hh)*3,bg=B.filter(function(b){return b[3]>=Math.max(2,edge*0.004)}).map(function(b){return [b[0]/b[3],b[1]/b[3],b[2]/b[3]]});
  if(!bg.length) return null;
  var fg=new Uint8Array(w*hh),T=42*42;
  for(var i=0;i<w*hh;i++){
    var q=px(i),best=1e9;
    for(var j=0;j<bg.length;j++){var dr=q[0]-bg[j][0],dg=q[1]-bg[j][1],db=q[2]-bg[j][2],s=dr*dr+dg*dg+db*db;if(s<best){best=s;if(s<T) break}}
    fg[i]=best>=T?1:0;
  }
  function morph(a,grow){var o=new Uint8Array(w*hh);for(var y=0;y<hh;y++) for(var x2=0;x2<w;x2++){var v=grow?0:1;
    for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){var yy2=y+dy,xx2=x2+dx;var u=(yy2<0||xx2<0||yy2>=hh||xx2>=w)?0:a[yy2*w+xx2];if(grow&&u) v=1;if(!grow&&!u) v=0}
    o[y*w+x2]=v}return o}
  fg=morph(morph(fg,true),false);fg=morph(morph(fg,false),true);
  var lab=new Int32Array(w*hh),bestN=0,bb=null,st=[];
  for(var s0=0;s0<w*hh;s0++){
    if(!fg[s0]||lab[s0]) continue;
    var n=0,x0=w,y0=hh,x1=0,y1=0;st.push(s0);lab[s0]=1;
    while(st.length){var cur=st.pop(),cx=cur%w,cy=(cur/w)|0;n++;if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cy<y0)y0=cy;if(cy>y1)y1=cy;
      [cur-1,cur+1,cur-w,cur+w].forEach(function(nb,ix){if(nb<0||nb>=w*hh) return;if(ix<2&&((nb/w)|0)!==cy) return;if(fg[nb]&&!lab[nb]){lab[nb]=1;st.push(nb)}})}
    if(n>bestN){bestN=n;bb=[x0,y0,x1,y1]}
  }
  if(!bb) return null;
  var bw=bb[2]-bb[0]+1,bh=bb[3]-bb[1]+1;
  if(bestN<w*hh*0.04||bw*bh>w*hh*0.95||bestN<bw*bh*0.35) return null;
  var m=0.03;
  var X0=Math.max(0,(bb[0]-w*m)/w),Y0=Math.max(0,(bb[1]-hh*m)/hh),X1=Math.min(1,(bb[2]+1+w*m)/w),Y1=Math.min(1,(bb[3]+1+hh*m)/hh);
  return {x:X0,y:Y0,w:X1-X0,h:Y1-Y0};
}
/* Draws the source turned by rot (0,90,180,270) and returns that canvas. */
async function rotated(src,rot){
  var img=await loadImage(src),W=img.naturalWidth,H=img.naturalHeight,side=rot%180!==0;
  var c=document.createElement('canvas');c.width=side?H:W;c.height=side?W:H;
  var x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(img,-W/2,-H/2);
  return c;
}
async function cropBlob(src,cr){
  var r=await rotated(src,cr.rot||0),R=cr.rect||{x:0,y:0,w:1,h:1};
  var sx=Math.round(R.x*r.width),sy=Math.round(R.y*r.height),sw=Math.max(1,Math.round(R.w*r.width)),sh=Math.max(1,Math.round(R.h*r.height));
  var k=Math.min(1,1200/Math.max(sw,sh)),o=document.createElement('canvas');o.width=Math.round(sw*k);o.height=Math.round(sh*k);
  o.getContext('2d').drawImage(r,sx,sy,sw,sh,0,0,o.width,o.height);
  return new Promise(function(ok){o.toBlob(ok,'image/jpeg',0.88)});
}
/* The medicine photo from a fresh shot: cropped to the box when it can be found. */
function rotRect(R,rot){
  rot=((rot%360)+360)%360;
  if(rot===90) return {x:1-(R.y+R.h),y:R.x,w:R.h,h:R.w};
  if(rot===180) return {x:1-R.x-R.w,y:1-R.y-R.h,w:R.w,h:R.h};
  if(rot===270) return {x:R.y,y:1-(R.x+R.w),w:R.h,h:R.w};
  return R;
}
async function medPhotoFrom(src,rot){
  var rect=null;try{rect=await detectBox(src)}catch(e){}
  rot=rot||0;
  var cr={rot:rot,rect:rotRect(rect||{x:0,y:0,w:1,h:1},rot),auto:!!rect};
  return {blob:await cropBlob(src,cr),crop:cr};
}
var cropEl=null;
function openCrop(src,init,done,opt){
  opt=opt||{};
  var rot=(init&&init.rot)||0,R=Object.assign({x:0,y:0,w:1,h:1},init&&init.rect),work=null,busy=false;
  if(cropEl) cropEl.remove();
  try{window.getSelection().removeAllRanges();if(document.activeElement) document.activeElement.blur()}catch(e){}
  document.body.classList.add('noselect');
  cropEl=h('div',{class:'cropper',role:'dialog','aria-modal':'true','aria-label':opt.title||L('قصّ الصورة','Crop the photo')});
  var stage=h('div',{class:'crop-stage'}),pic=h('img',{alt:''}),box=h('div',{class:'crop-box'}),msg=h('div',{class:'crop-msg',role:'status'});
  ['nw','ne','sw','se'].forEach(function(c){box.appendChild(h('span',{class:'crop-h '+c,'data-h':c}))});
  stage.appendChild(pic);stage.appendChild(box);
  function close(){window.removeEventListener('resize',layout);cropEl.remove();cropEl=null;document.body.classList.remove('noselect')}
  var autoBtn=h('button',{type:'button',class:'btn sm crop-b',onclick:function(){
    if(busy) return;busy=true;msg.textContent=L('جارٍ البحث عن العلبة…','Looking for the box…');
    rotated(src,rot).then(function(c){return detectBox(c.toDataURL('image/jpeg',0.85))}).then(function(r){
      busy=false;if(r){R=r;msg.textContent='';place()} else msg.textContent=L('لم أتمكن من تحديد العلبة، حرّك الإطار بنفسك.','I couldn’t find the box; move the frame yourself.');
    },function(){busy=false});
  }},svg('scanbox'),L('تلقائي','Auto'));
  cropEl.appendChild(h('div',{class:'crop-top'},h('button',{type:'button',class:'btn sm crop-b',onclick:close},L('إلغاء','Cancel')),
    h('span',{style:'font-weight:600',text:opt.title||L('قصّ الصورة','Crop the photo')}),
    h('button',{type:'button',class:'btn sm primary',onclick:function(){close();done({rot:rot,rect:R})}},opt.done||L('تم','Done'))));
  cropEl.appendChild(stage);cropEl.appendChild(msg);
  if(opt.hint) msg.textContent=opt.hint;
  cropEl.appendChild(h('div',{class:'crop-tools'},
    h('button',{type:'button',class:'btn sm crop-b',onclick:function(){rot=(rot+90)%360;R=rotRect(R,90);load()}},svg('rotate'),L('تدوير','Rotate')),
    opt.noAuto?null:autoBtn,
    opt.noAuto?null:h('button',{type:'button',class:'btn sm crop-b',onclick:function(){R={x:0,y:0,w:1,h:1};place()}},L('الصورة كاملة','Whole photo'))));
  document.body.appendChild(cropEl);
  var dw=0,dh=0;
  function layout(){
    if(!work) return;
    var aw=stage.clientWidth,ah=stage.clientHeight,k=Math.min(aw/work.width,ah/work.height);
    dw=Math.round(work.width*k);dh=Math.round(work.height*k);
    pic.style.width=dw+'px';pic.style.height=dh+'px';pic.style.left=Math.round((aw-dw)/2)+'px';pic.style.top=Math.round((ah-dh)/2)+'px';
    place();
  }
  function place(){
    box.style.left=(parseFloat(pic.style.left)+R.x*dw)+'px';box.style.top=(parseFloat(pic.style.top)+R.y*dh)+'px';
    box.style.width=(R.w*dw)+'px';box.style.height=(R.h*dh)+'px';
  }
  function load(){rotated(src,rot).then(function(c){work=c;pic.src=c.toDataURL('image/jpeg',0.9);layout()})}
  window.addEventListener('resize',layout);
  var drag=null;
  box.addEventListener('pointerdown',function(e){
    e.preventDefault();box.setPointerCapture(e.pointerId);
    drag={h:e.target.getAttribute('data-h'),x:e.clientX,y:e.clientY,r:Object.assign({},R)};
  });
  box.addEventListener('pointermove',function(e){
    if(!drag||!dw) return;
    var dx=(e.clientX-drag.x)/dw,dy=(e.clientY-drag.y)/dh,r=drag.r,n=Object.assign({},r),min=0.08;
    if(!drag.h){n.x=Math.min(1-r.w,Math.max(0,r.x+dx));n.y=Math.min(1-r.h,Math.max(0,r.y+dy))}
    else{
      var x0=r.x,y0=r.y,x1=r.x+r.w,y1=r.y+r.h;
      if(/w/.test(drag.h)) x0=Math.min(x1-min,Math.max(0,x0+dx)); else x1=Math.max(x0+min,Math.min(1,x1+dx));
      if(/n/.test(drag.h)) y0=Math.min(y1-min,Math.max(0,y0+dy)); else y1=Math.max(y0+min,Math.min(1,y1+dy));
      n={x:x0,y:y0,w:x1-x0,h:y1-y0};
    }
    R=n;place();
  });
  function end(){drag=null}
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
  load();
}

function cropMedPhoto(){
  var src=F._photoSrc;
  function go2(u){if(!u) return;F._photoSrc=u;openCrop(u,F._crop,function(cr){cropBlob(u,cr).then(function(b){if(!F) return;F._photoBlob=b;F._crop=cr;F._photoRemoved=false;F._autoCrop=false;drawForm()})})}
  if(src){go2(src);return}
  if(F._photoBlob){blobToDataUrl(F._photoBlob).then(go2);return}
  if(F.photoId) getFile(F.photoId).then(function(b){if(b) blobToDataUrl(b).then(go2)});
}
function photoField(){
  var cur=F._photoBlob?URL.createObjectURL(F._photoBlob):(F.photoId&&!F._photoRemoved?medPhotoCache[F.photoId]:null);
  var img=cur?h('img',{class:'medimg',src:cur,alt:L('صورة الدواء','Medicine photo'),style:'width:64px;height:64px'}):null;
  if(!cur&&F.photoId&&!F._photoRemoved){img=h('img',{class:'medimg',alt:L('صورة الدواء','Medicine photo'),style:'width:64px;height:64px'});fileUrl(F.photoId).then(function(u){if(u) img.src=u})}
  var has=!!(F._photoBlob||(F.photoId&&!F._photoRemoved));
  function pick(cam){pickFiles(cam,function(fs){var f=fs[0];if(!f||!/^image\//.test(f.type)) return;
    imgFromFile(f,2000).then(blobToDataUrl).then(function(u){return medPhotoFrom(u).then(function(r){if(!F) return;F._photoSrc=u;F._crop=r.crop;F._autoCrop=r.crop.auto;F._photoBlob=r.blob;F._photoRemoved=false;drawForm()})})})}
  return h('div',{class:'field'},h('span',{class:'lbl',text:L('صورة الدواء (اختياري)','Medicine photo (optional)')}),
    h('div',{style:'display:flex;gap:12px;align-items:center'},img,
      h('div',{class:'wrap'},
        h('button',{type:'button',class:'btn sm',onclick:function(){pick(true)}},svg('camera'),has?L('صورة أخرى','Retake'):L('صوّر الحبة أو العلبة','Photograph it')),
        has?h('button',{type:'button',class:'btn sm soft',onclick:cropMedPhoto},svg('crop'),L('قصّ','Crop')):null,
        has?h('button',{type:'button',class:'btn sm ghost',onclick:function(){F._photoBlob=null;F._photoSrc=null;F._crop=null;F._photoRemoved=true;drawForm()}},L('إزالة','Remove')):null)),
    has&&F._autoCrop?h('span',{class:'small muted',text:L('قصصتها على العلبة تلقائيًا.','Cropped to the box automatically.')}):null,
    h('span',{class:'hint',text:L('تظهر مع التنبيه وفي شاشة الرنين، حتى لا تخلط بين الأدوية.','It shows with the reminder and on the ringing screen, so medicines don’t get mixed up.')}));
}

