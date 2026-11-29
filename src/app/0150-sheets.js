/* ---------- sheets ---------- */
var sheet=document.getElementById('sheet'),panel=document.getElementById('panel'),lastFocus=null;
/* sheets opened from another sheet remember it, so «back» returns there; redraws of the same sheet don't */
var sheetStack=[],sheetRestoring=false,sheetNav=false,sheetKeyNext=null,sheetCurKey='';
function sheetTitle(){var t=panel.querySelector('.sh-head h2, h2');return t?t.textContent:''}
function openSheet(){
  var wasOpen=!sheet.hidden,oldKey=wasOpen?sheetCurKey:'',entry=wasOpen?{nodes:Array.prototype.slice.call(panel.childNodes),sy:panel.scrollTop,redraw:sheetRedraw,focus:lastFocus,key:sheetCurKey}:null;
  sheetRedraw=null;
  if(!wasOpen){lastFocus=document.activeElement;sheetStack=[]}
  panel.textContent='';
  for(var i=0;i<arguments.length;i++) add(panel,arguments[i]);
  var h2=panel.querySelector(':scope > h2'),bk=h('button',{type:'button',class:'sh-back','aria-label':L('رجوع','Back'),onclick:sheetBack},svg('chev','chev back'));
  if(h2){var hd=h('div',{class:'sh-head'});panel.insertBefore(hd,h2);hd.appendChild(bk);hd.appendChild(h2)}
  else if(panel.firstElementChild){
    var f0=panel.firstElementChild,cs=getComputedStyle(f0);
    if(cs.display==='flex'&&cs.flexDirection.indexOf('column')<0&&f0.querySelector('h2')){bk.classList.add('inrow');f0.insertBefore(bk,f0.firstChild)}
    else panel.insertBefore(h('div',{class:'sh-head only'},bk),f0);
  }
  var newKey=sheetKeyNext||sheetTitle();
  if(wasOpen&&!sheetRestoring&&entry&&(sheetNav||(oldKey&&oldKey!==newKey))) sheetStack.push(entry);
  sheetNav=false;sheetKeyNext=null;sheetCurKey=newKey;
  sheet.hidden=false;panel.scrollTop=0;
  document.body.style.overflow='hidden';
}
function sheetBack(){
  var e=sheetStack.pop();if(!e){closeSheet();return}
  if(pvId) stopPreview();
  if(e.redraw){sheetRestoring=true;try{e.redraw()}finally{sheetRestoring=false}}
  else{panel.textContent='';e.nodes.forEach(function(n){panel.appendChild(n)});sheetRedraw=null;sheetCurKey=e.key}
  panel.scrollTop=e.sy||0;
  var f=panel.querySelector('.sh-back');if(f) f.focus();
}
function closeSheet(){sheetRedraw=null;sheetStack=[];if(pvId) stopPreview();menuReturn=false;sheet.classList.remove('overdrawer');if(typeof closePicker==='function') closePicker();sheet.hidden=true;document.body.style.overflow=drawer.hidden?'':'hidden';F=null;if(lastFocus&&lastFocus.focus) try{lastFocus.focus()}catch(e){}}
sheet.addEventListener('click',function(e){if(e.target===sheet) closeSheet()});
(function(){
  var y0=null,x0=0,dy=0,drag=false;
  panel.addEventListener('touchstart',function(e){
    var t=e.target;
    if(panel.scrollTop>0||(t.closest&&t.closest('input,textarea,select,.zoom,.vstrip,.chips-row,canvas'))){y0=null;return}
    y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;drag=false;
  },{passive:true});
  panel.addEventListener('touchmove',function(e){
    if(y0===null) return;
    var d=e.touches[0].clientY-y0,dx=Math.abs(e.touches[0].clientX-x0);
    if(!drag&&(d<8||dx>d)) {if(d<0||dx>d) y0=null;return}
    drag=true;dy=Math.max(0,d);panel.style.transition='none';panel.style.transform='translateY('+dy+'px)';
  },{passive:true});
  panel.addEventListener('touchend',function(){
    if(y0===null) return;y0=null;
    panel.style.transition='transform .2s ease';
    if(drag&&dy>110){panel.style.transform='translateY(100%)';setTimeout(function(){panel.style.transform='';panel.style.transition='';closeSheet()},180)}
    else{panel.style.transform='';setTimeout(function(){panel.style.transition=''},220)}
    drag=false;
  });
})();
document.addEventListener('keydown',function(e){if(e.key!=='Escape') return;if(!document.getElementById('picker').hidden){document.getElementById('picker').hidden=true;e.preventDefault();return}if(!sheet.hidden){sheetBack();e.preventDefault()}});

