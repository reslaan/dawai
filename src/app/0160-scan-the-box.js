/* ---------- scan the box ---------- */
var scanMode=(NB&&NB.pickPhoto)?'ocr':null, sampleFn=null, ocrWorker=null, ocrLoading=null;
var FORM_WORDS=[
  ['effervescent',/effervescent|fizzy|فوار|فوّار/i],
  ['chewable',/chewable|chew\b|للمضغ|مضغ|يمضغ|علك/i],
  ['lozenge',/lozenges?|pastilles?|throat\s*tab|استحلاب|للمص|أقراص\s*مص|اقراص\s*مص/i],
  ['syrup',/syrup|suspension|solution|elixir|شراب|معلق|محلول/i],
  ['drops',/drops?\b|قطرة|قطرات|نقط/i],
  ['spray',/nasal|nose spray|بخاخ\s*(?:أنف|انف|للأنف|للانف)|للأنف/i],
  ['inhaler',/inhaler|inhalation|spray|aerosol|بخاخ|استنشاق/i],
  ['patch',/patch|transdermal|لصقة|لصقات|لزقة/i],
  ['suppository',/suppositor|تحاميل|تحميلة|لبوس/i],
  ['sachet',/sachet|granules|oral powder|كيس|أكياس|اكياس|بودرة/i],
  ['capsule',/capsule|caps\b|softgel|كبسول/i],
  ['injection',/inject|vial|ampoule|ampule|syringe|pen\b|حقن|أمبول|امبول/i],
  ['cream',/cream|ointment|gel\b|lotion|مرهم|كريم|جل\b|دهان/i],
  ['pill',/tablet|tab\b|tabs\b|caplet|أقراص|قرص|حبوب|حبة/i]
];
var STR_RE=/(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|μg|g|ml|iu|i\.u\.|%|ملغ|مجم|ملجم|مغ|ملج|ميكروغرام|ميكروجرام|غرام|جرام|جم|مل|وحدة دولية|وحدة)(?![A-Za-z])(\s*\/\s*\d*(?:[.,]\d+)?\s*(ml|مل))?/i;
var CNT_RE=/(\d{1,3})\s*(?:film[- ]?coated\s+|f\.?c\.?\s+|hard\s+|soft\s+|effervescent\s+)?(tablets?|tabs?|capsules?|caps|caplets?|أقراص|قرص|اقراص|كبسولات|كبسولة|حبات|حبة)/i;
var NOISE=/^(rx|only|tablets?|capsules?|film[- ]coated|oral use|for oral use|each|contains|store|keep|batch|lot|exp|mfg|manufactured|pharmaceutical|industries|company|co\.|ltd|saudi arabia|ksa|made in|registered|reg\.?|sfda|barcode|www)/i;

