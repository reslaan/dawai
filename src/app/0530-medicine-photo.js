/* ---------- medicine photo ---------- */
var medPhotoCache={};
function medThumb(m,size){
  size=size||40;
  if(!m.photoId) return h('span',{class:'medic',style:'background:'+(m.color||'#0b6b63')+'1f;width:'+size+'px;height:'+size+'px;border-radius:'+Math.round(size*.28)+'px'},formArt(m.form,m.color));
  var im=h('img',{class:'medimg',alt:'',style:'width:'+size+'px;height:'+size+'px'});
  if(medPhotoCache[m.photoId]) im.src=medPhotoCache[m.photoId];
  else fileUrl(m.photoId).then(function(u){if(u){medPhotoCache[m.photoId]=u;im.src=u}}).catch(function(){});
  return im;
}
function smallJpeg(blob,max){
  return blobToDataUrl(blob).then(function(u){return shrink(u,max)}).then(function(c){return c.toDataURL('image/jpeg',0.82)});
}
function syncMedPhoto(m){
  if(!NB||!NB.setMedPhoto) return;
  if(!m.photoId){try{NB.setMedPhoto(m.id,'')}catch(e){}return}
  getFile(m.photoId).then(function(b){if(!b) return;return smallJpeg(b,480).then(function(u){try{NB.setMedPhoto(m.id,u.split(',')[1])}catch(e){}})}).catch(function(){});
}
function syncAllMedPhotos(){
  if(!NB||!NB.hasMedPhoto) return;
  S.meds.forEach(function(m){var has=false;try{has=NB.hasMedPhoto(m.id)}catch(e){}if(m.photoId&&!has) syncMedPhoto(m)});
}
