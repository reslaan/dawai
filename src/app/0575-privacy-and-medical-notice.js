/* ---------- privacy policy and medical notice (the same text as www/privacy.html, which Google Play links to) ---------- */
var PRIVACY_HTML=/*@PRIVACY@*/"";
var CONTACT_EMAIL='reslan.alobaidi@gmail.com';
function openPrivacy(){
  var box=h('div',{class:'policy-in'});
  var tmp=document.createElement('div');tmp.innerHTML=PRIVACY_HTML;
  var art=tmp.querySelector(LANG==='en'?'#en':'#ar')||tmp.firstElementChild;
  if(art){
    Array.prototype.forEach.call(art.querySelectorAll('.contact'),function(c){c.textContent=CONTACT_EMAIL||L('عبر صفحة التطبيق في Google Play','through the app’s page on Google Play')});
    var t=art.querySelector('h1');if(t) t.remove();
    while(art.firstChild) box.appendChild(art.firstChild);
  }
  openSheet(h('h2',{text:L('سياسة الخصوصية','Privacy policy')}),box,h('button',{type:'button',class:'btn primary block',onclick:closeSheet},L('تم','Done')));
}
function medNotice(){
  return h('div',{class:'mnotice'},svg('shield'),h('div',{class:'info'},
    h('b',{text:L('بياناتك تبقى على جهازك','Your data stays on your device')}),
    h('span',{text:L('لا حساب ولا خادم، ولا يُرسل التطبيق بياناتك لأي جهة. «دوائي» يساعدك على التذكير والتسجيل، ولا يشخّص ولا يغني عن تعليمات الطبيب أو الصيدلي.','No account and no server; the app sends your data nowhere. Dawai helps you remember and keep records. It does not diagnose and does not replace your doctor’s or pharmacist’s advice.')}),
    h('button',{type:'button',class:'linkbtn',onclick:openPrivacy},L('سياسة الخصوصية','Privacy policy'))));
}
