/* ---------- better offline reading of medicine boxes ---------- */
/* Common medicine names (brands sold in Saudi pharmacies and generic names). OCR guesses that are one or two
   letters off one of these are corrected, and matches rank first. */
var DRUGS=('Panadol,Adol,Fevadol,Tylenol,Paracetamol,Acetaminophen,Brufen,Ibuprofen,Advil,Nurofen,Profinal,Voltaren,Diclofenac,Cataflam,Olfen,Naproxen,Naprosyn,Celebrex,Celecoxib,Arcoxia,Etoricoxib,Aspirin,Aspocid,Jusprin,Ketofan,Tramadol,Tramal,'+
'Augmentin,Amoxicillin,Amoxil,Clavulanate,Klavox,Curam,Megamox,Azithromycin,Zithromax,Azomax,Clarithromycin,Klacid,Ciprofloxacin,Ciprobay,Cipro,Levofloxacin,Tavanic,Cefuroxime,Zinnat,Cefixime,Suprax,Cephalexin,Keflex,Doxycycline,Vibramycin,Metronidazole,Flagyl,Nitrofurantoin,Macrobid,Clindamycin,Dalacin,Penicillin,Fucidin,Bactroban,Mupirocin,'+
'Nexium,Esomeprazole,Omeprazole,Losec,Risek,Pantoprazole,Controloc,Pantozol,Lansoprazole,Lanzor,Rabeprazole,Pariet,Ranitidine,Zantac,Famotidine,Gaviscon,Maalox,Motilium,Domperidone,Primperan,Metoclopramide,Buscopan,Colospasmin,Duspatalin,Mebeverine,Imodium,Loperamide,Dulcolax,Duphalac,Lactulose,Movicol,Smecta,'+
'Glucophage,Metformin,Glucovance,Janumet,Januvia,Sitagliptin,Galvus,Galvusmet,Vildagliptin,Amaryl,Glimepiride,Diamicron,Gliclazide,Jardiance,Empagliflozin,Forxiga,Dapagliflozin,Xigduo,Synjardy,Trajenta,Linagliptin,Ozempic,Semaglutide,Victoza,Liraglutide,Trulicity,Mounjaro,Lantus,Toujeo,Tresiba,Novorapid,Humalog,Apidra,Mixtard,Novomix,Insulin,'+
'Concor,Bisoprolol,Tenormin,Atenolol,Inderal,Propranolol,Carvedilol,Dilatrend,Norvasc,Amlodipine,Amlor,Exforge,Diovan,Valsartan,Co-Diovan,Cozaar,Losartan,Hyzaar,Micardis,Telmisartan,Blopress,Candesartan,Aprovel,Irbesartan,Coveram,Coversyl,Perindopril,Tritace,Ramipril,Capoten,Lisinopril,Zestril,Lasix,Furosemide,Aldactone,Spironolactone,Hydrochlorothiazide,Indapamide,Natrilix,'+
'Lipitor,Atorvastatin,Crestor,Rosuvastatin,Zocor,Simvastatin,Ezetrol,Ezetimibe,Vytorin,Lipanthyl,Fenofibrate,Plavix,Clopidogrel,Xarelto,Rivaroxaban,Eliquis,Apixaban,Pradaxa,Warfarin,Marevan,Cardio-Aspirin,Nitroglycerin,'+
'Zyrtec,Cetirizine,Aerius,Desloratadine,Claritine,Clarityne,Loratadine,Telfast,Fexofenadine,Xyzal,Levocetirizine,Allergyl,Phenergan,Singulair,Montelukast,Ventolin,Salbutamol,Seretide,Symbicort,Pulmicort,Budesonide,Flixotide,Fluticasone,Avamys,Nasonex,Otrivin,Xylometazoline,Rhinathiol,Mucosolvan,Ambroxol,Bisolvon,Prospan,Actifed,Coldrex,Panadol Cold,Sudafed,'+
'Eltroxin,Euthyrox,Levothyroxine,Carbimazole,Neo-Mercazole,Prednisolone,Predo,Prednisone,Dexamethasone,Medrol,Methylprednisolone,Betnovate,Dermovate,Fucicort,Daktarin,Canesten,Clotrimazole,Diflucan,Fluconazole,Lamisil,Terbinafine,Zovirax,Acyclovir,Valtrex,Tamiflu,'+
'Cipralex,Escitalopram,Prozac,Fluoxetine,Zoloft,Sertraline,Paxil,Seroxat,Cymbalta,Duloxetine,Efexor,Venlafaxine,Xanax,Alprazolam,Rivotril,Clonazepam,Lyrica,Pregabalin,Neurontin,Gabapentin,Tegretol,Carbamazepine,Depakine,Valproate,Keppra,Levetiracetam,Lamictal,Lamotrigine,Seroquel,Quetiapine,Risperdal,Risperidone,Abilify,Concerta,Ritalin,Stilnox,'+
'Neurobion,Milga,Centrum,Pharmaton,Supradyn,Vitamin D,Vitamin D3,Cholecalciferol,Calcium,Caltrate,Calcimate,Ferrous,Ferose,Feroglobin,Folic Acid,Omega 3,Magnesium,Zinc,Vitamin C,Redoxon,B12,'+
'Viagra,Sildenafil,Cialis,Tadalafil,Flomax,Tamsulosin,Omnic,Xatral,Proscar,Avodart,Dutasteride,Detrusitol,Vesicare,Uro-Vaxom,Duphaston,Clomid,Cyclogest,Yasmin,Yaz,Microgynon,Diane,Allopurinol,Zyloric,Colchicine,Feburic,Febuxostat,Alendronate,Fosamax,'+
'Atrovent,Spiriva,Foradil,Relvar,Trelegy,Daflon,Venoruton,Hemoclar,Hirudoid,Lidocaine,Emla,Kenacomb,Tobradex,Tobrex,Systane,Refresh,Optive,Xalatan,Timolol,Cosopt').split(',');
var DRUG_IDX=null;
function drugIndex(){if(!DRUG_IDX){DRUG_IDX={};DRUGS.forEach(function(d){var k=d.toLowerCase().replace(/[^a-z0-9]/g,'');if(k.length>=3) DRUG_IDX[k]=d})}return DRUG_IDX}
function lev(a,b,max){
  if(Math.abs(a.length-b.length)>max) return max+1;
  var prev=[],cur=[];for(var j=0;j<=b.length;j++) prev[j]=j;
  for(var i=1;i<=a.length;i++){cur=[i];var best=i;for(var j2=1;j2<=b.length;j2++){cur[j2]=Math.min(prev[j2]+1,cur[j2-1]+1,prev[j2-1]+(a[i-1]===b[j2-1]?0:1));if(cur[j2]<best) best=cur[j2]}if(best>max) return max+1;prev=cur}
  return prev[b.length];
}
/* Fix the usual OCR letter swaps inside words, then look the word up. */
function fixOcrWord(w){return w.replace(/(?<=[a-z])0|0(?=[a-z])/gi,'o').replace(/(?<=[a-z])1|1(?=[a-z])/gi,'l').replace(/(?<=[a-z])5(?=[a-z])/gi,'s').replace(/rn/g,'m')}
function matchDrug(t){
  var idx=drugIndex(),raw=t.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim();if(!raw) return null;
  var joined=raw.replace(/\s+/g,'');
  var tries=[joined,fixOcrWord(joined)].concat(raw.split(/\s+/)).concat(raw.split(/\s+/).map(fixOcrWord));
  for(var i=0;i<tries.length;i++){var k=tries[i];if(k.length<4) continue;if(idx[k]) return {name:idx[k],d:0}}
  var best=null;
  tries.forEach(function(k){
    if(k.length<5) return;
    var max=k.length>=8?2:1;
    Object.keys(idx).forEach(function(d){if(Math.abs(d.length-k.length)>max) return;var e=lev(k,d,max);if(e<=max&&(!best||e<best.d)) best={name:idx[d],d:e}});
  });
  return best;
}
/* Grey, contrast-stretched copy: helps with glare, shadows and pale print. */
function enhance(src){
  var c=document.createElement('canvas');c.width=src.width;c.height=src.height;
  var x=c.getContext('2d');x.drawImage(src,0,0);
  var im=x.getImageData(0,0,c.width,c.height),d=im.data,n=d.length/4,hist=new Uint32Array(256),g=new Uint8ClampedArray(n);
  for(var i=0;i<n;i++){var v=(d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114)|0;g[i]=v;hist[v]++}
  var lo=0,hi=255,acc=0;for(var a=0;a<256;a++){acc+=hist[a];if(acc>n*0.01){lo=a;break}}
  acc=0;for(var b=255;b>=0;b--){acc+=hist[b];if(acc>n*0.01){hi=b;break}}
  var k=hi>lo?255/(hi-lo):1;
  for(var j=0;j<n;j++){var u=(g[j]-lo)*k;u=u<0?0:u>255?255:u;d[j*4]=d[j*4+1]=d[j*4+2]=u}
  x.putImageData(im,0,0);return c;
}
/* Light lettering on a coloured panel (common for brand names): mark pixels clearly lighter than their surroundings
   and draw them as black text on white, which is what the reader expects. */
