/* ---------- read a lab or imaging report from its photo ---------- */
var LAB_TESTS=[
  [/\bcbc\b|complete blood count|haemoglobin|hemoglobin|\bwbc\b|platelets?/i,'Complete blood count (CBC)','صورة دم كاملة CBC'],
  [/hba[1il]c|\ba[1il]c\b|glycated|glycosylated|السكر التراكمي/i,'HbA1c','السكر التراكمي HbA1c'],
  [/lipid|cholesterol|\bldl\b|\bhdl\b|triglycerid|الدهون/i,'Lipid profile','الدهون'],
  [/\btsh\b|thyroid|free t4|\bft4\b|الغدة الدرقية/i,'Thyroid (TSH)','الغدة الدرقية'],
  [/vitamin\s*d|25[\s-]*\(?oh\)?|فيتامين د/i,'Vitamin D','فيتامين د'],
  [/\bb\s?12\b|cobalamin/i,'Vitamin B12','فيتامين ب12'],
  [/ferritin|\biron\b|\btibc\b|الحديد/i,'Iron and ferritin','الحديد والفيريتين'],
  [/creatinine|\burea\b|\bbun\b|egfr|kidney function|renal function|وظائف الكلى/i,'Kidney function','وظائف الكلى'],
  [/\balt\b|\bast\b|\bsgpt\b|\bsgot\b|alkaline phosphatase|bilirubin|liver function|وظائف الكبد/i,'Liver function','وظائف الكبد'],
  [/fasting (blood )?(glucose|sugar)|\bfbs\b|\brbs\b|blood glucose|السكر الصائم/i,'Blood glucose','السكر'],
  [/urine analysis|urinalysis|\burine\b|تحليل البول/i,'Urine analysis','تحليل البول'],
  [/\bcrp\b|c-reactive/i,'CRP','CRP'],
  [/\bpsa\b/i,'PSA','PSA'],
  [/\besr\b|sedimentation/i,'ESR','سرعة الترسيب ESR'],
  [/\binr\b|\bpt\b.*\bptt\b|coagulation/i,'Coagulation (PT/INR)','تخثر الدم PT/INR'],
  [/uric acid/i,'Uric acid','حمض اليوريك'],
  [/calcium|\bca\b.*mg\/dl/i,'Calcium','الكالسيوم']
];
var SCAN_RE=/x-?ray|radiograph|\bmri\b|magnetic resonance|\bct\b|c\.t\.|computed tomography|ultra\s?sound|sonograph|\bu\/s\b|mammogra|doppler|echocardiogra|\becho\b|أشعة|اشعة|رنين|مقطعية|سونار|موجات فوق|التراساوند|ألتراساوند|ايكو|إيكو/i;
var HOSP_RE=/hospital|medical cent(er|re)|medical city|polyclinic|clinic|laborator|\blabs?\b|diagnostic|healthcare|مستشفى|مستشفي|مستوصف|مجمع|مركز|المدينة الطبية|مختبر|مختبرات|عيادات/i;
var RES_RE=/(\d+(?:[.,]\d+)?)\s*(mg\/dl|mmol\/l|g\/dl|g\/l|%|u\/l|iu\/l|ng\/ml|ng\/dl|pg\/ml|miu\/l|µiu\/ml|uiu\/ml|μiu\/ml|10\^?\d\/[µu]?l|x\s?10|fl|pg|mm\/hr?|mg\/l|pmol\/l|nmol\/l|µmol\/l|umol\/l|meq\/l|sec|ml\/min)/i;
var RANGE_RE=/\d+(?:[.,]\d+)?\s*[-–]\s*\d+(?:[.,]\d+)?/;
function findReportDate(lines){
  var best=null,bestScore=-1,t=today();
  var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  lines.forEach(function(line){
    if(/birth|\bdob\b|d\.o\.b|الميلاد|expiry|exp\b/i.test(line)) return;
    var ds=[],m,re1=/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/g,re2=/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/g,re3=/(\d{1,2})[\s\-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s\-,]*(\d{4})/ig;
    while((m=re1.exec(line))) ds.push([+m[1],+m[2],+m[3]]);
    while((m=re2.exec(line))) ds.push([+m[3],+m[2],+m[1]]);
    while((m=re3.exec(line))) ds.push([+m[3],MON[m[2].toLowerCase()],+m[1]]);
    ds.forEach(function(x){
      if(x[1]<1||x[1]>12||x[2]<1||x[2]>31||x[0]<2000) return;
      var k=x[0]+'-'+pad(x[1])+'-'+pad(x[2]);
      if(k>t) return;
      var sc=/collect|sample|report|result|exam|study|date|visit|تاريخ|الفحص|العينة/i.test(line)?2:1;
      if(/collect|sample|العينة/i.test(line)) sc=3;
      if(sc>bestScore){bestScore=sc;best=k}
    });
  });
  return best;
}
function matchName(text,name){
  var n=String(name||'').toLowerCase().replace(/^(د\.?\s*|dr\.?\s*)/,'').trim();
  if(n.length<4) return false;
  return text.indexOf(n)>=0;
}
function extractReport(lines){
  var full=lines.join('\n'),low=full.toLowerCase(),r={};
  r.kind=SCAN_RE.test(full)&&!(LAB_TESTS.filter(function(x){return x[0].test(full)}).length>=2)?'scan':'lab';
  // title
  if(r.kind==='lab'){
    var names=[];LAB_TESTS.forEach(function(x){if(x[0].test(full)&&names.length<3) names.push(L(x[2],x[1]))});
    if(names.length) r.title=names.join(L('، ',', '));
  } else {
    var cand=null;
    lines.forEach(function(l,i){
      if(cand) return;
      var c=cleanLine(l);
      if(c.length>=4&&c.length<=60&&SCAN_RE.test(c)&&!/department|report|قسم|تقرير/i.test(c)) cand=c;
    });
    if(cand) r.title=cand;
  }
  r.date=findReportDate(lines);
  var mr=full.match(MRN_RE);if(mr) r.mrn=mr[1];
  // hospital: a saved one first, then the first line that looks like a hospital name
  S.hospitals.forEach(function(x){if(!r.hospitalId&&matchName(low,x.name)) r.hospitalId=x.id});
  if(!r.hospitalId){
    for(var i=0;i<Math.min(lines.length,12);i++){var c=cleanLine(lines[i]);if(c.length>=5&&c.length<=60&&HOSP_RE.test(c)){r.hospitalName=c;break}}
  }
  S.doctors.forEach(function(d){if(!r.doctorId&&matchName(low,d.name)) r.doctorId=d.id});
  // results
  if(r.kind==='scan'){
    var at=-1;lines.forEach(function(l,i){if(at<0&&/impression|conclusion|findings|opinion|الانطباع|الخلاصة|النتيجة|الاستنتاج/i.test(l)) at=i});
    if(at>=0) r.result=lines.slice(at,at+5).map(cleanLine).filter(Boolean).join('\n');
  } else {
    var res=[];
    lines.forEach(function(l){var c=cleanLine(l);if(c.length>=4&&c.length<=90&&/[a-zء-ي]/i.test(c)&&!/\bdate\b|تاريخ|collect|\bdob\b/i.test(c)&&(RES_RE.test(c)||(RANGE_RE.test(c)&&/\d/.test(c.replace(RANGE_RE,''))))) res.push(c)});
    if(res.length) r.result=res.slice(0,25).join('\n');
  }
  return r;
}
function dataUrlBlob(u){var p=String(u).split(','),mime=(p[0].match(/:(.*?);/)||[,'image/jpeg'])[1],bin=atob(p[1]),a=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i);return new Blob([a],{type:mime})}
function blobToDataUrl(b){return new Promise(function(ok,no){var fr=new FileReader();fr.onload=function(){ok(fr.result)};fr.onerror=no;fr.readAsDataURL(b)})}
async function ocrLines(dataUrl,max){
  var w=await getOcrFull();
  var c=await shrink(dataUrl,max||2200);
  await w.setParameters({tessedit_pageseg_mode:'3'});
  var out=await w.recognize(c,{},{text:true,blocks:true});
  var lines=[];
  (out.data.blocks||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){if(l.confidence>=30&&l.text&&l.text.trim()) lines.push(l.text.trim())})})});
  return lines;
}
async function readReport(blob){
  var url=await blobToDataUrl(blob);
  if(scanMode==='ocr') return extractReport(await ocrLines(url,2200));
  var c=await shrink(url,1600),jpg=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',0.85)});
  var prompt='This is a photo of a medical lab result or an imaging (radiology) report. Read what is printed and reply with JSON only, no prose:\n'+
    '{"kind": "lab" or "scan", "title": short name of the test(s) or exam as printed, such as "CBC, HbA1c" or "MRI right knee", '+
    '"date": the collection or exam date as "YYYY-MM-DD" (not the birth date) or null, "hospital": hospital, clinic or lab name as printed or null, '+
    '"doctor": requesting or reporting doctor name or null, "mrn": the patient file or medical record number (MRN) or null, '+
    '"results": for lab tests, up to 25 items [{"name","value","unit","range","flag": "H" or "L" or null}], '+
    '"impression": for imaging, the impression or conclusion in up to 3 short sentences, else null}.\n'+
    'Keep names and values exactly as printed. Do not guess text you cannot read. If this is not a medical report, reply {"kind": null}.';
  var v;
  try{v=await sampleFn.json(prompt,{images:[jpg]})}catch(e){var er=new Error('sample');er.userMsg=e&&e.code==='rate_limited'?L('طلبات كثيرة. حاول بعد دقيقة.','Too many requests. Try again in a minute.'):L('تعذّرت قراءة الصورة.','Couldn’t read the photo.');throw er}
  if(!v||typeof v!=='object'||!v.kind) return {};
  var r={kind:v.kind==='scan'?'scan':'lab'};
  if(typeof v.title==='string') r.title=v.title.trim().slice(0,80);
  if(typeof v.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.date)&&v.date<=today()) r.date=v.date;
  var low=JSON.stringify(v).toLowerCase();
  if(typeof v.hospital==='string'&&v.hospital.trim()){
    S.hospitals.forEach(function(x){if(!r.hospitalId&&(matchName(v.hospital.toLowerCase(),x.name)||matchName(x.name.toLowerCase(),v.hospital))) r.hospitalId=x.id});
    if(!r.hospitalId) r.hospitalName=v.hospital.trim().slice(0,60);
  }
  if(typeof v.mrn==='string'&&/^[A-Z0-9\-]{3,20}$/i.test(v.mrn.trim())) r.mrn=v.mrn.trim();
  if(typeof v.doctor==='string') S.doctors.forEach(function(d){if(!r.doctorId&&matchName(low,d.name)) r.doctorId=d.id});
  if(Array.isArray(v.results)&&v.results.length){
    r.result=v.results.slice(0,25).map(function(x){
      if(!x||!x.name) return '';
      var s=String(x.name)+': '+[x.value,x.unit].filter(function(y){return y!=null&&y!==''}).join(' ');
      if(x.range) s+=' ('+x.range+')';
      if(x.flag==='H') s+=' ↑';else if(x.flag==='L') s+=' ↓';
      return s;
    }).filter(Boolean).join('\n');
  } else if(typeof v.impression==='string') r.result=v.impression.trim();
  return r;
}

