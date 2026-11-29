/* ---------- one add button ---------- */
function openAdd(){
  if(tab!=='health') HP='';
  var items=[
    ['camera',L('دواء','Medicine'),L('ابدأ بصورة العلبة','Start with a photo of the box'),function(){openForm(null)},'var(--accent)'],
    ['tube',L('تحليل أو أشعة','Lab test or scan'),L('صوّر التقرير لتُملأ المعلومات تلقائيًا','Photograph the report and it fills in'),function(){openLab(null,'lab')},'var(--tl-lab)'],
    ['steth',L('موعد مراجعة','Appointment'),'',function(){openAppt(null)},'var(--tl-visit)'],
    ['health',L('قراءة','Reading'),L('سكر، ضغط، وزن','Sugar, blood pressure, weight'),function(){openReading('sugar')},'var(--tl-sym)'],
    ['alert',L('عرض أو أثر جانبي','Symptom or side effect'),'',function(){openSymptom(null)},'var(--warn)'],
    ['plan',L('خطة علاجية','Treatment plan'),L('علاج أو مرض فيه أكثر من دواء','A course or condition with several medicines'),function(){openPlan(null)},'var(--tl-scan)'],
    ['report',L('ملف من تطبيق المستشفى','A file from a hospital app'),L('وصفة أو تحليل أو أشعة، صورة أو PDF','Prescription, lab or imaging, photo or PDF'),function(){pickFiles(false,importFiles)},'#57534e']
  ];
  openSheet(h('h2',{text:L('إضافة','Add')}),
    S.people.length&&tab==='health'?h('div',{class:'small muted',text:L('لـ ','For ')+iso(pShort(HP))}):null,
    h('div',{class:'lgroup'},items.map(function(it){
      return h('button',{type:'button',class:'lrow addrow',onclick:function(){closeSheet();it[3]()}},
        h('span',{class:'addic','aria-hidden':'true',style:'--c:'+it[4]},svg(it[0])),
        h('span',{style:'flex:1;min-width:0'},h('span',{class:'pl',text:it[1]}),it[2]?h('span',{class:'ps',text:it[2]}):null),svg('chev','chev'));
    })));
}