function lightMap(src,max,R,C){
  var k=Math.min(1,max/Math.max(src.width,src.height)),W=Math.round(src.width*k),H=Math.round(src.height*k);
  var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.drawImage(src,0,0,W,H);
  var im=x.getImageData(0,0,W,H),d=im.data,g=new Float32Array(W*H),I=new Float64Array((W+1)*(H+1));
  for(var i=0;i<W*H;i++) g[i]=d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114;
  for(var y=0;y<H;y++){var row=0;for(var xx=0;xx<W;xx++){row+=g[y*W+xx];I[(y+1)*(W+1)+xx+1]=I[y*(W+1)+xx+1]+row}}
  for(var y2=0;y2<H;y2++) for(var x2=0;x2<W;x2++){
    var x0=Math.max(0,x2-R),x1=Math.min(W,x2+R+1),y0=Math.max(0,y2-R),y1=Math.min(H,y2+R+1);
    var m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((x1-x0)*(y1-y0));
    var o=(y2*W+x2)*4;d[o]=d[o+1]=d[o+2]=g[y2*W+x2]>m+C?0:255;
  }
  x.putImageData(im,0,0);c._k=k;return c;
}
/* Colour strength (saturation) as dark-on-white: separates tinted lettering from a grey panel, or grey text from a coloured one. */
function satMap(src,max){
  var k=Math.min(1,max/Math.max(src.width,src.height)),W=Math.round(src.width*k),H=Math.round(src.height*k);
  var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.drawImage(src,0,0,W,H);
  var im=x.getImageData(0,0,W,H),d=im.data,n=W*H,g=new Float32Array(n),hist=new Uint32Array(256);
  for(var i=0;i<n;i++){var mx=Math.max(d[i*4],d[i*4+1],d[i*4+2]),mn=Math.min(d[i*4],d[i*4+1],d[i*4+2]);g[i]=mx-mn;hist[g[i]|0]++}
  var lo=0,hi=255,acc=0;for(var a=0;a<256;a++){acc+=hist[a];if(acc>n*0.02){lo=a;break}}acc=0;for(var b=255;b>=0;b--){acc+=hist[b];if(acc>n*0.02){hi=b;break}}
  var f=hi>lo?255/(hi-lo):1;
  for(var j=0;j<n;j++){var v=(g[j]-lo)*f;v=v<0?0:v>255?255:v;d[j*4]=d[j*4+1]=d[j*4+2]=255-v}
  x.putImageData(im,0,0);c._k=k;return c;
}
/* Read one small area (a name) several ways and keep the most confident reading. */
async function regionRead(w,src,b){
  var x0=Math.max(0,b.x0),y0=Math.max(0,b.y0),x1=Math.min(src.width,b.x1),y1=Math.min(src.height,b.y1);
  if(x1-x0<8||y1-y0<8) return null;
  var sc=Math.min(Math.max(1,Math.min(4,150/(y1-y0))),Math.max(0.5,1600/(x1-x0)));
  function crop(){var c=document.createElement('canvas');c.width=Math.round((x1-x0)*sc);c.height=Math.round((y1-y0)*sc);c.getContext('2d').drawImage(src,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);return c}
  function chan(c,k){var x=c.getContext('2d'),im=x.getImageData(0,0,c.width,c.height),d=im.data,n=d.length/4,g=new Float32Array(n),h=new Uint32Array(256);
    for(var i=0;i<n;i++){var v=k===3?Math.max(d[i*4],d[i*4+1],d[i*4+2])-Math.min(d[i*4],d[i*4+1],d[i*4+2]):d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114;g[i]=v;h[v|0]++}
    var lo=0,hi=255,acc=0;for(var a=0;a<256;a++){acc+=h[a];if(acc>n*0.02){lo=a;break}}acc=0;for(var q=255;q>=0;q--){acc+=h[q];if(acc>n*0.02){hi=q;break}}
    var f=hi>lo?255/(hi-lo):1;for(var j=0;j<n;j++){var u=(g[j]-lo)*f;u=u<0?0:u>255?255:u;d[j*4]=d[j*4+1]=d[j*4+2]=u}x.putImageData(im,0,0);return c}
  function inv(c){var x=c.getContext('2d'),im=x.getImageData(0,0,c.width,c.height),d=im.data;for(var i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=255-d[i]}x.putImageData(im,0,0);return c}
  var best=null;
  function consider(text,conf,hgt){
    var t=cleanLine((text||'').replace(/\n/g,' '));
    var lat=t.match(/[A-Za-z][A-Za-z\-]{2,}(?:\s+[A-Za-z][A-Za-z\-]{2,})?/),ar=t.match(/[ء-ي]{3,}(?:\s+[ء-ي]{3,})?/);
    var word=lat?lat[0]:(ar?ar[0]:'');if(!word||conf<40) return;
    if(hgt>(y1-y0)*sc*0.92) return;
    var score=Math.pow(hgt,1.5)*Math.pow(conf/100,2)*(lat?1.3:0.7)*(matchDrug(word)?1.5:1)*(word.replace(/\s/g,'').length>=4?1.2:1);
    if(!best||score>best.sc) best={text:word,conf:conf,sc:score,hr:hgt/((y1-y0)*sc)};
  }
  var vars=[function(){return chan(crop(),3)},function(){return chan(crop(),0)},function(){return inv(chan(crop(),0))},function(){return inv(chan(crop(),3))}];
  function eat(o,psm){
    var ws=[];
    (o.data.blocks||[]).forEach(function(bk){(bk.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){
      if(psm==='11') (l.words||[]).forEach(function(wd){var t0=(wd.text||'').replace(/[^A-Za-z0-9\u0621-\u064A\-]/g,'');if(t0.length>=2&&wd.confidence>=40&&wd.bbox) ws.push({t:t0,c:wd.confidence,x0:wd.bbox.x0,x1:wd.bbox.x1,y0:wd.bbox.y0,y1:wd.bbox.y1})});
      else consider(l.text,l.confidence,l.bbox?l.bbox.y1-l.bbox.y0:0);
    })})});
    if(!ws.length) return;
    // pieces of one big word ("Argi" + "vit") joined back together
    ws.sort(function(a,b){return a.x0-b.x0});var used={};
    ws.forEach(function(a,i){if(used[i]) return;used[i]=1;var cur=Object.assign({},a),n=1;
      for(var j=i+1;j<ws.length;j++){if(used[j]) continue;var b=ws[j],ha=cur.y1-cur.y0,hb=b.y1-b.y0,ov=Math.min(cur.y1,b.y1)-Math.max(cur.y0,b.y0),gap=b.x0-cur.x1;
        if(ov>0.5*Math.min(ha,hb)&&Math.max(ha,hb)<1.6*Math.min(ha,hb)&&gap<0.5*Math.max(ha,hb)&&gap>-0.3*ha){used[j]=1;cur.t+=(gap>0.25*Math.max(ha,hb)?' ':'')+b.t;cur.c+=b.c;n++;cur.x1=Math.max(cur.x1,b.x1);cur.y0=Math.min(cur.y0,b.y0);cur.y1=Math.max(cur.y1,b.y1)}}
      consider(cur.t,cur.c/n,cur.y1-cur.y0)});
  }
  function round(psm,list){
    return Promise.all(list.map(function(v){var cv=v();return withOcr(function(w){return w.setParameters({tessedit_pageseg_mode:psm}).then(function(){return w.recognize(cv,{},{text:true,blocks:true})})}).then(function(o){if(psm==='7') consider(o.data.text,o.data.confidence||0,(y1-y0)*sc*0.8); else eat(o,psm)})}));
  }
  function sure(){return best&&best.conf>=70&&best.hr>=0.42}
  // a loose frame may hold several lines: the biggest one is the name
  // dark-on-light first; the inverted copies only when those found nothing sure
  await round('6',vars.slice(0,2));
  if(!sure()) await round('6',vars.slice(2));
  if(!sure()) await round('11',vars.slice(0,2));
  if(!best) await round('7',vars.slice(0,2));
  return best&&best.conf>=35?{text:best.text,conf:best.conf}:null;
}
/* Big letters often come out in pieces ("Arg" + "ivit"); join pieces of the same size on the same line. */
async function ocrWordsJoined(w,canvas,psm){
  await w.setParameters({tessedit_pageseg_mode:String(psm)});
  var out=await w.recognize(canvas,{},{text:true,blocks:true}),ws=[];
  (out.data.blocks||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){(l.words||[]).forEach(function(wd){
    var t=(wd.text||'').replace(/[^A-Za-z0-9\u0621-\u064A\-]/g,'');
    if(t.length>=2&&wd.confidence>=40&&/[A-Za-z\u0621-\u064A]{2}/.test(t)) ws.push({t:t,c:wd.confidence,x0:wd.bbox.x0,x1:wd.bbox.x1,y0:wd.bbox.y0,y1:wd.bbox.y1});
  })})})});
  ws.sort(function(a,b){return a.x0-b.x0});
  var used={},lines=[];
  ws.forEach(function(a,i){
    if(used[i]) return;used[i]=1;var cur=Object.assign({},a),n=1;
    for(var j=i+1;j<ws.length;j++){
      if(used[j]) continue;var b=ws[j],ha=cur.y1-cur.y0,hb=b.y1-b.y0;
      var ov=Math.min(cur.y1,b.y1)-Math.max(cur.y0,b.y0),gap=b.x0-cur.x1;
      if(ov>0.55*Math.min(ha,hb)&&Math.max(ha,hb)<1.45*Math.min(ha,hb)&&gap<0.6*Math.max(ha,hb)&&gap>-0.3*ha){
        used[j]=1;cur.t+=b.t;cur.c+=b.c;n++;cur.x1=Math.max(cur.x1,b.x1);cur.y0=Math.min(cur.y0,b.y0);cur.y1=Math.max(cur.y1,b.y1);
      }
    }
    var kk=canvas._k||1;
    if(cur.t.length>=3) lines.push({text:cur.t,h:(cur.y1-cur.y0)/kk,conf:cur.c/n,bb:{x0:cur.x0/kk,y0:cur.y0/kk,x1:cur.x1/kk,y1:cur.y1/kk}});
  });
  return {lines:lines,good:lines.filter(function(l){return l.conf>=70}).length,_ws:ws};
}
/* Negative of a grey image: turns white or light lettering on coloured panels into dark text the reader expects. */
function invertSmall(src,max){
  var k=Math.min(1,max/Math.max(src.width,src.height)),c=document.createElement('canvas');c.width=Math.round(src.width*k);c.height=Math.round(src.height*k);
  var x=c.getContext('2d');x.drawImage(src,0,0,c.width,c.height);
  var im=x.getImageData(0,0,c.width,c.height),d=im.data;
  for(var i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2]}
  x.putImageData(im,0,0);c._k=k;return c;
}
function turnCanvas(src,rot){
  if(!rot) return src;
  var side=rot%180!==0,c=document.createElement('canvas');c.width=side?src.height:src.width;c.height=side?src.width:src.height;
  var x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(src,-src.width/2,-src.height/2);return c;
}
async function ocrPass(w,canvas,psm){
  await w.setParameters({tessedit_pageseg_mode:String(psm)});
  var out=await w.recognize(canvas,{},{text:true,blocks:true}),lines=[],good=0;
  (out.data.blocks||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){
    (l.words||[]).forEach(function(wd){if(wd.confidence>=70&&/[A-Za-zء-ي]{3}/.test(wd.text)) good++});
    if(l.confidence<35||!l.text||!l.text.trim()) return;
    lines.push({text:l.text.trim(),h:l.bbox?l.bbox.y1-l.bbox.y0:0,conf:l.confidence,bb:l.bbox||null});
  })})});
  return {lines:lines,good:good};
}
function mergeLines(a,b){
  var seen={},out=[];
  a.concat(b).forEach(function(l){var k=cleanLine(l.text).toLowerCase();if(!k) return;if(seen[k]){if(l.conf>seen[k].conf) Object.assign(seen[k],l);return}seen[k]=l;out.push(l)});
  return out;
}
/* Fix O/0 and l/1 swaps around numbers so "5OO mq" still reads as "500 mg". */
function fixNumbers(t){
  return t.replace(/\bMil[a-z]{2,6}t(?:re|er)(s?)\b/gi,'Millilitre$1').replace(/(\d)[oO](?=\d|\s*(?:mg|mcg|ml|g\b|iu))/g,'$10').replace(/(\d)[oO]/g,'$10').replace(/[oO](?=\d)/g,'0')
    .replace(/(\d)[lI|](?=\d)/g,'$11').replace(/(\d)\s*M[Il1|]\b/g,'$1 ml').replace(/(\d{1,4})\s+9(?=\s*$|\s*[\/\n])/gm,'$1 mg').replace(/\bm[qg9]\b/gi,'mg').replace(/(\d)\s*rng\b/gi,'$1 mg').replace(/(\d)\s*mq\b/gi,'$1 mg');
}
/* Both readings may find a strength; prefer one they agree on and that looks like a usual dose. */
var USUAL=[0.1,0.25,0.5,1,2,2.5,4,5,10,12.5,15,20,25,30,35,40,50,60,70,75,80,100,120,125,150,160,200,250,300,320,400,450,500,600,625,750,800,850,875,1000];
function bestStrength(texts){
  var seen={};
  texts.forEach(function(t,ti){
    var re=new RegExp(STR_RE.source,'gi'),m;
    while((m=re.exec(t))){
      var s=(m[1]+' '+m[2]+(m[3]?m[3].replace(/\s+/g,''):'')).replace(/\s+/g,' ').trim(),k=s.toLowerCase();
      var v=parseFloat(m[1].replace(',','.'));
      if(!seen[k]) seen[k]={s:s,score:0,src:{}};
      var o=seen[k];if(!o.src[ti]){o.src[ti]=1;o.score+=2}
      if(USUAL.indexOf(v)>=0) o.score+=1.5;
      if(/^0\d/.test(m[1])) o.score-=4;
      if(m.index<t.length*0.6) o.score+=0.2;
    }
  });
  var best=null;Object.keys(seen).forEach(function(k){if(!best||seen[k].score>best.score) best=seen[k]});
  return best?best.s:'';
}
/* How far the text is tilted, in degrees (clockwise is positive). Takes the dark strokes that stand out from their
   surroundings and finds the angle at which they line up into the sharpest rows. */
