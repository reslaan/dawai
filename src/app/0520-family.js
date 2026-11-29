/* ---------- family ---------- */
var HP='';
var RELS=[['أب','Father'],['أم','Mother'],['زوج','Husband'],['زوجة','Wife'],['ابن','Son'],['ابنة','Daughter'],['أخ','Brother'],['أخت','Sister'],['جد','Grandfather'],['جدة','Grandmother'],['آخر','Other']];
function getPerson(id){return byId(S.people,id)}
function pName(pid){if(!pid) return S.card&&S.card.name?S.card.name:L('أنا','Me');var p=getPerson(pid);return p?p.name:'؟'}
function pShort(pid){return pid?pName(pid):L('أنا','Me')}
function mine(x){return (x.pid||'')===HP}
function cardOf(pid){if(!pid) return S.card;var p=getPerson(pid);if(!p) return S.card;p.card=p.card||{};return p.card}
function setCard(pid,c){if(!pid) S.card=c; else {var p=getPerson(pid);if(p) p.card=c}}
/* no photo: a plain silhouette of a man or a woman (or a neutral figure when the sex is not set); no faces, never the first letter */
function avatarArt(sex){
  var bg='<circle class="av-bg" cx="32" cy="32" r="32"/>';
  if(sex==='f') return '<svg viewBox="0 0 64 64" aria-hidden="true">'+bg
    +'<path class="av-fg" d="M32 12.5c-8.6 0-14.2 6.6-14.2 15.6 0 4.6 1.3 8.4 3.3 11.3C13.6 42.5 9.4 51 8.4 64h47.2c-1-13-5.2-21.5-12.7-24.6 2-2.9 3.3-6.7 3.3-11.3 0-9-5.6-15.6-14.2-15.6z"/>'
    +'<ellipse class="av-sk" cx="32" cy="29.5" rx="7.4" ry="9.2"/></svg>';
  if(sex==='m') return '<svg viewBox="0 0 64 64" aria-hidden="true">'+bg
    +'<circle class="av-fg" cx="32" cy="26" r="11.5"/><path class="av-fg" d="M9 64c1.6-12.4 10.6-19.5 23-19.5S53.4 51.6 55 64z"/></svg>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+bg+'<circle class="av-fg" cx="32" cy="26" r="10.5"/><path class="av-fg" d="M10 64c1.6-12 10.4-19 22-19s20.4 7 22 19z"/></svg>';
}
function avatar(pid,size){
  var p=pid?getPerson(pid):null,c=cardOf(pid),sx=sexOf(pid);
  var el=h('span',{class:'avatar art '+(sx||'n')+(p?'':' me'),style:size?'width:'+size+'px;height:'+size+'px':null,'aria-hidden':'true'});
  el.innerHTML=avatarArt(sx);
  if(c&&c.photoId) fileUrl(c.photoId).then(function(u){if(u){el.textContent='';el.classList.remove('art');el.appendChild(h('img',{src:u,alt:''}))}}).catch(function(){});
  return el;
}
function personBtn(withAll,cur,onPick){
  var ids=S.people.map(function(p){return p.id});
  var label=withAll&&cur===null?L('الجميع','Everyone'):pShort(cur||'');
  return h('button',{type:'button',class:'pbtn','aria-label':L('لمن: ','For: ')+label,onclick:function(){
    var opts=(withAll?[{v:'__all',label:L('الجميع','Everyone')}]:[]).concat([''].concat(ids).map(function(pid){return {v:pid||'__me',label:pShort(pid),sub:pid?(getPerson(pid).rel||''):''}}));
    if(!withAll) opts.push({v:'__add',label:L('+ إضافة فرد من العائلة','+ Add a family member')});
    openPicker({title:L('لمن؟','For whom?'),options:opts,cur:cur===null?'__all':(cur||'__me'),onPick:function(v){
      if(v==='__add'){openPerson(null);return}
      onPick(v==='__all'?null:(v==='__me'?'':v));
    }});
  }},withAll&&cur===null?h('span',{class:'avatar all',style:'--c:var(--accent)','aria-hidden':'true'},svg('people')):avatar(cur||'',28),h('span',{text:label}),svg('down','dn'));
}
function personSwitch(root,onChange){
  if(!S.people.length) return;
  var row=h('div',{class:'pswitch',role:'group','aria-label':L('ملف من؟','Whose profile?')});
  [''].concat(S.people.map(function(p){return p.id})).forEach(function(pid){
    row.appendChild(h('button',{type:'button','aria-pressed':HP===pid?'true':'false',onclick:function(){HP=pid;if(onChange) onChange();render()}},avatar(pid,28),h('span',{text:pShort(pid)})));
  });
  row.appendChild(h('button',{type:'button',class:'padd','aria-label':L('إضافة فرد','Add a family member'),onclick:function(){openPerson(null)}},svg('plus')));
  root.appendChild(row);
}
var PCOL=['#c2410c','#6d28d9','#0369a1','#a21caf','#4d7c0f','#b91c1c','#a16207'];
function personForm(o,done,back){
  var a=inField('pp-name',L('الاسم','Name'),o.name,L('مثال: أمي، سارة','e.g. Mum, Sarah'));
  a[1].addEventListener('input',function(){o.name=a[1].value});
  var seg=h('div',{class:'seg',role:'group'});
  function drawRel(){seg.textContent='';RELS.forEach(function(r){seg.appendChild(h('button',{type:'button','aria-pressed':o.rel===r[0]?'true':'false',onclick:function(){o.rel=r[0];drawRel()}},L(r[0],r[1])))})}
  drawRel();
  var err=h('div',{class:'err',role:'alert'});
  setTimeout(function(){a[1].focus()},50);
  return [a[0],h('div',{class:'field'},h('span',{class:'lbl',text:L('صلة القرابة','Relationship')}),seg),err,
    h('div',{class:'row'},h('button',{type:'button','class':'btn',onclick:back},L('رجوع','Back')),
      h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
        if(!(o.name||'').trim()){err.textContent=L('اكتب الاسم.','Enter the name.');return}
        done();
      }},L('حفظ','Save')))];
}
function openPerson(id){
  var x=id?getPerson(id):null,o=x?{name:x.name,rel:x.rel||''}:{name:'',rel:''};
  var parts=personForm(o,function(){
    if(x){x.name=o.name.trim();x.rel=o.rel}
    else {x={id:uid(),name:o.name.trim(),rel:o.rel,color:PCOL[S.people.length%PCOL.length],card:{}};S.people.push(x);HP=x.id}
    closeSheet();commit();toast(L('حفظت ','Saved ')+x.name);
  },closeSheet);
  openSheet(h('h2',{text:x?L('تعديل الفرد','Edit family member'):L('فرد من العائلة','Family member')}),
    x?null:h('p',{class:'small muted',text:L('يصبح له ملفه الخاص: أدوية، وتحاليل، ومواعيد، وقراءات، وبطاقة طوارئ، وتقرير.','They get their own profile: medicines, tests, visits, readings, an emergency card and a report.')}),
    parts,
    x?h('button',{type:'button',class:'btn ghost danger',style:'align-self:flex-start',onclick:function(){
      var pid=x.id;closeSheet();
      undoable(L('حذفت ملف ','Deleted the profile of ')+x.name,function(){
        S.people=S.people.filter(function(p){return p.id!==pid});
        ['meds','labs','appts','readings','plans','symptoms','wplans'].forEach(function(k){S[k]=(S[k]||[]).filter(function(r){return (r.pid||'')!==pid})});
        if(HP===pid) HP='';
      });
    }},L('حذف هذا الملف وكل سجلاته','Delete this profile and all its records')):null);
}
function choosePerson(title,cur,cb){
  var opts=[{v:'',label:pShort(''),sub:L('أنت','You')}].concat(S.people.map(function(p){return {v:p.id,label:p.name,sub:p.rel?L(p.rel,(RELS.filter(function(r){return r[0]===p.rel})[0]||[,p.rel])[1]):''}}));
  openPicker({title:title,options:opts,cur:cur||'',onPick:function(v){cb(v||'')},
    add:{label:L('فرد جديد من العائلة','New family member'),draw:function(panel,done,back){
      var o={name:'',rel:''};
      personForm(o,function(){var p={id:uid(),name:o.name.trim(),rel:o.rel,color:PCOL[S.people.length%PCOL.length],card:{}};S.people.push(p);saveLocal();done(p.id)},back).forEach(function(el){panel.appendChild(el)});
    }}});
}

