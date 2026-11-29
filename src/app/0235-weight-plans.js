/* ---------- weight plans: ready exercise and eating plans, and plans the person writes ---------- */
/* stored in S.wplans: {id,pid,tpl,kind:'ex'|'meal',name,days:[0-6],weeks,start,remind,items:[{t,d}],done:{day:'y'|'p'},stopped} */
var WP_DAYS3=[6,1,3],WP_DAYS5=[6,0,2,3,5],WP_ALL=[0,1,2,3,4,5,6];
var WPT={
 walk:{kind:'ex',goals:['lose','keep'],ic:'walk',c:'#7c3aed',weeks:4,days:WP_DAYS5,level:L('سهلة','Easy'),
  name:L('المشي للمبتدئين','Walking for beginners'),
  sub:L('تبدأ بعشر دقائق وتصل إلى 30 دقيقة. لا تحتاج أي أدوات.','Start with ten minutes and build up to 30. No equipment needed.'),
  how:L('امشِ بسرعة تقدر أن تتكلم فيها دون أن تلهث، وزِد المدة كل أسبوع.','Walk at a pace where you can still talk without gasping, and add time each week.'),
  steps:[L('مشي 10 دقائق','Walk 10 minutes'),L('مشي 15 دقيقة','Walk 15 minutes'),L('مشي 20 دقيقة، منها 5 دقائق سريعة','Walk 20 minutes, 5 of them brisk'),L('مشي 30 دقيقة، منها 10 دقائق سريعة','Walk 30 minutes, 10 of them brisk')]},
 home:{kind:'ex',goals:['lose','keep'],ic:'stretch',c:'#0369a1',weeks:6,days:WP_DAYS3,level:L('متوسطة','Moderate'),
  name:L('تمارين المنزل بلا أدوات','Home workout, no equipment'),
  sub:L('قرفصاء، ضغط على الحائط، لوح، وإطالة. نحو 20 دقيقة.','Squats, wall push-ups, plank and stretching. About 20 minutes.'),
  how:L('ابدأ بإحماء 3 دقائق مشيًا في المكان، واختم بإطالة. ارتح دقيقة بين الجولات.','Warm up with 3 minutes of marching on the spot and finish with stretches. Rest a minute between rounds.'),
  steps:[L('جولتان: 10 قرفصاء، 8 ضغط على الحائط، لوح 20 ثانية','2 rounds: 10 squats, 8 wall push-ups, 20-second plank'),L('جولتان: 10 قرفصاء، 8 ضغط على الحائط، لوح 20 ثانية','2 rounds: 10 squats, 8 wall push-ups, 20-second plank'),
   L('3 جولات: 12 قرفصاء، 10 ضغط على الحائط، لوح 30 ثانية','3 rounds: 12 squats, 10 wall push-ups, 30-second plank'),L('3 جولات: 12 قرفصاء، 10 ضغط على الحائط، لوح 30 ثانية','3 rounds: 12 squats, 10 wall push-ups, 30-second plank'),
   L('3 جولات: 15 قرفصاء، 10 ضغط على الركبتين، لوح 40 ثانية، 8 طعنات لكل رجل','3 rounds: 15 squats, 10 knee push-ups, 40-second plank, 8 lunges each leg'),L('3 جولات: 15 قرفصاء، 10 ضغط على الركبتين، لوح 40 ثانية، 8 طعنات لكل رجل','3 rounds: 15 squats, 10 knee push-ups, 40-second plank, 8 lunges each leg')]},
 strength:{kind:'ex',goals:['gain','keep','lose'],ic:'dumb',c:'#b45309',weeks:8,days:WP_DAYS3,level:L('متوسطة','Moderate'),
  name:L('قوة وعضل','Strength and muscle'),
  sub:L('تمارين مقاومة تدريجية لبناء العضل، مناسبة لزيادة الوزن أيضًا.','Gradual resistance training to build muscle, good for gaining weight too.'),
  how:L('حركة بطيئة ومضبوطة أهم من الوزن الثقيل. ارتح يومًا بين كل تمرينين.','Slow, controlled moves matter more than heavy weight. Rest a day between sessions.'),
  steps:[L('جولتان: قرفصاء 10، ضغط 8، تجديف بزجاجتي ماء 10، جسر 12','2 rounds: 10 squats, 8 push-ups, 10 rows with water bottles, 12 bridges'),L('جولتان: قرفصاء 10، ضغط 8، تجديف بزجاجتي ماء 10، جسر 12','2 rounds: 10 squats, 8 push-ups, 10 rows with water bottles, 12 bridges'),
   L('3 جولات بالتمارين نفسها، 12 مرة لكل تمرين','3 rounds of the same moves, 12 of each'),L('3 جولات بالتمارين نفسها، 12 مرة لكل تمرين','3 rounds of the same moves, 12 of each'),
   L('3 جولات، وأضف حقيبة ظهر فيها كتب للقرفصاء والتجديف','3 rounds, adding a backpack with books for squats and rows'),L('3 جولات، وأضف حقيبة ظهر فيها كتب للقرفصاء والتجديف','3 rounds, adding a backpack with books for squats and rows'),
   L('4 جولات، وارتح دقيقة بين الجولات','4 rounds, with a minute of rest between them'),L('4 جولات، وارتح دقيقة بين الجولات','4 rounds, with a minute of rest between them')]},
 balanced:{kind:'meal',goals:['lose','keep'],ic:'plate',c:'#15803d',weeks:4,days:WP_ALL,level:L('سهلة','Easy'),
  name:L('الطبق المتوازن','The balanced plate'),
  sub:L('نصف الطبق خضار، وربعه بروتين، وربعه نشويات. بلا عدّ سعرات.','Half the plate vegetables, a quarter protein, a quarter starch. No calorie counting.'),
  how:L('املأ الطبق بهذا الترتيب، وكُل حتى تشبع لا حتى تمتلئ. واشرب الماء بدل العصير.','Fill the plate in that order and eat until satisfied, not full. Drink water instead of juice.'),
  plate:true,
  menu:[[L('بيض مسلوق أو شكشوكة، خبز بر، خيار وطماطم، شاي بلا سكر','Boiled eggs or shakshuka, wholemeal bread, cucumber and tomato, tea without sugar'),L('نصف الطبق سلطة أو خضار مطبوخة، ربعه دجاج أو سمك، ربعه رز أو برغل','Half salad or cooked vegetables, a quarter chicken or fish, a quarter rice or bulgur'),L('حبة فاكهة، أو لبن، أو حفنة صغيرة من المكسرات','A piece of fruit, a yoghurt or a small handful of nuts'),L('شوربة عدس، أو سلطة مع تونة، أو لبنة مع خضار','Lentil soup, a tuna salad, or labneh with vegetables')],
        [L('شوفان بالحليب مع موز، وقهوة بلا سكر','Oats with milk and banana, coffee without sugar'),L('صحن خضار مطبوخة مع لحم، ربع صحن مكرونة بر','A plate of cooked vegetables with meat, a quarter plate of wholemeal pasta'),L('جزر وخيار مع حمص','Carrots and cucumber with hummus'),L('بيض مع سلطة، أو فول بزيت الزيتون','Eggs with salad, or fava beans with olive oil')]]},
 nosugar:{kind:'meal',goals:['lose','keep'],ic:'cup',c:'#0369a1',weeks:4,days:WP_ALL,level:L('تدريجية','Gradual'),
  name:L('وداعًا للسكر المضاف','Goodbye added sugar'),
  sub:L('أسبوعًا بعد أسبوع: المشروبات المحلاة، ثم الحلويات، ثم الخبز الأبيض.','Week by week: sweet drinks, then sweets, then white bread.'),
  how:L('كل أسبوع تترك شيئًا واحدًا، وتبقى على ما تركته قبله.','Each week you drop one thing and keep off what you dropped before.'),
  steps:[L('بلا مشروبات محلاة ولا عصائر','No sweet drinks or juice'),L('وبلا حلويات بعد الأكل؛ استبدلها بفاكهة','And no dessert after meals; have fruit instead'),L('واستبدل الخبز الأبيض والمعجنات بالبر','And swap white bread and pastries for wholemeal'),L('وقلّل الصلصات والوجبات الجاهزة','And cut down sauces and ready meals')]},
 protein:{kind:'meal',goals:['lose','gain','keep'],ic:'egg',c:'#b45309',weeks:4,days:WP_ALL,level:L('سهلة','Easy'),
  name:L('بروتين في كل وجبة','Protein at every meal'),
  sub:L('أمثلة يومية لفطور وغداء وعشاء من أكلات معروفة.','Everyday ideas for breakfast, lunch and dinner from familiar food.'),
  how:L('اجعل في كل وجبة مصدر بروتين بحجم كف يدك.','Put a palm-sized portion of protein in every meal.'),
  menu:[[L('بيض وجبن قليل الدسم مع خبز بر','Eggs and low-fat cheese with wholemeal bread'),L('دجاج مشوي مع سلطة وبرغل','Grilled chicken with salad and bulgur'),L('لبن أو زبادي يوناني','Yoghurt or Greek yoghurt'),L('عدس أو فول مع خضار','Lentils or fava beans with vegetables')],
        [L('لبنة وبيض مع خيار','Labneh and eggs with cucumber'),L('سمك مع خضار ورز','Fish with vegetables and rice'),L('حمص مع خضار','Hummus with vegetables'),L('تونة مع سلطة','Tuna with salad')]]},
 frequent:{kind:'meal',goals:['gain'],ic:'clock',c:'#15803d',weeks:4,days:WP_ALL,level:L('سهلة','Easy'),
  name:L('وجبات صغيرة متكررة','Small, frequent meals'),
  sub:L('خمس إلى ست وجبات صغيرة، أسهل من ثلاث كبيرة إذا كانت شهيتك ضعيفة.','Five or six small meals, easier than three big ones when your appetite is low.'),
  how:L('كُل كل ثلاث ساعات تقريبًا، واشرب الماء بعد الأكل لا قبله.','Eat about every three hours, and drink water after meals, not before.'),
  menu:[[L('شوفان بالحليب كامل الدسم مع تمر ومكسرات','Oats with whole milk, dates and nuts'),L('ساندويتش جبن مع زيت زيتون','A cheese sandwich with olive oil'),L('رز مع دجاج وخضار','Rice with chicken and vegetables'),L('عصير مخفوق: حليب، موز، زبدة فول سوداني','A smoothie: milk, banana, peanut butter'),L('مكرونة بالجبن أو باللحم','Pasta with cheese or meat'),L('لبن مع عسل','Yoghurt with honey')]]},
 calories:{kind:'meal',goals:['gain'],ic:'nut',c:'#b45309',weeks:4,days:WP_ALL,level:L('سهلة','Easy'),
  name:L('سعرات مفيدة','Good calories'),
  sub:L('إضافات صغيرة ترفع السعرات بلا وجبات أكبر.','Small additions that add calories without bigger meals.'),
  how:L('أضف واحدة من هذه إلى كل وجبة.','Add one of these to every meal.'),
  steps:[L('ملعقة زيت زيتون على الأكل','A spoon of olive oil on your food'),L('حفنة مكسرات أو ملعقة زبدة فول سوداني','A handful of nuts or a spoon of peanut butter'),L('تمرتان إلى ثلاث مع الحليب','Two or three dates with milk'),L('نصف حبة أفوكادو مع السلطة أو الخبز','Half an avocado with salad or bread')]}
};
var WP_EX_NOTE=function(){return L('توقف وراجع الطبيب إذا شعرت بألم في الصدر أو دوخة أو ضيق نفس غير معتاد. إذا كان عندك مرض في القلب أو المفاصل أو ضغط غير منضبط فاستشره قبل البدء.','Stop and see a doctor if you feel chest pain, dizziness or unusual shortness of breath. If you have heart or joint disease or uncontrolled blood pressure, ask first.')};
var WP_MEAL_NOTE=function(){return L('إذا كان عندك سكري أو مرض في الكلى أو حساسية من طعام، فاعرض الخطة على طبيبك أو أخصائي التغذية.','If you have diabetes, kidney disease or a food allergy, show the plan to your doctor or dietitian.')};
var wpMode=null,wpKind='ex',wpOpen=null,wpDay=0;
function wplans(pid){return (S.wplans||[]).filter(function(p){return (p.pid||'')===(pid||'')&&!p.stopped})}
function wpEnd(p){return addDays(p.start,p.weeks*7-1)}
function wpWeek(p,day){return Math.min(p.weeks-1,Math.max(0,Math.floor(diffDays(p.start,day)/7)))}
function wpIsDay(p,day){return day>=p.start&&day<=wpEnd(p)&&p.days.indexOf(parseDk(day).getDay())>=0}
function wpTask(p,day){
  var t=WPT[p.tpl];
  if(p.items&&p.items.length) return p.items.map(function(x){return x.t+(x.d?' · '+x.d:'')}).join('، ');
  if(t&&t.steps) return t.steps[Math.min(t.steps.length-1,wpWeek(p,day))];
  return t?t.how:'';
}
function wpCounts(p){
  var t=today(),last=t<wpEnd(p)?t:wpEnd(p),due=0,done=0,part=0;
  for(var d=p.start;d<=last;d=addDays(d,1)) if(wpIsDay(p,d)){due++;if(p.done[d]==='y') done++; else if(p.done[d]==='p') part++}
  var total=0;for(var e=p.start;e<=wpEnd(p);e=addDays(e,1)) if(wpIsDay(p,e)) total++;
  return {due:due,done:done,part:part,total:total};
}
function wpNextDay(p,from){for(var i=1;i<=7;i++){var d=addDays(from,i);if(d>wpEnd(p)) return null;if(wpIsDay(p,d)) return d}return null}
/* which modes and plans this person can see: no weight loss for children, in pregnancy, or when already underweight */
function wpAllowed(){
  var now=bmiNow(HP),skip=bmiSkip(HP),under=now&&now.bmi<18.5;
  var modes=[['lose',L('إنقاص','Lose')],['gain',L('زيادة','Gain')],['keep',L('الحفاظ','Keep')]].filter(function(m){return !((m[0]==='lose')&&(under||skip))&&!(m[0]==='gain'&&skip)});
  return {now:now,skip:skip,under:under,modes:modes};
}
function wpSetMark(p,day,v){p.done=p.done||{};if(p.done[day]===v) delete p.done[day]; else p.done[day]=v;commit()}

