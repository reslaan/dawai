/* ---------- periodic tests: how often each one repeats, and when it's next due ---------- */
function addMonthsK(k,n){var d=parseDk(k),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return dk(d)}
function monthsGen(n){return LANG==='en'?n+' months':(n===2?'شهرين':(n<=10?n+' أشهر':n+' شهرًا'))}
function weeksGen(n){return LANG==='en'?n+(n===1?' week':' weeks'):(n===1?'أسبوع':(n===2?'أسبوعين':(n<=10?n+' أسابيع':n+' أسبوعًا')))}
function everyMonthsText(n){return n===1?L('كل شهر','Every month'):(n===12?L('كل سنة','Every year'):(n===24?L('كل سنتين','Every 2 years'):L('كل ','Every ')+monthsGen(n)))}
function repLast(r){var last=null;S.labs.forEach(function(l){if((l.pid||'')===(r.pid||'')&&sameTest(l,{kind:r.kind||'lab',title:r.title})&&(!last||l.date>last)) last=l.date});return last}
function repInfo(r){var last=repLast(r),due=last?addMonthsK(last,+r.every):null;return {last:last,due:due,dl:due?diffDays(today(),due):null}}
function labDue(pid){
  return S.repeats.filter(function(r){return pid===undefined||(r.pid||'')===pid}).map(function(r){var i=repInfo(r);
    return {r:r,title:r.title+(pid===undefined&&r.pid?' ('+pShort(r.pid)+')':''),last:i.last,due:i.due,dl:i.dl}});
}
function dueText(x){
  if(x.dl===null) return L('لا توجد نتيجة بعد','No result yet');
  if(x.dl<0) return L('متأخر ','Overdue ')+daysAcc(-x.dl);
  if(x.dl===0) return L('موعده اليوم','Due today');
  if(x.dl<=13) return relDays(x.dl);
  if(x.dl<=62) return L('بعد ','In ')+weeksGen(Math.round(x.dl/7));
  return fmtMonth(x.due.slice(0,7));
}
function dueKind(x){return x.dl===null?'':(x.dl<0?'bad':(x.dl<=14?'warn':''))}
function repOf(l){return S.repeats.filter(function(r){return (r.pid||'')===(l.pid||'')&&sameTest(l,{kind:r.kind||'lab',title:r.title})})[0]||null}
function openRepeat(r,l,back){
  var cur=r?+r.every:3,title=r?r.title:l.title,kind=r?(r.kind||'lab'):l.kind,pid=r?(r.pid||''):(l.pid||'');
  var custom=[1,3,6,12].indexOf(cur)<0;
  var ci=h('input',{type:'number',id:'rp-n',inputmode:'numeric',min:'1',max:'60',step:'1',value:custom?String(cur):'',placeholder:L('عدد الأشهر','Months'),style:'max-width:120px'});
  var holder=h('div',{class:'stack'}),nextEl=h('div',{class:'rp-next'});
  function months(){return custom?parseInt(ci.value,10):cur}
  function showNext(){var n=months(),last=repLast({pid:pid,kind:kind,title:title});nextEl.textContent='';
    if(!(n>0)) return;
    if(!last){nextEl.appendChild(h('span',{text:L('لا توجد نتيجة بعد. يُحسب الموعد من أول نتيجة تضيفها.','No result yet. The date counts from the first result you add.')}));return}
    var due=addMonthsK(last,n),x={dl:diffDays(today(),due),due:due};
    nextEl.appendChild(h('span',{class:'muted',text:L('الموعد القادم','Next due')}));
    nextEl.appendChild(h('b',{class:dueKind(x),text:fmtDate(due,{day:'numeric',month:'long',year:'numeric'})+(x.dl<0?' · '+dueText(x):'')}));
  }
  function redraw(){holder.textContent='';
    var seg=h('div',{class:'seg wrapseg',role:'group','aria-label':L('يتكرر كل','Repeats every')});
    [[1,L('شهر','1 month')],[3,L('3 أشهر','3 months')],[6,L('6 أشهر','6 months')],[12,L('سنة','1 year')],[-1,L('أخرى','Other')]].forEach(function(o){
      seg.appendChild(h('button',{type:'button','aria-pressed':(o[0]===-1?custom:(!custom&&cur===o[0]))?'true':'false',onclick:function(){custom=o[0]===-1;if(!custom) cur=o[0];redraw()}},o[1]))});
    holder.appendChild(seg);
    if(custom) holder.appendChild(h('div',{class:'trow'},ci,h('span',{class:'small',text:L('شهرًا','months')})));
    showNext();
  }
  ci.addEventListener('input',showNext);
  redraw();
  var err=h('div',{class:'err',role:'alert'});
  openSheet(h('h2',{dir:'auto',text:L('تكرار «','Repeat “')+title+L('»','”')}),
    h('p',{class:'hint',text:L('اختر المدة التي حددها طبيبك، وأذكّرك عندما يحين الموعد من تاريخ آخر نتيجة.','Choose how often your doctor wants it. You’ll be reminded when it’s due, counting from the last result.')}),
    holder,nextEl,err,
    h('div',{class:'row sticky'},
      r?h('button',{type:'button',class:'btn ghost danger',onclick:function(){closeSheet();undoable(L('أوقفت تكرار «','Stopped repeating “')+title+L('»','”'),function(){S.repeats=S.repeats.filter(function(x){return x!==r})});if(back) setTimeout(back,0)}},L('إيقاف التكرار','Stop repeating')):
        h('button',{type:'button',class:'btn',onclick:function(){closeSheet();if(back) back()}},L('إلغاء','Cancel')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var n=months();if(!(n>=1&&n<=60)){err.textContent=L('اكتب عدد الأشهر.','Enter the number of months.');return}
        closeSheet();
        undoable(L('سيذكّرك التطبيق بموعد «','You’ll be reminded about “')+title+L('»','”'),function(){if(r) r.every=n; else S.repeats.push({id:uid(),pid:pid,kind:kind,title:title,every:n})});
        if(back) setTimeout(back,0);
      }},L('حفظ','Save'))));
}
function pickRepeatTest(){
  var gs=labGroups(S.labs.filter(mine)).filter(function(g){return !repOf(g.items[0])});
  openSheet(h('h2',{text:L('أي تحليل يتكرر؟','Which test repeats?')}),
    gs.length?h('div',{class:'lgroup'},gs.map(function(g){var l=g.items[0];
      return h('button',{type:'button',class:'lrow',onclick:function(){openRepeat(null,l)}},h('span',{class:'lrl'},tile(l.kind==='lab'?'tube':'xray',l.kind==='lab'?'var(--tl-lab)':'var(--tl-scan)'),
        h('span',null,h('span',{class:'pl',dir:'auto',text:l.title}),h('span',{class:'ps',text:L('آخر مرة ','Last ')+fmtDate(l.date,{day:'numeric',month:'long',year:'numeric'})}))),svg('chev','chev'))})):
      h('p',{class:'muted',text:L('كل تحاليلك المسجّلة لها تكرار. أضف تحليلًا جديدًا من «السجل» أولًا.','All your logged tests already repeat. Add a new test from the record first.')}),
    h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',style:'flex:1',onclick:closeSheet},L('إغلاق','Close'))));
}
function labRepeatCard(){
  var mineR=labDue(HP).sort(function(a,b){return (a.dl===null?1e9:a.dl)-(b.dl===null?1e9:b.dl)});
  var hasLabs=S.labs.some(mine);
  if(!mineR.length){
    if(!hasLabs) return null;
    return h('section',{class:'card lrow labrep-empty',id:'labrep',role:'button',tabindex:'0',onclick:pickRepeatTest},h('span',{class:'lrl'},tile('repeat','var(--tl-lab)'),
      h('span',null,h('span',{class:'pl',text:L('الفحوصات الدورية','Regular tests')}),h('span',{class:'ps',text:L('حدّد كل كم يتكرر تحليل، وأذكّرك بموعده.','Set how often a test repeats and get reminded.')}))),svg('chev','chev'));
  }
  var box=h('section',{class:'labrep',id:'labrep'},
    h('div',{class:'msec'},h('h2',{text:L('الفحوصات الدورية','Regular tests')}),h('button',{type:'button',class:'btn sm ghost',onclick:pickRepeatTest},svg('plus'),L('إضافة','Add'))));
  var list=h('div',{class:'mlist'});
  mineR.forEach(function(x){var k=dueKind(x);
    list.appendChild(h('button',{type:'button',class:'mrow2 c',onclick:function(){openRepeat(x.r)}},tile(x.r.kind==='scan'?'xray':'tube',x.r.kind==='scan'?'var(--tl-scan)':'var(--tl-lab)'),
      h('span',{class:'mc-i'},h('span',{class:'mc-n'},h('b',{dir:'auto',text:x.r.title})),h('span',{class:'mc-s',text:everyMonthsText(+x.r.every)+(x.last?L(' · آخر مرة ',' · last ')+fmtDate(x.last,{day:'numeric',month:'short',year:x.last.slice(0,4)===today().slice(0,4)?undefined:'numeric'}):'')})),
      h('span',{class:'mtag'+(k?' '+k:''),text:dueText(x)})));
  });
  box.appendChild(list);
  return box;
}
function recPreview(){
  var t=today(),ev=recEvents(),past=ev.filter(function(e){return e.date<=t}),nf=recFiles().length;
  function open(){healthView='record';recTab='events';recMore=40;render();window.scrollTo(0,0)}
  var list=h('div',{class:'ilist'});
  past.slice(0,5).forEach(function(e){
    var o=evInfo(e);
    list.appendChild(h('button',{type:'button',class:'tlc-row',style:'--c:var(--tl-'+e.kind+')',onclick:o.open},
      h('span',{class:'tlc-ic','aria-hidden':'true'},svg(o.icon)),h('span',{class:'tlc-t',dir:'auto',text:o.slim||o.title}),
      h('span',{class:'tlc-d',text:fmtDate(e.date,{day:'numeric',month:'short'})})));
  });
  var cnt=[ev.length?countWord(ev.length,L('حدث','1 event'),L('حدثين','2 events'),L('أحداث','events'),L('حدثًا','events')):'',nf?countWord(nf,L('ملف','1 file'),L('ملفين','2 files'),L('ملفات','files'),L('ملفًا','files')):''].filter(Boolean).join(' · ');
  return h('section',{class:'recprev'},
    h('div',{class:'row'},h('div',null,h('h2',{text:L('السجل','Record')}),cnt?h('div',{class:'small muted',text:cnt}):null),
      h('button',{type:'button',class:'btn sm soft',onclick:open},L('عرض الكل','See all'))),
    past.length?list:h('button',{type:'button',class:'mrow solo',onclick:open},tile('report','var(--tl-lab)'),
      h('span',{class:'info'},h('span',{class:'nm',text:L('كل شيء في مكان واحد','Everything in one place')}),h('span',{class:'sub',text:L('تحاليلك وأشعتك وأدويتك وزياراتك، ومعها ملفاتها.','Your tests, scans, medicines and visits, with their files.')})),svg('chev','chev')));
}
function recordView(root){
  var t=today(),all=recEvents(),files=recFiles();
  var sg=segOf([['events',L('الأحداث','Events')],['files',L('الملفات','Files')+(files.length?' · '+files.length:'')]],recTab,function(v){recTab=v;render();window.scrollTo(0,0)});
  sg.classList.add('segc');root.appendChild(sg);
  var res=h('div',{class:'recres'});
  if(recFind||recQ||(recTab==='files'&&files.length>4)){
    var inp=h('input',{type:'search',id:'rec-q',value:recQ,placeholder:recTab==='files'?L('ابحث باسم الفحص أو المستشفى','Search by test or hospital'):L('ابحث في السجل','Search the record'),'aria-label':L('بحث في السجل','Search the record'),enterkeyhint:'search',autocomplete:'off'});
    inp.addEventListener('input',function(){recQ=inp.value;recMore=40;fill()});
    root.appendChild(h('label',{class:'recq',for:'rec-q'},svg('search'),inp));
  }
  var fill;
  if(recTab==='files'){
    var fc={all:files.length,lab:0,scan:0};files.forEach(function(f){fc[f.lab.kind==='lab'?'lab':'scan']++});
    if(files.length){
      var fr=h('div',{class:'chips-row'});
      [['all',L('الكل','All')],['lab',L('تحاليل','Tests')],['scan',L('أشعة','Imaging')]].forEach(function(o){
        if(o[0]!=='all'&&!fc[o[0]]) return;
        fr.appendChild(h('button',{type:'button',class:'fchip','aria-pressed':recFF===o[0]?'true':'false',style:o[0]==='all'?null:'--c:var(--tl-'+o[0]+')',onclick:function(){recFF=o[0];render()}},
          o[0]==='all'?null:h('i',{class:'dot','aria-hidden':'true'}),o[1],h('span',{class:'n',text:fc[o[0]]})));
      });
      root.appendChild(fr);
    }
    fill=function(){
      res.textContent='';var q=normQ(recQ.trim());
      if(!files.length){res.appendChild(h('div',{class:'card empty'},h('span',{class:'eic','aria-hidden':'true'},svg('report')),h('p',{text:L('عندما تضيف صورة تقرير أو ملف PDF لتحليل أو أشعة، يظهر هنا.','When you add a report photo or PDF to a test or scan, it shows up here.')}),h('button',{type:'button',class:'btn primary',style:'margin-top:12px',onclick:function(){pickFiles(false,importFiles)}},svg('plus'),L('أضف تقريرًا','Add a report'))));return}
      var list=files.filter(function(f){var hs=getHosp(f.lab.hospitalId);return (recFF==='all'||(recFF==='lab')===(f.lab.kind==='lab'))&&(!q||normQ(f.lab.title+' '+(hs?hs.name:'')+' '+(f.a.name||'')).indexOf(q)>=0)});
      if(!list.length){res.appendChild(h('div',{class:'card empty',text:L('لا توجد ملفات تطابق البحث.','No file matches that.')}));return}
      var lastM='',grid=null,byM={};
      list.forEach(function(f){var m=f.lab.date.slice(0,7);byM[m]=(byM[m]||0)+1});
      list.forEach(function(f){
        var m=f.lab.date.slice(0,7);
        if(m!==lastM){lastM=m;res.appendChild(h('div',{class:'rec-m'},h('h3',{text:fmtMonth(m)}),h('span',{text:countWord(byM[m],L('ملف','1 file'),L('ملفين','2 files'),L('ملفات','files'),L('ملفًا','files'))})));grid=h('div',{class:'fgrid'});res.appendChild(grid)}
        var nf=(f.lab.files||[]).length;
        grid.appendChild(h('button',{type:'button',class:'ftile',style:'--c:var(--tl-'+(f.lab.kind==='lab'?'lab':'scan')+')',onclick:function(){openViewer(f.lab.files,f.k,f.lab.title,recFileSub(f.lab),{lab:f.lab})}},
          docThumb(f.a,'',180,{pages:true}),
          h('span',{class:'ft-i'},h('span',{class:'ft-t'},h('i',{'aria-hidden':'true'}),h('span',{dir:'auto',text:f.lab.title})),
            h('span',{class:'ft-s',dir:'auto',text:recFileSub(f.lab,true)+(nf>1?' · '+(f.k+1)+'/'+nf:'')}))));
      });
    };
  } else {
    var counts={all:all.length,lab:0,scan:0,med:0,visit:0,sym:0};all.forEach(function(e){counts[e.kind]++});
    var row=h('div',{class:'chips-row'});
    [['all',L('الكل','All')],['lab',L('تحاليل','Tests')],['scan',L('أشعة','Imaging')],['med',L('أدوية','Medicines')],['visit',L('زيارات','Visits')],['sym',L('أعراض','Symptoms')]].forEach(function(o){
      if(o[0]!=='all'&&!counts[o[0]]&&recF!==o[0]) return;
      row.appendChild(h('button',{type:'button',class:'fchip','aria-pressed':recF===o[0]?'true':'false',style:o[0]==='all'?null:'--c:var(--tl-'+o[0]+')',onclick:function(){recF=o[0];recMore=40;render()}},
        o[0]==='all'?null:h('i',{class:'dot','aria-hidden':'true'}),o[1],h('span',{class:'n',text:counts[o[0]]})));
    });
    var compact=S.settings.tlMode==='list';
    var vt=h('div',{class:'viewtog',role:'group','aria-label':L('طريقة العرض','View')});
    [['cards','viewcards',L('بطاقات','Cards')],['list','viewlist',L('قائمة','List')]].forEach(function(o){
      vt.appendChild(h('button',{type:'button','aria-pressed':(compact?'list':'cards')===o[0]?'true':'false','aria-label':o[2],title:o[2],onclick:function(){S.settings.tlMode=o[0];commit()}},svg(o[1])));
    });
    root.appendChild(h('div',{class:'rec-tools'},row,vt));
    fill=function(){
      res.textContent='';var q=normQ(recQ.trim());
      var ev=all.filter(function(e){return (recF==='all'||e.kind===recF)&&(!q||normQ(recText(e)).indexOf(q)>=0)});
      if(!ev.length){res.appendChild(h('div',{class:'card empty',text:q?L('لا توجد نتائج تطابق البحث.','Nothing matches that.'):L('لا يوجد شيء هنا بعد. أضف تحاليلك وأدويتك وزياراتك لتظهر هنا.','Nothing here yet. Add your tests, medicines and visits and they show up here.')}));return}
      var up=ev.filter(function(e){return e.date>t}).reverse(),past=ev.filter(function(e){return e.date<=t});
      if(up.length){
        var ub=h('div',{class:'rec-up'},h('span',{class:'rec-upl',text:L('قادم','Upcoming')}));
        (recUpAll?up:up.slice(0,3)).forEach(function(e){ub.appendChild(slimEv(e,true))});
        if(up.length>3&&!recUpAll) ub.appendChild(h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){recUpAll=true;fill()}},L('عرض البقية','Show the rest')+' ('+(up.length-3)+')'));
        res.appendChild(ub);
      }
      var msum={};
      past.forEach(function(e){var m=e.date.slice(0,7),c=msum[m]=msum[m]||{lab:0,scan:0,visit:0,sym:0,meds:{}};if(e.kind==='med') c.meds[e.med?e.med.id:'p'+e.plan.id]=1; else c[e.kind]++});
      var lastM='',lastD='',dayEvs=null,list=null;
      past.slice(0,recMore).forEach(function(e){
        var m=e.date.slice(0,7);
        if(m!==lastM){lastM=m;lastD='';list=null;res.appendChild(h('div',{class:'rec-m'},h('h3',{text:fmtMonth(m)}),h('span',{text:monthSum(msum[m])})))}
        if(compact){
          if(!list){list=h('div',{class:'ilist'});res.appendChild(list)}
          var o=evInfo(e);
          list.appendChild(h('button',{type:'button',class:'tlc-row',style:'--c:var(--tl-'+e.kind+')',onclick:o.open},
            h('span',{class:'tlc-ic','aria-hidden':'true'},svg(o.icon)),h('span',{class:'tlc-t',dir:'auto',text:o.slim||o.title}),
            h('span',{class:'tlc-d',text:fmtDate(e.date,{day:'numeric',month:'short'})}),svg('chev','chev')));
          return;
        }
        if(e.date!==lastD){
          lastD=e.date;dayEvs=h('div',{class:'rd-evs'});var dd=parseDk(e.date);
          res.appendChild(h('div',{class:'rday'+(e.date===t?' today':'')},h('div',{class:'rd-date','aria-hidden':'true'},h('b',{text:String(dd.getDate())}),h('span',{text:WDS[dd.getDay()]})),dayEvs));
        }
        dayEvs.appendChild(e.lab?labEvCard(e):slimEv(e));
      });
      if(past.length>recMore) res.appendChild(h('button',{type:'button',class:'btn block',onclick:function(){recMore+=40;fill()}},L('عرض الأقدم','Show older')+' ('+(past.length-recMore)+')'));
    };
  }
  root.appendChild(res);fill();
}