function estimateSkew(src){
  var k=Math.min(1,900/Math.max(src.width,src.height)),w=Math.round(src.width*k),hh=Math.round(src.height*k);
  var c=document.createElement('canvas');c.width=w;c.height=hh;var x=c.getContext('2d');x.drawImage(src,0,0,w,hh);
  var d=x.getImageData(0,0,w,hh).data,g=new Float32Array(w*hh),I=new Float64Array((w+1)*(hh+1));
  for(var i=0;i<w*hh;i++) g[i]=d[i*4]*0.299+d[i*4+1]*0.587+d[i*4+2]*0.114;
  for(var y=0;y<hh;y++){var row=0;for(var xx=0;xx<w;xx++){row+=g[y*w+xx];I[(y+1)*(w+1)+xx+1]=I[y*(w+1)+xx+1]+row}}
  var R=7,pts=[];
  for(var y2=R;y2<hh-R;y2++) for(var x2=R;x2<w-R;x2++){
    var s=I[(y2+R+1)*(w+1)+x2+R+1]-I[(y2-R)*(w+1)+x2+R+1]-I[(y2+R+1)*(w+1)+x2-R]+I[(y2-R)*(w+1)+x2-R];
    if(g[y2*w+x2]<s/((2*R+1)*(2*R+1))-28) pts.push(x2,y2);
  }
  if(pts.length<400) return 0;
  var step=Math.max(1,Math.floor(pts.length/2/40000))*2;
  function score(deg){
    var a=deg*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),off=w+hh,bins=new Uint32Array(2*off+2),sum=0;
    for(var j=0;j<pts.length;j+=step){var b=Math.round(pts[j+1]*cs-pts[j]*sn)+off;bins[b]++}
    for(var q=0;q<bins.length;q++) sum+=bins[q]*bins[q];
    return sum;
  }
  var best=0,bs=-1;
  for(var a1=-30;a1<=30;a1+=1){var v=score(a1);if(v>bs){bs=v;best=a1}}
  for(var a2=best-1;a2<=best+1;a2+=0.25){var v2=score(a2);if(v2>bs){bs=v2;best=a2}}
  return best;
}
function rotateBy(src,deg){
  var r=deg*Math.PI/180,W=src.width,H=src.height,cw=Math.round(Math.abs(W*Math.cos(r))+Math.abs(H*Math.sin(r))),ch=Math.round(Math.abs(W*Math.sin(r))+Math.abs(H*Math.cos(r)));
  var c=document.createElement('canvas');c.width=cw;c.height=ch;var x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,cw,ch);x.translate(cw/2,ch/2);x.rotate(r);x.drawImage(src,-W/2,-H/2);return c;
}
/* Hospital pharmacy labels: "Item : Dextrokuf 15 Mg/5 Ml Syrup", "Dosage : 10 Millilitre Orally Three Times A Day for 7 Day(s) After Food". */
var LABEL_KEY=/^\W{0,3}(?:patient|pt\b|name|item|drug|medicine|medication|product|expiry|exp\b|dosage|directions?|sig\b|instructions?|ph\b|pharmacist|dr\b|doctor|physician|mrn|file|qty|quantity|refill|الاسم|المريض|الدواء|الجرعة|الصلاحية|الطبيب)/i;
function parseLabel(lines){
  var tx=lines.map(function(l){return cleanLine(fixNumbers(typeof l==='string'?l:l.text))}),r={};
  tx.forEach(function(t,i){
    var m;
    if(!r.name&&(m=t.match(/\b(?:item|drug|medicine|medication|product)\s*[:;.,]\s*(.{3,})/i))){
      var v=m[1].trim(),st=v.match(STR_RE),nm=rxName(v)||v.split(/\s+/)[0];
      if(nm&&/[A-Za-z]{3}/.test(nm)){r.name=nm.replace(/\s+\d.*$/,'').trim();if(st) r.strength=(st[1]+' '+st[2]+(st[3]?st[3].replace(/\s+/g,''):'')).replace(/\s+/g,' ').trim()}
      FORM_WORDS.some(function(f){if(f[1].test(v)){r.form=f[0];return true}});
    }
    if(!r.dose&&/^\W{0,3}(?:dosage|directions?|sig\b|instructions?|how to use|الجرعة|طريقة الاستعمال)/i.test(t)){
      // the value may sit a few lines further down when the label is printed in two columns
      var INS=/\b(?:orally|times?|daily|once|twice|every|hours?|tabs?|tablets?|puffs?|drops?|ml|millil\w*)\b|مرات|يومي|بالفم|حبة|ملعقة/i,both=t;
      if(!INS.test(t.replace(/^\W*\S+\s*[:;.]?/,''))){
        for(var k2=1;k2<=4;k2++){var c2=tx[i+k2];if(!c2) break;
          if(INS.test(c2)&&!/\bDr\.?\s/i.test(c2)){var c3=tx[i+k2+1]||'';both=t+' '+c2+(c3&&!LABEL_KEY.test(c3)&&/\b(?:days?|food|meals?|weeks?)\b|أيام|الأكل/i.test(c3)?' '+c3:'');break}}
      } else {var nx=tx[i+1]||'';if(nx&&!LABEL_KEY.test(nx)) both=t+' '+nx}
      r.dose=both;
    }
    if(!r.doctorName&&(m=t.match(/\bDr\.?\s*([A-Z][A-Za-z'\-]+(?:\s+[A-Z][A-Za-z'\-]+){0,3})/))) r.doctorName=m[1].trim();
    if(!r.hospitalName&&/hospital|medical cent(?:er|re)|medical city|clinic|مستشفى|مستشفي|مستوصف/i.test(t)&&!/^\W*(?:dr|patient|name)\b/i.test(t)){
      var hn=t.replace(/^\W+|\W+$/g,'').replace(/\s*\d.*$/,'').trim();if(hn.length>=6&&hn.length<=60) r.hospitalName=hn;
    }
  });
  // labels printed in two columns: the keys and their values come out on separate lines
  var keyed=tx.some(function(t){return /^\W{0,3}(?:item|dosage|expiry|patient|atient|directions?)\b/i.test(t)});
  if(keyed&&!r.name){
    var meds=parseRx(tx);
    if(meds.length){var m0=meds[0];r.name=m0.name;if(m0.strength&&!r.strength) r.strength=m0.strength;if(m0.form&&!r.form) r.form=m0.form}
  }
  if(keyed&&!r.expiry){
    var ex=null;tx.forEach(function(t){var m3=t.match(/\b(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})\b/);if(m3&&!ex){var yy=+m3[3],mm=+m3[2];if(yy>=+today().slice(0,4)&&yy<=+today().slice(0,4)+8&&mm>=1&&mm<=12) ex=yy+'-'+pad(mm)}});
    if(ex) r.expiry=ex;
  }
  if(r.dose&&r.dose.replace(/^\W*\S+\s*[:;.]?\s*/,'').length<6) r.dose=null;
  var src=r.dose||(keyed?tx.join(' '):'');
  if(src&&(r.dose||r.name)){
    var fq=rxFreq(src),dy=rxDays(src)||(function(){var m2=src.match(/(?:إلى|الى|for)\s*(\d{1,3})\s*(?:day|يوم|أيام|ايام)/i);return m2?+m2[1]:null})(),am=rxAmount(src);
    if(fq){r.per=fq.per||null;r.prn=!!fq.prn}
    if(dy) r.days=dy;
    if(am){r.amount=am.n;r.ml=!!am.ml}
    if(/after (?:food|meals?|eating)|بعد الأكل|بعد الاكل/i.test(src)) r.food='after';
    else if(/before (?:food|meals?|eating)|on an empty stomach|قبل الأكل|قبل الاكل|على الريق/i.test(src)) r.food='before';
    else if(/with (?:food|meals?)|مع الأكل|مع الاكل/i.test(src)) r.food='with';
  }
  if(r.doctorName) S.doctors.forEach(function(d){if(!r.doctorId&&(matchName(r.doctorName.toLowerCase(),d.name)||matchName(d.name.toLowerCase(),r.doctorName))) r.doctorId=d.id});
  if(r.hospitalName) S.hospitals.forEach(function(x){if(!r.hospitalId&&(matchName(r.hospitalName.toLowerCase(),x.name)||matchName(x.name.toLowerCase(),r.hospitalName))) r.hospitalId=x.id});
  return (r.name||r.per||r.amount||r.days)?r:null;
}

