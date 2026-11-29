/* ---------- insurance card and copy helper ---------- */
function copyPlain(text,msg){
  function ok(){toast(msg||L('نسخت','Copied'))}
  if(NB&&NB.copy){try{NB.copy(text);ok();return}catch(e){}}
  try{navigator.clipboard.writeText(text).then(ok,function(){toast(text)})}catch(e){toast(text)}
}
function insFilled(){var i=cardOf(HP).ins;return !!(i&&(i.company||i.member||(i.photos&&i.photos.length)))}
function insuranceCard(){
  var i=cardOf(HP).ins||{};
  if(!insFilled()) return h('button',{type:'button',class:'lrow card',style:'padding:14px 16px',onclick:openInsurance},
    h('span',null,h('span',{class:'pl',text:L('بطاقة التأمين الطبي','Health insurance card')}),h('span',{class:'ps',text:L('أضف رقم العضوية وصورة البطاقة','Add your member number and a photo of the card')})),svg('chev','chev'));
  var exp=i.expiry?diffDays(today(),i.expiry):null;
  return h('section',{class:'card stack'},
    h('div',{class:'row'},h('div',{style:'min-width:0'},h('h3',{text:L('التأمين الطبي','Health insurance')}),h('div',{class:'pl',dir:'auto',text:[i.company,i.cls].filter(Boolean).join(' · ')})),
      h('button',{type:'button',class:'btn sm ghost',onclick:openInsurance},L('تعديل','Edit'))),
    i.member?h('div',{class:'row'},h('div',null,h('div',{class:'small muted',text:L('رقم العضوية','Member number')}),h('div',{class:'bigval',dir:'ltr',style:'font-size:20px',text:i.member})),
      h('button',{type:'button',class:'btn sm',onclick:function(){copyPlain(i.member,L('نسخت رقم العضوية','Member number copied'))}},L('نسخ','Copy'))):null,
    i.expiry?h('div',{class:'small '+(exp<0?'':'muted'),style:exp!==null&&exp<=30?'color:var(--warn);font-weight:600':null,text:(exp<0?L('انتهت في ','Expired ')+'':L('تنتهي في ','Expires '))+fmtDate(i.expiry,{day:'numeric',month:'long',year:'numeric'})}):null,
    (i.photos&&i.photos.length)?h('div',{class:'wrap'},i.photos.map(function(a){return attachThumb(a)})):null);
}
function openInsurance(){
  var o=clone(cardOf(HP).ins||{company:'',member:'',cls:'',expiry:'',photos:[]});o.photos=o.photos||[];var forPid=HP;
  var added=[],removed=[];
  function draw(){
    var a=inField('i-co',L('شركة التأمين','Insurance company'),o.company,L('مثال: بوبا، التعاونية','e.g. Bupa, Tawuniya')),
        b=inField('i-mem',L('رقم العضوية','Member number'),o.member,''),c=inField('i-cls',L('الفئة','Class'),o.cls,L('مثال: VIP، A','e.g. VIP, A'));
    b[1].setAttribute('dir','ltr');
    [['company',a],['member',b],['cls',c]].forEach(function(x){x[1][1].addEventListener('input',function(){o[x[0]]=x[1][1].value})});
    var ex=h('input',{type:'date',id:'i-exp',value:o.expiry||''});ex.addEventListener('input',function(){o.expiry=ex.value});
    var ph=h('div',{class:'wrap'});
    o.photos.concat(added).forEach(function(f){ph.appendChild(attachThumb(f,function(){
      if(f._blob) added=added.filter(function(y){return y!==f}); else {o.photos=o.photos.filter(function(y){return y.id!==f.id});removed.push(f.id)}draw();
    }))});
    function addPics(fs){
      Promise.all(fs.filter(function(f){return /^image\//.test(f.type)}).map(function(f){return imgFromFile(f,2000).then(function(bl){return {id:uid(),name:L('بطاقة التأمين','Insurance card')+' '+(o.photos.length+added.length+1)+'.jpg',type:'image/jpeg',size:bl.size,_blob:bl}})}))
        .then(function(l){added=added.concat(l);draw()},function(){toast(L('تعذّر فتح الصورة.','Couldn’t open the photo.'))});
    }
    openSheet(h('h2',{text:L('التأمين الطبي','Health insurance')}),a[0],h('div',{class:'two'},b[0],c[0]),
      h('div',{class:'field'},h('label',{for:'i-exp',text:L('تاريخ الانتهاء','Expiry date')}),ex),
      h('div',{class:'field'},h('span',{class:'lbl',text:L('صورة البطاقة (الوجهين)','Card photos (both sides)')}),
        h('div',{class:'wrap'},h('button',{type:'button',class:'btn sm primary',onclick:function(){pickFiles(true,addPics)}},svg('camera'),L('التقط صورة','Take a photo')),
          h('button',{type:'button',class:'btn sm',onclick:function(){pickFiles(false,addPics)}},svg('image'),L('من الصور','From photos'))),ph),
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          Promise.all(added.map(function(f){return putFile(f.id,f._blob)})).then(function(){
            removed.forEach(function(id){delFile(id).catch(function(){})});
            cardOf(forPid).ins={company:(o.company||'').trim(),member:(o.member||'').trim(),cls:(o.cls||'').trim(),expiry:o.expiry||'',
              photos:o.photos.concat(added.map(function(f){return {id:f.id,name:f.name,type:f.type,size:f.size}}))};
            closeSheet();commit();toast(L('حفظت بطاقة التأمين','Insurance card saved'));
          },function(){toast(L('تعذّر حفظ الصور على هذا الجهاز.','Couldn’t store the photos on this device.'))});
        }},L('حفظ','Save'))));
  }
  draw();
}
function allFileRefs(){
  var out=[];
  S.labs.forEach(function(l){(l.files||[]).forEach(function(f){out.push(f)})});
  [S.card].concat(S.people.map(function(p){return p.card||{}})).forEach(function(c){
    if(c.ins&&c.ins.photos) c.ins.photos.forEach(function(f){out.push(f)});
    if(c.idDoc&&c.idDoc.photos) c.idDoc.photos.forEach(function(f){out.push(f)});
    if(c.photoId) out.push({id:c.photoId,name:(c.name||'profile')+'.jpg',type:'image/jpeg'});
  });
  S.meds.forEach(function(m){if(m.photoId) out.push({id:m.photoId,name:m.name+'.jpg',type:'image/jpeg'})});
  return out;
}
var MRN_RE=/(?:\bmrn\b|m\.r\.n|medical record(?:\s*(?:no|number|#))?|file\s*(?:no|number|#)|hospital\s*(?:no|number)|patient\s*id|رقم الملف(?:\s*الطبي)?|الرقم الطبي)\s*[:#.\-]?\s*([A-Z]{0,3}\d[\dA-Z\-]{2,14})/i;
