/* ---------- files shared from hospital apps: lab results, scan reports, prescriptions ---------- */
var pdfLib=null;
function loadPdf(){
  if(pdfLib) return pdfLib;
  pdfLib=new Promise(function(ok,no){
    if(window.pdfjsLib){ok(window.pdfjsLib);return}
    var sc=document.createElement('script');sc.src='pdf/pdf.min.js';
    sc.onload=function(){var p=window.pdfjsLib;if(!p){no(new Error('pdf'));return}p.GlobalWorkerOptions.workerSrc='pdf/pdf.worker.min.js';ok(p)};
    sc.onerror=function(){pdfLib=null;no(new Error('pdf'))};
    document.head.appendChild(sc);
  });
  return pdfLib;
}
async function pdfOpen(blob){var p=await loadPdf();var buf=await blob.arrayBuffer();return p.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise}
async function pdfLines(doc,maxPages){
  var lines=[];
  for(var n=1;n<=Math.min(doc.numPages,maxPages||4);n++){
    var pg=await doc.getPage(n),tc=await pg.getTextContent(),rows={};
    tc.items.forEach(function(it){
      if(!it.str||!it.str.trim()) return;
      var y=Math.round(it.transform[5]/3)*3;(rows[y]=rows[y]||[]).push(it);
    });
    Object.keys(rows).map(Number).sort(function(a,b){return b-a}).forEach(function(y){
      var t=rows[y].sort(function(a,b){return a.transform[4]-b.transform[4]}).map(function(i){return i.str}).join(' ').replace(/\s+/g,' ').trim();
      if(t) lines.push(t);
    });
  }
  return lines;
}
async function pdfImage(doc,n){
  var pg=await doc.getPage(n||1),vp=pg.getViewport({scale:1});
  var k=Math.min(2.5,2000/Math.max(vp.width,vp.height)),v=pg.getViewport({scale:k});
  var c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
  var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:ctx,viewport:v}).promise;
  return c.toDataURL('image/jpeg',0.9);
}
function isPdf(f){return /pdf/i.test(f.type||'')||/\.pdf$/i.test(f.name||'')}
/* Text lines of a photo or PDF, or (in the web version without the offline reader) an image to send for reading. */
async function readDoc(f){
  if(isPdf(f)){
    var doc=await pdfOpen(f.blob||f),lines=await pdfLines(doc,4);
    if(lines.join('').replace(/\s/g,'').length>=60) return {lines:lines,src:'pdf'};
    var img=await pdfImage(doc,1);
    if(scanMode==='ocr') return {lines:await ocrLines(img,2400),img:img};
    return {img:img};
  }
  var url=await blobToDataUrl(f.blob||f);
  if(scanMode==='ocr') return {lines:await ocrLines(url,2400),img:url};
  return {img:url};
}
/* Report reading for photos and PDFs alike. */
async function readReportAny(blob){
  if(!isPdf(blob)) return readReport(blob);
  var d=await readDoc(blob);
  if(d.lines) return extractReport(d.lines);
  if(d.img&&sampleFn) return readReport(dataUrlBlob(d.img));
  return {};
}