function scanBox(){
  if(!scanMode) return null;
  var sc=F._scan||{state:'idle'};
  var box=h('div',{class:'scan'});
  function pickers(label){
    return h('div',{class:'wrap'},
      h('button',{type:'button',class:'btn sm primary',onclick:function(){startPick('camera')}},svg('camera'),label||L('صوّر العلبة','Photograph the box')),
      h('button',{type:'button',class:'btn sm',onclick:function(){startPick('gallery')}},svg('image'),L('من الصور','From photos')));
  }
  function useToggle(){
    return h('label',{class:'switch',for:'f-usephoto'},h('span',null,h('span',{class:'pl',text:L('استخدمها صورةً للدواء','Use it as the medicine photo')}),h('span',{class:'ps',text:L('تظهر مع التذكير وفي شاشة الرنين','Shown with reminders and on the ringing screen')})),
      h('input',{type:'checkbox',id:'f-usephoto',checked:F._usePhoto!==false,onchange:function(e){setUsePhoto(e.target.checked)}}));
  }
  if(sc.state==='idle'){
    box.appendChild(h('div',null,h('div',{style:'font-weight:600',text:L('صورة الدواء (اختياري)','Medicine photo (optional)')}),
      h('div',{class:'hint',text:scanMode==='ocr'?L('صوّر العلبة أو اختر صورة، ثم حدّد الاسم عليها لأقرأه لك.','Photograph the box or pick a photo; then you can mark the name on it and I’ll read it.'):L('صوّر العلبة أو اختر صورة، وسأقرأ منها الاسم والتركيز.','Photograph the box or pick a photo; then I can read the name and strength from it.')})));
    box.appendChild(pickers());
    return box;
  }
  var shown=F._photoBlob&&F._photoFromScan?(F._photoUrl&&F._photoUrlFor===F._photoBlob?F._photoUrl:(F._photoUrlFor=F._photoBlob,F._photoUrl=URL.createObjectURL(F._photoBlob))):sc.img;
  var top=h('div',{class:'top'},shown?h('img',{src:shown,alt:L('صورة العلبة','Photo of the box')}):null);
  if(sc.state==='photo'){
    var nr0=F._nameRead;
    top.appendChild(h('div',{style:'min-width:0'},h('div',{style:'font-weight:600',text:L('الصورة جاهزة','Photo ready')}),
      h('div',{class:'hint',text:nr0&&nr0.state==='run'?L('جارٍ قراءة الاسم…','Reading the name…'):nr0&&nr0.state==='fail'?L('تعذّرت قراءته. جرّب إطارًا أدق أو اكتب الاسم.','Couldn’t read it; try a tighter frame or type it.'):(scanMode==='ocr'?L('اكتب الاسم، أو حدّده على الصورة لأقرأه لك.','Type the name, or mark it on the photo and I’ll read it.'):L('اكتب الاسم، أو دعني أقرأه من الصورة.','Type the name, or let me read it from the photo.'))})));
    box.appendChild(top);
    box.appendChild(h('div',{class:'wrap'},
      scanMode==='ocr'?h('button',{type:'button',class:'btn sm primary',disabled:nr0&&nr0.state==='run',onclick:pickNameOnPhoto},svg('scanbox'),L('حدّد الاسم من الصورة','Mark the name on the photo')):null,
      h('button',{type:'button',class:scanMode==='ocr'?'btn sm ghost':'btn sm primary',disabled:nr0&&nr0.state==='run',onclick:readWholeBox},scanMode==='ocr'?L('اقرأ كل العلبة','Read the whole box'):L('اقرأ من الصورة','Read from the photo'))));
    box.appendChild(useToggle());
    if(F._photoFromScan&&F._photoBlob) box.appendChild(h('div',{class:'cropnote'},h('span',{class:'small muted',text:F._autoCrop?L('قصصتها على العلبة تلقائيًا.','Cropped to the box automatically.'):L('صورة الدواء جاهزة.','The medicine photo is ready.')}),
      h('button',{type:'button',class:'btn sm soft',onclick:cropMedPhoto},svg('crop'),L('قصّ الصورة','Crop'))));
    box.appendChild(h('div',{class:'wrap'},pickers(L('صورة أخرى','Another photo')),
      h('button',{type:'button',class:'btn sm ghost',onclick:function(){if(F._photoFromScan){F._photoBlob=null;F._photoFromScan=false}F._scan={state:'idle'};drawForm()}},L('إزالة','Remove'))));
    return box;
  }
  if(sc.state==='reading'){
    top.appendChild(h('div',{style:'display:flex;gap:10px;align-items:center'},h('span',{class:'spin','aria-hidden':'true'}),h('span',{text:sc.msg||L('جارٍ قراءة العلبة…','Reading the box…')})));
    box.appendChild(top);return box;
  }
  if(sc.state==='error'){
    top.appendChild(h('div',{class:'small',text:sc.msg}));
    box.appendChild(top);box.appendChild(useToggle());box.appendChild(pickers(L('صوّر مرة أخرى','Take another photo')));return box;
  }
  // done
  var found=[];
  if(sc.res.strength) found.push(L('التركيز: ','Strength: ')+sc.res.strength);
  if(sc.res.form) found.push(L('الشكل: ','Form: ')+FORMS[sc.res.form].label);
  if(sc.res.count) found.push(L('في العلبة: ','In the pack: ')+sc.res.count);
  if(sc.res.expiry) found.push(L('الصلاحية: ','Expires: ')+fmtMonth(sc.res.expiry));
  if(sc.res.label&&labelSummary(sc.res.label)) found.push(L('من ملصق الصيدلية: ','From the pharmacy label: ')+labelSummary(sc.res.label));
  top.appendChild(h('div',{style:'min-width:0'},h('div',{style:'font-weight:600',text:sc.res.cands.length?L('تأكد من الاسم','Check the name'):L('لم أجد اسمًا واضحًا','No clear name found')}),
    h('div',{class:'hint',text:found.length?found.join(' · '):L('اكتب الاسم يدويًا أو صوّر العلبة مرة أخرى بإضاءة أوضح.','Type the name, or photograph the box again in better light.')})));
  box.appendChild(top);
  if(sc.res.cands.length){
    box.appendChild(h('div',{class:'hint',text:L('اضغط على الاسم الصحيح:','Tap the right name:')}));
    box.appendChild(h('div',{class:'chips'},sc.res.cands.slice(0,6).map(function(c){
      return h('button',{type:'button',dir:'auto','aria-pressed':F.name===c?'true':'false',onclick:function(){F.name=c;drawForm()}},c);
    })));
  }
  if(scanMode==='ocr'){
    var nr=F._nameRead;
    box.appendChild(h('div',{class:'cropnote'},
      h('span',{class:'small muted',text:nr&&nr.state==='run'?L('جارٍ قراءة الاسم…','Reading the name…'):nr&&nr.state==='fail'?L('تعذّرت قراءته. جرّب إطارًا أدق أو اكتب الاسم.','Couldn’t read it; try a tighter frame or type it.'):L('الاسم ليس بينها؟','Name not listed?')}),
      h('button',{type:'button',class:'btn sm soft',disabled:nr&&nr.state==='run',onclick:pickNameOnPhoto},svg('scanbox'),L('حدّد الاسم على الصورة','Select it on the photo'))));
  }
  box.appendChild(useToggle());
  if(F._photoFromScan&&F._photoBlob) box.appendChild(h('div',{class:'cropnote'},h('span',{class:'small muted',text:F._autoCrop?L('قصصتها على العلبة تلقائيًا.','Cropped to the box automatically.'):L('صورة الدواء جاهزة.','The medicine photo is ready.')}),
    h('button',{type:'button',class:'btn sm soft',onclick:cropMedPhoto},svg('crop'),L('قصّ الصورة','Crop'))));
  box.appendChild(h('div',{class:'wrap'},pickers(L('صورة أخرى','Another photo')),
    h('button',{type:'button',class:'btn sm ghost',onclick:function(){if(F._photoFromScan){F._photoBlob=null;F._photoFromScan=false}F._scan={state:'idle'};drawForm()}},L('إزالة','Remove'))));
  return box;
}
function pickNameOnPhoto(){
  var src=F._scan&&F._scan.img;if(!src) return;
  openCrop(src,{rot:(F._scan.res&&F._scan.res.rot)||0,rect:{x:0.2,y:0.32,w:0.6,h:0.1}},function(cr){
    if(!F) return;
    F._nameRead={state:'run'};drawForm();
    (async function(){
      var t0=performance.now(),w=await getOcr(),c=await rotated(src,cr.rot||0),R=cr.rect,x0=R.x*c.width,y0=R.y*c.height,ww=R.w*c.width,hh=R.h*c.height;
      var r=await regionRead(w,c,{x0:x0,y0:y0-hh*0.25,x1:x0+ww,y1:y0+hh*1.25}),secs=((performance.now()-t0)/1000).toFixed(1);
      if(!F) return;
      if(r){var t=r.text,dm=matchDrug(t);if(dm&&dm.d<=1) t=dm.name;F.name=t;F._nameRead=null;toast(L('قرأت الاسم: ','Read the name: ')+t+' · '+secs+L(' ث',' s'));
        if(F._scan&&F._scan.res&&F._scan.res.cands&&F._scan.res.cands.indexOf(t)<0) F._scan.res.cands.unshift(t);}
      else F._nameRead={state:'fail'};
      drawForm();
    })().catch(function(){if(F){F._nameRead={state:'fail'};drawForm()}});
  },{title:L('حدّد الاسم','Select the name'),hint:L('ضع الإطار على اسم الدواء فقط، ثم اضغط «اقرأ».','Put the frame around the medicine name only, then tap “Read”.'),done:L('اقرأ','Read'),noAuto:true});
}
function setUsePhoto(on){
  F._usePhoto=on;
  if(!on){if(F._photoFromScan){F._photoBlob=null;F._photoFromScan=false}drawForm();return}
  if(F._scan&&F._scan.img) useScanPhoto(F._scan.img);
}
function useScanPhoto(src,rot,res){
  res=res||(F._scan&&F._scan.res)||{};
  if(rot==null) rot=res.rot||0;
  medPhotoFrom(src,rot).then(function(r){
    if(!r.crop.auto&&res.photo){var p=res.photo,cr={rot:0,rect:p.rect,auto:true};return cropBlob(p.src,cr).then(function(b){return {blob:b,crop:cr,src:p.src}})}
    return r;
  }).then(function(r){if(!F||!F._scan||F._scan.img!==src) return;F._photoBlob=r.blob;F._crop=r.crop;F._photoSrc=r.src||src;F._autoCrop=r.crop.auto;F._photoRemoved=false;F._photoFromScan=true;drawForm()}).catch(function(){});
}

