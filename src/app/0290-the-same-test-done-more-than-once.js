/* ---------- the same test done more than once ---------- */
function normTitle(t){
  t=String(t||'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْ]/g,'')
    .replace(/[^a-z0-9ء-ي ]+/g,' ');
  var STOP={'تحليل':1,'فحص':1,'نتيجه':1,'نتائج':1,'تقرير':1,'test':1,'tests':1,'report':1,'result':1,'results':1,'lab':1,'exam':1,'study':1,'of':1,'the':1,'and':1,'for':1,'و':1,'level':1,'panel':1,'profile':1};
  return t.split(/\s+/).map(function(w){return w.length>4&&w.indexOf('ال')===0?w.slice(2):w}).filter(function(w){return w&&!STOP[w]}).sort().join(' ');
}
function sameTest(a,b){
  if(a.kind!==b.kind) return false;
  var na=normTitle(a.title),nb=normTitle(b.title);
  if(na&&na===nb) return true;
  var ta=na.split(' ').filter(Boolean),tb=nb.split(' ').filter(Boolean);
  var inter=ta.filter(function(w){return tb.indexOf(w)>=0}).length,uni=ta.length+tb.length-inter;
  if(uni&&inter/uni>=0.6) return true;
  if(na&&nb&&lev(na,nb,3)<=Math.max(1,Math.floor(Math.min(na.length,nb.length)*0.15))) return true;
  if(a.kind==='lab'){
    var ka=(a.values||[]).map(function(x){return x.k}),kb=(b.values||[]).map(function(x){return x.k});
    var i2=ka.filter(function(k){return kb.indexOf(k)>=0}).length,u2=ka.length+kb.length-i2;
    if(u2&&i2/u2>=0.6&&i2>=1&&(i2>=2||inter>0)) return true;
  }
  return false;
}
function labGroups(list){
  var gs=[];
  list.slice().sort(function(a,b){return a.date<b.date?-1:1}).forEach(function(l){
    var g=null;for(var i=0;i<gs.length&&!g;i++) if(gs[i].items.some(function(x){return sameTest(x,l)})) g=gs[i];
    if(!g){g={items:[],kind:l.kind};gs.push(g)}
    g.items.push(l);
  });
  gs.forEach(function(g){g.items.sort(function(a,b){return a.date<b.date?1:-1});g.title=g.items[0].title;g.last=g.items[0].date;g.id=g.items[0].id});
  return gs.sort(function(a,b){return a.last<b.last?1:-1});
}
function groupOf(labId){var gs=labGroups(S.labs.filter(mine));for(var i=0;i<gs.length;i++) if(gs[i].items.some(function(l){return l.id===labId})) return gs[i];return null}
function groupSeries(g){
  var map={},order=[];
  g.items.slice().reverse().forEach(function(l){(l.values||[]).forEach(function(x){if(!map[x.k]){map[x.k]=[];order.push(x.k)}map[x.k].push({date:l.date,v:x.v,unit:x.unit,flag:x.flag,lab:l})})});
  order.sort(function(a,b){return map[b].length-map[a].length});
  return {map:map,order:order};
}
function deltaText(s){
  if(s.length<2) return '';
  var a=s[s.length-1],b=s[s.length-2],d=Math.round((a.v-b.v)*100)/100;
  return d===0?L('مثل المرة السابقة','Same as last time'):(d>0?'↑ ':'↓ ')+fmtNum(Math.abs(d))+' '+L('عن المرة السابقة','since last time');
}
/* one test: the report itself first, then each value against its normal range, then how it changed */
function rangeBar(v,st){
  var lo=st.lo,hi=st.hi,a=lo!==null?lo:0,b=hi!==null?hi:(lo?lo*2:1),span=(b-a)||Math.abs(b)||1;
  var mn=Math.min(a-span*0.5,v-span*0.15),mx=Math.max(b+span*0.5,v+span*0.15);
  if(a>=0) mn=Math.max(0,mn);
  var P=function(x){return Math.max(0,Math.min(100,(x-mn)/(mx-mn)*100))};
  return h('div',{class:'rbar',dir:'ltr','aria-hidden':'true'},
    h('span',{class:'rb-tr'}),
    h('span',{class:'rb-ok',style:'left:'+P(a).toFixed(1)+'%;width:'+Math.max(1,P(hi!==null?hi:mx)-P(a)).toFixed(1)+'%'}),
    lo!==null&&lo>0?h('span',{class:'rb-l',style:'left:'+P(lo).toFixed(1)+'%',text:fmtNum(lo)}):null,
    hi!==null?h('span',{class:'rb-l',style:'left:'+P(hi).toFixed(1)+'%',text:fmtNum(hi)}):null,
    h('span',{class:'rb-dot '+statClass(st.k),style:'left:'+P(v).toFixed(1)+'%'}));
}
function trendChart(k,s){
  var W=330,H=132,last=s[s.length-1],st=valStat(last.lab,{k:k,v:last.v,flag:last.flag}),lo=st.lo,hi=st.hi;
  var vs=s.map(function(p){return p.v}),ext=vs.concat(lo!==null?[lo]:[],hi!==null?[hi]:[]);
  var mn=Math.min.apply(null,ext),mx=Math.max.apply(null,ext),pad=(mx-mn)*0.18||Math.abs(mx)*0.1||1;mn-=pad;mx+=pad;
  var rtl=document.documentElement.getAttribute('dir')!=='ltr';
  function X(i){var f=s.length>1?i/(s.length-1):0.5;return 26+(rtl?1-f:f)*(W-52)}
  function Y(v){return 24+(mx-v)/(mx-mn)*(H-50)}
  var band='';
  if(lo!==null||hi!==null){var y1=Y(hi!==null?hi:mx),y2=Y(lo!==null?lo:mn);band='<rect x="0" y="'+y1.toFixed(1)+'" width="'+W+'" height="'+Math.max(2,y2-y1).toFixed(1)+'" rx="5" style="fill:var(--accent-soft)"/>'}
  var col=function(c){return c==='bad'?'var(--bad)':(c==='warn'?'var(--warn)':'var(--accent)')};
  var showDate=function(i){return s.length<=6||i===0||i===s.length-1};
  var yr=s[0].date.slice(0,4)!==last.date.slice(0,4),ms=s.map(function(p){return p.date.slice(0,7)}),dup=ms.some(function(m,i){return ms.indexOf(m)!==i});
  var dOpt=dup&&s.length<=4?(yr?{day:'numeric',month:'short',year:'2-digit'}:{day:'numeric',month:'short'}):(yr?{month:'short',year:'2-digit'}:{month:'short'});
  var svgEl=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svgEl.setAttribute('viewBox','0 0 '+W+' '+H);svgEl.setAttribute('width','100%');svgEl.setAttribute('height',H);svgEl.setAttribute('role','img');
  svgEl.setAttribute('aria-label',analyteName(k)+': '+s.map(function(p){return fmtDate(p.date,{month:'short',year:'numeric'})+' '+fmtNum(p.v)}).join('، '));
  svgEl.innerHTML=band+'<polyline points="'+s.map(function(p,i){return X(i).toFixed(1)+','+Y(p.v).toFixed(1)}).join(' ')+'" fill="none" style="stroke:var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>'+
    s.map(function(p,i){var c=statClass(valStat(p.lab,{k:k,v:p.v,flag:p.flag}).k);
      return '<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p.v).toFixed(1)+'" r="'+(i===s.length-1?5:3.8)+'" style="fill:'+col(c)+';stroke:var(--bg)" stroke-width="2"/>'+
        '<text x="'+X(i).toFixed(1)+'" y="'+(Y(p.v)-10).toFixed(1)+'" font-size="12" font-weight="600" text-anchor="middle" style="fill:var(--ink)">'+fmtNum(p.v)+'</text>'+
        (showDate(i)?'<text x="'+X(i).toFixed(1)+'" y="'+(H-4)+'" font-size="12" text-anchor="middle" style="fill:var(--muted)">'+fmtDate(p.date,dOpt)+'</text>':'');
    }).join('');
  return h('div',{class:'lh-chart'},svgEl,
    lo!==null||hi!==null?h('div',{class:'lh-band'},h('i',{'aria-hidden':'true'}),L('المعدل الطبيعي ','Normal range ')+(lo!==null&&hi!==null?fmtNum(lo)+'–'+fmtNum(hi):(hi!==null?L('أقل من ','below ')+fmtNum(hi):L('أكثر من ','above ')+fmtNum(lo)))):null);
}
function compTable(g,ser){
  var cols=g.items.slice(0,8),tb=h('table',{class:'lh-tbl'}),hr=h('tr',null,h('th',{text:''}));
  cols.forEach(function(l){hr.appendChild(h('th',{text:fmtDate(l.date,{day:'numeric',month:'short'})+(l.date.slice(0,4)!==today().slice(0,4)?' '+l.date.slice(2,4):'')}))});
  tb.appendChild(h('thead',null,hr));var body=h('tbody');
  ser.order.forEach(function(k){
    var tr2=h('tr',null,h('th',{text:analyteName(k)}));
    cols.forEach(function(l,ci){
      var x=(l.values||[]).filter(function(y){return y.k===k})[0];
      var prev=null;for(var j=ci+1;j<g.items.length&&!prev;j++){prev=(g.items[j].values||[]).filter(function(y){return y.k===k})[0]||null}
      var arrow=x&&prev?(x.v>prev.v?'↑':x.v<prev.v?'↓':''):'',sk=x?valStat(l,x).k:null;
      tr2.appendChild(h('td',{class:sk==='H'||sk==='h'?'hi':(sk==='L'||sk==='l'?'lo':null)},x?fmtNum(x.v):'—',arrow?h('span',{class:'ar',text:arrow}):null));
    });
    body.appendChild(tr2);
  });
  tb.appendChild(body);
  return h('div',{class:'stack',style:'gap:6px'},h('div',{class:'lh-tw'},tb),
    h('p',{class:'small muted',style:'margin:0',text:L('الأحدث أولًا. يقارن السهم بالنتيجة السابقة، والملوّن خارج المعدل.','Newest first. Arrows compare with the result before; coloured values are out of range.')}));
}
function openLabHistory(labId){
  var g0=groupOf(labId);if(!g0) return;
  var sel=labId,showText=false,showTbl=false,chartK=null;
  function draw(keep){
    var st0=keep?panel.scrollTop:0,l=getLab(sel);
    if(!l){var left=g0.items.filter(function(x){return getLab(x.id)});if(!left.length){closeSheet();return}l=left[0];sel=l.id}
    var g=groupOf(l.id)||{items:[l],kind:l.kind,title:l.title};g0=g;
    var n=g.items.length,ix=g.items.indexOf(l),files=l.files||[],ser=groupSeries(g),parts=[],vals=l.values||[];
    var redraw=function(){draw(true)};
    parts.push(h('div',{class:'lh-head'},tile(l.kind==='lab'?'tube':'xray',l.kind==='lab'?'var(--tl-lab)':'var(--tl-scan)'),
      h('div',{style:'min-width:0;flex:1'},h('h2',{dir:'auto',text:l.title}),
        h('div',{class:'sub',dir:'auto',text:[fmtDate(l.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),linkLine(l.doctorId,l.hospitalId),n>1?L('المرة '+(n-ix)+' من '+n,'Time '+(n-ix)+' of '+n):''].filter(Boolean).join(' · ')})),
      h('button',{type:'button',class:'btn sm ghost',onclick:function(){openLab(l.id)}},L('تعديل','Edit'))));
    var rp=repOf(l),rpi=rp?repInfo(rp):null;
    parts.push(h('button',{type:'button',class:'rp-row',onclick:function(){openRepeat(rp,l,function(){openLabHistory(sel)})}},svg('repeat'),
      rp?h('span',null,h('b',{text:everyMonthsText(+rp.every)}),L(' · الموعد القادم: ',' · next: '),h('span',{class:dueKind({dl:rpi.dl}),text:rpi.due?fmtDate(rpi.due,{day:'numeric',month:'long'})+(rpi.dl<0?' ('+dueText({dl:rpi.dl,due:rpi.due})+')':''):dueText({dl:null})})):h('span',{text:L('تكرار هذا التحليل وتذكيري بموعده','Repeat this test and remind me')}),svg('chev','chev')));
    // the report
    var pdfs=files.filter(isPdf).length,imgs=files.length-pdfs;
    parts.push(h('div',{class:'lh-sec'},h('h3',{text:L('التقرير','Report')}),files.length?h('span',{class:'small muted',text:[pdfs?countWord(pdfs,L('ملف PDF','1 PDF'),L('ملفين PDF','2 PDFs'),L('ملفات PDF','PDFs'),L('ملف PDF','PDFs')):'',imgs?countWord(imgs,L('صورة','1 photo'),L('صورتين','2 photos'),L('صور','photos'),L('صورة','photos')):''].filter(Boolean).join(L(' و',' and '))}):null));
    if(files.length){
      var strip=h('div',{class:'docstrip'});
      files.forEach(function(a,k){
        var grp=h('span',{class:'docgrp'});strip.appendChild(grp);
        var pg=function(p){return h('button',{type:'button',class:'docpage','aria-label':L('عرض التقرير','View the report')+(p>1?L(' · صفحة ',' · page ')+p:''),onclick:function(){openViewer(files,k,l.title,recFileSub(l),{lab:l,inSheet:true})}},docThumb(a,'',150,{page:p,badge:p===1}))};
        grp.appendChild(pg(1));
        if(isPdf(a)) pdfPages(a).then(function(np){for(var p=2;p<=Math.min(np,6);p++) grp.appendChild(pg(p))}).catch(function(){});
      });
      strip.appendChild(h('button',{type:'button',class:'docadd big',onclick:function(){pickReport(l,redraw)}},svg('plus'),h('span',null,L('صفحة أو','Page or'),h('br'),L('ملف','file'))));
      parts.push(strip);
    } else parts.push(h('button',{type:'button',class:'docadd wide',onclick:function(){pickReport(l,redraw)}},svg('camera'),L('أضف صورة التقرير أو ملف PDF','Add a photo of the report or a PDF')));
    // the values
    var it=vals.map(function(x){return {x:x,st:valStat(l,x)}}).sort(function(a,b){return statRank(b.st.k)-statRank(a.st.k)});
    if(it.length){
      var out=it.filter(function(o){return o.st.k&&o.st.k!=='N'}).length,known=it.some(function(o){return o.st.k});
      parts.push(h('div',{class:'lh-sec'},h('h3',{text:L('النتائج','Results')}),known?h('span',{class:'small muted',text:out?L(out+' من '+it.length+' خارج الطبيعي',out+' of '+it.length+' out of range'):L('كلها ضمن الطبيعي','All within range')}):null));
      var card=h('div',{class:'resl'});
      it.forEach(function(o){
        var x=o.x,st=o.st,w=wasEl(l,x,st,true);
        card.appendChild(h('div',{class:'resr'},
          h('div',{class:'rr-top'},h('span',{class:'rr-n',dir:'auto',text:analyteName(x.k)}),h('b',{class:'rr-v',dir:'ltr'},fmtNum(x.v),x.unit?h('small',{text:' '+unitTxt(x.unit)}):null),statPill(st.k)),
          st.lo!==null||st.hi!==null?rangeBar(x.v,st):null,
          w?h('div',{class:'rr-was'},w):null));
      });
      parts.push(card);
    } else {
      var imp=labImpression(l);
      if(imp) parts.push(h('h3',{text:L('الخلاصة','Summary')}),h('div',{class:'lh-imp',dir:'auto',text:imp}));
    }
    // how it changed
    var keys=ser.order.filter(function(k){return ser.map[k].length>=2});
    if(keys.length){
      if(!chartK||keys.indexOf(chartK)<0){chartK=keys[0];for(var q=0;q<it.length;q++) if(keys.indexOf(it[q].x.k)>=0){chartK=it[q].x.k;break}}
      parts.push(h('h3',{text:L('التطوّر','Over time')}));
      if(keys.length>1) parts.push(h('div',{class:'chips-row'},keys.map(function(k){return h('button',{type:'button',class:'fchip sm','aria-pressed':k===chartK?'true':'false',onclick:function(){chartK=k;redraw()}},analyteName(k))})));
      parts.push(trendChart(chartK,ser.map[chartK]));
      parts.push(h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start','aria-expanded':showTbl?'true':'false',onclick:function(){showTbl=!showTbl;redraw()}},svg('compare'),showTbl?L('إخفاء الجدول','Hide the table'):L('كل النتائج في جدول','All results in a table')));
      if(showTbl) parts.push(compTable(g,ser));
    }
    // the other times
    var others=g.items.filter(function(x){return x!==l});
    if(others.length){
      parts.push(h('h3',{text:ix===0?L('المرات السابقة','Earlier times'):L('المرات الأخرى','Other times')}));
      var ol=h('div',{class:'ilist'});
      others.forEach(function(x){
        var fs=x.files||[],sm=labShort(x);
        ol.appendChild(h('button',{type:'button',class:'mrow',onclick:function(){sel=x.id;showText=false;draw(false)}},
          fs.length?docThumb(fs[0],'mini',40,{badge:false}):h('span',{class:'dthumb mini none','aria-hidden':'true'},svg('report')),
          h('span',{class:'info'},h('span',{class:'nm',text:fmtDate(x.date,{day:'numeric',month:'long',year:'numeric'})}),sm?h('span',{class:'sub',dir:'auto',text:sm}):null),svg('chev','chev')));
      });
      parts.push(ol);
      var withFiles=g.items.filter(function(x){return x.files&&x.files.length});
      if(withFiles.length>=2) parts.push(h('button',{type:'button',class:'btn soft block',onclick:function(){openCompare(g,l.files&&l.files.length?l.id:withFiles[0].id,(withFiles[0]===l?withFiles[1]:withFiles[0]).id)}},svg('compare'),L('قارن ملفين جنبًا إلى جنب','Compare two files side by side')));
    }
    // the full text
    if((l.result||'').trim()){
      parts.push(h('button',{type:'button',class:'mrow solo','aria-expanded':showText?'true':'false',onclick:function(){showText=!showText;redraw()}},tile('report','#57534e'),
        h('span',{class:'info'},h('span',{class:'nm',text:L('نص النتيجة كامل','Full result text')})),svg('chev','chev'+(showText?' open':''))));
      if(showText) parts.push(h('div',{class:'result',dir:'auto',text:l.result}),h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){copyPlain(l.result,L('نسخت النص','Text copied'))}},svg('copy'),L('نسخ النص','Copy text')));
    }
    parts.push(h('div',{class:'row sticky'},
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){openLab(null,g.kind,{title:g.title,hospitalId:g.items[0].hospitalId,doctorId:g.items[0].doctorId})}},svg('plus'),L('نتيجة جديدة للفحص نفسه','New result for this test'))));
    openSheet.apply(null,parts);
    panel.scrollTop=st0;
  }
  draw(false);
}

