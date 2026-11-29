/* ---------- emergency card ---------- */
var BLOOD=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
function cardFilled(c){c=c||cardOf(HP);return !!(c.name||c.blood||c.allergies||c.conditions||c.contactPhone)}
function cardBody(full){
  var c=cardOf(HP),meds=S.meds.filter(function(m){return active(m)&&(m.pid||'')===HP});
  var sub=[ageText(c.birth)||'',c.blood?L('فصيلة\u00a0الدم\u00a0','Blood type ')+ltr(c.blood):''].filter(Boolean).join(' · ');
  var list=h('div',{class:'ilist'});
  function row(k,v,red){if(v) list.appendChild(h('div',{class:'kvr'},h('div',{class:'k'+(red?' red':''),text:k}),typeof v==='string'?h('div',{class:'v',dir:'auto',text:v}):v))}
  row(L('الحساسية','Allergies'),c.allergies||L('لا يوجد','None known'),true);
  row(L('الأمراض المزمنة','Conditions'),c.conditions);
  if(meds.length) row(L('الأدوية الحالية','Current medicines'),h('ul',{class:'v vlist'},meds.map(function(m){return h('li',{dir:'auto'},h('b',{text:m.name}),m.detail?h('span',{dir:'auto',text:' '+m.detail}):null)})));
  row(L('ملاحظات','Notes'),c.notes);
  var files=HP?[]:S.hospitals.filter(function(x){return x.mrn}).map(function(x){return x.name+' '+x.mrn});
  var ins=c.ins||{};
  row(L('رقم الملف · التأمين','File no. · Insurance'),files.concat([[ins.company,ins.member].filter(Boolean).join(' ')]).filter(Boolean).join(' · '));
  var out=h('div',{class:'mid'+(full?' full':'')},
    h('div',{class:'mid-head'},h('span',{class:'mid-ic','aria-hidden':'true'},svg('medstar')),
      h('div',{style:'min-width:0'},h('div',{class:'mid-l',text:L('بطاقة الطوارئ','Emergency card')}),h('h2',{dir:'auto',text:c.name||pShort(HP)}),sub?h('div',{class:'sub',text:sub}):null)),
    list);
  if(c.contactName||c.contactPhone){
    out.appendChild(h('h3',{text:L('للتواصل في الطوارئ','Emergency contact')}));
    out.appendChild(h('div',{class:'ilist'},h('div',{class:'kvr row'},h('div',{style:'min-width:0'},h('div',{class:'v',dir:'auto',style:'font-weight:600',text:c.contactName||''}),c.contactPhone?h('div',{class:'k',dir:'ltr',style:'text-align:start',text:c.contactPhone}):null),
      c.contactPhone?h('a',{class:'callbtn',href:'tel:'+c.contactPhone.replace(/[^\d+]/g,''),'aria-label':L('اتصال بـ ','Call ')+(c.contactName||c.contactPhone)},svg('phone')):null)));
  }
  return out;
}
function openCardEdit(){
  var o=clone(cardOf(HP)),forPid=HP;
  function bloodSeg(){
    var seg=h('div',{class:'seg',role:'group',dir:'ltr'});
    [''].concat(BLOOD).forEach(function(b){seg.appendChild(h('button',{type:'button','aria-pressed':(o.blood||'')===b?'true':'false',onclick:function(e){
      o.blood=b;Array.prototype.forEach.call(seg.children,function(x){x.setAttribute('aria-pressed','false')});e.currentTarget.setAttribute('aria-pressed','true');
    }},b||L('غير معروفة','Unknown')))});
    return seg;
  }
  function birthField(){
    var yearOnly=/^\d{4}$/.test(o.birth||''),box=h('div',{class:'field'});
    function draw(){
      box.textContent='';
      var i=yearOnly?h('input',{type:'number',inputmode:'numeric',id:'c-birth',min:'1900',max:String(new Date().getFullYear()),value:/^\d{4}/.test(o.birth||'')?String(o.birth).slice(0,4):'',placeholder:'1985'})
        :h('input',{type:'date',id:'c-birth',max:today(),value:/^\d{4}-\d\d-\d\d$/.test(o.birth||'')?o.birth:''});
      i.addEventListener('input',function(){o.birth=i.value});
      box.appendChild(h('label',{for:'c-birth',text:yearOnly?L('سنة الميلاد','Birth year'):L('تاريخ الميلاد','Date of birth')}));box.appendChild(i);
      box.appendChild(h('button',{type:'button',class:'linkbtn',onclick:function(){yearOnly=!yearOnly;if(!yearOnly&&/^\d{4}$/.test(o.birth||'')) o.birth='';draw();var n=document.getElementById('c-birth');if(n) n.focus()}},
        yearOnly?L('أضف اليوم والشهر','Add day and month'):L('أعرف السنة فقط','I only know the year')));
    }
    draw();return box;
  }
  function f(id,key,label,ph,type){
    var i=type==='area'?h('textarea',{id:id,rows:'2',dir:'auto',placeholder:ph||''}):h('input',{type:type||'text',dir:type==='tel'?'ltr':'auto',inputmode:type==='tel'?'tel':null,id:id,value:o[key]||'',placeholder:ph||''});
    if(type==='area') i.value=o[key]||'';
    i.addEventListener('input',function(){o[key]=i.value});
    return h('div',{class:'field'},h('label',{for:id,text:label}),i);
  }
  var newPhoto=null,dropPhoto=false,pv=h('span',{class:'avatar me',style:'--c:var(--accent);width:72px;height:72px;font-size:30px','aria-hidden':'true',text:(o.name||'?').trim().charAt(0)});
  function showPv(u){pv.textContent='';pv.appendChild(h('img',{src:u,alt:''}))}
  if(o.photoId) fileUrl(o.photoId).then(function(u){if(u) showPv(u)}).catch(function(){});
  function gotPic(fs){var f=fs.filter(function(x){return /^image\//.test(x.type)})[0];if(!f) return;
    imgFromFile(f,800).then(function(bl){newPhoto=bl;dropPhoto=false;showPv(URL.createObjectURL(bl))},function(){toast(L('تعذّر فتح الصورة.','Couldn’t open the photo.'))})}
  openSheet(h('h2',{text:L('ملفي','My profile')}),
    h('p',{class:'small muted',text:L('هذه المعلومات تظهر في بطاقة الطوارئ، ويحتاجها المسعف أو الطبيب بسرعة. تُحفظ على جهازك فقط.','This also fills your emergency card, for a paramedic or doctor. It stays on your device.')}),
    h('div',{class:'pedit'},pv,h('div',{class:'wrap'},
      h('button',{type:'button',class:'btn sm',onclick:function(){pickFiles(true,gotPic)}},svg('camera'),L('التقط','Camera')),
      h('button',{type:'button',class:'btn sm',onclick:function(){pickFiles(false,gotPic)}},svg('image'),L('من الصور','Photos')),
      o.photoId?h('button',{type:'button',class:'btn sm ghost danger',onclick:function(){dropPhoto=true;newPhoto=null;pv.textContent=(o.name||'?').trim().charAt(0)}},L('إزالة','Remove')):null)),
    f('c-name','name',L('الاسم','Name')),
    h('div',{class:'two'},birthField(),
      h('div',{class:'field'},h('span',{class:'lbl',text:L('الجنس','Sex')}),(function(){
        var sg=h('div',{class:'seg',role:'group','aria-label':L('الجنس','Sex')});
        if(!o.sex&&forPid){var ps=sexOf(forPid);if(ps) o.sex=ps}
        [['m',L('ذكر','Male')],['f',L('أنثى','Female')]].forEach(function(x){sg.appendChild(h('button',{type:'button','aria-pressed':o.sex===x[0]?'true':'false',onclick:function(e){
          o.sex=o.sex===x[0]?'':x[0];Array.prototype.forEach.call(sg.children,function(b,i){b.setAttribute('aria-pressed',(i===0?'m':'f')===o.sex?'true':'false')});
        }},x[1]))});
        return sg;
      })())),
    h('p',{class:'hint',style:'margin-top:-6px',text:L('اختيار «أنثى» يُظهر متابعة الدورة والتبويض في «ملفي».','Choosing “Female” shows period and ovulation tracking in Profile.')}),
    h('div',{class:'field'},h('span',{class:'lbl',text:L('فصيلة الدم','Blood type')}),bloodSeg()),
    f('c-all','allergies',L('الحساسية','Allergies'),L('مثال: البنسلين، الفول السوداني','e.g. Penicillin, peanuts'),'area'),
    f('c-cond','conditions',L('الأمراض المزمنة','Conditions'),L('مثال: سكري النوع الثاني، ربو','e.g. Type 2 diabetes, asthma'),'area'),
    h('div',{class:'two'},f('c-cn','contactName',L('شخص للتواصل','Contact person')),f('c-cp','contactPhone',L('رقم جواله','Their phone'),'+','tel')),
    h('p',{class:'small muted',style:'margin:-6px 0 0',text:L('أي رقم من أي دولة. إذا كان من دولة أخرى فاكتبه برمز الدولة، مثل +44.','Any number from any country. If it is abroad, add the country code, like +44.')}),
    f('c-notes','notes',L('ملاحظات أخرى','Other notes'),L('مثال: لدي جهاز منظّم لضربات القلب','e.g. I have a pacemaker'),'area'),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        Object.keys(o).forEach(function(k){if(typeof o[k]==='string') o[k]=o[k].trim()});
        var old=o.photoId,save=newPhoto?(function(){var id=uid();return putFile(id,newPhoto).then(function(){o.photoId=id;if(old) delFile(old).catch(function(){})})})():Promise.resolve();
        if(dropPhoto&&old){delFile(old).catch(function(){});o.photoId=null}
        save.then(function(){setCard(forPid,o);closeSheet();commit();toast(L('حفظت ملفك','Profile saved'))},function(){toast(L('تعذّر حفظ الصورة على هذا الجهاز.','Couldn’t store the photo on this device.'))});
      }},L('حفظ','Save'))));
}
function cardView(root){
  if(!cardFilled(c)){
    root.appendChild(h('div',{class:'card empty'},h('p',{text:L('جهّز بطاقة فيها فصيلة دمك وحساسيتك وأمراضك وأدويتك ورقم للتواصل، لتعرضها بسرعة في الطوارئ.','Set up a card with your blood type, allergies, conditions, medicines and a contact number to show quickly in an emergency.')}),
      h('button',{type:'button',class:'btn primary',style:'margin-top:12px',onclick:openCardEdit},L('تجهيز البطاقة','Set up the card'))));
    return;
  }
  root.appendChild(cardBody(false));
  root.appendChild(h('div',{class:'two'},
    h('button',{type:'button',class:'btn primary',onclick:function(){openSheet(cardBody(true))}},L('عرض بخط كبير','Show large')),
    h('button',{type:'button',class:'btn',onclick:openCardEdit},L('تعديل','Edit'))));
}