function startPick(src){
  if(scanMode==='ocr'){F._scan={state:'idle'};try{NB.pickPhoto(src)}catch(e){scanFail(L('تعذّر فتح الكاميرا.','Couldn’t open the camera.'))}return}
  var inp=h('input',{type:'file',accept:'image/*',style:'display:none'});
  if(src==='camera') inp.setAttribute('capture','environment');
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0];inp.remove();
    if(!f) return;
    var r=new FileReader();r.onload=function(){gotPhoto(r.result)};r.onerror=function(){scanFail(L('تعذّر فتح الصورة.','Couldn’t open the photo.'))};r.readAsDataURL(f);
  });
  document.body.appendChild(inp);inp.click();
}
window.onNativePhoto=function(dataUrl){
  if(!F) return;
  if(!dataUrl){F._scan={state:'idle'};drawForm();return}
  gotPhoto(dataUrl);
};
function scanFail(msg){if(!F) return;F._scan={state:'error',img:F._scan&&F._scan.img,msg:msg};if(F._scan.img&&F._usePhoto!==false) setUsePhoto(true);drawForm()}
function loadImage(src){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=src})}
async function shrink(dataUrl,max){
  var img=await loadImage(dataUrl),w=img.naturalWidth,hh=img.naturalHeight,k=Math.min(1,max/Math.max(w,hh));
  var c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(hh*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c;
}
async function gotPhoto(dataUrl){
  if(!F) return;
  F._scanToken={};F._nameRead=null;
  if(F._photoFromScan){F._photoBlob=null;F._photoFromScan=false}
  F._scan={state:'photo',img:dataUrl};
  if(F._usePhoto!==false) useScanPhoto(dataUrl,0,{});
  if(scanMode==='ocr') startOcrPool();
  drawForm();
}
/* Reading the whole box (name, strength, pharmacy label): only when asked for. */
async function readWholeBox(){
  if(!F||!F._scan||!F._scan.img) return;
  var dataUrl=F._scan.img;
  var token={};F._scanToken=token;
  F._scan={state:'reading',img:dataUrl,msg:L('جارٍ قراءة العلبة…','Reading the box…')};drawForm();
  try{
    var res=scanMode==='ocr'?await readLocal(dataUrl,token):await readClaude(dataUrl);
    if(!F||F._scanToken!==token) return;
    applyScan(res);
    F._scan={state:'done',img:dataUrl,res:res};drawForm();
  }catch(e){
    if(!F||F._scanToken!==token) return;
    scanFail(e&&e.userMsg?e.userMsg:L('لم أتمكن من قراءة الصورة. جرّب صورة أقرب وبإضاءة أوضح.','Couldn’t read the photo. Try a closer shot in better light.'));
  }
}
function applyLabel(lb){
  if(!lb) return;
  if(lb.form) F.form=lb.form;
  if(lb.amount&&(lb.ml?F.form==='syrup'||F.form==='drops':!lb.ml)) F.amount=lb.amount;
  if(lb.prn){F.freq.type='prn'}
  else if(lb.per&&lb.per<=6){F.freq.type='daily';F.times=(RX_TIMES[lb.per]||RX_TIMES[1]).slice()}
  if(lb.days&&!F._days) F._days=String(lb.days);
  if(lb.food) F.food=lb.food;
  if(lb.doctorId&&!F.doctorId){F.doctorId=lb.doctorId;var dd=getDoc(lb.doctorId);if(dd&&!F.hospitalId&&dd.places&&dd.places.length) F.hospitalId=dd.places[dd.places.length-1].h}
  if(lb.hospitalId&&!F.hospitalId) F.hospitalId=lb.hospitalId;
  if(!lb.doctorId&&lb.doctorName&&!F.doctorId) F._newDoc=lb.doctorName;
  if(!lb.hospitalId&&lb.hospitalName&&!F.hospitalId) F._newHosp=lb.hospitalName;
}
function labelHosp(){
  if(!F._newHosp) return null;
  var ex=S.hospitals.filter(function(x){return x.name.toLowerCase()===F._newHosp.toLowerCase()})[0];
  if(ex) return ex.id;var x={id:uid(),name:F._newHosp,city:'',phone:'',note:''};S.hospitals.push(x);F.hospitalId=x.id;return x.id;
}
function labelDoctor(){
  if(!F._newDoc) return null;
  var hid=F.hospitalId||labelHosp();
  var ex=S.doctors.filter(function(d){return d.name.toLowerCase()===F._newDoc.toLowerCase()})[0];
  if(ex) return ex.id;var d={id:uid(),name:F._newDoc,specialty:'',phone:'',note:'',places:hid?[{h:hid,from:today(),to:null}]:[]};S.doctors.push(d);return d.id;
}
function labelSummary(lb){
  if(!lb) return '';
  return [lb.amount?fmtNum(lb.amount)+(lb.ml?L(' مل',' ml'):''):'',lb.prn?L('عند الحاجة','as needed'):(lb.per?L(lb.per===1?'مرة يوميًا':lb.per===2?'مرتين يوميًا':lb.per+' مرات يوميًا',lb.per+'× a day'):''),
    lb.days?L(lb.days+(lb.days>=3&&lb.days<=10?' أيام':' يوم'),lb.days+' days'):'',lb.food==='after'?L('بعد الأكل','after food'):lb.food==='before'?L('قبل الأكل','before food'):lb.food==='with'?L('مع الأكل','with food'):'',
    lb.doctorName?L('د. ','Dr. ')+lb.doctorName:'',lb.hospitalName||''].filter(Boolean).join(' · ');
}
function applyScan(r){
  if(r.label) applyLabel(r.label);
  if(r.cands.length&&!F.name.trim()) F.name=r.cands[0];
  if(r.strength&&!F.detail.trim()) F.detail=r.strength;
  if(r.form){F.form=r.form;if(r.form==='syrup'&&+F.amount===1) F.amount=5}
  if(r.count&&!F._stock){F._track=true;F._stock=String(r.count)}
  if(r.expiry&&!F.expiry) F.expiry=r.expiry;
  if(r.ings&&r.ings.length&&!(F.ings&&F.ings.length)){F.ings=r.ings.slice();F._ingSrc='scan'}
  if(F._usePhoto!==false&&(!F._photoBlob||F._photoFromScan)&&F._scan&&F._scan.img) useScanPhoto(F._scan.img,r.rot||0,r);
  if(r.count||r.expiry) F._more=true;
}
function analyzeText(full){
  var r={strength:'',form:'',count:null};
  var m=full.match(STR_RE);
  if(m) r.strength=(m[1]+' '+m[2]+(m[3]?m[3].replace(/\s+/g,''):'')).replace(/\s+/g,' ').trim();
  for(var i=0;i<FORM_WORDS.length;i++) if(FORM_WORDS[i][1].test(full)){r.form=FORM_WORDS[i][0];break}
  var c=full.match(CNT_RE);if(c&&+c[1]>0&&+c[1]<=500) r.count=+c[1];
  r.expiry=parseExpiry(full);
  r.ings=findIngs(full);
  return r;
}
function cleanLine(t){
  return t.replace(/[|_~^*<>{}\[\]"“”‘’`•·®©™]/g,' ').replace(/\s+/g,' ').replace(/^[^\w؀-ۿ]+|[^\w؀-ۿ)%]+$/g,'').trim();
}
function nameCands(lines){
  var seen={},out=[];
  lines.forEach(function(l){
    var t=cleanLine(l.text);
    if(t.length<3||t.length>40) return;
    var letters=(t.match(/[A-Za-zء-ي]/g)||[]).length;
    if(letters/t.length<0.6||letters<3) return;
    if(NOISE.test(t)) return;
    if(CNT_RE.test(t)) return;
    if(LABEL_KEY.test(t)||/^\W*(?:atient|ame|tem|xpiry|osage)\b/i.test(t)) return;
    var only=t.replace(STR_RE,'').trim();
    if(only.length<3) return;
    var base=(l.h||0)*(0.5+(l.conf||60)/200);
    var dm=/[A-Za-z]/.test(t)?matchDrug(t.replace(STR_RE,'')):null;
    if(!dm&&/[A-Za-z]/.test(t)) t.split(/\s+/).some(function(wd){var m2=wd.length>=4?matchDrug(wd):null;if(m2){dm=m2;return true}});
    if(dm){var dk2=dm.name.toLowerCase();if(!seen[dk2]){seen[dk2]=1;out.push({t:dm.name,score:base*(dm.d?1.2:1.35)+1})}}
    var key=t.toLowerCase();if(seen[key]) return;seen[key]=1;
    if(dm&&dm.name.toLowerCase().replace(/[^a-z]/g,'')===key.replace(/[^a-z]/g,'')) return;
    out.push({t:t,score:base});
  });
  out.sort(function(a,b){return b.score-a.score});
  out=out.filter(function(x){var k=x.t.toLowerCase().replace(/\s/g,'');return k.length<3||!out.some(function(y){var q=y.t.toLowerCase().replace(/\s/g,'');return y!==x&&q.length>k.length&&q.indexOf(k)>=0&&y.score>=x.score*0.5})});
  return out.slice(0,6).map(function(x){return x.t});
}

/* on the phone: offline text recognition */
function loadScript(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
async function makeOcr(langs){
  var base=new URL('ocr/',location.href).href;
  if(!window.Tesseract) await loadScript(base+'tesseract.min.js');
  var w=await window.Tesseract.createWorker(langs,1,{workerPath:base+'worker.min.js',corePath:base.replace(/\/$/,''),langPath:base.replace(/\/$/,''),gzip:false,cacheMethod:'none'});
  await w.setParameters({preserve_interword_spaces:'1'});
  // The library turns a canvas into an image with canvas.toBlob, which the browser only runs when it is idle
  // (up to a second per pass on a busy phone). Encoding it ourselves is immediate.
  var rec=w.recognize.bind(w);
  w.recognize=function(img){var a=[].slice.call(arguments);if(img&&img.tagName==='CANVAS') a[0]=img.toDataURL('image/png');return rec.apply(null,a)};
  return w;
}
/* Medicine names on boxes are printed in English: the English-only reader is about twice as fast. */
async function getOcr(){
  if(ocrWorker) return ocrWorker;
  if(!ocrLoading) ocrLoading=makeOcr(['eng']).then(function(w){ocrWorker=w;return w}).catch(function(e){ocrLoading=null;throw e});
  return ocrLoading;
}
var ocrFull=null,ocrFullLoading=null;
async function getOcrFull(){
  if(ocrFull) return ocrFull;
  if(!ocrFullLoading) ocrFullLoading=makeOcr(['eng','ara']).then(function(w){ocrFull=w;return w}).catch(function(e){ocrFullLoading=null;throw e});
  return ocrFullLoading;
}
/* Phones have several cores but each reader uses one: keep a few readers and run independent passes side by side. */
var ocrPool=[],ocrFree=[],ocrWait=[],ocrPoolStarted=false;
function ocrPoolSize(){
  if(window.__poolN) return window.__poolN;
  var n=Math.min(3,Math.max(1,(navigator.hardwareConcurrency||2)-1)),mem=navigator.deviceMemory||4;
  // each reader holds its own copy of the model: fewer of them on phones with little memory
  if(mem<4) n=1; else if(mem<6) n=Math.min(n,2);
  return n;
}
function ocrRelease(w){var nx=ocrWait.shift();if(nx) nx(w); else ocrFree.push(w)}
function startOcrPool(){
  if(ocrPoolStarted) return;ocrPoolStarted=true;
  getOcr().then(function(w){
    ocrPool.push(w);ocrRelease(w);
    // the extra readers come up one after another in the background, so the first one is never held up
    var n=ocrPoolSize(),chain=Promise.resolve();
    for(var i=1;i<n;i++) chain=chain.then(function(){return makeOcr(['eng']).then(function(x){ocrPool.push(x);ocrRelease(x)})});
    chain.catch(function(){});
  },function(){ocrPoolStarted=false});
}
/* Run fn(worker) on the next free reader. fn must set the page mode it needs. */
function withOcr(fn){
  startOcrPool();
  return new Promise(function(res,rej){
    function run(w){Promise.resolve().then(function(){return fn(w)}).then(function(v){ocrRelease(w);res(v)},function(e){ocrRelease(w);rej(e)})}
    if(ocrFree.length) run(ocrFree.pop()); else ocrWait.push(run);
  });
}
function warmOcr(){if(scanMode==='ocr') setTimeout(startOcrPool,400)}