/* prescriptions */
var RX_KW=/prescription|\brx\b|℞|dispense|refills?\b|\bsig\b|pharmacy|e-?prescri|وصفة|الوصفة|صرف|الصيدلية|وصفتي|wasfaty/i;
var PRN_RE=/\bprn\b|as needed|when needed|if needed|when required|عند الحاجة|عند اللزوم|حسب الحاجة/i;
var RX_HEAD=/patient|doctor|physician|hospital|clinic|date|diagnos|age\b|gender|sex\b|mrn|file no|national id|signature|insurance|policy|المريض|الطبيب|الدكتور|المستشفى|التاريخ|التشخيص|العمر|الجنس|رقم الملف|الهوية|التوقيع|التأمين/i;
function rxFreq(t){
  var m;
  if(PRN_RE.test(t)) return {prn:true};
  if((m=t.match(/\b(\d)\s*[x×]\s*(\d)\b/))) return {per:+m[2],amt:+m[1]};
  if((m=t.match(/every\s*(\d{1,2})\s*(?:h|hr|hrs|hours?)\b|\bq\s?(\d{1,2})\s?h\b|كل\s*(\d{1,2})\s*ساع/i))){var n=+(m[1]||m[2]||m[3]);if(n>=4&&n<=24) return {per:Math.round(24/n)}}
  if((m=t.match(/(\d)\s*times?\s*(?:a|per|\/|daily|a\s*day|يومي)/i))) return {per:+m[1]};
  if((m=t.match(/(\d)\s*مرات/))) return {per:+m[1]};
  if(/\bqid\b|q\.i\.d|four times|أربع مرات|اربع مرات/i.test(t)) return {per:4};
  if(/\btid\b|t\.i\.d|three times|thrice|ثلاث مرات|ثلاثة مرات/i.test(t)) return {per:3};
  if(/\bbid\b|b\.i\.d|twice|مرتين|مرتان/i.test(t)) return {per:2};
  if(/\bod\b|\bqd\b|once\s*(?:a\s*)?daily|once a day|\bdaily\b|every (?:morning|night|evening)|at (?:bed ?time|night)|\bhs\b|\bqhs\b|مرة (?:واحدة )?(?:يومي|في اليوم|باليوم)|يوميا|يومياً|قبل النوم/i.test(t)) return {per:1};
  return null;
}
function rxDays(t){
  var m=t.match(/(?:for|x|×|لمدة|مدة|duration[:\s]*)\s*(\d{1,3})\s*(days?|d\b|weeks?|wks?|months?|يوم|أيام|ايام|أسبوع|اسبوع|أسابيع|اسابيع|شهر|أشهر)/i);
  if(!m) return null;
  var n=+m[1],u=m[2].toLowerCase();
  if(/^w|أسب|اسب/.test(u)) n*=7; else if(/^m|شهر|أشهر/.test(u)) n*=30;
  return n>0&&n<=365?n:null;
}
function rxAmount(t){
  var re=new RegExp(/(\d+(?:[.,]\d+)?)\s*(millil[il]*t(?:re|er)s?|tabs?|tablets?|caps?|capsules?|puffs?|drops?|sprays?|sachets?|ml|حبة|حبات|حبتين|قرص|كبسولة|كبسولات|بخة|بخات|بختين|قطرة|قطرات|كيس|مل)(?![A-Za-z])/i.source,'gi'),m,best=null;
  while((m=re.exec(t))){
    var pre=t.slice(Math.max(0,m.index-2),m.index),n=+m[1].replace(',','.'),ml=/ml|مل|millil/i.test(m[2]);
    if(/\//.test(pre)) continue;
    if(ml&&n>40) continue;
    if(!best||/millil/i.test(m[2])) best=m;
    if(/millil/i.test(m[2])) break;
  }
  m=best;
  if(m) return {n:+m[1].replace(',','.'),ml:/ml|مل|millil/i.test(m[2])};
  if(/حبتين|بختين|قطرتين|كبسولتين/.test(t)) return {n:2};
  return null;
}
function rxName(line){
  var t=line.replace(/^\s*(?:\d{1,2}\s*[\.\)\-–]|[-•*▪●·]|\(\d+\))\s*/,'');
  var cut=t.search(STR_RE);
  var fm=t.search(/\b(tab|tabs|tablet|tablets|cap|caps|capsule|capsules|syrup|susp|suspension|inhaler|cream|ointment|drops?|injection|inj|spray|sachet|patch|supp)\b|أقراص|كبسول|شراب|بخاخ|مرهم|قطرة|حقن/i);
  if(fm===0){t=t.replace(/^\S+\s*/,'');cut=t.search(STR_RE)}
  else if(fm>0&&(cut<0||fm<cut)) cut=fm;
  var name=(cut>0?t.slice(0,cut):t).replace(/[\s:;,\-–(]+$/,'').trim();
  name=name.split(/\s{2,}|\t|\|/)[0].trim();
  if(name.length<3||name.length>40) return null;
  if(!/[A-Za-zء-ي]{3}/.test(name)) return null;
  if(RX_HEAD.test(name)||NOISE.test(name.toLowerCase())) return null;
  if(LAB_TESTS.some(function(x){return x[0].test(name)})) return null;
  return name;
}
function parseRx(lines){
  var out=[],last=null;
  lines.forEach(function(raw){
    var line=cleanLine(raw);if(!line) return;
    var st=line.match(STR_RE),fw=null;
    FORM_WORDS.some(function(f){if(f[1].test(line)){fw=f[0];return true}});
    var fq=rxFreq(line),dy=rxDays(line),am=rxAmount(line);
    var name=(st||fw)?rxName(line):null;
    if(name&&!RX_HEAD.test(line.slice(0,12))){
      last={name:name,strength:st?st[0].replace(/\s+/g,' ').trim():'',form:fw||null,per:fq&&fq.per||null,prn:!!(fq&&fq.prn),days:dy,amount:am?am.n:(fq&&fq.amt)||null,ml:!!(am&&am.ml)};
      if(!out.some(function(x){return x.name.toLowerCase()===name.toLowerCase()})) out.push(last); else last=null;
    } else if(last&&(fq||dy||am)){
      if(fq&&!last.per&&!last.prn){last.per=fq.per||null;last.prn=!!fq.prn;if(fq.amt&&!last.amount) last.amount=fq.amt}
      if(dy&&!last.days) last.days=dy;
      if(am&&!last.amount){last.amount=am.n;last.ml=!!am.ml}
    }
  });
  return out.slice(0,15);
}
function classifyDoc(lines,meds){
  var full=lines.join('\n');
  var lab=LAB_TESTS.filter(function(x){return x[0].test(full)}).length*2+lines.filter(function(l){return RES_RE.test(l)}).length;
  var scan=(SCAN_RE.test(full)?4:0)+(/impression|conclusion|findings|الانطباع|الخلاصة/i.test(full)?3:0);
  var rx=meds.length*2+(RX_KW.test(full)?3:0)+meds.filter(function(m){return m.per||m.prn}).length*2;
  if(rx>=lab&&rx>=scan&&rx>=3) return 'rx';
  if(scan>lab) return 'scan';
  return lab||scan?'lab':(meds.length?'rx':'lab');
}
async function readDocClaude(img){
  var c=await shrink(img,1600),jpg=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',0.85)});
  var prompt='This image is a document from a hospital app: a prescription, a lab result or an imaging report. Reply with JSON only, no prose:\n'+
    '{"kind": "rx", "lab" or "scan" (null if it is none of these), "meds": for a prescription, up to 15 items [{"name": the drug name as printed, '+
    '"strength": like "500 mg" or null, "form": one of "pill","capsule","effervescent","chewable","lozenge","syrup","drops","inhaler","spray","injection","cream","sachet","patch","suppository","other" or null, '+
    '"dose": units per dose as a number or null, "per_day": doses per day as a number or null, "prn": true if only as needed, "days": treatment length in days or null}], else []}.\n'+
    'Keep names exactly as printed. Do not guess what you cannot read.';
  var v;
  try{v=await sampleFn.json(prompt,{images:[jpg]})}catch(e){var er=new Error('sample');er.userMsg=e&&e.code==='rate_limited'?L('طلبات كثيرة. حاول بعد دقيقة.','Too many requests. Try again in a minute.'):L('تعذّرت قراءة الملف.','Couldn’t read the file.');throw er}
  if(!v||typeof v!=='object') return {kind:null,meds:[]};
  var meds=(Array.isArray(v.meds)?v.meds:[]).filter(function(m){return m&&typeof m.name==='string'&&m.name.trim()}).slice(0,15).map(function(m){
    return {name:m.name.trim().slice(0,40),strength:typeof m.strength==='string'?m.strength.trim():'',form:FORMS[m.form]?m.form:null,
      amount:+m.dose>0?+m.dose:null,per:+m.per_day>0&&+m.per_day<=6?Math.round(+m.per_day):null,prn:!!m.prn,days:+m.days>0&&+m.days<=365?Math.round(+m.days):null,ml:m.form==='syrup'};
  });
  return {kind:v.kind==='rx'||v.kind==='lab'||v.kind==='scan'?v.kind:null,meds:meds};
}

function openImport(files){
  var st={state:'reading',kind:null,meds:[],lines:null,rep:null,err:''};
  var alive=true;
  function thumbs(){
    return h('div',{class:'wrap'},files.map(function(f){
      return isPdf(f)?h('span',{class:'imp-file'},svg('report'),h('span',{dir:'auto',text:f.name||'PDF'})):h('img',{class:'imp-img',src:f.url,alt:''});
    }));
  }
  function choice(kind,ic,col,title,sub){
    var on=st.kind===kind;
    return h('button',{type:'button',class:'mrow',onclick:function(){go2(kind)}},tile(ic,col),
      h('span',{class:'info'},h('span',{class:'nm'},title,on?h('span',{class:'pill',text:L('مقترح','Suggested')}):null),h('span',{class:'sub',text:sub})),svg('chev','chev'));
  }
  function draw(){
    if(!alive) return;
    var body;
    if(st.state==='reading') body=h('div',{class:'scan'},h('div',{style:'display:flex;gap:10px;align-items:center'},h('span',{class:'spin','aria-hidden':'true'}),
      h('span',{text:scanMode==='ocr'&&!ocrWorker?L('جارٍ تجهيز القارئ لأول مرة…','Preparing the reader for the first time…'):L('جارٍ قراءة الملف…','Reading the file…')})));
    else {
      var guess=st.kind==='rx'?L('يبدو أنه وصفة فيها '+st.meds.length+' '+(st.meds.length===1?'دواء':'أدوية'),'Looks like a prescription with '+st.meds.length+' medicine'+(st.meds.length===1?'':'s'))
        :st.kind==='scan'?L('يبدو أنه تقرير أشعة','Looks like an imaging report'):st.kind==='lab'?L('يبدو أنه نتيجة تحليل','Looks like a lab result'):L('لم أتمكن من تحديد نوعه. اختر:','I couldn’t tell what it is. Choose:');
      body=h('div',{class:'stack'},
        st.err?h('p',{class:'small muted',text:st.err}):h('p',{style:'font-weight:600',text:guess}),
        h('div',{class:'ilist'},
          choice('rx','pill','var(--accent)',L('وصفة أدوية','Prescription'),L('مراجعة كل دواء قبل حفظه','Review each medicine before saving it')),
          choice('lab','tube','var(--tl-lab)',L('نتيجة تحليل','Lab result'),L('حفظ النتيجة والقيم مع الملف','Save the result and values with the file')),
          choice('scan','xray','var(--tl-scan)',L('تقرير أشعة','Imaging report'),L('حفظ التقرير مع الملف','Save the report with the file'))));
    }
    openSheet(h('h2',{text:L('ملف من تطبيق آخر','A file from another app')}),thumbs(),body,
      h('button',{type:'button',class:'btn block',onclick:function(){alive=false;closeSheet()}},L('إلغاء','Cancel')));
  }
  function go2(kind){
    alive=false;
    if(kind==='rx'){openRxReview(st.kind==='rx'||st.meds.length?st.meds:[],st.rep||{});return}
    var rep=st.lines?extractReport(st.lines):null;
    if(rep) rep.kind=kind;
    openLab(null,kind,{files:files,read:rep});
  }
  draw();
  (async function(){
    try{
      var all=[],img=null;
      for(var i=0;i<files.length&&i<5;i++){var d=await readDoc(files[i]);if(d.lines) all=all.concat(d.lines);if(!img&&d.img) img=d.img}
      if(!alive) return;
      if(all.length){
        st.lines=all;st.meds=parseRx(all);st.kind=classifyDoc(all,st.meds);st.rep=extractReport(all);
      } else if(img&&sampleFn){
        var v=await readDocClaude(img);if(!alive) return;st.kind=v.kind;st.meds=v.meds;
      } else st.err=L('تعذّرت قراءة الملف. اختر نوعه واملأ بياناته بنفسك.','I couldn’t read the file. Choose its type and fill it in yourself.');
    }catch(e){st.err=e&&e.userMsg?e.userMsg:L('تعذّرت قراءة الملف. اختر نوعه واملأ بياناته بنفسك.','I couldn’t read the file. Choose its type and fill it in yourself.')}
    st.state='done';draw();
  })();
}

var RX_TIMES={1:['08:00'],2:['08:00','20:00'],3:['08:00','14:00','22:00'],4:['06:00','12:00','18:00','23:00'],5:['06:00','10:00','14:00','18:00','22:00'],6:['06:00','10:00','14:00','18:00','22:00','02:00']};
function rxSummary(m){
  return [m.strength,m.form?FORMS[m.form].label:'',m.prn?L('عند الحاجة','As needed'):(m.per?L(m.per===1?'مرة يوميًا':m.per===2?'مرتين يوميًا':m.per+' مرات يوميًا',m.per===1?'once a day':m.per+' times a day'):L('عدد المرات غير واضح، يمكنك تعديله لاحقًا','Times unclear, adjust later')),
    m.days?L(m.days+(m.days>=3&&m.days<=10?' أيام':' يوم'),m.days+' days'):''].filter(Boolean).join(' · ');
}
function rxPer(m){return m.prn?L('عند الحاجة','as needed'):(m.per?L(m.per===1?'مرة يوميًا':m.per===2?'مرتين يوميًا':m.per+' مرات يوميًا',m.per===1?'once a day':m.per+' times a day'):'')}
/* each medicine read from a prescription is a draft: it is saved only after the person opens it, checks it and enters its times */
function openRxReview(meds,rep){
  var list=meds.map(function(m,i){return Object.assign({key:'rx'+i,saved:null},m)});
  var newH=null;
  function hospId(){
    if(rep.hospitalId) return rep.hospitalId;
    if(!newH&&rep.hospitalName){newH={id:uid(),name:rep.hospitalName,city:'',phone:'',note:''};if(rep.mrn) newH.mrn=rep.mrn;S.hospitals.push(newH)}
    var d=rep.doctorId?getDoc(rep.doctorId):null;
    return (newH&&newH.id)||(d&&d.hospitalId)||null;
  }
  function draftOf(x){
    var per=x.prn?'':rxPer(x);
    return {draft:{name:x.name||'',detail:x.strength||'',form:x.form||'pill',amount:x.amount||'',prn:!!x.prn,days:x.days||null,doctorId:rep.doctorId||null,hospitalId:null,pid:HP||personF||''},
      hint:[L('من الوصفة: ','From the prescription: ')+[x.name,x.strength,x.form?FORMS[x.form].label:'',x.amount?L('الكمية ','amount ')+x.amount:L('الكمية غير واضحة','amount unclear'),per,x.days?L(x.days+' أيام',x.days+' days'):''].filter(Boolean).join(' · '),
        x.prn?'':L('اكتب مواعيد الجرعات كما قال الطبيب أو الصيدلي.','Enter the dose times as the doctor or pharmacist said.')],
      per:x.per||0,
      back:draw,after:function(m){x.saved=m.id;draw()},hosp:hospId};
  }
  function draw(){
    var done=list.filter(function(x){return x.saved&&getMed(x.saved)}).length;
    var box=h('div',{class:'rxlist'});
    list.forEach(function(x,i){
      var saved=x.saved&&getMed(x.saved);
      box.appendChild(h('button',{type:'button',class:'rxitem',onclick:function(){if(saved) openForm(saved.id,{back:draw}); else openForm(null,draftOf(x))}},
        h('span',{class:'medic',style:'background:'+COLORS[(S.meds.length+i)%COLORS.length]+'1f;width:40px;height:40px;border-radius:11px'},formArt(x.form||'pill',COLORS[(S.meds.length+i)%COLORS.length])),
        h('span',{class:'info'},h('b',{dir:'auto',text:saved?saved.name:(x.name||L('دواء بلا اسم','Unnamed medicine'))}),h('span',{class:'sub',text:rxSummary(x)+(x.amount?'':(' · '+L('الكمية غير واضحة','amount unclear')))})),
        h('span',{class:'st-chip '+(saved?'ok':'late')},saved?svg('check'):null,saved?L('حُفظ','Saved'):L('مراجعة','Review'))));
    });
    var hs=rep.hospitalId?getHosp(rep.hospitalId):null,d=rep.doctorId?getDoc(rep.doctorId):null;
    openSheet(h('h2',{text:L('مراجعة الوصفة','Review prescription')}),
      h('div',{class:'rxnote'},h('b',{text:L('لا تُحفظ الأدوية تلقائيًا','Medicines aren’t saved automatically')}),
        h('span',{text:L('افتح كل دواء وراجع بياناته مع الوصفة، وأدخل مواعيد جرعاته بنفسك قبل الحفظ.','Open each medicine, check it against the prescription, and enter its dose times yourself before saving.')})),
      (hs||d||rep.hospitalName)?h('p',{class:'small',style:'margin:0',text:L('من ','From ')+[d?docName(d):'',hs?hs.name:(rep.hospitalName||'')].filter(Boolean).join(' · ')}):null,
      list.length?h('p',{class:'rxcount',text:L('تمت مراجعة وحفظ ','Reviewed and saved ')+done+' / '+list.length}):h('p',{class:'small muted',text:L('لم أجد أدوية واضحة في الملف. أضفها يدويًا.','I didn’t find clear medicines in the file. Add them yourself.')}),
      list.length?box:null,
      h('button',{type:'button',class:'btn soft block',onclick:function(){openForm(null,{draft:{doctorId:rep.doctorId||null,pid:HP||personF||''},back:draw,after:function(m){list.push({key:'rx'+list.length,name:m.name,form:m.form,saved:m.id});draw()},hosp:hospId})}},svg('plus'),L('إضافة دواء يدويًا','Add a medicine manually')),
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        closeSheet();var n=list.filter(function(x){return x.saved&&getMed(x.saved)}).length,left=list.length-n;
        if(n){tab='meds';medsTab='list';render()}
        toast(n?L('حفظت '+countWord(n,'دواءً واحدًا','دواءين','أدوية','دواءً'),'Saved '+n+' medicine'+(n===1?'':'s'))+(left?L('. لم يُحفظ '+left+'.','. '+left+' not saved.'):''):L('لم يُحفظ أي دواء.','No medicine was saved.'));
      }},L('إنهاء المراجعة','Finish review'))));
  }
  draw();
}
function importFiles(fs){
  openImport(fs.slice(0,5).map(function(f){return {blob:f,name:f.name||'',type:f.type||(isPdf(f)?'application/pdf':'image/jpeg'),url:/^image\//.test(f.type)?URL.createObjectURL(f):''}}));
}
window.onShared=function(){
  if(!NB||!NB.takeShared) return;
  var j='';try{j=NB.takeShared()}catch(e){}
  if(!j) return;
  var list=[];try{list=JSON.parse(j)}catch(e){return}
  var bad=list.filter(function(x){return x&&x.error});list=list.filter(function(x){return x&&!x.error&&x.url});
  if(bad.length) noticeSheet(L('لم أضف بعض الملفات','Some files weren’t added'),bad.map(function(x){return '«'+(x.name||L('ملف','file'))+'» '+(x.error==='big'?L('أكبر من 30 ميجا.','is larger than 30 MB.'):L('ليس صورة أو PDF سليمًا.','isn’t a valid photo or PDF.'))}).join('\n'));
  if(!list.length) return;
  Promise.all(list.map(function(x){return fetch(x.url).then(function(r){return r.blob()}).then(function(b){
    var type=x.type&&x.type!=='image/*'?x.type:(b.type&&b.type!=='image/*'?b.type:'image/jpeg');
    return new File([b],x.name||(type==='application/pdf'?'report.pdf':'image.jpg'),{type:type});
  })})).then(function(fs){if(fs.length) importFiles(fs)},function(){toast(L('تعذّر فتح الملف المشارك.','Couldn’t open the shared file.'))});
};