async function readBoxOcr(w,dataUrl){
  var img=await loadImage(dataUrl),W=img.naturalWidth,H=img.naturalHeight,rect=null;
  try{rect=await detectBox(dataUrl)}catch(e){}
  var r=rect||{x:0,y:0,w:1,h:1},sw=r.w*W,sh=r.h*H,k=Math.min(1,1600/Math.max(sw,sh));
  if(Math.max(sw,sh)*k<1200) k=Math.min(2,1200/Math.max(sw,sh));
  var base=document.createElement('canvas');base.width=Math.round(sw*k);base.height=Math.round(sh*k);
  base.getContext('2d').drawImage(img,r.x*W,r.y*H,sw,sh,0,0,base.width,base.height);
  var sk=0;try{sk=estimateSkew(base)}catch(e){}
  if(Math.abs(sk)>=1.5&&Math.abs(sk)<=30) base=rotateBy(base,-sk);
  var en=enhance(base),rot=0;
  // light lettering on a dark or coloured panel (common for brand names)
  function others(r){
    var tb0=turnCanvas(base,r),dm=Math.min(1000,Math.max(tb0.width,tb0.height)),lm=lightMap(tb0,1000,Math.round(dm*0.02),16),sm=satMap(tb0,1000);
    return Promise.all([withOcr(function(x){return ocrPass(x,tb0,3)}),withOcr(function(x){return ocrWordsJoined(x,lm,11)}),withOcr(function(x){return ocrWordsJoined(x,sm,11)})]);
  }
  // most boxes are upright: start the other passes right away instead of waiting for the orientation check
  var oth=others(0);oth.catch(function(){});
  var B=await withOcr(function(x){return ocrPass(x,en,11)});
  if(B.good<3){
    var alts=await Promise.all([90,270,180].map(function(r2){return withOcr(function(x){return ocrPass(x,turnCanvas(en,r2),11)}).then(function(t){t.rot=r2;return t})}));
    var bestAlt=null;alts.forEach(function(t){if(!bestAlt||t.good>bestAlt.good) bestAlt=t});
    if(bestAlt&&bestAlt.good>B.good){B=bestAlt;rot=bestAlt.rot}
  }
  var got=await oth;if(rot) got=await others(rot);
  var A=got[0],C1=got[1],C3=got[2],label=parseLabel(A.lines);
  C1.lines=C1.lines.filter(function(l){return /[A-Za-z]{3}/.test(l.text)&&l.conf>=45});
  B={lines:B.lines.concat(C1.lines,C3.lines.filter(function(l){return l.conf>=50&&/[A-Za-z]{3}/.test(l.text)})),good:B.good};
  if(!label) label=parseLabel(A.lines.concat(B.lines));
  // the largest lettering is usually the brand; re-read its whole area when it came out in pieces
  var big=null;A.lines.concat(B.lines).forEach(function(l){if(l.bb&&/[A-Za-z\u0621-\u064A]{2}/.test(l.text)&&(!big||l.h>big.h)) big=l});
  var bigLetters=big?cleanLine(big.text).replace(/[^A-Za-z\u0621-\u064A]/g,'').length:0;
  if(big&&!(label&&label.name)&&!matchDrug(big.text)&&(bigLetters<6||big.conf<80)){
    var hh2=big.bb.y1-big.bb.y0,tbc=turnCanvas(base,rot),rr=null;
    var rs=await Promise.all([[0.5,2.2,0.45,0.5],[2.2,0.5,0.45,0.5],[1.4,1.4,0.45,0.5]].map(function(ex){
      return regionRead(null,tbc,{x0:big.bb.x0-ex[0]*hh2,y0:big.bb.y0-ex[2]*hh2,x1:big.bb.x1+ex[1]*hh2,y1:big.bb.y1+ex[3]*hh2})}));
    rs.forEach(function(r3){if(r3&&r3.conf>=50&&(!rr||r3.text.length>rr.text.length||(r3.text.length===rr.text.length&&r3.conf>rr.conf))) rr=r3});
    if(rr&&rr.text.replace(/\s/g,'').length>=cleanLine(big.text).replace(/\s/g,'').length) B.lines.push({text:rr.text,h:big.h*1.05,conf:Math.max(rr.conf,70),bb:big.bb});
  }
  var lines=mergeLines(A.lines,B.lines);
  var ta=A.lines.map(function(l){return l.text}).join('\n'),tb=B.lines.map(function(l){return l.text}).join('\n');
  var full=fixNumbers(ta+'\n'+tb);
  var strength=(label&&label.strength)||bestStrength([fixNumbers(ta),fixNumbers(tb)]);
  if(strength&&!/\//.test(strength)){var pm=full.match(new RegExp(strength.replace(/\s+/g,'\\s*')+'\\s*\\/\\s*(\\d{1,3})\\s*ml','i'));if(pm) strength=strength+'/'+pm[1]+' ml'}
  // when the box itself couldn't be told apart from the background, frame the printed text instead
  var photo=null;
  if(!rect){
    var cv=turnCanvas(base,rot),x0=1e9,y0=1e9,x1=-1,y1=-1,n=0;
    A.lines.concat(B.lines).forEach(function(l){if(!l.bb||l.conf<65||!/[A-Za-z\u0621-\u064A]{3}/.test(l.text)) return;n++;x0=Math.min(x0,l.bb.x0);y0=Math.min(y0,l.bb.y0);x1=Math.max(x1,l.bb.x1);y1=Math.max(y1,l.bb.y1)});
    if(n>=2){
      var W2=cv.width,H2=cv.height,mx=(x1-x0)*0.18+W2*0.03,my=(y1-y0)*0.35+H2*0.03;
      var rx0=Math.max(0,x0-mx),ry0=Math.max(0,y0-my),rx1=Math.min(W2,x1+mx),ry1=Math.min(H2,y1+my);
      if((rx1-rx0)*(ry1-ry0)<W2*H2*0.85) photo={src:cv.toDataURL('image/jpeg',0.9),rect:{x:rx0/W2,y:ry0/H2,w:(rx1-rx0)/W2,h:(ry1-ry0)/H2}};
    }
  }
  return {lines:lines.map(function(l){return Object.assign({},l,{text:fixNumbers(l.text)})}),full:full,rot:rot,strength:strength,label:label,skew:sk,photo:photo};
}

async function readLocal(dataUrl,token){
  var first=!ocrWorker;
  if(first&&F&&F._scanToken===token){F._scan.msg=L('جارٍ تجهيز القارئ لأول مرة…','Preparing the reader for the first time…');drawForm()}
  var w;
  try{w=await getOcr()}catch(e){var er=new Error('ocr');er.userMsg=L('تعذّر تشغيل قارئ النص على هذا الجوال. اكتب الاسم يدويًا.','The text reader couldn’t start on this phone. Type the name instead.');throw er}
  if(F&&F._scanToken===token&&first){F._scan.msg=L('جارٍ قراءة العلبة…','Reading the box…');drawForm()}
  var got=await readBoxOcr(w,dataUrl);
  var r=analyzeText(got.full);r.cands=nameCands(got.lines);r.rot=got.rot;if(got.strength) r.strength=got.strength;
  r.label=got.label;r.photo=got.photo;
  if(got.label){
    if(got.label.form) r.form=got.label.form;
    if(got.label.expiry&&!r.expiry) r.expiry=got.label.expiry;
    if(got.label.name){var ln=got.label.name,dm=matchDrug(ln);if(dm&&dm.d<=1) ln=dm.name;r.cands=[ln].concat(r.cands.filter(function(c){return c.toLowerCase()!==ln.toLowerCase()}))}
  }
  return r;
}

/* on the web: Claude reads the photo */
async function readClaude(dataUrl){
  var c=await shrink(dataUrl,1500);
  var blob=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',0.85)});
  var prompt='This is a photo of a medicine package or pharmacy label. Read what is printed and reply with JSON only, no prose:\n'+
    '{"name": brand or trade name exactly as printed (keep its original language), "generic": active ingredient(s) or null, '+
    '"strength": strength as printed such as "500 mg" or "250 mg/5 ml" or null, "form": one of "pill","capsule","effervescent","chewable","lozenge","syrup","drops","inhaler","spray","injection","cream","sachet","patch","suppository","other" or null, '+
    '"count": number of units in the pack as an integer or null, "expiry": expiry date as "YYYY-MM" or null, "other": up to 3 other short names printed prominently (array)}.\n'+
    'If this is not a medicine package, reply {"name": null}. Do not guess text you cannot read.';
  var v;
  try{v=await sampleFn.json(prompt,{images:[blob]})}
  catch(e){
    var err=new Error('sample');
    err.userMsg=e&&e.code==='rate_limited'?L('طلبات كثيرة في وقت قصير. حاول بعد دقيقة.','Too many requests. Try again in a minute.'):(e&&e.code==='not_granted'?L('قراءة الصور غير مسموحة في هذه الصفحة.','Reading photos isn’t allowed on this page.'):L('لم أتمكن من قراءة الصورة. جرّب مرة أخرى.','Couldn’t read the photo. Try again.'));
    throw err;
  }
  if(!v||typeof v!=='object') v={};
  var cands=[];
  [v.name,v.generic].concat(Array.isArray(v.other)?v.other:[]).forEach(function(x){
    if(typeof x==='string'){x=x.trim().slice(0,60);if(x&&cands.indexOf(x)<0) cands.push(x)}
  });
  var r={cands:cands.slice(0,6),strength:typeof v.strength==='string'?v.strength.trim().slice(0,40):'',
    form:FORMS[v.form]?v.form:'',count:(v.count|0)>0&&(v.count|0)<=500?(v.count|0):null,
    expiry:typeof v.expiry==='string'&&/^20\d\d-(0[1-9]|1[0-2])$/.test(v.expiry)?v.expiry:null};
  return r;
}
if(!NB){(async function(){
  try{
    if(!window.claude||!window.claude.use) return;
    var smp=await window.claude.use('sample');
    if(!smp) return;
    var lim=smp.limits?await smp.limits():{images:true};
    if(!lim||!lim.images) return;
    sampleFn=smp;scanMode='claude';
    if(F&&!sheet.hidden) drawForm();
  }catch(e){}
})();}

