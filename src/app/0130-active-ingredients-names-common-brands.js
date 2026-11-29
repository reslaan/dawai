/* ---------- active ingredients: names, common brands, duplicate warnings ---------- */
var ING_LIST=[
  ['paracetamol','باراسيتامول','Paracetamol','acetaminophen','اسيتامينوفين','براسيتامول'],
  ['ibuprofen','إيبوبروفين','Ibuprofen','ايبوبروفين'],
  ['diclofenac','ديكلوفيناك','Diclofenac'],
  ['aspirin','أسبرين','Aspirin','acetylsalicylic acid','حمض الأسيتيل ساليسيليك'],
  ['caffeine','كافيين','Caffeine'],
  ['diphenhydramine','ديفينهيدرامين','Diphenhydramine'],
  ['pseudoephedrine','سودوإيفيدرين','Pseudoephedrine','سودوافيدرين'],
  ['amoxicillin','أموكسيسيلين','Amoxicillin','اموكسيسيلين'],
  ['clavulanate','حمض الكلافولانيك','Clavulanic acid','clavulanate','كلافولانات'],
  ['azithromycin','أزيثرومايسين','Azithromycin'],
  ['clarithromycin','كلاريثرومايسين','Clarithromycin'],
  ['ciprofloxacin','سيبروفلوكساسين','Ciprofloxacin'],
  ['levofloxacin','ليفوفلوكساسين','Levofloxacin'],
  ['moxifloxacin','موكسيفلوكساسين','Moxifloxacin'],
  ['cefuroxime','سيفوروكسيم','Cefuroxime'],
  ['cefixime','سيفيكسيم','Cefixime'],
  ['metronidazole','ميترونيدازول','Metronidazole'],
  ['metformin','ميتفورمين','Metformin'],
  ['sitagliptin','سيتاجليبتين','Sitagliptin'],
  ['vildagliptin','فيلداجليبتين','Vildagliptin'],
  ['glimepiride','جليميبيريد','Glimepiride'],
  ['gliclazide','جليكلازيد','Gliclazide'],
  ['empagliflozin','إمباجليفلوزين','Empagliflozin'],
  ['dapagliflozin','داباجليفلوزين','Dapagliflozin'],
  ['semaglutide','سيماجلوتايد','Semaglutide'],
  ['dulaglutide','دولاجلوتايد','Dulaglutide'],
  ['glargine','إنسولين جلارجين','Insulin glargine','glargine'],
  ['aspart','إنسولين أسبارت','Insulin aspart','aspart'],
  ['lispro','إنسولين ليسبرو','Insulin lispro','lispro'],
  ['atorvastatin','أتورفاستاتين','Atorvastatin'],
  ['rosuvastatin','روزوفاستاتين','Rosuvastatin'],
  ['bisoprolol','بيسوبرولول','Bisoprolol'],
  ['amlodipine','أملوديبين','Amlodipine'],
  ['valsartan','فالسارتان','Valsartan'],
  ['telmisartan','تلميسارتان','Telmisartan'],
  ['perindopril','بيريندوبريل','Perindopril'],
  ['hydrochlorothiazide','هيدروكلوروثيازيد','Hydrochlorothiazide'],
  ['furosemide','فوروسيميد','Furosemide'],
  ['clopidogrel','كلوبيدوجريل','Clopidogrel'],
  ['apixaban','أبيكسابان','Apixaban'],
  ['rivaroxaban','ريفاروكسابان','Rivaroxaban'],
  ['warfarin','وارفارين','Warfarin'],
  ['esomeprazole','إيزوميبرازول','Esomeprazole'],
  ['omeprazole','أوميبرازول','Omeprazole'],
  ['pantoprazole','بانتوبرازول','Pantoprazole'],
  ['rabeprazole','رابيبرازول','Rabeprazole'],
  ['domperidone','دومبيريدون','Domperidone'],
  ['hyoscine','هيوسين بيوتيل بروميد','Hyoscine butylbromide','hyoscine'],
  ['loratadine','لوراتادين','Loratadine'],
  ['desloratadine','ديسلوراتادين','Desloratadine'],
  ['cetirizine','سيتيريزين','Cetirizine'],
  ['fexofenadine','فيكسوفينادين','Fexofenadine'],
  ['rupatadine','روباتادين','Rupatadine'],
  ['montelukast','مونتيلوكاست','Montelukast'],
  ['salbutamol','سالبوتامول','Salbutamol','albuterol'],
  ['budesonide','بوديزونيد','Budesonide'],
  ['formoterol','فورموتيرول','Formoterol'],
  ['fluticasone','فلوتيكازون','Fluticasone'],
  ['salmeterol','سالميترول','Salmeterol'],
  ['beclometasone','بيكلوميثازون','Beclometasone','beclomethasone'],
  ['ambroxol','أمبروكسول','Ambroxol'],
  ['levothyroxine','ليفوثيروكسين','Levothyroxine','thyroxine'],
  ['escitalopram','إسيتالوبرام','Escitalopram'],
  ['sertraline','سيرترالين','Sertraline'],
  ['fusidic','حمض الفيوسيديك','Fusidic acid'],
  ['xylometazoline','زايلوميتازولين','Xylometazoline'],
  ['cholecalciferol','كوليكالسيفيرول (فيتامين د3)','Cholecalciferol (vitamin D3)','cholecalciferol','vitamin d3','فيتامين د3']
];
var ING_BRANDS=[
  [/panadol\s*cold|بنادول\s*كولد/,['paracetamol'],1],
  [/panadol\s*extra|بنادول\s*[اإ]كسترا/,['paracetamol','caffeine']],
  [/panadol\s*night|بنادول\s*نايت/,['paracetamol','diphenhydramine']],
  [/panadol|بنادول|adol\b|[اأ]دول|fevadol|فيفادول|tylenol|تايلينول|revanin|ريفانين/,['paracetamol']],
  [/brufen|بروفين|advil|[اأ]دفيل|nurofen|نوروفين|profinal|بروفينال/,['ibuprofen']],
  [/voltaren|فولتارين|cataflam|كتافلام|كاتافلام/,['diclofenac']],
  [/aspocid|[اأ]سبوسيد/,['aspirin']],
  [/augmentin|[اأ]وجمنتين/,['amoxicillin','clavulanate']],
  [/amoxil|[اأ]موكسيل/,['amoxicillin']],
  [/zithromax|زيثروماكس/,['azithromycin']],
  [/klacid|كلاسيد/,['clarithromycin']],
  [/ciprobay|سيبروباي/,['ciprofloxacin']],
  [/tavanic|تافانيك/,['levofloxacin']],
  [/avelox|[اأ]فيلوكس/,['moxifloxacin']],
  [/zinnat|زينات/,['cefuroxime']],
  [/suprax|سوبراكس/,['cefixime']],
  [/flagyl|فلاجيل/,['metronidazole']],
  [/janumet|جانوميت/,['sitagliptin','metformin']],
  [/januvia|جانوفيا/,['sitagliptin']],
  [/galvus\s*met|جالفس\s*ميت|جالفوس\s*ميت/,['vildagliptin','metformin']],
  [/galvus|جالفس|جالفوس/,['vildagliptin']],
  [/glucophage|جلوكوفاج/,['metformin']],
  [/amaryl|[اأ]ماريل/,['glimepiride']],
  [/diamicron|دياميكرون/,['gliclazide']],
  [/jardiance|جارديانس/,['empagliflozin']],
  [/forxiga|فوركسيجا/,['dapagliflozin']],
  [/ozempic|[اأ]وزمبيك/,['semaglutide']],
  [/trulicity|تروليسيتي/,['dulaglutide']],
  [/lantus|لانتوس|toujeo|توجيو/,['glargine']],
  [/novorapid|نوفورابيد/,['aspart']],
  [/humalog|هيومالوج/,['lispro']],
  [/lipitor|ليبيتور/,['atorvastatin']],
  [/crestor|كريستور/,['rosuvastatin']],
  [/concor|كونكور/,['bisoprolol']],
  [/exforge|[اإ]كسفورج/,['amlodipine','valsartan']],
  [/norvasc|نورفاسك/,['amlodipine']],
  [/co-?\s*diovan|كو\s*ديوفان/,['valsartan','hydrochlorothiazide']],
  [/diovan|ديوفان/,['valsartan']],
  [/micardis|ميكارديس/,['telmisartan']],
  [/coversyl|كوفرسيل/,['perindopril']],
  [/lasix|لازكس|لاسكس/,['furosemide']],
  [/plavix|بلافيكس/,['clopidogrel']],
  [/eliquis|[اإ]ليكويس/,['apixaban']],
  [/xarelto|زاريلتو/,['rivaroxaban']],
  [/marevan|ماريفان|coumadin|كومادين/,['warfarin']],
  [/nexium|نيكسيوم/,['esomeprazole']],
  [/losec|لوسيك/,['omeprazole']],
  [/controloc|كونترولوك/,['pantoprazole']],
  [/pariet|باريت/,['rabeprazole']],
  [/motilium|موتيليوم/,['domperidone']],
  [/buscopan|بوسكوبان/,['hyoscine']],
  [/aerius|[اإ]يريوس/,['desloratadine']],
  [/claritine|clarityne|كلاريتين/,['loratadine']],
  [/zyrtec|زيرتك/,['cetirizine']],
  [/telfast|تلفاست/,['fexofenadine']],
  [/pafinur|بافينور/,['rupatadine']],
  [/singulair|سينجولير/,['montelukast']],
  [/ventolin|فنتولين/,['salbutamol']],
  [/symbicort|سيمبيكورت/,['budesonide','formoterol']],
  [/seretide|سيريتايد/,['fluticasone','salmeterol']],
  [/foster|فوستر/,['beclometasone','formoterol']],
  [/mucosolvan|ميوكوسولفان|موكوسولفان/,['ambroxol']],
  [/eltroxin|[اإ]لتروكسين|euthyrox|يوثيروكس|synthroid|سينثرويد/,['levothyroxine']],
  [/cipralex|سيبرالكس/,['escitalopram']],
  [/lustral|لوسترال|zoloft|زولوفت/,['sertraline']],
  [/fucidin|فيوسيدين/,['fusidic']],
  [/otrivin|[اأ]وتريفين/,['xylometazoline']]
];
var ING_MAP=null;
function ingIndex(){
  if(ING_MAP) return ING_MAP;
  ING_MAP={};
  ING_LIST.forEach(function(r){r.slice(1).forEach(function(n){ING_MAP[normQ(n).trim()]=r[0]})});
  return ING_MAP;
}
function ingInfo(id){for(var i=0;i<ING_LIST.length;i++) if(ING_LIST[i][0]===id) return ING_LIST[i];return null}
function ingKey(n){var q=normQ(String(n||'')).replace(/\s+/g,' ').trim();return ingIndex()[q]||q}
function ingLabel(id){var r=ingInfo(id);return r?L(r[1],r[2]):id}
/* suggestion from the medicine's name: a known brand or the ingredient itself */
function brandIngs(name){
  var q=normQ(name).trim();if(!q) return null;
  for(var i=0;i<ING_BRANDS.length;i++) if(ING_BRANDS[i][0].test(q)) return {ids:ING_BRANDS[i][1],partial:!!ING_BRANDS[i][2]};
  var idx=ingIndex(),words=q.split(/[\s\-+]+/);
  for(var w=0;w<words.length;w++) if(idx[words[w]]) return {ids:[idx[words[w]]],partial:false};
  return null;
}
/* ingredients printed on the box, with a strength right after when there is one */
function findIngs(full){
  var t=String(full||''),out=[],seen={};
  ING_LIST.forEach(function(r){
    if(seen[r[0]]) return;
    r.slice(2).forEach(function(n){
      if(seen[r[0]]||n.length<5) return;
      var re=new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s*')+'(?:\\s+(?:hcl|sodium|potassium|calcium|dipropionate|fumarate))?\\s*(\\d+(?:[.,]\\d+)?\\s*(?:mg|mcg|µg|g|iu|%))?','i');
      var mm=t.match(re);
      if(mm){seen[r[0]]=1;out.push({n:ingLabel(r[0]),d:mm[1]?mm[1].replace(/\s+/g,' ').replace(/mcg|µg/i,L('ميكروجرام','mcg')).replace(/\bmg\b/i,L('ملجم','mg')).trim():''})}
    });
  });
  return out.slice(0,4);
}
function unitFix(d){return String(d).replace(/(\d)\s*(?:mg|ملغ|مجم)(?![a-z])/i,'$1 '+L('ملجم','mg')).replace(/(\d)\s*(?:mcg|µg|ميكروغرام)(?![a-z])/i,'$1 '+L('ميكروجرام','mcg')).replace(/\s+/g,' ').trim()}
function parseIng(txt){
  var s=String(txt||'').replace(/\s+/g,' ').trim();if(!s) return null;
  var m=s.match(/^(.*?)[\s:]*(\d+(?:[.,]\d+)?\s*(?:ملجم|ملغ|مجم|mg|ميكروجرام|ميكروغرام|mcg|µg|جرام|غرام|جم|g|وحدة|iu|%)(?:\s*\/\s*\d*\s*(?:مل|ml))?)$/i);
  var n=(m?m[1]:s).trim(),d=m?unitFix(m[2].trim()):'';if(!n) return null;
  var k=ingKey(n),info=ingInfo(k);
  return {n:info?ingLabel(k):n,d:d};
}
/* the ingredient keys of a medicine: what the user entered, else a known brand */
function medIngIds(m){
  var ks=(m.ings||[]).map(function(g){return ingKey(g.n)});
  if(!ks.length){var b=brandIngs(m.name);if(b) ks=b.ids.slice()}
  return ks.filter(function(k,i){return k&&ks.indexOf(k)===i});
}
/* milligrams of one ingredient in one unit (tablet, capsule...) */
function mgOf(str){
  var m=String(str||'').replace(/,/g,'').match(/(\d+(?:\.\d+)?)\s*(ملجم|ملغ|مجم|mg|جرام|غرام|جم|g)(?![A-Za-z])/i);
  if(!m) return null;var v=parseFloat(m[1]);return /^(جرام|غرام|جم|g)$/i.test(m[2])?v*1000:v;
}
var SOLID={pill:1,capsule:1,effervescent:1,chewable:1,sachet:1,lozenge:1};
function paraDaily(m){
  if(!SOLID[m.form]||m.freq.type==='prn') return 0;
  var ids=medIngIds(m);if(ids.indexOf('paracetamol')<0) return 0;
  var g=(m.ings||[]).filter(function(x){return ingKey(x.n)==='paracetamol'})[0];
  var mg=g&&g.d?mgOf(g.d):null;if(mg===null&&ids.length===1) mg=mgOf(m.detail);
  if(!mg) return 0;
  return mg*(parseFloat(m.amount)||1)*Math.max(1,(m.times||[]).length);
}
/* same ingredient in two or more current medicines of the same person, and a paracetamol total above 4 g */
function ingIssues(list,extra){
  var by={},out=[];
  list.concat(extra?[extra]:[]).forEach(function(m){
    var p=m.pid||'';by[p]=by[p]||[];by[p].push(m);
  });
  Object.keys(by).forEach(function(p){
    var ms=by[p],seen={};
    ms.forEach(function(m){medIngIds(m).forEach(function(k){(seen[k]=seen[k]||[]).push(m)})});
    Object.keys(seen).forEach(function(k){
      var g=seen[k].filter(function(m,i,a){return a.indexOf(m)===i});
      if(g.length<2) return;
      var key=k+'|'+g.map(function(m){return m.id||'new'}).sort().join(',');
      if(!extra&&(S.settings.dupOk||{})[key]) return;
      out.push({type:'dup',k:k,key:key,meds:g});
    });
    var tot=0,pm=[];ms.forEach(function(m){var d=paraDaily(m);if(d){tot+=d;pm.push(m)}});
    if(tot>4000) out.push({type:'para',total:tot,meds:pm});
  });
  return out;
}
function andJoin(n){var w=function(x){return LANG==='en'?' and ':(/^[A-Za-z0-9]/.test(x)?' و ':' و')};if(n.length<2) return n.join('');return n.slice(0,-1).join(L('، ',', '))+w(n[n.length-1])+n[n.length-1]}
function nameList(ms){return andJoin(ms.map(function(m){return m.name||L('هذا الدواء','this medicine')}))}
function issueText(x,forNew){
  if(x.type==='para') return {title:L('مجموع الباراسيتامول اليومي '+x.total.toLocaleString('en-US')+' ملجم','Daily paracetamol total: '+x.total.toLocaleString('en-US')+' mg'),
    sub:L('أعلى من الحد المعتاد للبالغين (4,000 ملجم يوميًا). راجع الطبيب أو الصيدلي.','Above the usual adult limit (4,000 mg a day). Check with your doctor or pharmacist.')};
  var nm=ingLabel(x.k);
  if(forNew){var others=x.meds.filter(function(m){return m.id!==forNew});
    var q=andJoin(others.map(function(m){return '«'+m.name+'»'}));
    return {title:L(nm+' موجود في '+(others.length>1?'أدوية أخرى':'دواء آخر'),nm+' is in '+(others.length>1?'other medicines':'another medicine')),
      sub:L(q+(others.length===1?' فيه':(others.length===2?' فيهما':' فيها'))+' نفس المادة. لا تجمع '+(others.length===1?'بينهما':'بينها')+' إلا بتوجيه الطبيب أو الصيدلي.',q.replace(/[«»]/g,'"')+' contain the same ingredient. Don’t take them together unless your doctor or pharmacist says so.')}}
  var two=x.meds.length===2;
  return {title:nameList(x.meds),sub:L((two?'فيهما':'فيها')+' نفس المادة الفعالة: '+nm+'. لا تجمع '+(two?'بينهما':'بينها')+' إلا بتوجيه الطبيب أو الصيدلي.','They share an active ingredient: '+nm+'. Don’t combine them unless your doctor or pharmacist says so.')};
}
function curMeds(){return S.meds.filter(function(m){return active(m)})}