/* ---- on the weight page ---- */
function wpSection(root){
  var list=wplans(HP);
  if(!list.length){
    root.appendChild(h('button',{type:'button',class:'card tips-in',onclick:function(){wpGo()}},tile('walk','#7c3aed'),
      h('span',{class:'info'},h('b',{text:L('خطط التمارين والأكل','Exercise and eating plans')}),h('span',{class:'muted',text:L('خطط جاهزة تناسب هدفك، أو اكتب خطتك بنفسك','Ready plans for your goal, or write your own')})),svg('chev','chev')));
    return;
  }
  root.appendChild(h('div',{class:'wp-h'},h('h2',{text:L('خططي','My plans')}),h('button',{type:'button',class:'btn sm ghost',onclick:function(){wpGo()}},L('كل الخطط','All plans'))));
  list.forEach(function(p){root.appendChild(wpCard(p))});
}
function wpCard(p){
  var t=WPT[p.tpl]||{},col=t.c||(p.kind==='ex'?'#7c3aed':'#15803d'),ic=t.ic||(p.kind==='ex'?'walk':'plate'),day=today(),c=wpCounts(p);
  var n=Math.min(p.weeks*7,diffDays(p.start,day)+1),ended=day>wpEnd(p);
  var box=h('section',{class:'card wp-card',style:'--c:'+col});
  box.appendChild(h('button',{type:'button',class:'wp-top',onclick:function(){wpOpen=p.id;healthView='wplan';render();window.scrollTo(0,0)}},tile(ic,col),
    h('span',{class:'info'},h('b',{dir:'auto',text:p.name}),h('span',{class:'muted',text:ended?L('انتهت الخطة','Plan finished'):day<p.start?L('تبدأ ','Starts ')+fmtDate(p.start):L('الأسبوع '+(wpWeek(p,day)+1)+' · اليوم '+n+' من '+(p.weeks*7),'Week '+(wpWeek(p,day)+1)+' · day '+n+' of '+(p.weeks*7))})),
    h('span',{class:'lnk',text:L('الخطة','Plan')})));
  box.appendChild(h('div',{class:'wp-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(Math.round(Math.min(1,n/(p.weeks*7))*100)),'aria-label':L('مدة الخطة','Plan progress')},h('span',{style:'width:'+Math.max(0,Math.min(100,n/(p.weeks*7)*100))+'%'})));
  if(ended){
    box.appendChild(h('div',{class:'bmi-note'},L('التزمت بـ ','You kept to ')+c.done+L(' من ',' of ')+c.total+(p.kind==='ex'?L(' تمرينًا.',' sessions.'):L(' يومًا.',' days.'))));
    box.appendChild(h('div',{class:'row'},h('button',{type:'button',class:'btn soft',onclick:function(){p.start=today();p.done={};commit();toast(L('بدأت الخطة من جديد','Plan restarted'))}},L('أعدها','Repeat it')),
      h('button',{type:'button',class:'btn ghost',onclick:function(){p.stopped=today();commit()}},L('إخفاء','Hide'))));
    return box;
  }
  if(wpIsDay(p,day)){
    var mk=p.done[day];
    var task=h('div',{class:'wp-today'},h('span',{class:'info'},h('span',{class:'muted',text:p.kind==='ex'?L('تمرين اليوم','Today’s session'):L('اليوم','Today')}),h('b',{dir:'auto',text:wpTask(p,day)})));
    if(p.kind==='ex') task.appendChild(h('button',{type:'button',class:'btn '+(mk==='y'?'soft':'primary'),'aria-pressed':mk==='y'?'true':'false',onclick:function(){wpSetMark(p,day,'y')}},svg('check'),mk==='y'?L('تم','Done'):L('أنهيته','Mark done')));
    else task.appendChild(h('span',{class:'wp-mk'},
      h('button',{type:'button',class:'wp-y','aria-pressed':mk==='y'?'true':'false','aria-label':L('التزمت اليوم','I kept to it today'),onclick:function(){wpSetMark(p,day,'y')}},svg('check')),
      h('button',{type:'button',class:'wp-p','aria-pressed':mk==='p'?'true':'false',onclick:function(){wpSetMark(p,day,'p')}},L('جزئيًا','Partly'))));
    box.appendChild(task);
  } else {
    var nx=wpNextDay(p,day);
    box.appendChild(h('div',{class:'wp-today rest'},h('span',{class:'info'},h('span',{class:'muted',text:L('اليوم راحة','Rest day today')}),h('b',{text:nx?L('التمرين القادم ','Next session ')+wdLong(parseDk(nx).getDay()):L('لا تمارين أخرى في الخطة','No more sessions in this plan')}))));
  }
  if(p.kind==='ex'){
    var ws=addDays(p.start,wpWeek(p,day)*7),dots=h('div',{class:'wp-dots','aria-hidden':'true'}),wk=0,wkDone=0;
    for(var i=0;i<7;i++){var d=addDays(ws,i);if(!wpIsDay(p,d)) continue;wk++;var v=p.done[d];if(v==='y') wkDone++;
      dots.appendChild(h('span',{class:v==='y'?'y':(d<day?'miss':(d===day?'now':''))}))}
    box.appendChild(dots);
    box.appendChild(h('span',{class:'small muted',text:L('هذا الأسبوع: ','This week: ')+wkDone+L(' من ',' of ')+wk+L(' تمارين',' sessions')}));
  }
  return box;
}
function wpGo(){var a=wpAllowed();if(!wpMode||!a.modes.some(function(m){return m[0]===wpMode})) wpMode=tipsModeFor(a.now);if(!a.modes.some(function(m){return m[0]===wpMode})) wpMode=a.modes[a.modes.length-1][0];healthView='wplans';render();window.scrollTo(0,0)}

/* ---- the list of plans ---- */
function wplansView(root){
  var a=wpAllowed();
  if(!a.modes.some(function(m){return m[0]===wpMode})) wpMode=a.modes[a.modes.length-1][0];
  root.appendChild(segOf(a.modes,wpMode,function(v){wpMode=v;render()}));
  var g=goalOf(HP),now=a.now,intro;
  if(a.skip) intro=a.skip;
  else if(wpMode==='lose') intro=now?L('وزنك ','You weigh ')+wText(now.w.v1)+(g&&g.mode==='lose'?L('، وهدفك إنقاص ',', and your goal is to lose ')+wText(g.pace||0.5)+L(' أسبوعيًا',' a week'):'')+L('. هذه خطط تناسب الإنقاص.','. These plans suit losing weight.'):L('خطط تناسب الإنقاص.','Plans that suit losing weight.');
  else if(wpMode==='gain') intro=L('خطط لزيادة صحية تذهب إلى العضل لا إلى الدهون فقط.','Plans for healthy gain that goes to muscle, not only fat.');
  else intro=L('خطط تساعدك على البقاء في وزنك.','Plans that help you stay where you are.');
  root.appendChild(h('p',{style:'margin:0 4px;line-height:1.75',text:intro}));
  root.appendChild(segOf([['ex',L('تمارين','Exercise')],['meal',L('أكل','Eating')]],wpKind,function(v){wpKind=v;render()}));
  var active={};wplans(HP).forEach(function(p){if(p.tpl) active[p.tpl]=p});
  var rec=null;
  Object.keys(WPT).forEach(function(k){var t=WPT[k];if(t.kind!==wpKind||t.goals.indexOf(wpMode)<0) return;if(!rec) rec=k;
    var on=active[k];
    root.appendChild(h('button',{type:'button',class:'card wp-tpl'+(k===rec&&!on?' rec':''),style:'--c:'+t.c,onclick:function(){wpOpen=on?on.id:'tpl:'+k;healthView='wplan';render();window.scrollTo(0,0)}},
      h('span',{class:'wp-row'},h('span',{class:'tip-i',style:'--c:'+t.c,'aria-hidden':'true'},svg(t.ic)),h('span',{class:'info'},h('b',{text:t.name}),h('span',{class:'muted',text:t.sub}))),
      h('span',{class:'wp-tags'},h('span',{class:'wp-tag',text:L(countWord(t.weeks,'أسبوع واحد','أسبوعان','أسابيع','أسبوعًا'),t.weeks+' weeks')}),
        h('span',{class:'wp-tag',text:t.days.length===7?L('كل يوم','Every day'):L(t.days.length+' أيام أسبوعيًا',t.days.length+' days a week')}),h('span',{class:'wp-tag',text:t.level}),
        on?h('span',{class:'wp-tag on',text:L('تتبعها الآن','In progress')}):(k===rec?h('span',{class:'wp-tag on',text:L('مقترحة لك','Suggested for you')}):null))));
  });
  root.appendChild(h('button',{type:'button',class:'wadd',onclick:function(){openWpCustom()}},h('span',{class:'wa-i'},svg('plus')),h('span',{class:'info'},h('b',{text:L('خطتي الخاصة','My own plan')}),h('span',{text:L('اكتب تمارينك أو وجباتك وأيامها كما تريد','Write your own exercises or meals and their days')}))));
  wplans(HP).filter(function(p){return !p.tpl}).forEach(function(p){root.appendChild(wpCard(p))});
}

/* ---- one plan: a ready one before starting, or one being followed ---- */
function wplanView(root){
  var p=null,t=null;
  if(String(wpOpen).indexOf('tpl:')===0) t=WPT[String(wpOpen).slice(4)];
  else{p=(S.wplans||[]).filter(function(x){return x.id===wpOpen})[0];if(p) t=WPT[p.tpl]||null}
  if(!p&&!t){healthView='wplans';wplansView(root);return}
  var col=t?t.c:(p.kind==='ex'?'#7c3aed':'#15803d'),ic=t?t.ic:(p.kind==='ex'?'walk':'plate'),kind=p?p.kind:t.kind;
  var draft=p?null:{days:t.days.slice(),remind:kind==='ex'?'17:30':null};
  root.appendChild(h('div',{class:'wp-hero'},h('span',{class:'tip-i big',style:'--c:'+col,'aria-hidden':'true'},svg(ic)),h('h2',{dir:'auto',text:p?p.name:t.name}),
    t?h('p',{class:'muted',text:t.how}):null,
    h('div',{class:'wp-tags'},h('span',{class:'wp-tag',text:L(countWord(p?p.weeks:t.weeks,'أسبوع واحد','أسبوعان','أسابيع','أسبوعًا'),(p?p.weeks:t.weeks)+' weeks')}),t?h('span',{class:'wp-tag',text:t.level}):null)));
  if(p) root.appendChild(wpCard(p));
  // days and reminder
  var days=p?p.days:draft.days,rem=p?p.remind:draft.remind;
  var dg=h('div',{class:'wr-days',role:'group','aria-label':L('الأيام','Days')});
  [6,0,1,2,3,4,5].forEach(function(i){dg.appendChild(h('button',{type:'button','aria-pressed':days.indexOf(i)>=0?'true':'false',onclick:function(e){
    var ix=days.indexOf(i);if(ix>=0){if(days.length<=1) return;days.splice(ix,1)} else days.push(i);
    e.currentTarget.setAttribute('aria-pressed',days.indexOf(i)>=0?'true':'false');if(p) commit(true)}},WDS[i]))});
  var tm=h('input',{type:'time',id:'wp-rem',value:rem||''});
  tm.addEventListener('change',function(){if(p){p.remind=tm.value||null;commit(true)} else draft.remind=tm.value||null});
  root.appendChild(h('section',{class:'card stack'},h('b',{text:kind==='ex'?L('أيام التمرين','Exercise days'):L('الأيام','Days')}),dg,
    h('div',{class:'field'},h('label',{for:'wp-rem',text:L('التذكير (اتركه فارغًا لإيقافه)','Reminder (leave empty for none)')}),tm)));
  // content
  if(p&&p.items&&p.items.length){
    root.appendChild(h('section',{class:'card tips'},p.items.map(function(x){return h('div',{class:'tip'},h('span',{class:'tip-i',style:'--c:'+col,'aria-hidden':'true'},svg('list')),h('div',{class:'info'},h('b',{dir:'auto',text:x.t}),x.d?h('span',{dir:'auto',text:x.d}):null))})));
  }
  if(t&&t.plate) root.appendChild(h('section',{class:'card wp-plate'},plateSvg(),h('div',{class:'info'},h('span',null,h('b',{text:L('نصف: ','Half: ')}),L('خضار وسلطة','vegetables and salad')),h('span',null,h('b',{text:L('ربع: ','Quarter: ')}),L('بروتين','protein')),h('span',null,h('b',{text:L('ربع: ','Quarter: ')}),L('نشويات','starch')),h('span',{class:'muted small',text:L('ومعها ماء بدل العصير','with water instead of juice')}))));
  if(t&&t.steps){
    var wk=p?wpWeek(p,today()):-1,sec=h('section',{class:'card tips'},h('b',{class:'wp-st',text:t.kind==='ex'?L('الأسابيع','Weeks'):L('خطوة كل أسبوع','A step each week')}));
    var seen={};t.steps.forEach(function(s,i){var key=s;var first=!seen[key];seen[key]=1;
      sec.appendChild(h('div',{class:'tip wp-wk'+(i===wk?' now':'')},h('span',{class:'wp-n',text:String(i+1)}),h('div',{class:'info'},h('b',{text:L('الأسبوع ','Week ')+(i+1)}),h('span',{text:s}))))});
    root.appendChild(sec);
  }
  if(t&&t.menu){
    var di=wpDay%t.menu.length,dd=t.menu[di],lbl=dd.length>4?[L('فطور','Breakfast'),L('وجبة خفيفة','Snack'),L('غداء','Lunch'),L('وجبة خفيفة','Snack'),L('عشاء','Dinner'),L('قبل النوم','Before bed')]:[L('فطور','Breakfast'),L('غداء','Lunch'),L('وجبة خفيفة','Snack'),L('عشاء','Dinner')];
    var icons=dd.length>4?['sun','nut','plate','cup','moon','egg']:['sun','plate','nut','moon'];
    var ms=h('section',{class:'card tips'},h('div',{class:'row',style:'justify-content:space-between'},h('b',{class:'wp-st',text:L('مثال ليوم','A sample day')}),t.menu.length>1?h('button',{type:'button',class:'btn sm ghost',onclick:function(){wpDay++;render()}},L('يوم آخر','Another day')):null));
    dd.forEach(function(x,i){ms.appendChild(h('div',{class:'tip'},h('span',{class:'tip-i',style:'--c:'+col,'aria-hidden':'true'},svg(icons[i])),h('div',{class:'info'},h('b',{text:lbl[i]}),h('span',{text:x}))))});
    root.appendChild(ms);
  }
  root.appendChild(h('section',{class:'tip-doc'},svg('steth'),h('div',{class:'info'},h('b',{text:L('قبل أن تبدأ','Before you start')}),h('span',{text:kind==='ex'?WP_EX_NOTE():WP_MEAL_NOTE()}))));
  if(p){
    root.appendChild(h('div',{class:'row'},!(p.items&&p.items.length)?null:h('button',{type:'button',class:'btn soft',onclick:function(){openWpCustom(p)}},svg('edit'),L('تعديل','Edit')),
      h('button',{type:'button',class:'btn ghost danger',onclick:function(){var keep=clone(p);p.stopped=today();healthView='bmi';commit();toast(L('أوقفت الخطة','Plan stopped'),L('تراجع','Undo'),function(){delete p.stopped;commit()})}},L('إيقاف الخطة','Stop plan'))));
  } else {
    root.appendChild(h('div',{class:'bmi-cta'},h('button',{type:'button',class:'btn primary block',onclick:function(){
      var np={id:uid(),pid:HP,tpl:String(wpOpen).slice(4),kind:t.kind,name:t.name,days:draft.days.slice(),weeks:t.weeks,start:today(),remind:draft.remind,items:[],done:{}};
      S.wplans=(S.wplans||[]).concat([np]);wpOpen=np.id;commit();toast(L('بدأت الخطة','Plan started'))}},svg('play'),L('ابدأ الخطة','Start plan'))));
  }
}
function plateSvg(){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 110 110');s.setAttribute('class','wp-plsvg');s.setAttribute('aria-hidden','true');
  s.innerHTML='<circle cx="55" cy="55" r="52" class="p0"/><path d="M55 55 L55 3 A52 52 0 0 0 55 107 Z" class="p1"/><path d="M55 55 L55 3 A52 52 0 0 1 107 55 Z" class="p2"/><path d="M55 55 L107 55 A52 52 0 0 1 55 107 Z" class="p3"/>';
  return s;
}

/* ---- a plan the person writes ---- */
function openWpCustom(edit){
  var o=edit?{kind:edit.kind,name:edit.name,days:edit.days.slice(),weeks:edit.weeks,remind:edit.remind||'',items:clone(edit.items)}:{kind:wpKind,name:'',days:[6,1,3],weeks:4,remind:'',items:[{t:'',d:''}]};
  function draw(){
    var err=h('div',{class:'err',role:'alert'});
    var nm=h('input',{type:'text',id:'wc-n',value:o.name,maxlength:'60',placeholder:o.kind==='ex'?L('مثل: سباحة الصيف','e.g. Summer swimming'):L('مثل: فطور صحي','e.g. Healthy breakfasts')});nm.addEventListener('input',function(){o.name=nm.value});
    var dg=h('div',{class:'wr-days',role:'group','aria-label':L('الأيام','Days')});
    [6,0,1,2,3,4,5].forEach(function(i){dg.appendChild(h('button',{type:'button','aria-pressed':o.days.indexOf(i)>=0?'true':'false',onclick:function(e){var ix=o.days.indexOf(i);if(ix>=0) o.days.splice(ix,1); else o.days.push(i);e.currentTarget.setAttribute('aria-pressed',ix>=0?'false':'true')}},WDS[i]))});
    var rows=h('div',{class:'stack'});
    o.items.forEach(function(x,i){
      var a=h('input',{type:'text',value:x.t,maxlength:'80','aria-label':o.kind==='ex'?L('التمرين','Exercise'):L('الوجبة','Meal'),placeholder:o.kind==='ex'?L('التمرين، مثل: سباحة','Exercise, e.g. swimming'):L('الوجبة، مثل: فطور','Meal, e.g. breakfast')});
      var b=h('input',{type:'text',value:x.d,maxlength:'80','aria-label':o.kind==='ex'?L('المدة أو العدد','Time or count'):L('ماذا تأكل','What you eat'),placeholder:o.kind==='ex'?L('المدة أو العدد، مثل: 45 دقيقة','Time or count, e.g. 45 minutes'):L('ماذا تأكل','What you eat')});
      a.addEventListener('input',function(){x.t=a.value});b.addEventListener('input',function(){x.d=b.value});
      rows.appendChild(h('div',{class:'wc-item'},h('div',{class:'stack',style:'flex:1;gap:6px'},a,b),o.items.length>1?h('button',{type:'button',class:'iconbtn','aria-label':L('حذف','Remove'),onclick:function(){o.items.splice(i,1);draw()}},svg('trash')):null));
    });
    var wk=h('input',{type:'number',inputmode:'numeric',id:'wc-w',min:'1',max:'52',value:String(o.weeks)});wk.addEventListener('input',function(){o.weeks=parseInt(wk.value,10)});
    var tm=h('input',{type:'time',id:'wc-t',value:o.remind});tm.addEventListener('input',function(){o.remind=tm.value});
    openSheet(h('h2',{text:edit?L('تعديل الخطة','Edit plan'):L('خطة خاصة','Your own plan')}),
      edit?null:segOf([['ex',L('تمارين','Exercise')],['meal',L('أكل','Eating')]],o.kind,function(v){o.kind=v;draw()}),
      h('div',{class:'field'},h('label',{for:'wc-n',text:L('اسم الخطة','Plan name')}),nm),
      h('div',{class:'field'},h('span',{class:'lbl',text:L('الأيام','Days')}),dg),
      h('div',{class:'field'},h('span',{class:'lbl',text:o.kind==='ex'?L('ماذا ستفعل','What you will do'):L('ماذا ستأكل','What you will eat')}),rows,
        h('button',{type:'button',class:'btn sm ghost',style:'align-self:flex-start',onclick:function(){o.items.push({t:'',d:''});draw()}},svg('plus'),L('إضافة','Add'))),
      h('div',{class:'two'},h('div',{class:'field'},h('label',{for:'wc-w',text:L('المدة (أسابيع)','Length (weeks)')}),wk),h('div',{class:'field'},h('label',{for:'wc-t',text:L('التذكير','Reminder')}),tm)),
      err,
      h('div',{class:'row sticky'},h('button',{type:'button',class:'btn',onclick:closeSheet},L('إلغاء','Cancel')),h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        var items=o.items.map(function(x){return {t:String(x.t||'').trim(),d:String(x.d||'').trim()}}).filter(function(x){return x.t});
        if(!String(o.name).trim()){err.textContent=L('اكتب اسمًا للخطة.','Give the plan a name.');nm.focus();return}
        if(!o.days.length){err.textContent=L('اختر يومًا واحدًا على الأقل.','Choose at least one day.');return}
        if(!items.length){err.textContent=o.kind==='ex'?L('أضف تمرينًا واحدًا على الأقل.','Add at least one exercise.'):L('أضف وجبة واحدة على الأقل.','Add at least one meal.');return}
        if(!(o.weeks>=1&&o.weeks<=52)){err.textContent=L('المدة من أسبوع إلى 52 أسبوعًا.','Length is 1 to 52 weeks.');return}
        if(edit){edit.name=String(o.name).trim();edit.days=o.days.slice();edit.weeks=o.weeks;edit.remind=o.remind||null;edit.items=items}
        else{var np={id:uid(),pid:HP,tpl:null,kind:o.kind,name:String(o.name).trim(),days:o.days.slice(),weeks:o.weeks,start:today(),remind:o.remind||null,items:items,done:{}};S.wplans=(S.wplans||[]).concat([np]);wpOpen=np.id;healthView='wplan'}
        closeSheet();commit();toast(edit?L('حفظت الخطة','Plan saved'):L('بدأت الخطة','Plan started'));window.scrollTo(0,0)}},edit?L('حفظ','Save'):L('حفظ وبدء الخطة','Save and start'))));
  }
  draw();
}
/* reminders for the days of each plan, two weeks ahead */
function wpRemItems(push){
  (S.wplans||[]).forEach(function(p){
    if(p.stopped||!p.remind||!/^\d\d:\d\d$/.test(p.remind)) return;
    var who=p.pid?' ('+pName(p.pid)+')':'',t=today();
    for(var i=0;i<14;i++){var d=addDays(t,i);if(!wpIsDay(p,d)||p.done[d]) continue;
      push('wp|'+p.id+'|'+d,atMs(d,p.remind),(p.kind==='ex'?L('تمرين اليوم: ','Today’s session: '):L('خطة الأكل: ','Eating plan: '))+p.name+who,wpTask(p,d))}
  });
}
