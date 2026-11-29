/* ---------- profile and timeline ---------- */
function recEvents(){
  var ev=[],t=today();
  S.labs.filter(mine).forEach(function(l){ev.push({date:l.date,kind:l.kind==='lab'?'lab':'scan',lab:l})});
  S.symptoms.filter(mine).forEach(function(x){ev.push({date:dk(new Date(x.at)),kind:'sym',sym:x})});
  S.meds.filter(mine).forEach(function(m){
    ev.push({date:m.start,kind:'med',med:m,what:'start'});
    m.off.forEach(function(p){ev.push({date:p[0],kind:'med',med:m,what:'pause'});if(p[1]) ev.push({date:addDays(p[1],1),kind:'med',med:m,what:'resume'})});
    if(m.end&&m.end<t) ev.push({date:m.stopped||m.end,kind:'med',med:m,what:'end'});
  });
  S.plans.filter(mine).forEach(function(p){ev.push({date:p.start||t,kind:'med',plan:p})});
  S.appts.filter(mine).forEach(function(a){ev.push({date:a.date,kind:'visit',appt:a})});
  ev.sort(function(a,b){return a.date<b.date?1:(a.date>b.date?-1:0)});
  return ev;
}
var ID_TYPES={national:['الهوية الوطنية','National ID'],passport:['جواز السفر','Passport']};
function idTypeName(t){var x=ID_TYPES[t]||ID_TYPES.national;return L(x[0],x[1])}
function idFilled(c){var d=(c||cardOf(HP)).idDoc;return !!(d&&(d.number||(d.photos&&d.photos.length)))}
var idShown=false;
function maskId(n){n=String(n||'');return n.length<=4?n:'•••• '+n.slice(-4)}
function profileHead(){
  var c=cardOf(HP);
  var sub=[sexName(sexOf(HP)),ageText(c.birth)].filter(Boolean).join(' · ');
  var rows=[];
  function row(label,val){rows.push(h('div',{class:'pf-row'},h('span',{class:'pf-k',text:label}),val))}
  if(c.allergies) row(L('الحساسية','Allergies'),h('span',{class:'pf-v wrap'},splitList(c.allergies).map(function(a){return h('span',{class:'pill bad',dir:'auto',text:a})})));
  if(c.conditions) row(L('أمراض مزمنة','Conditions'),h('span',{class:'pf-v',dir:'auto',text:c.conditions}));
  if(c.contactName||c.contactPhone) row(L('للتواصل','Contact'),h('span',{class:'pf-v pf-ct'},h('span',{dir:'auto',text:c.contactName||c.contactPhone}),
    c.contactPhone?h('a',{class:'btn sm soft',href:'tel:'+String(c.contactPhone).replace(/[^\d+]/g,''),'aria-label':L('اتصال بـ','Call ')+(c.contactName||c.contactPhone)},svg('phone'),L('اتصال','Call')):null));
  var missing=!c.blood||!c.allergies;
  return h('section',{class:'pfcard'},
    h('div',{class:'phead'},
      h('button',{type:'button',class:'phead-av','aria-label':L('تعديل ملفي','Edit my profile'),onclick:openCardEdit},avatar(HP,64)),
      h('div',{class:'phead-info'},
        h('h2',{dir:'auto',text:c.name||(HP?pName(HP):L('أضف اسمك','Add your name'))}),
        h('div',{class:'sub',text:sub||L('أضف عمرك وجنسك','Add your age and sex')})),
      c.blood?h('span',{class:'pf-blood','aria-label':L('فصيلة الدم ','Blood type ')+c.blood},svg('drop'),h('b',{dir:'ltr',text:c.blood})):null),
    rows.length?h('div',{class:'pf-rows'},rows):null,
    missing?h('button',{type:'button',class:'pf-nudge',onclick:openCardEdit},h('span',{text:L('أكمل ملفك: فصيلة الدم والحساسية تظهر في بطاقة الطوارئ، ويحتاجها المسعف بسرعة.','Complete your profile: blood type and allergies show on the emergency card, where first responders need them.')}),h('b',{text:L('أكمل','Complete')})):null,
    h('div',{class:'pf-acts'},h('button',{type:'button',class:'btn ebtn',onclick:openEmergency},svg('medstar'),L('بطاقة الطوارئ','Emergency card')),
      h('button',{type:'button',class:'btn soft',onclick:openCardEdit},svg('edit'),L('تعديل','Edit'))));
}
function splitList(t){return String(t||'').split(/[،,\n;]+/).map(function(x){return x.trim()}).filter(Boolean)}
/* «my cards»: ID and insurance, closed until asked for */
var cardsOpen=false;
function walletBtn(ic,label,fn,pressed){return h('button',{type:'button',class:'wc-b','aria-pressed':pressed===undefined?null:(pressed?'true':'false'),onclick:fn},svg(ic),label)}
function idWallet(full){
  var c=cardOf(HP),d=c.idDoc||{},show=full||idShown;
  return h('div',{class:'wcard wid'},
    h('div',{class:'wc-top'},h('span',{class:'wc-t'},svg('card'),idTypeName(d.type)),h('button',{type:'button',class:'wc-edit',onclick:openIdDoc},L('تعديل','Edit'))),
    d.number?h('b',{class:'wc-num',dir:'ltr',text:show?d.number:maskId(d.number)}):h('span',{class:'wc-sub',text:L('لا يوجد رقم','No number')}),
    h('div',{class:'wc-acts'},
      d.number&&!full?walletBtn('eye',idShown?L('إخفاء','Hide'):L('إظهار','Show'),function(){idShown=!idShown;render()},idShown):null,
      d.number?walletBtn('copy',L('نسخ','Copy'),function(){copyPlain(d.number,L('نسخت الرقم','Number copied'))}):null,
      (d.photos&&d.photos.length)?walletBtn('image',d.photos.length>1?L('الصور ('+d.photos.length+')','Photos ('+d.photos.length+')'):L('الصورة','Photo'),function(){openViewer(d.photos,0,idTypeName(d.type))}):null));
}
function insWallet(){
  var i=cardOf(HP).ins||{},exp=i.expiry?diffDays(today(),i.expiry):null;
  return h('div',{class:'wcard wins'},
    h('div',{class:'wc-top'},h('span',{class:'wc-t',dir:'auto'},svg('shield'),i.company||L('التأمين الطبي','Health insurance')),
      i.cls?h('span',{class:'wc-badge',dir:'auto',text:L('الفئة ','Class ')+i.cls}):h('button',{type:'button',class:'wc-edit',onclick:openInsurance},L('تعديل','Edit'))),
    i.member?h('div',{class:'wc-mem'},h('span',{class:'wc-sub',text:L('رقم العضوية','Member number')}),h('b',{class:'wc-num',dir:'ltr',text:i.member})):null,
    h('div',{class:'wc-acts'},
      i.member?walletBtn('copy',L('نسخ','Copy'),function(){copyPlain(i.member,L('نسخت رقم العضوية','Member number copied'))}):null,
      (i.photos&&i.photos.length)?walletBtn('image',i.photos.length>1?L('الصور ('+i.photos.length+')','Photos ('+i.photos.length+')'):L('الصورة','Photo'),function(){openViewer(i.photos,0,L('بطاقة التأمين','Insurance card'))}):null,
      i.cls?walletBtn('edit',L('تعديل','Edit'),openInsurance):null,
      exp!==null?h('span',{class:'wc-exp'+(exp<=30?' warn':''),text:exp<0?L('انتهت في ','Expired ')+fmtDate(i.expiry,{month:'long',year:'numeric'}):(exp<=30?L('تنتهي بعد ','Expires in ')+daysText(exp):L('تنتهي في ','Expires ')+fmtDate(i.expiry,{month:'long',year:'numeric'}))}):null));
}
function addWallet(ic,title,sub,fn){return h('button',{type:'button',class:'wadd',onclick:fn},h('span',{class:'wa-i'},svg(ic)),h('span',{class:'info'},h('b',{text:title}),h('span',{text:sub})),h('span',{class:'wa-p','aria-hidden':'true'},svg('plus')))}
function walletSection(){
  var c=cardOf(HP),hasId=idFilled(c),hasIns=insFilled();
  var sum=[hasId?idTypeName((c.idDoc||{}).type):'',hasIns?L('التأمين','Insurance'):''].filter(Boolean).join(L(' و',' and '))||L('الهوية والتأمين','ID and insurance');
  var wrap=h('section',{class:'wallet'+(cardsOpen?' open':'')});
  wrap.appendChild(h('button',{type:'button',class:'wl-head','aria-expanded':cardsOpen?'true':'false',onclick:function(){cardsOpen=!cardsOpen;if(!cardsOpen) idShown=false;render()}},
    h('span',{class:'wl-ic'},svg('card')),h('span',{class:'info'},h('b',{text:L('بطاقاتي','My cards')}),h('span',{text:cardsOpen?L('اضغط لإخفائها','Tap to hide'):sum})),
    h('span',{class:'wl-chev'},svg('chev','chev'+(cardsOpen?' open':'')))));
  if(cardsOpen){
    var body=h('div',{class:'wl-body'});
    body.appendChild(hasId?idWallet(false):addWallet('card',L('الهوية أو الجواز','ID or passport'),L('الرقم مخفي حتى تطلب إظهاره، والصورة تفتح عند الحاجة فقط.','The number stays hidden until you ask; the photo opens only when needed.'),openIdDoc));
    body.appendChild(hasIns?insWallet():addWallet('shield',L('بطاقة التأمين','Insurance card'),L('رقم العضوية وتاريخ الانتهاء وصورة البطاقة للاستقبال.','Member number, expiry and a photo of the card for reception.'),openInsurance));
    wrap.appendChild(body);
  }
  return wrap;
}
function idSection(){
  var c=cardOf(HP),d=c.idDoc;
  if(!idFilled(c)) return h('button',{type:'button',class:'mrow solo',onclick:openIdDoc},tile('card','#475569'),
    h('span',{class:'info'},h('span',{class:'nm',text:L('الهوية','ID')}),h('span',{class:'sub',text:L('أضف رقم هويتك أو جوازك وصورته','Add your ID or passport number and a photo')})),svg('chev','chev'));
  return h('section',{class:'idcard'},
    h('div',{class:'row'},h('div',{style:'display:flex;gap:10px;align-items:center;min-width:0'},tile('card','#475569'),h('div',{style:'min-width:0'},h('div',{class:'pl',text:idTypeName(d.type)}),
        null)),
      h('button',{type:'button',class:'btn sm ghost',onclick:openIdDoc},L('تعديل','Edit'))),
    (d.number||(d.photos&&d.photos.length))?h('div',{class:'idbox'},
      d.number?h('b',{class:'idno',dir:'ltr',text:idShown?d.number:maskId(d.number)}):null,
      h('div',{class:'idacts'},
        d.number?h('button',{type:'button','aria-pressed':idShown?'true':'false',onclick:function(){idShown=!idShown;render()}},svg('eye'),idShown?L('إخفاء','Hide'):L('إظهار','Show')):null,
        d.number?h('button',{type:'button',onclick:function(){copyPlain(d.number,L('نسخت الرقم','Number copied'))}},svg('copy'),L('نسخ','Copy')):null,
        // the photo never sits on the page; it opens full screen only when asked for
        (d.photos&&d.photos.length)?h('button',{type:'button','aria-label':L('عرض صورة ','Show the photo of the ')+idTypeName(d.type),onclick:function(){openViewer(d.photos,0,idTypeName(d.type))}},svg('image'),
          d.photos.length>1?L('الصور ('+d.photos.length+')','Photos ('+d.photos.length+')'):L('الصورة','Photo')):null)):null);
}
function openIdDoc(){
  var o=clone(cardOf(HP).idDoc||{type:'national',number:'',expiry:'',photos:[]});o.photos=o.photos||[];var forPid=HP,added=[],removed=[];
  function draw(){
    var num=inField('id-num',L('الرقم','Number'),o.number,o.type==='passport'?'A12345678':'1xxxxxxxxx');
    num[1].setAttribute('dir','ltr');num[1].setAttribute('inputmode',o.type==='passport'?'text':'numeric');num[1].addEventListener('input',function(){o.number=num[1].value});
    var ph=h('div',{class:'wrap'});
    o.photos.concat(added).forEach(function(f){ph.appendChild(attachThumb(f,function(){
      if(f._blob) added=added.filter(function(y){return y!==f}); else {o.photos=o.photos.filter(function(y){return y.id!==f.id});removed.push(f.id)}draw();
    }))});
    function addPics(fs){
      var n0=o.photos.length+added.length;
      Promise.all(fs.filter(function(f){return /^image\//.test(f.type)}).map(function(f,i){return imgFromFile(f,2000).then(function(bl){return {id:uid(),name:idTypeName(o.type)+' '+(n0+i+1)+'.jpg',type:'image/jpeg',size:bl.size,_blob:bl}})}))
        .then(function(l){added=added.concat(l);draw()},function(){toast(L('تعذّر فتح الصورة.','Couldn’t open the photo.'))});
    }
    openSheet(h('h2',{text:L('الهوية','ID')}),
      h('p',{class:'small muted',text:L('تُحفظ على جهازك فقط، ويظهر الرقم مخفيًا حتى تضغط «إظهار».','Stored on your device only; the number stays hidden until you tap Show.')}),
      h('div',{class:'field'},h('span',{class:'lbl',text:L('النوع','Type')}),segOf([['national',L('هوية وطنية','National ID')],['passport',L('جواز سفر','Passport')]],o.type==='passport'?'passport':'national',function(v){o.type=v;draw()})),
      num[0],
      h('div',{class:'field'},h('span',{class:'lbl',text:L('صورة الهوية (الوجهين)','Photos (both sides)')}),
        h('div',{class:'wrap'},h('button',{type:'button',class:'btn sm primary',onclick:function(){pickFiles(true,addPics)}},svg('camera'),L('التقط صورة','Take a photo')),
          h('button',{type:'button',class:'btn sm',onclick:function(){pickFiles(false,addPics)}},svg('image'),L('من الصور','From photos'))),ph),
      h('div',{class:'row sticky'},
        idFilled(cardOf(forPid))?h('button',{type:'button',class:'btn ghost danger',onclick:function(){
          (cardOf(forPid).idDoc.photos||[]).forEach(function(f){delFile(f.id).catch(function(){})});
          delete cardOf(forPid).idDoc;closeSheet();commit();toast(L('حذفت الهوية','ID removed'));
        }},L('حذف','Delete')):h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          Promise.all(added.map(function(f){return putFile(f.id,f._blob)})).then(function(){
            removed.forEach(function(id){delFile(id).catch(function(){})});
            cardOf(forPid).idDoc={type:o.type==='passport'?'passport':'national',number:(o.number||'').replace(/\s+/g,'').trim(),
              photos:o.photos.concat(added.map(function(f){return {id:f.id,name:f.name,type:f.type,size:f.size}}))};
            closeSheet();commit();toast(L('حفظت الهوية','ID saved'));
          },function(){toast(L('تعذّر حفظ الصور على هذا الجهاز.','Couldn’t store the photos on this device.'))});
        }},L('حفظ','Save'))));
  }
  draw();
}
