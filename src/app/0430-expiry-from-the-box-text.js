/* ---------- expiry from the box text ---------- */
function parseExpiry(text){
  var m=text.match(/(exp(?:iry|iration|\.)?(?:\s*date)?|use\s*by|best\s*before|تاريخ\s*الانتهاء|الانتهاء|انتهاء|الصلاحية|صلاحية)/i);
  if(!m) return null;
  var s=text.slice(m.index+m[0].length,m.index+m[0].length+40),y,mo,r;
  if((r=s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})/))) {mo=+r[2];y=+r[3]}
  else if((r=s.match(/(\d{4})\s*[\/\-.\s]\s*(\d{1,2})(?!\d)/))) {y=+r[1];mo=+r[2]}
  else if((r=s.match(/(\d{1,2})\s*[\/\-.\s]\s*(\d{4}|\d{2})(?!\d)/))) {mo=+r[1];y=+r[2]}
  else {
    var MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
    if((r=s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*[\/\-.\s]?\s*(\d{2,4})/i))) {mo=MON[r[1].toLowerCase()];y=+r[2]}
  }
  if(!y||!mo) return null;
  if(y<100) y+=2000;
  if(mo<1||mo>12||y<2020||y>2050) return null;
  return y+'-'+pad(mo);
}


