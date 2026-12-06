// ═══════════════════════════════════════════════════════════════
// PLAN VS ACTUAL (Pro, v0.97): a statement CSV read and sorted on this device.
// Nothing here touches the network. The list of payments lives in one local key, vi_pva1, which is NOT in _VAULT_KEYS,
// so it is never synced or saved as a version (docs/plans/2026-12-06-plan-vs-actual-design.md). Statement text is data:
// it is cut to 60 characters and only ever rendered through cfEsc.
// ═══════════════════════════════════════════════════════════════
var PVA_KEY='vi_pva1',PVA_MAX_CHARS=2000000,PVA_MAX_ROWS=5000,_pvaMode='planned',_pvaMonth='',_pvaMsg='',_pvaAsk=null;
var PVA_MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
// UK merchants the word list in BD_GUESS does not know (checked after the user's own rules and budget line names)
var PVA_MERCH=[
  ['groceries',/tesco|sainsbury|\basda\b|morrisons|\baldi\b|\blidl\b|waitrose|co-?op\b|ocado|iceland/i],
  ['transport',/\btfl\b|trainline|national rail|\bshell\b|\besso\b|\bbp\b|\buber\b(?! eats)/i],
  ['dining',/nando|mcdonald|\bkfc\b|burger king|domino|pizza|deliveroo|just eat|uber eats|wagamama|five guys/i],
  ['coffee',/\bpret\b|\bcosta\b|starbucks|caffe nero|cafe nero|greggs/i],
  ['subs',/netflix|spotify|disney|prime video|youtube|apple\.com\/bill/i],
  ['utilities',/octopus|british gas|\bedf\b|thames water|\bsse\b|bulb energy/i],
  ['phone',/vodafone|\bee\b|\bo2\b|giffgaff|\bbt\b|virgin media|\bsky\b/i],
  ['fitness',/puregym|the gym|david lloyd/i],['health',/boots|superdrug/i],['shopping',/amazon|argos|ebay/i]
];
function pvaLoad(){
  var o=null;try{o=JSON.parse(localStorage.getItem(PVA_KEY)||'null');}catch(e){}
  if(!o||typeof o!=='object'||Array.isArray(o))o={};
  ['months','rules','cols'].forEach(function(k){if(!o[k]||typeof o[k]!=='object'||Array.isArray(o[k]))o[k]={};});
  return o;
}
function pvaSave(o){try{localStorage.setItem(PVA_KEY,JSON.stringify(o));return true;}catch(e){return false;}}
function pvaHas(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
// ── reading the file ──
function pvaCsvRows(text){
  text=String(text||'').replace(/^﻿/,'');
  var first=text.split(/\r?\n/)[0]||'',best=',',bc=-1;
  [',',';','\t'].forEach(function(d){var c=first.split(d).length;if(c>bc){bc=c;best=d;}});
  var rows=[],row=[],f='',q=false,n=text.length;
  for(var i=0;i<n;i++){
    var ch=text[i];
    if(q){if(ch==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;}
    else if(ch==='"')q=true;
    else if(ch===best){row.push(f);f='';}
    else if(ch==='\n'||ch==='\r'){
      if(ch==='\r'&&text[i+1]==='\n')i++;
      row.push(f);f='';if(row.length>1||row[0]!=='')rows.push(row);row=[];
      if(rows.length>PVA_MAX_ROWS+30)break;
    }else f+=ch;
  }
  if(f!==''||row.length){row.push(f);if(row.length>1||row[0]!=='')rows.push(row);}
  return rows;
}
function pvaDate(s){
  s=String(s||'').trim();var m,y,mo,d;
  if((m=/^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))){y=+m[1];mo=+m[2];d=+m[3];}
  else if((m=/^(\d{1,2})[\/.\-\s]+(\d{1,2})[\/.\-\s]+(\d{2,4})/.exec(s))){d=+m[1];mo=+m[2];y=+m[3];if(y<100)y+=2000;}
  else if((m=/^(\d{1,2})[\/.\-\s]+([A-Za-z]{3})[a-z]*[\/.\-\s,]+(\d{2,4})/.exec(s))){d=+m[1];mo=PVA_MON[m[2].toLowerCase()]||0;y=+m[3];if(y<100)y+=2000;}
  else return '';
  if(!(y>=2000&&y<=2100&&mo>=1&&mo<=12&&d>=1&&d<=31))return '';
  var dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCMonth()!==mo-1)return '';
  return y+'-'+(mo<10?'0':'')+mo+'-'+(d<10?'0':'')+d;
}
// whole pence, negative = money out; null when it is not an amount
function pvaPence(s){
  s=String(s==null?'':s).replace(/[−–]/g,'-').trim();if(!s)return null;
  var neg=false;
  if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1);}
  if(/\bDR\b/i.test(s))neg=true;
  s=s.replace(/\b(DR|CR)\b/ig,'').replace(/[£$€\s,]/g,'');
  if(s[0]==='-'){neg=true;s=s.slice(1);}else if(s[0]==='+')s=s.slice(1);
  var m=/^(\d+)(?:\.(\d{1,2}))?$/.exec(s);if(!m)return null;
  var v=(+m[1])*100+(m[2]?+(m[2]+'0').slice(0,2):0);
  return neg?-v:v;
}
// a description: control characters and angle brackets out, account and card numbers out, 60 characters
function pvaClean(t){
  t=String(t==null?'':t).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>]/g,' ');
  t=t.replace(/\d[\d\- ]*\d/g,function(m){return m.replace(/\D/g,'').length>=6?'…':m;});
  return t.replace(/\s+/g,' ').trim().slice(0,60);
}
function pvaCols(h){
  var c={d:-1,t:-1,a:-1,o:-1,i:-1};
  h.forEach(function(x,k){
    x=String(x||'').toLowerCase().trim();
    if(c.d<0&&/^((transaction|posting|booking|value) )?date$|^date\b/.test(x))c.d=k;
    else if(c.t<0&&/description|details|payee|narrative|reference|memo|merchant|^name$/.test(x))c.t=k;
    else if(c.a<0&&/^(transaction )?(amount|value)( \(.*\))?$/.test(x))c.a=k;
    else if(c.o<0&&/paid out|money out|debit|withdraw|outgoing|^out$/.test(x))c.o=k;
    else if(c.i<0&&/paid in|money in|credit|deposit|incoming|^in$/.test(x))c.i=k;
  });
  return c.d>=0&&(c.a>=0||c.o>=0||c.i>=0)?c:null;
}
function pvaSig(h){return h.map(function(x){return String(x||'').toLowerCase().trim();}).join('|').slice(0,200);}
function pvaParse(text,map){
  text=String(text||'');
  if(text.length>PVA_MAX_CHARS)return{ok:false,reason:'That file is over 2 MB, which is too big for a statement. Download one month at a time.'};
  var R=pvaCsvRows(text);
  if(R.length<2)return{ok:false,reason:'I could not find any payments in that file. It needs to be a CSV with a header row.',headers:[]};
  var hi=0,c=map||null,heads=R[0].map(pvaClean);
  if(!c){
    for(var i=0;i<Math.min(R.length,12);i++){var k=pvaCols(R[i]);if(k){c=k;hi=i;break;}}
    if(!c){var saved=pvaLoad().cols[pvaSig(R[0])];if(saved)c=saved;}
  }
  if(!c)return{ok:false,reason:'I could not tell which column is which.',headers:heads};
  if(R.length-1-hi>PVA_MAX_ROWS)return{ok:false,reason:'That file has more than 5,000 payments. Download one month at a time.'};
  var rows=[],skipped=0;
  for(var j=hi+1;j<R.length;j++){
    var r=R[j],d=pvaDate(r[c.d]),p=null;
    if(!d){skipped++;continue;}
    if(c.a>=0&&String(r[c.a]||'').trim()!=='')p=pvaPence(r[c.a]);
    if(p===null&&c.o>=0){var ov=pvaPence(r[c.o]);if(ov)p=-Math.abs(ov);}
    if(p===null&&c.i>=0){var iv=pvaPence(r[c.i]);if(iv)p=Math.abs(iv);}
    if(!p){skipped++;continue;}
    rows.push({d:d,p:p,t:c.t>=0?pvaClean(r[c.t]):''});
  }
  if(!rows.length)return{ok:false,reason:'No payments with a date and an amount were found.',headers:heads};
  return{ok:true,rows:rows,skipped:skipped,cols:c,sig:pvaSig(R[0])};
}
// ── sorting into the budget categories ──
function pvaKey(t){return String(t||'').toUpperCase().replace(/[^A-Z ]+/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,3).join(' ');}
function pvaCategorise(t,rules){
  rules=rules||pvaLoad().rules;var k=pvaKey(t);
  if(k&&pvaHas(rules,k))return rules[k];
  var low=String(t||'').toLowerCase(),ex=ovState.expenses||[];
  for(var i=0;i<ex.length;i++){var nm=String(ex[i].name||'').trim().toLowerCase();if(nm.length>=4&&low.indexOf(nm)>-1)return bdCatOf('exp',ex[i]);}
  for(var j=0;j<PVA_MERCH.length;j++)if(PVA_MERCH[j][1].test(t))return PVA_MERCH[j][0];
  var g=bdGuess('exp',t);return g==='other'?'':g;
}
function pvaImport(text,map){
  var r=pvaParse(text,map);if(!r.ok)return r;
  var o=pvaLoad(),by={};
  r.rows.forEach(function(x){var m=x.d.slice(0,7);(by[m]=by[m]||[]).push(x);});
  var ms=Object.keys(by).sort();
  ms.forEach(function(m){
    o.months[m]=by[m].sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;}).map(function(x,n){return{id:m+':'+n,d:x.d,p:x.p,t:x.t,c:x.p<0?pvaCategorise(x.t,o.rules):'in'};});
  });
  if(map)o.cols[r.sig]=map;
  if(!pvaSave(o))return{ok:false,reason:'This device is out of storage, so the payments could not be kept.'};
  _pvaMonth=ms[ms.length-1];
  return{ok:true,months:ms,count:r.rows.length,skipped:r.skipped};
}
function pvaSetCat(id,cat){
  var o=pvaLoad(),m=String(id).split(':')[0],list=o.months[m]||[],hit=list.filter(function(x){return x.id===id;})[0];
  if(!hit||hit.p>=0)return;
  var k=pvaKey(hit.t);
  if(k)o.rules[k]=cat;
  Object.keys(o.months).forEach(function(mm){o.months[mm].forEach(function(x){if(x.p<0&&(x.id===id||(k&&pvaKey(x.t)===k)))x.c=cat;});});
  pvaSave(o);pvaRender();
}
function pvaDeleteMonth(m){var o=pvaLoad();delete o.months[m];if(!Object.keys(o.months).length){o.rules={};o.cols={};}   // the last month gone: the merchant rules and column layouts go too
  pvaSave(o);if(_pvaMonth===m)_pvaMonth='';pvaRender();}