function openRefill(m){
  var inp=h('input',{type:'number',id:'r-qty',inputmode:'decimal',min:'0',step:'any',placeholder:L('مثال: 30','e.g. 30')});
  var err=h('div',{class:'err',role:'alert'});
  openSheet(h('h2',{text:L('إعادة تعبئة ','Refill ')+iso(m.name)}),
    h('p',{class:'small muted',text:L('المتبقي الآن: ','Left now: ')+qty(m.form,m.stock||0)}),
    h('div',{class:'field'},h('label',{for:'r-qty',text:L('الكمية المضافة (','Amount added (')+unitWord(m.form)+')'}),inp),err,
    h('div',{class:'row'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',onclick:function(){
        var v=parseFloat(inp.value);
        if(!(v>0)){err.textContent=L('اكتب كمية أكبر من صفر.','Enter an amount above zero.');return}
        m.stock=Math.round(((m.stock||0)+v)*100)/100;closeSheet();commit();toast(L('أصبح المتبقي ','Now left: ')+qty(m.form,m.stock));
      }},L('إضافة','Add'))));
  setTimeout(function(){inp.focus()},50);
}

/* medication form */
var F=null;
function openForm(id,preset){
  var m=id?getMed(id):null;
  F=m?clone(m):newMed();
  if(!m) F.pid=tab==='health'?HP:(personF||'');
  if(preset&&preset.planId){var pl=getPlan(preset.planId);F.planId=preset.planId;if(pl&&pl.doctorId){F.doctorId=pl.doctorId;F.hospitalId=pl.hospitalId}}
  F._id=m?m.id:null;
  F._days=F.end?String(diffDays(F.start,F.end)+1):'';
  F._track=F.stock!==null;
  F._stock=F.stock!==null?String(F.stock):'';
  F._err='';
  F._scan={state:'idle'};
  F._more=!!(F._track||F.rxEnd||F.expiry||F.opened||F.note);F._step=1;
  F.ings=(F.ings||[]).map(function(g){return {n:g.n,d:g.d||''}});F._ingSrc='';
  if(preset&&preset.prn) F.freq.type='prn';
  F._back=preset&&preset.back||null;F._after=preset&&preset.after||null;F._hint=preset&&preset.hint||null;F._per=preset&&preset.per||0;F._hosp=preset&&preset.hosp||null;
  if(preset&&preset.draft){var dr=preset.draft;
    if(dr.name!=null) F.name=dr.name;if(dr.detail!=null) F.detail=dr.detail;if(dr.form&&FORMS[dr.form]) F.form=dr.form;
    if(dr.amount) F.amount=dr.amount; else if('amount' in dr) F.amount='';if(dr.prn){F.freq.type='prn'}F.times=[];
    if(dr.days) F._days=String(dr.days);if(dr.doctorId) F.doctorId=dr.doctorId;if(dr.pid!=null) F.pid=dr.pid;}
  warmOcr();
  drawForm(true);
}
function moreSummary(){
  var x=[];
  if(F._track) x.push(L('الكمية','Stock'));
  if(F.rxEnd) x.push(L('الوصفة','Prescription'));
  if(F.expiry) x.push(L('الصلاحية','Expiry'));
  if(F.note) x.push(L('ملاحظة','Note'));
  return x.length?x.join(L('، ',', ')):L('الكمية، الوصفة، الصلاحية، لمن، ملاحظة','Stock, prescription, expiry, who it’s for, note');
}
function drawForm(first){
  var scroll=panel.scrollTop;
  function bind(inp,key,num){inp.addEventListener('input',function(){F[key]=num?inp.value:inp.value})}
  var name=h('input',{type:'text',dir:'auto',id:'f-name',autocomplete:'off',value:F.name,placeholder:L('مثال: بنادول، ميتفورمين','e.g. Panadol, Metformin')});bind(name,'name');
  name.addEventListener('change',function(){if(!F.ings.length&&brandIngs(F.name)) drawForm()});
  var detail=h('input',{type:'text',dir:'auto',id:'f-detail',autocomplete:'off',value:F.detail,placeholder:L('مثال: 500 ملجم','e.g. 500 mg')});bind(detail,'detail');
  var amount=h('input',{type:'number',id:'f-amount',inputmode:'decimal',min:'0',step:'any',value:String(F.amount)});
  amount.addEventListener('input',function(){F.amount=amount.value});
  var note=h('textarea',{id:'f-note',rows:'2',placeholder:L('مثال: يُحفظ في الثلاجة','e.g. Keep in the fridge')});note.value=F.note;bind(note,'note');
  var start=h('input',{type:'date',id:'f-start',value:F.start});start.addEventListener('input',function(){F.start=start.value});
  var days=h('input',{type:'number',id:'f-days',inputmode:'numeric',min:'1',step:'1',value:F._days,placeholder:L('مستمر','Ongoing')});days.addEventListener('input',function(){F._days=days.value});
  var u=unitWord(F.form);
  var rxIn=h('input',{type:'date',id:'f-rx',value:F.rxEnd||''});rxIn.addEventListener('input',function(){F.rxEnd=rxIn.value||null});
  var expIn=h('input',{type:'month',id:'f-exp',value:F.expiry||''});expIn.addEventListener('input',function(){F.expiry=expIn.value||null});

  F.ings=F.ings||[];
  function addIng(v){
    var parts=String(v||'').split(/\s*[+،,]\s*/).map(parseIng).filter(Boolean);
    parts.forEach(function(g){if(!F.ings.some(function(x){return ingKey(x.n)===ingKey(g.n)})) F.ings.push(g)});
    F._ingSrc=F._ingSrc||'user';drawForm();setTimeout(function(){var e=document.getElementById('f-ing');if(e) e.focus()},0);
  }
  var ingIn=h('input',{type:'text',id:'f-ing',dir:'auto',autocomplete:'off',enterkeyhint:'done',placeholder:F.ings.length?L('مادة أخرى','Another one'):L('مثال: باراسيتامول 500 ملجم','e.g. Paracetamol 500 mg')});
  ingIn.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key==='+'||e.key===','||e.key==='،'){e.preventDefault();if(ingIn.value.trim()) addIng(ingIn.value)}});
  ingIn.addEventListener('blur',function(){if(ingIn.value.trim()){var v=ingIn.value;ingIn.value='';addIng(v)}});
  var ingBox=h('div',{class:'ingbox',onclick:function(e){if(e.target===ingBox) ingIn.focus()}});
  F.ings.forEach(function(g,i){ingBox.appendChild(h('span',{class:'ingchip'},h('span',{dir:'auto',text:g.n+(g.d?' '+g.d:'')}),
    h('button',{type:'button','aria-label':L('إزالة ','Remove ')+g.n,onclick:function(){F.ings.splice(i,1);drawForm()}},svg('x'))))});
  ingBox.appendChild(ingIn);
  var sug=!F.ings.length&&F.name.trim()?brandIngs(F.name):null;
  var fIss=ingIssues(curMeds().filter(function(m){return m.id!==F._id}),Object.assign({},F,{id:F._id||'new',ings:F.ings,pid:F.pid||'',times:F.times,freq:F.freq})).filter(function(x){return x.meds.some(function(m){return m.id===(F._id||'new')})});
  var ingField=h('div',{class:'field'},h('label',{for:'f-ing',text:L('المادة الفعالة (اختياري)','Active ingredient (optional)')}),ingBox,
    sug?h('button',{type:'button',class:'ingsug',onclick:function(){F.ings=sug.ids.map(function(k){return {n:ingLabel(k),d:sug.ids.length===1&&F.detail.trim()?F.detail.trim():''}});F._ingSrc=sug.partial?'partial':'list';drawForm()}},
      svg('spark'),h('span',null,L('اقتراح: ','Suggested: '),h('b',{text:sug.ids.map(ingLabel).join(' + ')})),h('span',{class:'ingsug-a',text:L('إضافة','Add')})):null,
    F.ings.length&&F._ingSrc&&F._ingSrc!=='user'?h('span',{class:'hint',style:'color:var(--accent)',text:{scan:L('قرأتها من صورة العلبة. راجعها.','Read from the box photo. Check them.'),list:L('من قائمة الأدوية الشائعة. راجعها مع العلبة.','From the common medicines list. Check against the box.'),partial:L('من قائمة الأدوية الشائعة، وقد تحتوي العلبة على مواد أخرى. راجعها.','From the common medicines list; the box may list more. Check it.')}[F._ingSrc]}):
      (F.ings.length?null:h('span',{class:'hint',text:L('تساعد على التنبيه إذا تكررت المادة نفسها في دواءين.','Helps warn you when two medicines share an ingredient.')})),
    fIss.map(function(x){var tx=issueText(x,F._id||'new');return h('div',{class:'ingwarn',role:'alert'},svg('alert'),h('div',null,h('b',{text:tx.title}),h('span',{text:tx.sub})))}));
  var openIn=h('input',{type:'date',id:'f-open',value:F.opened||'',max:today()});openIn.addEventListener('input',function(){F.opened=openIn.value||null;if(F.opened&&!F.after&&F.form==='drops'){F.after=28;drawForm()}});
  var afterSeg=h('div',{class:'seg wrapseg',role:'group','aria-label':L('الصلاحية بعد الفتح','Use-by after opening')});
  var aCustom=F.after&&!afterOpts().some(function(o){return o[0]===F.after});
  afterOpts().forEach(function(o){afterSeg.appendChild(h('button',{type:'button','aria-pressed':(!aCustom&&(F.after||0)===o[0])?'true':'false',onclick:function(){F.after=o[0]||null;drawForm()}},o[1]))});
  var aIn=h('input',{type:'number',id:'f-after',inputmode:'numeric',min:'1',step:'1',value:aCustom?String(F.after):'',placeholder:L('أيام أخرى','Other days'),style:'max-width:120px'});
  aIn.addEventListener('input',function(){var v=parseInt(aIn.value,10);F.after=v>0?v:null});
  var packBox=h('div',{class:'stack',style:'gap:12px'},
    h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'f-exp',text:L('صلاحية العبوة','Pack expires')}),expIn),h('div',{class:'field'},h('label',{for:'f-open',text:L('فُتحت في','Opened on')}),openIn)),
    h('div',{class:'field'},h('span',{class:'lbl',text:L('الصلاحية بعد الفتح','Use-by after opening')}),h('div',{class:'trow',style:'flex-wrap:wrap'},afterSeg,aIn),
      h('span',{class:'hint',text:L('مكتوبة في نشرة الدواء أو على العلبة، مثل قطرات العين والشراب والإنسولين.','It’s in the leaflet or on the box, for example eye drops, syrups and insulin.')})));
  var formSeg=h('div',{class:'formgrid',role:'group','aria-label':L('الشكل','Form')});
  Object.keys(FORMS).forEach(function(k){
    formSeg.appendChild(h('button',{type:'button','aria-pressed':F.form===k?'true':'false',onclick:function(){
      F.form=k;if(k==='syrup'&&+F.amount===1) F.amount=5;else if(k!=='syrup'&&+F.amount===5) F.amount=1;drawForm()}},formArt(k,F.form===k?(F.color||'#0b6b63'):'#7f9a95'),h('span',{text:FORMS[k].label})));
  });
  var freqSeg=segOf([['daily',L('يوميًا','Daily')],['weekdays',L('أيام محددة','Certain days')],['interval',L('كل عدة أيام','Every few days')],['prn',L('عند الحاجة','As needed')]],F.freq.type,function(v){F.freq.type=v;if(v!=='prn'&&!F.times.length) F.times=['08:00'];drawForm()});
  var freqExtra=null;
  if(F.freq.type==='weekdays'){
    freqExtra=h('div',{class:'seg',role:'group','aria-label':L('الأيام','Days')});
    WD.forEach(function(w,i){
      freqExtra.appendChild(h('button',{type:'button','aria-pressed':F.freq.days.indexOf(i)>=0?'true':'false',onclick:function(){
        var ix=F.freq.days.indexOf(i);if(ix>=0) F.freq.days.splice(ix,1);else F.freq.days.push(i);drawForm()}},w));
    });
  } else if(F.freq.type==='interval'){
    var ev=h('input',{type:'number',id:'f-every',inputmode:'numeric',min:'2',step:'1',value:String(F.freq.every),style:'max-width:110px'});
    ev.addEventListener('input',function(){F.freq.every=ev.value});
    freqExtra=h('div',{class:'trow'},h('label',{for:'f-every',class:'small',text:L('كل','Every')}),ev,h('span',{class:'small',text:L('أيام، بدءًا من تاريخ البداية','days, counting from the start date')}));
  }

  var timesBox=null;
  if(F.freq.type!=='prn'){
    var list=h('div',{class:'stack'});
    F.times.forEach(function(t,i){
      var inp=h('input',{type:'time',id:'f-time-'+i,value:t,'aria-label':L('الموعد ','Time ')+(i+1)});
      inp.addEventListener('input',function(){F.times[i]=inp.value});
      list.appendChild(h('div',{class:'trow'},inp,F.times.length>1?h('button',{type:'button',class:'btn sm','aria-label':L('حذف الموعد ','Remove time ')+(i+1),onclick:function(){F.times.splice(i,1);drawForm()}},L('حذف','Delete')):null));
    });
    timesBox=h('div',{class:'field'},h('span',{class:'lbl',text:L('المواعيد','Times')}),
      h('div',{class:'seg',role:'group','aria-label':L('اختيار سريع','Quick pick')},
        [[['08:00'],L('مرة','Once')],[['08:00','20:00'],L('مرتين','Twice')],[['08:00','14:00','20:00'],L('3 مرات','3 times')],[['06:00','12:00','18:00','00:00'],L('كل 6 ساعات','Every 6 hours')]].map(function(p){
          return h('button',{type:'button','aria-pressed':JSON.stringify(F.times)===JSON.stringify(p[0])?'true':'false',onclick:function(){F.times=p[0].slice();drawForm()}},p[1]);
        })),
      list,
      h('button',{type:'button',class:'btn ghost',style:'align-self:flex-start',onclick:function(){F.times.push('12:00');drawForm()}},svg('plus'),L('إضافة موعد','Add a time')));
  }

  var stockBox=null;
  if(F._track){
    var st=h('input',{type:'number',id:'f-stock',inputmode:'decimal',min:'0',step:'any',value:F._stock,placeholder:L('مثال: 30','e.g. 30')});
    st.addEventListener('input',function(){F._stock=st.value});
    var ra=h('input',{type:'number',id:'f-refill',inputmode:'decimal',min:'0',step:'any',value:String(F.refillAt)});
    ra.addEventListener('input',function(){F.refillAt=ra.value});
    stockBox=h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'f-stock',text:L('الكمية المتوفرة (','Amount on hand (')+u+')'}),st),
      h('div',{class:'field'},h('label',{for:'f-refill',text:L('نبّهني عند بقاء','Warn me when left')}),ra));
  }

  var whoField=S.people.length?pickField('f-who',L('لمن الدواء؟','Who is it for?'),pShort(F.pid||''),'',function(){choosePerson(L('لمن الدواء؟','Who is it for?'),F.pid||'',function(v){F.pid=v;drawForm()})}):null;
  var planField=(S.plans.length||F.planId)?(function(){var pl=getPlan(F.planId);return pickField('f-plan',L('الخطة العلاجية','Treatment plan'),pl?pl.name:L('بدون','None'),pl&&pl.conds&&pl.conds.length?pl.conds.join('، '):'',function(){
      choosePlan(F.planId,function(v){F.planId=v;var p2=getPlan(v);if(p2&&p2.doctorId&&!F.doctorId){F.doctorId=p2.doctorId;F.hospitalId=p2.hospitalId}drawForm()});
    })})():null;
  var S1=[!F._id?pregFormNote(F.pid):null,scanBox(),
    h('div',{class:'field'},h('label',{for:'f-name',text:L('اسم الدواء','Medicine name')}),name),
    ingField,
    h('div',{class:'field'},h('span',{class:'lbl',text:L('الشكل','Form')}),formSeg),
    h('div',{class:'two'},
      h('div',{class:'field'},h('label',{for:'f-amount',text:L('الكمية في الجرعة (','Amount per dose (')+u+')'}),amount),
      h('div',{class:'field'},h('label',{for:'f-detail',text:L('التركيز (اختياري)','Strength (optional)')}),detail))];
  var S2=[F.contra?h('div',{class:'field'},h('span',{class:'lbl',text:L('التكرار','How often')}),h('div',{class:'ct-formnote'},h('span',{text:F.freq.type==='cycle'?packText(F):everyText(F.freq.every)}),
      h('button',{type:'button',class:'btn sm',onclick:function(){var k=F.contra,p2=F.pid;closeSheet();openContra(k,p2)}},L('تعديل الوسيلة','Edit the method')))):h('div',{class:'field'},h('span',{class:'lbl',text:L('التكرار','How often')}),freqSeg,freqExtra),
    timesBox,
    F.freq.type==='prn'?null:h('div',{class:'field'},h('span',{class:'lbl',text:L('مع الأكل','With food')}),segOf([['any',L('أي وقت','Any time')],['before',L('قبل','Before')],['with',L('مع','With')],['after',L('بعد','After')]],F.food,function(v){F.food=v;drawForm()})),
    F.freq.type==='prn'?null:h('div',{class:'field'},h('span',{class:'lbl',text:L('التذكير','Reminder')}),
      segOf([['',L('تنبيه','Notification')],['call',L('اتصال','Call')],['off',L('بدون','None')]],F.alert||'',function(v){F.alert=v;drawForm()}),
      h('span',{class:'hint',text:alertHint(F.alert||'')+(S.settings.remind?'':L(' (التذكير متوقف بالكامل من الإعدادات)',' (all reminders are off in Settings)'))}),
      F.alert==='call'&&NB&&(function(){try{return !NB.fullScreenOk()}catch(e){return false}})()?alertBox('warn',L('شاشة الرنين غير مسموحة','The ringing screen isn’t allowed'),L('سيصلك إشعار بدلًا من الرنين.','It will arrive as a notification instead.'),L('السماح','Allow'),function(){try{NB.openFullScreenSettings()}catch(e){}}):null)];
  var S3=[h('div',{class:'two'},
      h('div',{class:'field'},h('label',{for:'f-start',text:L('تاريخ البداية','Start date')}),start),
      h('div',{class:'field'},h('label',{for:'f-days',text:L('مدة العلاج (أيام)','Course (days)')}),days)),
    h('p',{class:'hint',style:'margin-top:-10px',text:L('اترك المدة فارغة إذا كان الدواء مستمرًا.','Leave the length empty if it’s ongoing.')}),
    doctorField(),planField,whoField,
    F._id?null:h('details',{class:'packdet',open:F._packOpen||!!(F.expiry||F.opened)?'':null,ontoggle:function(e){F._packOpen=e.target.open}},h('summary',null,L('العبوة: الصلاحية وتاريخ الفتح','The pack: expiry and opened date'),h('span',{class:'small muted',text:L(' (اختياري)',' (optional)')})),packBox)];
  var err=h('div',{class:'err',role:'alert',text:F._err});
  if(!F._id){
    var step=F._step||1;
    var titles=['',L('ما الدواء؟','What is the medicine?'),L('متى تأخذه؟','When do you take it?'),L('ما المدة؟','For how long?')];
    var body=step===1?S1.concat(scanMode?[]:[photoField()]):(step===2?S2:S3);
    if(step===3) body=[formSummary()].concat(body);
    if(F._hint&&step<3){
      var sugg=step===2&&F._per&&RX_TIMES[F._per]&&!F.times.filter(Boolean).length?h('button',{type:'button',class:'btn sm soft',style:'margin-top:6px',onclick:function(){F.times=RX_TIMES[F._per].slice();drawForm()}},L('اقترح ','Suggest ')+RX_TIMES[F._per].map(fmtTime).join(L(' و',' and ')),h('span',{class:'small',text:L(' (راجعها)',' (check them)')})):null;
      body=[h('div',{class:'rxhint'},h('b',{text:F._hint[0]}),F._hint[1]&&step===2?h('div',{text:F._hint[1]}):null,sugg)].concat(body);
    }
    openSheet(
      h('div',{class:'row'},h('h2',{text:titles[step]}),h('span',{class:'steps',text:step+L(' من 3',' of 3')})),
      h('div',{class:'stepbar'},[1,2,3].map(function(i){return h('span',{class:i<=step?'on':null})})),
      body,err,
      h('div',{class:'row sticky'},
        h('button',{type:'button',class:'btn',onclick:function(){if(step===1){if(F._back) F._back(); else closeSheet()} else {F._step=step-1;F._err='';drawForm()}}},step===1?L('إلغاء','Cancel'):L('رجوع','Back')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
          if(step<3){var e2=formErrors(step);if(e2){F._err=e2;drawForm();return}F._step=step+1;F._err='';drawForm();panel.scrollTop=0}
          else saveForm();
        }},step<3?L('التالي','Next'):L('حفظ','Save'))));
  } else {
    openSheet(
      h('div',{style:'display:flex;gap:12px;align-items:center'},medThumb(F,44),h('h2',{dir:'auto',text:F.name||L('تعديل الدواء','Edit medicine')})),
      S1,S2,S3,
      h('button',{type:'button',class:'lrow morebtn','aria-expanded':F._more?'true':'false',onclick:function(){F._more=!F._more;drawForm()}},
        h('span',null,h('span',{class:'pl',text:L('تفاصيل إضافية','More details')}),h('span',{class:'ps',text:moreSummary()})),svg('chev','chev'+(F._more?' open':''))),
      F._more?h('div',{class:'stack'},
        photoField(),
        h('label',{class:'switch',for:'f-track'},L('تتبّع الكمية المتبقية','Track how much is left'),h('input',{type:'checkbox',id:'f-track',checked:F._track,onchange:function(e){F._track=e.target.checked;drawForm()}})),
        stockBox,
        h('div',{class:'field'},h('label',{for:'f-rx',text:L('تنتهي الوصفة في','Prescription ends')}),rxIn),
        packBox,
        h('div',{class:'field'},h('label',{for:'f-note',text:L('ملاحظة','Note')}),note)):null,
      err,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:function(){if(F._back) F._back(); else closeSheet()}},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:saveForm},L('حفظ','Save')))
    );
  }
  if(!first) panel.scrollTop=scroll;
}
function formErrors(step){
  var amount=parseFloat(F.amount),every=parseInt(F.freq.every,10),daysN=F._days===''?null:parseInt(F._days,10);
  var times=F.times.filter(Boolean);
  var stock=F._track?parseFloat(F._stock):null;
  if(!step||step===1){
    if(!F.name.trim()) return L('اكتب اسم الدواء.','Enter the medicine name.');
    if(!(amount>0)) return L('اكتب كمية الجرعة، أكبر من صفر.','Enter the dose amount, above zero.');
  }
  if(!step||step===2){
    if(F.freq.type!=='prn'&&!times.length) return L('أضف موعدًا واحدًا على الأقل.','Add at least one time.');
    if(F.freq.type==='weekdays'&&!F.freq.days.length) return L('اختر يومًا واحدًا على الأقل.','Choose at least one day.');
    if(F.freq.type==='interval'&&!(every>=2)) return L('اكتب عدد أيام التكرار، يومان أو أكثر.','Enter how many days apart, 2 or more.');
  }
  if(!step||step===3){
    if(!/^\d{4}-\d\d-\d\d$/.test(F.start)) return L('اختر تاريخ البداية.','Choose the start date.');
    if(daysN!==null&&!(daysN>=1)) return L('مدة العلاج يجب أن تكون يومًا واحدًا أو أكثر، أو اتركها فارغة.','The course length must be 1 day or more, or leave it empty.');
    if(F._track&&!(stock>=0)) return L('اكتب الكمية المتوفرة، أو أوقف تتبّع الكمية.','Enter the amount on hand, or turn off tracking.');
    if(F.expiry&&!/^\d{4}-\d\d$/.test(F.expiry)) return L('اختر شهر انتهاء الصلاحية.','Choose the expiry month.');
    if(F.opened&&F.opened>today()) return L('تاريخ الفتح لا يكون في المستقبل.','The opened date can’t be in the future.');
    if(F.after&&!F.opened) return L('اختر تاريخ فتح العبوة ليُحسب آخر يوم للاستخدام.','Choose when the pack was opened so the last day can be worked out.');
  }
  return '';
}
/* the last step starts with what was entered, so it is checked once before saving */
function formSummary(){
  var ts=(F.times||[]).filter(Boolean).slice().sort(),pm={name:F.name,form:F.form,amount:parseFloat(F.amount)||0,detail:F.detail,food:F.food||'any',freq:F.freq,times:ts,start:F.start||today()};
  function row(label,val,step,extra){return h('div',{class:'fs-row'},h('span',{class:'fs-k',text:label}),h('span',{class:'fs-v'},h('span',{dir:'auto',text:val}),extra||null),
    h('button',{type:'button',class:'fs-e','aria-label':L('تعديل ','Edit ')+label,onclick:function(){F._step=step;F._err='';drawForm()}},L('تعديل','Edit')))}
  var times=F.freq.type==='prn'?null:h('span',{class:'tchips'},ts.map(function(t){return h('span',{class:'tchip plain',text:fmtTime(t)})}));
  return h('section',{class:'fsum','aria-label':L('ملخص الدواء','Medicine summary')},
    h('div',{class:'fs-h'},h('span',{class:'medic',style:'background:'+(F.color||'#0b6b63')+'1f'},formArt(F.form,F.color)),
      h('span',{class:'info'},h('b',{dir:'auto',text:F.name||L('دواء بلا اسم','Unnamed medicine')}),F.detail?h('span',{class:'sub',dir:'auto',text:F.detail}):null)),
    row(L('الجرعة','Dose'),[qty(F.form,pm.amount),pm.food!=='any'?FOOD[pm.food]:''].filter(Boolean).join(' · '),1),
    row(L('المواعيد','Times'),schedText(pm),2,times));
}
function saveForm(){
  var amount=parseFloat(F.amount),every=parseInt(F.freq.every,10),daysN=F._days===''?null:parseInt(F._days,10);
  var times=F.times.filter(Boolean).filter(function(t,i,a){return a.indexOf(t)===i}).sort();
  var stock=F._track?parseFloat(F._stock):null,refill=parseFloat(F.refillAt);
  var e=formErrors(0);
  if(e){F._err=e;drawForm();var er=panel.querySelector('.err');if(er) er.scrollIntoView({block:'center'});return}
  var m={id:F._id||F.id,name:F.name.trim(),form:F.form,amount:amount,detail:F.detail.trim(),times:F.freq.type==='prn'?[]:times,
    freq:F.contra?normFreq(F.freq):{type:F.freq.type,days:F.freq.days.slice().sort(),every:every>=2?every:2},contra:F.contra||null,start:F.start,end:daysN?addDays(F.start,daysN-1):null,
    food:F.food,stock:F._track?Math.round(stock*100)/100:null,refillAt:refill>=0?refill:5,pid:F.pid||'',photoId:F._photoRemoved?null:(F.photoId||null),note:F.note.trim(),color:F.color,off:F.off||[],demo:false,
    doctorId:F.doctorId||labelDoctor(),hospitalId:F.hospitalId||labelHosp(),planId:F.planId||null,rxEnd:F.rxEnd||null,expiry:F.expiry||null,opened:F.opened||null,after:F.opened&&F.after?F.after:null,ings:(F.ings||[]).filter(function(g){return g&&g.n}),gone:false,rmd:F.rmd||'ask',alert:F.alert||''};
  var ix=-1;S.meds.forEach(function(x,i){if(x.id===m.id) ix=i});
  if(ix>=0&&S.meds[ix].stopped&&S.meds[ix].end===m.end) m.stopped=S.meds[ix].stopped;
  if(ix>=0){
    m.tHist=Engine.histAfterEdit(S.meds[ix],m.times,addDays(today(),-1));
  }
  var oldPhoto=ix>=0?S.meds[ix].photoId:null,blob=F._photoBlob,after=F._after,back=F._back;
  if(ix<0&&F._hosp&&!m.hospitalId) m.hospitalId=F._hosp();
  function finish(){
    if(ix>=0) S.meds[ix]=m; else S.meds.push(m);
    if(m.contra&&S.cycles[m.contra]&&S.cycles[m.contra].contra&&m.times[0]) S.cycles[m.contra].contra.time=m.times[0];
    if(oldPhoto&&oldPhoto!==m.photoId) delFile(oldPhoto).catch(function(){});
    closeSheet();S.settings.onboarded=true;commit();syncMedPhoto(m);
    toast(ix<0?L('أضفت ','Added ')+iso(m.name):L('حفظت التعديلات','Changes saved'));
    if(after) after(m); else if(back) back();
  }
  if(blob){var pidf=uid();putFile(pidf,blob).then(function(){m.photoId=pidf;finish()},function(){finish()})} else finish();
}

