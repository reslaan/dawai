/* ---------- lab values over time ---------- */
var ANALYTES=[
  ['hba1c',/hba[1il]c|\ba[1il]c\b|glycated|glycosylated|السكر التراكمي/i,'HbA1c','%'],
  ['glucose',/fasting (blood )?(glucose|sugar)|\bfbs\b|\bfbg\b|\bglucose\b|السكر الصائم|سكر الدم/i,L('السكر','Glucose'),'mg/dL'],
  ['ldl',/\bldl\b/i,'LDL','mg/dL'],
  ['hdl',/\bhdl\b/i,'HDL','mg/dL'],
  ['tg',/triglycerid|\btg\b/i,L('الدهون الثلاثية','Triglycerides'),'mg/dL'],
  ['chol',/total cholesterol|^cholesterol|الكوليسترول/i,L('الكوليسترول','Cholesterol'),'mg/dL'],
  ['tsh',/\btsh\b/i,'TSH','mIU/L'],
  ['ft4',/free t4|\bft4\b/i,'Free T4','pmol/L'],
  ['vitd',/vitamin\s*d|25[\s-]*\(?oh\)?|فيتامين د/i,L('فيتامين د','Vitamin D'),'ng/mL'],
  ['b12',/\bb\s?12\b|cobalamin/i,'B12','pg/mL'],
  ['ferritin',/ferritin/i,L('الفيريتين','Ferritin'),'ng/mL'],
  ['iron',/^(serum )?iron\b|الحديد/i,L('الحديد','Iron'),'µg/dL'],
  ['hb',/h(a)?emoglobin(?!\s*a)|\bhgb\b|^hb\b|الهيموجلوبين/i,L('الهيموجلوبين','Haemoglobin'),'g/dL'],
  ['wbc',/\bwbc\b|white blood/i,'WBC','10^9/L'],
  ['plt',/platelet|\bplt\b/i,L('الصفائح','Platelets'),'10^9/L'],
  ['creat',/creatinine|الكرياتينين/i,L('الكرياتينين','Creatinine'),'mg/dL'],
  ['urea',/\burea\b|\bbun\b/i,L('اليوريا','Urea'),'mg/dL'],
  ['egfr',/egfr/i,'eGFR','mL/min'],
  ['alt',/\balt\b|\bsgpt\b/i,'ALT','U/L'],
  ['ast',/\bast\b|\bsgot\b/i,'AST','U/L'],
  ['crp',/\bcrp\b|c-reactive/i,'CRP','mg/L'],
  ['uric',/uric acid|حمض اليوريك/i,L('حمض اليوريك','Uric acid'),'mg/dL'],
  ['psa',/\bpsa\b/i,'PSA','ng/mL'],
  ['ca',/calcium|الكالسيوم/i,L('الكالسيوم','Calcium'),'mg/dL'],
  ['k',/potassium|البوتاسيوم/i,L('البوتاسيوم','Potassium'),'mmol/L'],
  ['na',/sodium|الصوديوم/i,L('الصوديوم','Sodium'),'mmol/L'],
  ['sperm',/count\s*\/\s*ml|sperm\s*(?:count|concentration)(?!\s*in\s*ejac)|concentration\s*\/\s*ml|تركيز الحيوانات المنوية/i,L('التركيز','Sperm concentration'),'million/mL'],
  ['rapid',/rapid(?:ly)?\s*progressive|الحركة السريعة/i,L('الحركة السريعة','Rapid progressive'),'%'],
  ['morph',/normal\s*(?:forms|morphology)|الأشكال الطبيعية/i,L('الأشكال الطبيعية','Normal forms'),'%'],
  ['dfi',/dna\s*fragmentation\s*index|\bdfi\b|\bsdf\b(?=\s*[:=]?\s*\d)/i,L('تفتت الحمض النووي','DNA fragmentation'),'%']
];
function analyteName(k){for(var i=0;i<ANALYTES.length;i++) if(ANALYTES[i][0]===k) return typeof ANALYTES[i][2]==='string'&&/^[^؀-ۿ]*$/.test(ANALYTES[i][2])?ANALYTES[i][2]:analyteLabel(i);return k}
function analyteLabel(i){
  var LBL={glucose:['السكر','Glucose'],tg:['الدهون الثلاثية','Triglycerides'],chol:['الكوليسترول','Cholesterol'],vitd:['فيتامين د','Vitamin D'],ferritin:['الفيريتين','Ferritin'],
    iron:['الحديد','Iron'],hb:['الهيموجلوبين','Haemoglobin'],plt:['الصفائح','Platelets'],creat:['الكرياتينين','Creatinine'],urea:['اليوريا','Urea'],uric:['حمض اليوريك','Uric acid'],
    ca:['الكالسيوم','Calcium'],k:['البوتاسيوم','Potassium'],na:['الصوديوم','Sodium'],
    sperm:['تركيز الحيوانات المنوية','Sperm concentration'],rapid:['الحركة السريعة','Rapid progressive'],morph:['الأشكال الطبيعية','Normal forms'],dfi:['تفتت الحمض النووي','DNA fragmentation']};
  var k=ANALYTES[i][0];return LBL[k]?L(LBL[k][0],LBL[k][1]):ANALYTES[i][2];
}
/* "HbA1c: 6.8 % (4.0 - 5.6) ↑" → {k:'hba1c', v:6.8, unit:'%', flag:'H'} */
var VAL_BOUNDS={sperm:[0,1000],rapid:[0,100],morph:[0,100],dfi:[0,100],hba1c:[3,20],glucose:[20,900],ldl:[10,500],hdl:[5,200],chol:[50,700],tg:[10,4000],creat:[0.1,20],urea:[2,300],hb:[3,25],plt:[5,2000],wbc:[0.3,200],vitd:[2,250],tsh:[0.001,150],ferritin:[1,5000],alt:[1,5000],ast:[1,5000],uric:[0.5,20],k:[1.5,9],na:[100,180],ca:[4,16],psa:[0,500],crp:[0,500],egfr:[2,200]};
/* a range that can't belong to this value (a decimal point lost in the scan) is ignored rather than shown as low or high */
function refOk(v,lo,hi){
  if(lo===null||hi===null) return true;
  if(v<lo&&v%1!==0&&lo%1===0&&hi%1===0&&v*10>=lo&&v*10<=hi) return false;
  if(v>hi&&v%1===0&&(lo%1!==0||hi%1!==0)&&v/10>=lo&&v/10<=hi) return false;
  return true;
}
function parseValues(text){
  var out=[],seen={};
  String(text||'').split('\n').forEach(function(line){
    var l=line.trim();if(!l) return;
    for(var i=0;i<ANALYTES.length;i++){
      var a=ANALYTES[i],m=l.match(a[1]);if(!m) continue;
      if(seen[a[0]]) return;
      var rest=l.slice(m.index+m[0].length).replace(/^[^0-9<>-]*/,'');
      var n=rest.match(/(\d+(?:[.,]\d+)?)/);if(!n) return;
      var v=parseFloat(n[1].replace(',','.'));if(!isFinite(v)) return;
      if(a[0]==='sperm'){
        // "82,000,000/ML" or "82 x10^6": kept in millions per mL
        var big=rest.match(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/);if(!big) return;
        n=big;v=/,/.test(big[1])?parseInt(big[1].replace(/,/g,''),10):parseFloat(big[1]);
        if(v>=10000) v=Math.round(v/1e5)/10;
      }
      var bd=VAL_BOUNDS[a[0]];if(bd&&(v<bd[0]||v>bd[1])) return;
      var after=rest.slice(n.index+n[0].length);
      var u=after.match(/^\s*(?:[HL]\b\s*)?(%|mg\/dl|mmol\/l|g\/dl|g\/l|u\/l|iu\/l|ng\/ml|ng\/dl|pg\/ml|miu\/l|µiu\/ml|uiu\/ml|μiu\/ml|pmol\/l|nmol\/l|µmol\/l|umol\/l|mg\/l|meq\/l|ml\/min[^\s]*|10\^?\d\/[µu]?l|x\s?10\S*)/i);
      var flag=/↑|\bH\b|\bhigh\b|مرتفع/i.test(after)?'H':(/↓|\bL\b|\blow\b|منخفض/i.test(after)?'L':null);
      seen[a[0]]=1;
      var e={k:a[0],v:v,unit:u?u[1]:a[3],flag:flag};
      if(a[0]!=='sperm'){
        var tail=after.slice(u?u[0].length:0),num=function(x){return parseFloat(x.replace(',','.'))};
        var rg=tail.match(/(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)/),lt=tail.match(/(?:<|≤|less than|up to|أقل من)\s*=?\s*(\d+(?:[.,]\d+)?)/i),gt=tail.match(/(?:>|≥|more than|greater than|أكثر من)\s*=?\s*(\d+(?:[.,]\d+)?)/i);
        var lo=null,hi=null;
        if(rg){
          lo=num(rg[1]);hi=num(rg[2]);
          // a scan that dropped the decimal point: "07 - 13" is 0.7 - 1.3
          if(/^0\d+$/.test(rg[1])&&!/[.,]/.test(rg[2])){var sc=Math.pow(10,rg[1].length-1);lo=lo/sc;hi=hi/sc}
          if(!(hi>lo)) lo=hi=null;
        }
        else if(lt) hi=num(lt[1]); else if(gt) lo=num(gt[1]);
        if(bd&&((hi!==null&&hi>bd[1]*2)||(lo!==null&&lo>bd[1]))) lo=hi=null;
        if(!refOk(v,lo,hi)) lo=hi=null;
        if(lo!==null) e.lo=lo;if(hi!==null) e.hi=hi;
      }
      out.push(e);
      return;
    }
  });
  return out;
}
function labSummary(l){
  if(l.kind==='lab'&&l.values&&l.values.length){
    var g=groupOf(l.id),prev=null;
    if(g){var ix=-1;g.items.forEach(function(x,i){if(x.id===l.id) ix=i});prev=ix>=0?g.items.slice(ix+1):[]}
    var vs=l.values.slice().sort(function(a,b){return (b.flag?1:0)-(a.flag?1:0)}).slice(0,4);
    return h('div',{class:'vchips'},vs.map(function(x){
      var was=null;(prev||[]).some(function(p){return (p.values||[]).some(function(y){if(y.k===x.k){was=y.v;return true}})});
      return h('span',{class:'vchip'+(x.flag?' '+x.flag:'')},
        h('span',{class:'vk',text:analyteName(x.k)}),
        h('b',{dir:'ltr',text:fmtNum(x.v)+(x.unit?' '+(x.unit==='million/mL'?L('مليون/مل','million/mL'):x.unit):'')+(x.flag==='H'?' ↑':x.flag==='L'?' ↓':'')}),
        was!==null&&was!==x.v?h('span',{class:'vw',text:L('كان ','was ')+fmtNum(was)}):null);
    }));
  }
  var t=String(l.result||''),m=t.match(/(?:impression|conclusion|opinion|الانطباع|الخلاصة|الاستنتاج|الرأي)\s*[:：-]?\s*([\s\S]{4,220})/i);
  if(m){var tx=m[1].split('\n').filter(function(x){return x.trim()}).slice(0,2).join(' ').trim();if(tx.length>150) tx=tx.slice(0,147)+'…';return h('span',{class:'ev-body',dir:'auto',text:tx})}
  return null;
}
function highlightCard(){
  var map=labSeries(),best=null;
  Object.keys(map).forEach(function(k){var s=map[k];if(s.length<2) return;if(!best||s[s.length-1].date>map[best][map[best].length-1].date) best=k});
  if(!best) return null;
  var s=map[best],last=s[s.length-1],first=s[0],d=Math.round((last.v-first.v)*100)/100;
  return h('button',{type:'button',class:'card hl',onclick:function(){openTrendSheet(best)}},
    h('div',{class:'row'},h('span',{class:'hl-k',text:analyteName(best)}),h('span',{class:'small muted',text:fmtDate(last.date,{day:'numeric',month:'short'})})),
    h('div',{class:'hl-b'},
      h('div',null,h('div',null,h('span',{class:'bigval',text:fmtNum(last.v)}),h('span',{class:'small muted',style:'margin-inline-start:4px',text:last.unit})),
        h('div',{class:'small muted',text:d===0?L('بدون تغيير منذ ','No change since ')+fmtDate(first.date,{month:'short',year:'numeric'}):L('كان ','Was ')+fmtNum(first.v)+L(' في ',' in ')+fmtDate(first.date,{month:'short',year:'numeric'})})),
      miniSpark(s.map(function(x){return x.v}))));
}
function labSeries(){
  var map={};
  S.labs.filter(mine).sort(function(a,b){return a.date<b.date?-1:1}).forEach(function(l){
    (l.values||[]).forEach(function(x){(map[x.k]=map[x.k]||[]).push({date:l.date,v:x.v,unit:x.unit,flag:x.flag,lab:l})});
  });
  return map;
}
function miniSpark(vals){
  if(vals.length<2) return null;
  var mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);if(mx===mn){mx+=1;mn-=1}
  var W=300,H=48,P=6,pts=vals.map(function(v,i){return [P+(W-2*P)*i/(vals.length-1),H-P-(H-2*P)*(v-mn)/(mx-mn)]});
  var line=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' '),e=pts[pts.length-1];
  var el=document.createElementNS('http://www.w3.org/2000/svg','svg');
  el.setAttribute('viewBox','0 0 '+W+' '+H);el.setAttribute('preserveAspectRatio','none');el.setAttribute('class','spark');el.setAttribute('aria-hidden','true');
  el.innerHTML='<polygon class="ar" points="'+P+','+(H-P)+' '+line+' '+(W-P)+','+(H-P)+'"/><polyline class="l1" points="'+line+'"/><circle cx="'+e[0].toFixed(1)+'" cy="'+e[1].toFixed(1)+'" r="3.5" fill="var(--accent)"/>';
  return el;
}
var openTrend=null;
function trendsView(root,only){
  var map=labSeries(),keys=Object.keys(map);
  if(only) keys=keys.filter(function(k){return k===only});
  if(!keys.length){root.appendChild(h('div',{class:'card empty',text:L('عندما تضيف تحاليل فيها نتائج (مثل السكر التراكمي أو الكوليسترول)، تظهر هنا مع تغيّرها عبر الزمن.','When you add lab tests with results (such as HbA1c or cholesterol), they show here with how they change over time.')}));return}
  keys.sort(function(a,b){var x=map[a],y=map[b];return x[x.length-1].date<y[y.length-1].date?1:-1});
  keys.forEach(function(k){
    var s=map[k],last=s[s.length-1],prev=s.length>1?s[s.length-2]:null,unit=last.unit;
    var delta=prev?Math.round((last.v-prev.v)*100)/100:null;
    var card=h('section',{class:'card stack'},
      h('div',{class:'row',style:'align-items:flex-start'},
        h('div',{style:'min-width:0'},h('h2',{text:analyteName(k)}),h('div',{class:'small muted',text:fmtDate(last.date,{day:'numeric',month:'short',year:'numeric'})+(getHosp(last.lab.hospitalId)?' · '+getHosp(last.lab.hospitalId).name:'')})),
        h('div',{style:'text-align:end;flex:none'},
          h('div',{class:'bigval'},fmtNum(last.v),h('span',{class:'small muted',style:'font-weight:400;margin-inline-start:4px',text:unit})),
          last.flag?h('span',{class:'pill '+(last.flag==='H'?'warn':'bad'),text:last.flag==='H'?L('مرتفع','High'):L('منخفض','Low')}):null)),
      delta!==null?h('div',{class:'small',text:(delta>0?'↑ ':delta<0?'↓ ':'')+(delta===0?L('بدون تغيير عن السابق','No change from last time'):fmtNum(Math.abs(delta))+' '+unit+L(' عن السابق (',' since last (')+fmtDate(prev.date,{month:'short',year:'numeric'})+')')}):null,
      miniSpark(s.map(function(x){return x.v})));
    if(!only) card.appendChild(h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start','aria-expanded':openTrend===k?'true':'false',onclick:function(){openTrend=openTrend===k?null:k;render()}},
      openTrend===k?L('إخفاء','Hide'):L('كل النتائج (','All results (')+s.length+(openTrend===k?'':')')));
    if(only||openTrend===k){
      var box=h('div',null);
      s.slice().reverse().forEach(function(x){
        var hs=getHosp(x.lab.hospitalId);
        box.appendChild(h('button',{type:'button',class:'detail-row',style:'width:100%;text-align:start',onclick:function(){if(only) openLabHistory(x.lab.id); else openLab(x.lab.id)}},
          h('span',null,h('b',{class:'num',text:fmtNum(x.v)+' '+x.unit}),x.flag?' '+(x.flag==='H'?'↑':'↓'):'',' ',h('span',{class:'small muted',dir:'auto',text:fmtDate(x.date,{day:'numeric',month:'short',year:'numeric'})+(hs?' · '+hs.name:'')})),
          svg('chev','chev')));
      });
      card.appendChild(box);
    }
    root.appendChild(card);
  });
  if(!only) root.appendChild(h('p',{class:'note',text:L('تُقرأ القيم من نص النتيجة في كل تحليل. إذا ظهرت قيمة خاطئة، صحّح النتيجة في التحليل نفسه.','Values are read from each test’s result text. If one looks wrong, correct the result in that test.')}));
}
