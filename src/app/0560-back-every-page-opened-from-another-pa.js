/* ---------- back: every page opened from another page can go back to it ---------- */
var navStack=[],navLast=null,navReset=false,navPop=false,navFromMenu=false;
function navLoc(){return [tab,tab==='health'?healthView+'|'+(hospOpen||'')+'|'+HP:'',tab==='meds'?medsTab:''].join('|')}
function navSnap(){return {loc:navLoc(),tab:tab,healthView:healthView,medsTab:medsTab,hospOpen:hospOpen,HP:HP,recTab:recTab,recF:recF,labKind:labKind,resTab:resTab}}
function navTrack(simple){
  if(simple){navStack=[];navLast=null;return}
  var cur=navLoc();
  if(navReset){navStack=[];navReset=false}
  else if(navPop) navPop=false;
  else if(navLast&&cur!==navLast.loc){
    if(navStack.length&&navStack[navStack.length-1].loc===cur) navStack.pop();   // an in-page "back" link went where history already points
    else {navLast.sy=window.scrollY;navLast.fromMenu=navFromMenu;navStack.push(navLast);if(navStack.length>30) navStack.shift()}
  }
  navFromMenu=false;navLast=navSnap();
}
function navBack(){
  var e=navStack.pop();if(!e) return false;
  tab=e.tab;healthView=e.healthView;medsTab=e.medsTab;hospOpen=e.hospOpen;HP=e.HP;recTab=e.recTab;recF=e.recF;labKind=e.labKind;resTab=e.resTab;
  navPop=true;confirmKey=null;render();window.scrollTo(0,e.sy||0);
  if(e.fromMenu) openMenu(true);
  return true;
}