function pvaDeleteAll(){try{localStorage.removeItem(PVA_KEY);}catch(e){}_pvaMonth='';_pvaMsg='';_pvaAsk=null;pvaRender();}
// ── plan against actual for one month (pence) ──
function pvaTable(m){
  var o=pvaLoad(),list=o.months[m]||[],plan={},act={},uns=[],tin=0;
  (ovState.expenses||[]).forEach(function(e){var c=bdCatOf('exp',e);plan[c]=(plan[c]||0)+Math.round((+e.amount||0)*100);});
  list.forEach(function(x){
    if(x.p>0){tin+=x.p;return;}
    if(x.c==='skip'||x.c==='in')return;
    if(!x.c){uns.push(x);return;}
    act[x.c]=(act[x.c]||0)-x.p;
  });
  var keys=Object.keys(plan).concat(Object.keys(act).filter(function(k){return !pvaHas(plan,k);}));
  var rows=keys.map(function(k){var cat=bdFind('exp',k),p=plan[k]||0,a=act[k]||0;return{k:k,n:cat.n,sv:cfIsSaving(cat.t),plan:p,act:a,diff:a-p};});
  var spend=rows.filter(function(r){return !r.sv;}).sort(function(a,b){return b.diff-a.diff;});
  var save=rows.filter(function(r){return r.sv;}).sort(function(a,b){return b.act-a.act;});
  return{spend:spend,save:save,uns:uns,tin:tin,list:list,unsPence:uns.reduce(function(s,x){return s-x.p;},0)};
}
function pvaMoney(p,sign){
  var s=(Math.abs(p)/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  return (p<0?'−':sign&&p>0?'+':'')+'£'+s;
}
function pvaCatOptions(sel){
  return '<option value="">Choose a category</option>'+bdCats('exp').map(function(c){return '<option value="'+cfEsc(c.k)+'"'+(c.k===sel?' selected':'')+'>'+cfEsc(c.n)+'</option>';}).join('')+'<option value="skip"'+(sel==='skip'?' selected':'')+'>Not spending (a transfer)</option>';
}
function pvaMonthName(m){var p=String(m).split('-'),n=['January','February','March','April','May','June','July','August','September','October','November','December'];return (n[(+p[1])-1]||m)+' '+p[0];}
function pvaPayRow(x){
  return '<div class="pva-pay"><span class="pva-pd">'+cfEsc(x.d.slice(8)+'/'+x.d.slice(5,7))+'</span><span class="pva-pt">'+cfEsc(x.t||'(no description)')+'</span><span class="pva-pm">'+cfEsc(pvaMoney(x.p))+'</span>'
    +(x.p<0?'<select class="al-inp pva-sel" aria-label="Category for '+cfEsc(x.t||'this payment')+'" onchange="pvaSetCat(\''+cfEsc(x.id)+'\',this.value)">'+pvaCatOptions(x.c)+'</select>':'<span class="pva-in">money in</span>')+'</div>';
}
function pvaRender(){
  var host=document.getElementById('bd-pva'),page=document.querySelector('#tab-budget .bd-page');
  if(!host||!page)return;
  var on=_pvaMode!=='planned';
  page.classList.toggle('pva-on',on);host.hidden=!on;
  document.querySelectorAll('#bd-pva-switch button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.m===_pvaMode?'true':'false');});
  if(!on){host.innerHTML='';return;}
  var o=pvaLoad(),ms=Object.keys(o.months).sort();
  if(!_pvaMonth||!o.months[_pvaMonth])_pvaMonth=ms[ms.length-1]||'';
  var h='<div class="ov-chart-card pva-card"><div class="pva-bar">'
    +(ms.length?'<label class="pva-lbl">Month <select id="pva-month" class="al-inp" onchange="pvaSetMonth(this.value)">'+ms.slice().reverse().map(function(m){return '<option value="'+cfEsc(m)+'"'+(m===_pvaMonth?' selected':'')+'>'+cfEsc(pvaMonthName(m))+'</option>';}).join('')+'</select></label>':'')
    +'<label class="btn-add-data pva-up">Upload a statement (CSV)<input type="file" id="pva-file" accept=".csv,text/csv,text/plain" onchange="pvaFile(this)"></label></div>'
    +'<p class="pva-note">Read and sorted on this device. The file is not uploaded and not kept: only a short list of payments stays here, never in your account.</p>'
    +(_pvaMsg?'<p class="pva-msg" role="status">'+cfEsc(_pvaMsg)+'</p>':'');
  if(_pvaAsk){
    var opt=function(sel){return '<option value="-1">None</option>'+_pvaAsk.headers.map(function(x,k){return '<option value="'+k+'">'+cfEsc(x||('Column '+(k+1)))+'</option>';}).join('');};
    h+='<div class="pva-ask"><p>I could not tell which column is which. Pick them once and I will remember for this bank.</p>'
      +[['d','Date'],['t','Description'],['a','Amount (one column, money out is negative)'],['o','Money out'],['i','Money in']].map(function(f){return '<label class="pva-lbl">'+f[1]+' <select id="pva-map-'+f[0]+'" class="al-inp">'+opt()+'</select></label>';}).join('')
      +'<button type="button" class="btn-add-data" onclick="pvaApplyMap()">Use these columns</button></div>';
  }
  if(!ms.length){h+='<p class="pva-empty">No statement yet. Download last month’s statement from your bank as a CSV and upload it here to see where your money went against your plan.</p><p class="pva-fca">Not regulated by the FCA. Not financial advice.</p></div>';host.innerHTML=h;return;}
  var T=pvaTable(_pvaMonth),side=_pvaMode==='side',over=T.spend.filter(function(r){return r.diff>0;}),tp=0,ta=0;
  T.spend.forEach(function(r){tp+=r.plan;ta+=r.act;});ta+=T.unsPence;
  if(side){
    h+='<p class="pva-head">'+(ta>tp?'You spent <b>'+cfEsc(pvaMoney(ta-tp))+'</b> more than planned in '+cfEsc(pvaMonthName(_pvaMonth))+(over.length?', mostly on <b>'+cfEsc(over[0].n)+'</b> ('+cfEsc(pvaMoney(over[0].diff,1))+').':'.'):'You kept within your plan in '+cfEsc(pvaMonthName(_pvaMonth))+(over.length?', though you went over on <b>'+cfEsc(over[0].n)+'</b> ('+cfEsc(pvaMoney(over[0].diff,1))+').':'.'))+'</p>';
  }
  var row=function(r){return '<div class="pva-row'+(r.diff>0&&!r.sv?' pva-over':'')+'" data-cat="'+cfEsc(r.k)+'" data-diff="'+r.diff+'"><span class="pva-n">'+cfEsc(r.n)+'</span>'
    +(side?'<span class="pva-p">'+cfEsc(pvaMoney(r.plan))+'</span>':'')+'<span class="pva-a">'+cfEsc(pvaMoney(r.act))+'</span>'+(side?'<span class="pva-d">'+cfEsc(pvaMoney(r.diff,1))+'</span>':'')+'</div>';};
  h+='<div class="pva-tbl" role="table"><div class="pva-row pva-th"><span class="pva-n">Category</span>'+(side?'<span class="pva-p">Planned</span>':'')+'<span class="pva-a">Actual</span>'+(side?'<span class="pva-d">Over or under</span>':'')+'</div>'
    +T.spend.filter(function(r){return side||r.act>0;}).map(row).join('')
    +(T.unsPence>0?'<div class="pva-row" data-cat="unsorted" data-diff="'+T.unsPence+'"><span class="pva-n">Unsorted</span>'+(side?'<span class="pva-p">&nbsp;</span>':'')+'<span class="pva-a">'+cfEsc(pvaMoney(T.unsPence))+'</span>'+(side?'<span class="pva-d">'+cfEsc(pvaMoney(T.unsPence,1))+'</span>':'')+'</div>':'')
    +'<div class="pva-row pva-tot"><span class="pva-n">Total spending</span>'+(side?'<span class="pva-p">'+cfEsc(pvaMoney(tp))+'</span>':'')+'<span class="pva-a">'+cfEsc(pvaMoney(ta))+'</span>'+(side?'<span class="pva-d">'+cfEsc(pvaMoney(ta-tp,1))+'</span>':'')+'</div>'
    +(T.save.length?'<div class="pva-row pva-th"><span class="pva-n">Saved and invested</span></div>'+T.save.map(row).join(''):'')+'</div>'
    +(T.tin?'<p class="pva-note">Money in this month: '+cfEsc(pvaMoney(T.tin))+'. Not counted as spending.</p>':'');
  if(T.uns.length)h+='<div class="pva-uns"><b>Unsorted ('+T.uns.length+')</b><p class="pva-note">Pick a category once and I will sort every payment like it, here and in other months.</p>'+T.uns.slice(0,50).map(pvaPayRow).join('')+'</div>';
  h+='<details class="pva-all"><summary>All payments this month ('+T.list.length+')</summary>'+T.list.slice(0,200).map(pvaPayRow).join('')+(T.list.length>200?'<p class="pva-note">The first 200 are shown.</p>':'')+'</details>'
    +'<div class="pva-del"><button type="button" class="btn-add-data" onclick="if(confirm(\'Delete the list of payments for this month from this device?\'))pvaDeleteMonth(_pvaMonth)">Delete this month</button>'
    +'<button type="button" class="btn-add-data" onclick="if(confirm(\'Delete every statement list and sorting rule from this device?\'))pvaDeleteAll()">Delete all my statement data</button></div>'
    +'<p class="pva-fca">Not regulated by the FCA. Not financial advice.</p></div>';
  host.innerHTML=h;
}
function pvaSetMonth(m){_pvaMonth=m;pvaRender();}
function pvaMode(m){
  if(m!=='planned'){var pro=true;try{pro=typeof viPro==='function'?viPro():true;}catch(e){}if(!pro){showToast('Plan vs actual comes with Pioneer.');return;}}
  _pvaMode=m;pvaRender();
}
function pvaFile(inp){
  if(viBlockEdit()){inp.value='';return;}
  var f=inp.files&&inp.files[0];inp.value='';if(!f)return;
  if(f.size>PVA_MAX_CHARS){_pvaMsg='That file is over 2 MB, which is too big for a statement. Download one month at a time.';pvaRender();return;}
  var rd=new FileReader();
  rd.onload=function(){
    var buf=rd.result,txt;
    try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(e){txt=new TextDecoder('windows-1252').decode(buf);}
    var r=pvaImport(txt);
    if(r.ok){_pvaAsk=null;_pvaMsg=r.count+' payments read'+(r.skipped?' ('+r.skipped+' rows skipped)':'')+' for '+r.months.map(pvaMonthName).join(', ')+'.';}
    else if(r.headers&&r.headers.length){_pvaAsk={text:txt,headers:r.headers};_pvaMsg='';}
    else{_pvaAsk=null;_pvaMsg=r.reason;}
    pvaRender();
  };
  rd.onerror=function(){_pvaMsg='That file could not be read.';pvaRender();};
  rd.readAsArrayBuffer(f);
}
function pvaApplyMap(){
  if(!_pvaAsk)return;
  var g=function(k){var e=document.getElementById('pva-map-'+k);return e?+e.value:-1;},c={d:g('d'),t:g('t'),a:g('a'),o:g('o'),i:g('i')};
  if(c.d<0||(c.a<0&&c.o<0&&c.i<0)){_pvaMsg='Pick at least the date and an amount column.';pvaRender();return;}
  var r=pvaImport(_pvaAsk.text,c);
  if(r.ok){_pvaAsk=null;_pvaMsg=r.count+' payments read for '+r.months.map(pvaMonthName).join(', ')+'.';}else _pvaMsg=r.reason;
  pvaRender();
}
var _pvaRC=renderCashflow;renderCashflow=function(){var v=_pvaRC.apply(this,arguments);try{pvaRender();}catch(e){}return v;};
