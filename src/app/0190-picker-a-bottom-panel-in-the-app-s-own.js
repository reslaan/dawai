/* ---------- picker: a bottom panel in the app's own style, used instead of system dropdowns ---------- */
var pkEl=document.getElementById('picker'),pkPanel=document.getElementById('pk-panel'),pkOpt=null;
function closePicker(){pkEl.hidden=true;pkOpt=null}
pkEl.addEventListener('click',function(e){if(e.target===pkEl) closePicker()});
/* o: {title, options:[{v,label,sub}], cur, onPick(v), add:{label, draw(panel,done)}} */
function openPicker(o){pkOpt=o;o._q=o._q||'';drawPicker();pkEl.hidden=false}
function drawPicker(){
  var o=pkOpt;pkPanel.textContent='';
  pkPanel.appendChild(h('div',{class:'row'},h('h2',{text:o.title}),h('button',{type:'button',class:'btn sm ghost','aria-label':L('إغلاق','Close'),onclick:closePicker},'✕')));
  if(o._adding){o.add.draw(pkPanel,function(v){closePicker();if(v!==undefined) o.onPick(v)},function(){o._adding=false;drawPicker()});return}
  var list=h('div',{class:'plist',role:'listbox'});
  var q=null;
  if(o.options.length>7){
    q=h('input',{type:'text',dir:'auto',class:'search',placeholder:L('بحث','Search'),value:o._q,'aria-label':L('بحث','Search')});
    q.addEventListener('input',function(){o._q=q.value;fill()});
    pkPanel.appendChild(q);
  }
  function fill(){
    list.textContent='';
    var qq=(o._q||'').trim().toLowerCase();
    o.options.filter(function(x){return !qq||(x.label+' '+(x.sub||'')).toLowerCase().indexOf(qq)>=0}).forEach(function(x){
      var sel=String(x.v)===String(o.cur==null?'':o.cur);
      list.appendChild(h('button',{type:'button',class:'prow',role:'option','aria-selected':sel?'true':'false',onclick:function(){closePicker();o.onPick(x.v)}},
        h('span',{style:'flex:1;min-width:0'},h('span',{class:'pl',dir:'auto',text:x.label}),x.sub?h('span',{class:'ps',dir:'auto',text:x.sub}):null),
        sel?svg('check','pk-check'):null));
    });
  }
  fill();
  pkPanel.appendChild(list);
  if(o.add) pkPanel.appendChild(h('button',{type:'button',class:'btn ghost',style:'align-self:flex-start',onclick:function(){o._adding=true;drawPicker()}},svg('plus'),o.add.label));
  if(q&&!o._q) setTimeout(function(){},0);
}
function pickField(id,label,value,sub,onclick){
  return h('div',{class:'field'},h('span',{class:'lbl',id:id+'-l',text:label}),
    h('button',{type:'button',class:'pickbtn',id:id,'aria-labelledby':id+'-l',onclick:onclick},
      h('span',{style:'flex:1;min-width:0;text-align:start'},h('span',{class:value?'pv':'pv muted',dir:'auto',text:value||L('اختر','Choose')}),sub?h('span',{class:'ps',dir:'auto',text:sub}):null),
      svg('chev','chev')));
}
function inField(id,label,val,ph,type){
  var i=h('input',{type:type||'text',dir:type==='tel'?'ltr':'auto',inputmode:type==='tel'?'tel':null,id:id,value:val||'',placeholder:ph||''});
  return [h('div',{class:'field'},h('label',{for:id,text:label}),i),i];
}
/* add-new-hospital form inside the picker */
function addHospitalForm(panel,done,back,preName){
  var a=inField('pk-hn',L('اسم المستشفى أو المركز','Hospital or clinic name'),preName||'',L('مثال: مستشفى الملك فهد','e.g. King Fahad Hospital')),
      b=inField('pk-hc',L('المدينة (اختياري)','City (optional)'),'',''),err=h('div',{class:'err',role:'alert'});
  panel.appendChild(h('div',{class:'stack'},a[0],b[0],err,h('div',{class:'row'},
    h('button',{type:'button',class:'btn',onclick:back},L('رجوع','Back')),
    h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
      if(!a[1].value.trim()){err.textContent=L('اكتب اسم المستشفى.','Enter the hospital name.');return}
      var x={id:uid(),name:a[1].value.trim(),city:b[1].value.trim(),phone:'',note:''};S.hospitals.push(x);saveLocal();done(x.id);
    }},L('إضافة','Add')))));
  setTimeout(function(){a[1].focus()},50);
}
function chooseHospital(title,cur,cb,allowNone){
  var opts=(allowNone===false?[]:[{v:'',label:L('بدون','None')}]).concat(S.hospitals.map(function(x){return {v:x.id,label:x.name,sub:x.city}}));
  openPicker({title:title,options:opts,cur:cur||'',onPick:function(v){cb(v||null)},
    add:{label:L('مستشفى جديد','New hospital'),draw:function(p,done,back){addHospitalForm(p,done,back)}}});
}
/* each row is a doctor at one of their current hospitals, so picking it fills both */
function chooseDoctor(title,curDoc,curHosp,cb){
  var opts=[{v:'',label:L('بدون طبيب','No doctor')}];
  S.doctors.forEach(function(d){
    var cp=curPlaces(d);
    if(!cp.length) opts.push({v:d.id+'@',label:docName(d),sub:d.specialty||''});
    cp.forEach(function(p){opts.push({v:d.id+'@'+p.h,label:docName(d),sub:[d.specialty,getHosp(p.h).name].filter(Boolean).join(' · ')})});
  });
  var cur=curDoc?curDoc+'@'+(curHosp||''):'';
  if(curDoc&&!opts.some(function(o){return o.v===cur})){var d0=getDoc(curDoc);if(d0) opts.push({v:cur,label:docName(d0),sub:[d0.specialty,getHosp(curHosp)?getHosp(curHosp).name+L(' (سابقًا)',' (before)'):''].filter(Boolean).join(' · ')})}
  openPicker({title:title,options:opts,cur:cur,onPick:function(v){var p=String(v).split('@');cb(p[0]||null,p[1]||null)},
    add:{label:L('طبيب جديد','New doctor'),draw:function(p,done,back){addDoctorForm(p,done,back)}}});
}
function addDoctorForm(panel,done,back,presetHosp){
  var st={h:presetHosp||'',hn:''};
  var a=inField('pk-dn',L('اسم الطبيب','Doctor’s name'),'',L('مثال: خالد العتيبي','e.g. Khalid Alotaibi')),
      b=inField('pk-ds',L('التخصص (اختياري)','Specialty (optional)'),'',L('مثال: باطنية','e.g. Internal medicine')),
      err=h('div',{class:'err',role:'alert'}),hbox=h('div',{class:'field'});
  function drawH(){
    hbox.textContent='';
    hbox.appendChild(h('span',{class:'lbl',text:L('يعمل في','Works at')}));
    var seg=h('div',{class:'seg',role:'group'});
    [['',L('غير محدد','Not set')]].concat(S.hospitals.map(function(x){return [x.id,x.name]})).concat([['__new',L('+ مستشفى جديد','+ New hospital')]]).forEach(function(o){
      seg.appendChild(h('button',{type:'button',dir:'auto','aria-pressed':st.h===o[0]?'true':'false',onclick:function(){st.h=o[0];drawH()}},o[1]));
    });
    hbox.appendChild(seg);
    if(st.h==='__new'){var hn=h('input',{type:'text',dir:'auto',id:'pk-dhn',value:st.hn,placeholder:L('اسم المستشفى','Hospital name')});hn.addEventListener('input',function(){st.hn=hn.value});hbox.appendChild(hn)}
  }
  drawH();
  panel.appendChild(h('div',{class:'stack'},a[0],b[0],hbox,err,h('div',{class:'row'},
    h('button',{type:'button',class:'btn',onclick:back},L('رجوع','Back')),
    h('button',{type:'button',class:'btn primary',style:'flex:1',onclick:function(){
      if(!a[1].value.trim()){err.textContent=L('اكتب اسم الطبيب.','Enter the doctor’s name.');return}
      if(st.h==='__new'&&!st.hn.trim()){err.textContent=L('اكتب اسم المستشفى.','Enter the hospital name.');return}
      var hid=st.h==='__new'?(function(){var x={id:uid(),name:st.hn.trim(),city:'',phone:'',note:''};S.hospitals.push(x);return x.id})():(st.h||null);
      var d={id:uid(),name:a[1].value.trim(),specialty:b[1].value.trim(),phone:'',note:'',places:hid?[{h:hid,from:today(),to:null}]:[]};
      S.doctors.push(d);saveLocal();done(d.id+'@'+(hid||''));
    }},L('إضافة','Add')))));
  setTimeout(function(){a[1].focus()},50);
}
