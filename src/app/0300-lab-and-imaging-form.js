/* ---------- lab and imaging form ---------- */
function openLab(id,preset,opts){
  var x=id?byId(S.labs,id):null;
  var o=x?clone(x):{kind:preset||'lab',title:(opts&&opts.title)||'',date:today(),hospitalId:(opts&&opts.hospitalId)||null,doctorId:(opts&&opts.doctorId)||null,result:'',files:[]};
  o.files=o.files||[];
  var added=[],removed=[],busy=false,reading=null,readMsg='',filled=[],newHosp='',checked=false;
  function canRead(){return !!scanMode}
  function autoRead(blob){
    if(!canRead()&&!isPdf(blob)) return;
    reading='run';readMsg=scanMode==='ocr'&&!ocrWorker?L('جارٍ تجهيز القارئ لأول مرة…','Preparing the reader for the first time…'):L('جارٍ قراءة التقرير…','Reading the report…');draw();
    readReportAny(blob).then(function(r){
      if(!F2) return;
      applyRead(r);
    },function(e){reading='fail';readMsg=e&&e.userMsg?e.userMsg:L('تعذّرت قراءة الملف. املأ الحقول يدويًا.','Couldn’t read the file. Fill the fields in yourself.');draw()});
  }
  function applyRead(r){
      filled=[];
      if(r.kind&&!o.title.trim()){o.kind=r.kind}
      if(r.title&&!o.title.trim()){o.title=knownTitle(r.title);filled.push(L('الاسم','name'))}
      if(r.date&&(o.date===today()||!o.date)&&r.date!==o.date){o.date=r.date;filled.push(L('التاريخ','date'))}
      if(!o.hospitalId&&!newHosp){
        if(r.hospitalId){o.hospitalId=r.hospitalId;filled.push(L('المستشفى','hospital'))}
        else if(r.hospitalName){newHosp=r.hospitalName;filled.push(L('المستشفى (جديد)','hospital (new)'))}
      }
      if(r.doctorId&&!o.doctorId){o.doctorId=r.doctorId;filled.push(L('الطبيب','doctor'))}
      if(r.result&&!(o.result||'').trim()){o.result=r.result;filled.push(L('النتائج','results'))}
      if(r.mrn){o._mrn=r.mrn;filled.push(L('رقم الملف ','file no. ')+r.mrn)}
      reading=filled.length?'done':'none';draw();
  }
  var F2=true,addFilesRef=null;
  /* tests of this kind done before, newest first: a repeat test is picked, not typed again */
  function past(){return labGroups(S.labs.filter(function(l){return mine(l)&&l.kind===o.kind}))}
  // the same test under the name it already has, so its results line up in one timeline
  function knownTitle(t){var gs=past(),n=normTitle(t);for(var i=0;i<gs.length;i++) if(n&&normTitle(gs[i].title)===n) return gs[i].title;return t}
  var editName=false;
  function pickTitle(){
    var gs=past();
    openPicker({title:o.kind==='lab'?L('أي تحليل؟','Which test?'):L('أي أشعة؟','Which scan?'),cur:o.title,
      options:gs.map(function(g){var n=g.items.length;return {v:g.title,label:g.title,sub:L('آخر مرة ','Last ')+fmtDate(g.last,{day:'numeric',month:'short',year:'numeric'})+(n>1?' · '+timesDone(n):'')}}),
      onPick:function(v){
        o.title=v;
        // a repeat usually goes to the same place: fill hospital and doctor from last time when empty
        var g=gs.filter(function(y){return y.title===v})[0],last=g&&g.items[0];
        if(last&&!o.hospitalId&&!newHosp&&last.hospitalId) o.hospitalId=last.hospitalId;
        if(last&&!o.doctorId&&last.doctorId) o.doctorId=last.doctorId;
        draw();
      },
      add:{label:o.kind==='lab'?L('تحليل جديد باسم آخر','A new test name'):L('أشعة جديدة باسم آخر','A new scan name'),draw:function(panel,done,back){
        var a=inField('l-title',o.kind==='lab'?L('اسم التحليل','Test name'):L('اسم الأشعة','Scan name'),o.title||'',o.kind==='lab'?L('مثال: صورة دم كاملة، السكر التراكمي','e.g. Complete blood count, HbA1c'):L('مثال: أشعة صدر، رنين للركبة','e.g. Chest X-ray, knee MRI')),err=h('div',{class:'err',role:'alert'});
        panel.appendChild(h('div',{class:'stack'},a[0],err,h('div',{class:'row'},
          h('button',{type:'button',class:'btn',onclick:back},L('رجوع','Back')),
          h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
            var v=a[1].value.trim();if(!v){err.textContent=L('اكتب الاسم.','Enter the name.');return}
            o.title=knownTitle(v);done(undefined);draw();
          }},L('تم','Done')))));
        setTimeout(function(){a[1].focus()},50);
      }}});
    // nothing done before: go straight to typing the name
    if(!gs.length){pkOpt._adding=true;drawPicker()}
  }
  function draw(){
    var tt=h('input',{type:'text',dir:'auto',id:'l-title',value:o.title,placeholder:o.kind==='lab'?L('مثال: صورة دم كاملة، السكر التراكمي','e.g. Complete blood count, HbA1c'):L('مثال: أشعة صدر، رنين للركبة','e.g. Chest X-ray, knee MRI')});tt.addEventListener('input',function(){o.title=tt.value});
    var dt=h('input',{type:'date',id:'l-date',value:o.date});dt.addEventListener('input',function(){o.date=dt.value});
    var rs=h('textarea',{id:'l-res',rows:'4',dir:'auto',placeholder:L('النتيجة أو ملخص التقرير','The result or report summary')});rs.value=o.result||'';rs.addEventListener('input',function(){o.result=rs.value});
    var files=h('div',{class:'wrap'});
    o.files.concat(added).forEach(function(a){
      files.appendChild(attachThumb(a,function(){
        if(a._blob) added=added.filter(function(y){return y!==a}); else {o.files=o.files.filter(function(y){return y.id!==a.id});removed.push(a.id)}
        draw();
      }));
    });
    var err=h('div',{class:'err',role:'alert'});
    addFilesRef=addFiles;
    function addFiles(fs){
      busy=true;draw();
      Promise.all(fs.map(function(f){
        if(/^image\//.test(f.type)) return imgFromFile(f,2400).then(function(b){return {id:uid(),name:f.name&&!/^image\.|^photo_\d+|^\d+/.test(f.name)?f.name.replace(/\.\w+$/,'.jpg'):L('صورة','Photo')+' '+(o.files.length+added.length+1)+'.jpg',type:'image/jpeg',size:b.size,_blob:b}});
        if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
          if(f.size>20*1024*1024) return Promise.reject(new Error('big'));
          return Promise.resolve({id:uid(),name:f.name||'report.pdf',type:'application/pdf',size:f.size,_blob:f});
        }
        return Promise.reject(new Error('type'));
      })).then(function(list){
        added=added.concat(list);busy=false;
        if(opts&&opts.read){var pre=opts.read;opts.read=null;applyRead(pre);return}
        var img=list.filter(function(a){return /^image\//.test(a.type)})[0]||list.filter(function(a){return a.type==='application/pdf'})[0];
        if(img&&(!o.title.trim()||!(o.result||'').trim())) autoRead(img._blob); else draw();
      },function(e){
        busy=false;draw();
        var er=panel.querySelector('.err');if(er) er.textContent=e&&e.message==='big'?L('الملف أكبر من 20 ميجابايت.','The file is larger than 20 MB.'):L('أرفق صورة أو ملف PDF.','Attach a photo or a PDF file.');
      });
    }
    var imgs=o.files.concat(added).filter(function(a){return /^image\//.test(a.type)});
    var status=null;
    if(reading==='run') status=h('div',{class:'scan'},h('div',{style:'display:flex;gap:10px;align-items:center'},h('span',{class:'spin','aria-hidden':'true'}),h('span',{text:readMsg})));
    else if(reading==='done') status=h('div',{class:'scan'},h('div',{style:'font-weight:600',text:L('عبّأت من الملف: ','Filled from the file: ')+filled.join(L('، ',', '))}),h('div',{class:'hint',text:L('راجعها قبل الحفظ.','Check them before saving.')}));
    else if(reading==='none') status=h('div',{class:'scan'},h('div',{class:'small',text:L('لم أجد معلومات واضحة في الصورة. املأها يدويًا أو صوّر التقرير بإضاءة أوضح.','No clear details in the photo. Fill them in or retake it in better light.')}));
    else if(reading==='fail') status=h('div',{class:'scan'},h('div',{class:'small',text:readMsg}));
    var hs=getHosp(o.hospitalId),d=getDoc(o.doctorId);
    openSheet(h('h2',{text:x?L('تعديل','Edit'):(o.kind==='lab'?L('تحليل جديد','New lab test'):L('أشعة جديدة','New scan'))}),
      h('div',{class:'field'},
        h('span',{class:'lbl',text:L('صورة التقرير','Report photo')}),
        canRead()&&!x?h('span',{class:'hint',text:L('صوّر التقرير وسأملأ الحقول منه.','Photograph the report and I’ll fill the fields from it.')}):null,
        h('div',{class:'wrap'},
          h('button',{type:'button',class:'btn sm primary',disabled:busy||reading==='run',onclick:function(){pickFiles(true,addFiles)}},svg('camera'),L('التقط صورة','Take a photo')),
          h('button',{type:'button',class:'btn sm',disabled:busy||reading==='run',onclick:function(){pickFiles(false,addFiles)}},svg('image'),L('صورة أو PDF','Photo or PDF')),
          imgs.length&&canRead()&&reading!=='run'?h('button',{type:'button',class:'btn sm ghost',onclick:function(){
            var a=imgs[imgs.length-1];
            if(a._blob) autoRead(a._blob); else getFile(a.id).then(function(b){if(b) autoRead(b)});
          }},L('اقرأ من الصورة','Read from photo')):null),
        busy?h('div',{class:'small muted',style:'display:flex;gap:8px;align-items:center'},h('span',{class:'spin','aria-hidden':'true'}),L('جارٍ تجهيز الملف…','Preparing the file…')):null,
        files),
      status,
      segOf([['lab',L('تحليل','Lab test')],['scan',L('أشعة','Imaging')]],o.kind,function(v){o.kind=v;draw()}),
      past().length&&!editName?pickField('l-name',o.kind==='lab'?L('التحليل','Test'):L('الأشعة','Scan'),o.title,
        o.title?(past().some(function(g){return g.title===o.title})?L('أجريته سابقًا، وستُضاف النتيجة إلى سجلّه','Done before, this result joins its timeline'):L('اسم جديد','New name')):(o.kind==='lab'?L('من تحاليلك السابقة أو اسم جديد','From your previous tests, or a new name'):L('من أشعتك السابقة أو اسم جديد','From your previous scans, or a new name')),pickTitle)
        :h('div',{class:'field'},h('label',{for:'l-title',text:L('اسم التحليل أو الأشعة','Test or scan name')}),tt),
      past().length&&o.title&&!editName?h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start;margin-top:-8px',onclick:function(){editName=true;draw();setTimeout(function(){var x=document.getElementById('l-title');if(x){x.focus();try{x.setSelectionRange(x.value.length,x.value.length)}catch(e){}}},50)}},svg('pencil'),L('تعديل الاسم','Edit the name')):null,
      past().length&&editName?h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start;margin-top:-8px',onclick:function(){editName=false;draw()}},o.kind==='lab'?L('اختر من تحاليلك السابقة','Pick from your previous tests'):L('اختر من أشعتك السابقة','Pick from your previous scans')):null,
      h('div',{class:'field'},h('label',{for:'l-date',text:L('التاريخ','Date')}),dt),
      pickField('l-hosp',L('المستشفى أو المختبر','Hospital or lab'),hs?hs.name:(newHosp?newHosp:L('بدون','None')),newHosp&&!hs?L('جديد، يُضاف عند الحفظ','New, added when you save'):'',function(){
        chooseHospital(L('المستشفى أو المختبر','Hospital or lab'),o.hospitalId,function(hid){o.hospitalId=hid;newHosp='';draw()});
      }),
      pickField('l-doc',L('الطبيب الذي طلبه','Requested by'),d?docName(d):L('بدون','None'),d?d.specialty:'',function(){
        chooseDoctor(L('الطبيب الذي طلبه','Requested by'),o.doctorId,o.hospitalId,function(did,hid){o.doctorId=did;if(did&&hid&&!o.hospitalId){o.hospitalId=hid;newHosp=''}draw()});
      }),
      h('div',{class:'field'},h('label',{for:'l-res',text:L('النتيجة','Result')}),rs),
      h('span',{class:'hint',text:L('الملفات محفوظة على هذا الجهاز، ويمكنك تضمينها في النسخة الاحتياطية.','Files stay on this device; you can include them in the backup file.')}),
      filled.length?h('div',{class:'labcheck'+(checked?' ok':'')},h('div',{class:'lc-t'},h('b',{text:L('تحقق من التقرير الأصلي','Check the original report')}),
        h('span',{text:L('تأكد من اسم المريض والتاريخ والقيم والوحدات والنطاق الطبيعي. القراءة الآلية قد تخطئ، وليست تشخيصًا طبيًا.','Check the patient name, date, values, units and reference ranges. Automatic reading can be wrong and is not a medical diagnosis.')})),
        h('label',{class:'switch',for:'lab-chk'},L('راجعت البيانات مع التقرير الأصلي','I checked the data against the original report'),h('input',{type:'checkbox',id:'lab-chk',checked:checked,onchange:function(e){checked=e.target.checked;draw()}}))):null,
      err,
      x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){
        F2=false;closeSheet();
        undoable(L('حذفت ','Deleted ')+x.title,function(){S.labs=S.labs.filter(function(y){return y.id!==x.id})},(x.files||[]).map(function(f){return f.id}));
      }},L('حذف','Delete')):null,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:function(){F2=false;closeSheet()}},L('إلغاء','Cancel')),
        h('button',{type:'button',class:'btn primary',style:'flex:1',disabled:busy||reading==='run',onclick:function(){
          if(!o.title.trim()){err.textContent=L('اكتب اسم التحليل أو الأشعة.','Enter the test or scan name.');return}
          if(!/^\d{4}-\d\d-\d\d$/.test(o.date)){err.textContent=L('اختر التاريخ.','Choose the date.');return}
          if(filled.length&&!checked){err.textContent=L('راجع البيانات مع التقرير الأصلي، ثم فعّل «راجعت البيانات».','Check the data against the original report, then switch on “I checked the data”.');var lc=document.getElementById('lab-chk');if(lc) lc.focus();return}
          busy=true;
          Promise.all(added.map(function(a){return putFile(a.id,a._blob)})).then(function(){
            removed.forEach(function(fid){delFile(fid).catch(function(){})});
            var hid=o.hospitalId;
            if(!hid&&newHosp.trim()){var nh={id:uid(),name:newHosp.trim(),city:'',phone:'',note:''};S.hospitals.push(nh);hid=nh.id}
            if(o._mrn&&getHosp(hid)&&!getHosp(hid).mrn) getHosp(hid).mrn=o._mrn;
            var v={kind:o.kind,title:o.title.trim(),date:o.date,hospitalId:hid||null,doctorId:o.doctorId||null,result:(o.result||'').trim(),values:o.kind==='lab'?parseValues(o.result):[],
              files:o.files.concat(added.map(function(a){return {id:a.id,name:a.name,type:a.type,size:a.size}}))};
            v.files=v.files.map(function(a,i){var c=Object.assign({},a),n=plainFileName(a,v.title,v.date);c.name=v.files.length>1&&n!==a.name?n.replace(/(\.[a-z0-9]+)$/i,' ('+(i+1)+')$1'):n;return c});
            if(x) Object.assign(x,v); else {v.id=uid();v.pid=HP;S.labs.push(v)}
            F2=false;closeSheet();commit();toast(x?L('حفظت التعديلات','Changes saved'):L('أضفت ','Added ')+v.title);
          },function(){
            busy=false;draw();var er=panel.querySelector('.err');if(er) er.textContent=L('تعذّر حفظ المرفقات على هذا الجهاز. حاول مرة أخرى أو احفظ بدونها.','Couldn’t store the attachments on this device. Try again or save without them.');
          });
        }},L('حفظ','Save'))));
  }
  draw();
  if(opts&&opts.files&&opts.files.length&&addFilesRef) addFilesRef(opts.files.map(function(f){return f.blob instanceof File?f.blob:new File([f.blob],f.name||(isPdf(f)?'report.pdf':'image.jpg'),{type:f.type})}));
}
var labKind='all',labHosp='';
var labTab='list';
function labsView(root){
  if(!S.labs.length){root.appendChild(h('div',{class:'card empty',text:L('اجمع تحاليلك وأشعتك من كل المستشفيات هنا. صوّر التقرير لتُملأ المعلومات منه تلقائيًا.','Keep your tests and scans from every hospital here. Photograph a report and its details fill in for you.')}));return}
  var list=S.labs.filter(function(l){return mine(l)&&(labKind==='all'||l.kind===labKind)&&(!labHosp||l.hospitalId===labHosp)});
  if(!list.length){root.appendChild(h('div',{class:'card empty',text:L('لا توجد نتائج بهذه التصفية.','Nothing matches this filter.')}));return}
  var box=h('div',{class:'ilist'});
  labGroups(list).forEach(function(g){
    var l=g.items[0],n=g.items.length,hs1=getHosp(l.hospitalId);
    var vals=labSummary(l);
    var nf=g.items.reduce(function(a,b){return a+((b.files||[]).length)},0);
    box.appendChild(h('button',{type:'button',class:'mrow',onclick:function(){openLabHistory(l.id)}},
      tile(g.kind==='lab'?'tube':'xray',g.kind==='lab'?'var(--tl-lab)':'var(--tl-scan)'),
      h('span',{class:'info'},
        h('span',{class:'nm',dir:'auto'},h('span',{text:g.title}),n>1?h('span',{class:'pill',text:L(timesDone(n),n+'×')}):null),
        h('span',{class:'sub',dir:'auto',text:[fmtDate(l.date,{day:'numeric',month:'short',year:'numeric'}),hs1?hs1.name:'',nf?L(nf+' ملف',nf+' file'+(nf>1?'s':'')):''].filter(Boolean).join(' · ')}),
        vals),
      svg('chev','chev')));
  });
  root.appendChild(box);
}
