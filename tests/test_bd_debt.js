require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.log('FAIL:',m);} else console.log('ok  :',m); };
const seed=()=>{if(localStorage.getItem('pos_debt1'))return;localStorage.setItem('vi_declined_demo','true');localStorage.setItem('vi_session',JSON.stringify({email:'t@t.com',expiry:Date.now()+1e10}));localStorage.setItem('vi_user',JSON.stringify({name:'T',email:'t@t.com'}));
  localStorage.setItem('vi_settings',JSON.stringify({fontSize:'large',contrast:'standard',motion:'full',currency:'GBP'}));
  localStorage.setItem('ht3',JSON.stringify({saved:8538,target:320000,houseType:'semi',deposits:[{amount:8538,date:'16/10/2026'}],prices:{terraced:250000,semi:320000,detached:450000,mansion:900000,flat:200000,apartment:220000}}));
  localStorage.setItem('pos_ov1',JSON.stringify({income:[{id:1,name:'UC',amount:381,cat:'benefits'},{id:2,name:'PIP',amount:778,cat:'benefits'}],expenses:[{id:3,name:'Rent',amount:700,type:'ce'},{id:4,name:'Food',amount:300,type:'ve'},{id:11,name:'Emergency fund',amount:100,type:'sv'}]}));
  localStorage.setItem('pos_debt1',JSON.stringify({debts:[{id:1,name:'Virgin Credit Card',original:2502,balance:2502,rate:0,min:60,type:'credit'},{id:2,name:'Vanquis',original:2600,balance:2600,rate:29,min:125,type:'credit'},{id:3,name:'Monzo Flex',original:235,balance:235,rate:0,min:23,type:'credit'},{id:5,name:'Car finance',original:8000,balance:5000,rate:7,min:200,type:'car'}]}));};
(async()=>{
  const b=await chromium.launch(); const errs=[];
  const ctx=await b.newContext({viewport:{width:1600,height:900}}); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(seed); await p.goto(require('./lib/vi').FILE_URL); await p.waitForTimeout(2200); await p.addStyleTag({content:'#welcome-overlay,#login-overlay{display:none!important}'});
  // ---- budget
  await p.evaluate(()=>showTab('budget')); await p.waitForTimeout(900);
  let r=await p.evaluate(()=>{const t=[...document.querySelectorAll('.bd-tile')];const inc=document.querySelector('.bd-inc').getBoundingClientRect(),exp=document.querySelector('.bd-exp').getBoundingClientRect(),sp=document.querySelector('.bd-split').getBoundingClientRect();
    const sk=document.querySelector('#bd-sankey svg'),skr=sk.getBoundingClientRect(),vb=sk.viewBox.baseVal;const nodeX=skr.left+(384/vb.width)*skr.width;
    const lineX=sp.left+0.4*sp.width;const tops=t.slice(0,2).map(x=>Math.round(x.getBoundingClientRect().top));
    return{tiles:t.length,icons:document.querySelectorAll('.bd-tile-ic svg').length,incW:inc.width,expW:exp.width,lineX,nodeX,sameRow:tops[0]===tops[1],legendFs:parseFloat(getComputedStyle(document.querySelector('.cf-legend span')).fontSize),legendIcons:document.querySelectorAll('.cf-legend s svg').length};});
  console.log(JSON.stringify(r));
  ok(r.tiles===6&&r.icons===6,'all six spending tiles shown (even the empty ones), each with its own icon');
  ok(r.sameRow,'tiles sit alongside each other'); ok(r.incW<r.expW,'income column is narrower than expenditure ('+Math.round(r.incW)+' vs '+Math.round(r.expW)+')');
  ok(Math.abs(r.lineX-r.nodeX)<8,'dividing line lines up with the end of the income block in the flow diagram ('+Math.round(r.lineX)+' vs '+Math.round(r.nodeX)+')');
  // v0.8 (owner, 2 Nov): the key was "too large"; it is now a compact key (10 to 12 px label) that still carries the icons
  ok(r.legendFs>=10&&r.legendFs<=12&&r.legendIcons>=6,'key is compact and carries the icons ('+r.legendFs.toFixed(1)+'px)');
  await p.evaluate(()=>bdFoldAll(false));   // sections start folded now (v0.7 E9): open them first
  const h0=await p.evaluate(()=>document.querySelector('.bd-tile[data-g="ce"] .bd-tile-body').getBoundingClientRect().height);
  await p.evaluate(()=>document.querySelector('.bd-tile[data-g="ce"] .bd-tile-hd').click()); await p.waitForTimeout(200);
  const h1=await p.evaluate(()=>({h:document.querySelector('.bd-tile[data-g="ce"] .bd-tile-body').getBoundingClientRect().height,saved:localStorage.getItem('vi_bd_fold')}));
  ok(h0>20&&h1.h===0&&/ce/.test(h1.saved),'a tile collapses and remembers it'); await p.evaluate(()=>bdFoldAll(false));
  await p.evaluate(()=>bdFoldAll(true)); ok(await p.evaluate(()=>[...document.querySelectorAll('.bd-tile.folded')].length)===6,'collapse all'); await p.evaluate(()=>bdFoldAll(false));
  // tiles in a row share a height; quick-add fills the spare room; "give every pound a job" copy is gone
  const th=await p.evaluate(()=>{const t=[...document.querySelectorAll('.bd-tile')].map(x=>Math.round(x.getBoundingClientRect().height));return{rows:[[t[0],t[1]],[t[2],t[3]],[t[4],t[5]]],qa:document.querySelectorAll('.bd-qa').length,txt:/give every pound|give it a job/i.test(document.getElementById('tab-budget').innerText),line:(parseFloat(getComputedStyle(document.querySelector('.bd-split'),'::before').width)===1.5&&getComputedStyle(document.querySelector('.bd-split'),'::before').borderLeftStyle==='none'?'solid':'not-solid')+' '+getComputedStyle(document.querySelector('.bd-split'),'::before').backgroundColor}});
  console.log(JSON.stringify(th));
  ok(th.rows.every(r=>Math.abs(r[0]-r[1])<=1),'tiles side by side have equal heights (no empty space beside the shorter one)');
  ok(th.qa===6,'every tile has a quick-add in its spare room'); ok(!th.txt,'"give every pound a job" copy removed');
  ok(/^solid/.test(th.line)&&(()=>{const m=(th.line.match(/[\d.]+/g)||[]).map(Number),v=/color\(srgb/.test(th.line)?m.map(x=>x*255):m;return v[1]>v[0]+25&&v[2]>v[0]+25;})(),'divider is solid, 1.5 px and light teal (owner, 31 Oct; solid since 4 Nov, v0.9.1 round 2 R11), Night or Daylight ('+th.line+')');
  await p.fill('#bd-qa-n-vn','Cinema'); await p.fill('#bd-qa-a-vn','12'); await p.evaluate(()=>bdQuickAdd('vn')); await p.waitForTimeout(300);
  ok(await p.evaluate(()=>(ovState.expenses||[]).some(e=>e.name==='Cinema'&&e.type==='vn'&&e.amount===12)),'quick-add puts the line in that tile\'s type');
  ok(await p.evaluate(()=>document.querySelectorAll('#bd-per100 .bd-p100-row').length>=4),'"every £100 of income" fills the income column');
  // ---- debt
  await p.evaluate(()=>showTab('debt')); await p.waitForTimeout(1200);
  // Charts show each debt in its lender's colours (Night and Daylight); debts with no known lender share a red ramp, largest strongest.
  const d=await p.evaluate(()=>{const ramp=debtChartRamp(debtState.debts);const act=debtState.debts.filter(x=>x.balance>0);
    const br=act.filter(x=>ccBrand(x)).map(x=>[ramp[x.id].c1,ccBrand(x).acc&&ramp[x.id].c1===ccBrand(x).acc?ccBrand(x).acc:ccBrand(x).g[0],debtPalette(x).c1===ccBrand(x).g[0]]);
    const plain=act.filter(x=>!ccBrand(x)).sort((a,b)=>b.balance-a.balance).map(x=>ramp[x.id].k);
    return{br,plain,h:document.getElementById('debt-bar-chart').getBoundingClientRect().height};});
  ok(d.br.length>=3&&d.br.every(a=>a[0]===a[1]&&a[2]),'charts and card artwork use each lender\'s own colours ('+d.br.map(a=>a[0]).join(',')+')');
  ok(d.plain.every((v,i)=>i===0?v===1:v<d.plain[i-1]),'debts with no known lender share the red ramp, largest strongest ('+d.plain.map(v=>v.toFixed(2)).join(',')+')');
  ok(d.h>=280,'histogram is bigger on desktop ('+Math.round(d.h)+'px)');
  await p.evaluate(()=>setDebtView('tree')); await p.waitForTimeout(400);
  const tm=await p.evaluate(()=>{const c=[...document.querySelectorAll('.dtm-cell')];const box=document.getElementById('debt-treemap').getBoundingClientRect();const area=c.reduce((a,x)=>{const r=x.getBoundingClientRect();return a+r.width*r.height;},0);return{n:c.length,bg:c.map(x=>x.style.background.slice(0,40)),cover:area/(box.width*box.height),donutHidden:getComputedStyle(document.getElementById('debt-donut-chart')).display==='none',bigFirst:c[0].getBoundingClientRect().width*c[0].getBoundingClientRect().height>c[c.length-1].getBoundingClientRect().width*c[c.length-1].getBoundingClientRect().height};});
  console.log(JSON.stringify({n:tm.n,cover:tm.cover}));
  ok(tm.n===4&&tm.donutHidden,'tree map shows one square per debt'); ok(tm.cover>0.9,'squares fill the grid ('+(tm.cover*100).toFixed(0)+'%)'); ok(tm.bigFirst,'bigger debt = bigger square'); ok(tm.bg[0].includes('linear-gradient'),'squares carry the lender gradient');
  ok(await p.evaluate(()=>localStorage.getItem('vi_debt_view'))==='tree','choice is remembered'); await p.evaluate(()=>setDebtView('donut'));
  // ---- viewport
  await p.evaluate(()=>showTab('house')); await p.waitForTimeout(900);
  const vp=await p.evaluate(()=>({h:document.getElementById('house-scene').getBoundingClientRect().height,vh:innerHeight}));
  // e3780ba: phone 66svh clamped 420-620; desktop window less 200px clamped 520-880 (700 at 900px high)
  const vw=await p.evaluate(()=>innerWidth);
  const want=vw<900?Math.min(620,Math.max(420,0.66*vp.vh)):Math.min(880,Math.max(520,vp.vh-200));
  const oldRule=Math.min(0.75*vp.vh,vw<900?620:880);
  ok(Math.abs(vp.h-want)<4,'house viewport follows the new rule ('+Math.round(vp.h)+' of '+vp.vh+', want '+Math.round(want)+')');
  if(vp.vh===900&&vw>=900)ok(Math.abs(vp.h-700)<4,'house viewport is 700px at 900px high ('+Math.round(vp.h)+')');
  ok(vp.h>=oldRule-4,'house viewport is at least as tall as the old 75% rule ('+Math.round(vp.h)+' vs '+Math.round(oldRule)+')');
  await p.evaluate(()=>showTab('assets')); await p.waitForTimeout(700);
  const vm=await p.evaluate(()=>{const s=[...document.querySelectorAll('#tab-assets .scene')].find(e=>e.offsetParent);return s?s.getBoundingClientRect().height:0;});
  ok(Math.abs(vm-0.75*900)<4,'metals viewport likewise ('+Math.round(vm)+'px)');
  ok(errs.length===0,'no page errors '+errs.join('|'));
  // owner, 31 Oct: the tree map first in its own card, then one tile with Histogram | Donut
  await p.evaluate(()=>{showTab('debt');setDebtChart('hist');}); await p.waitForTimeout(600);
  const lay=await p.evaluate(()=>{const vis=id=>{const e=document.getElementById(id);return !!e&&e.getBoundingClientRect().height>0;};const t=document.getElementById('debt-charts-tree'),c=document.getElementById('debt-charts');
    const r={tree:vis('debt-treemap'),cells:document.querySelectorAll('#debt-charts-tree .dtm-cell').length,order:t&&c&&t.getBoundingClientRect().bottom<=c.getBoundingClientRect().top+1,hist:vis('debt-bar-chart'),donut:vis('debt-donut-chart'),btns:document.querySelectorAll('#debt-charts .debt-chart-tabs button').length};
    setDebtChart('donut');r.donut2=vis('debt-donut-chart');r.hist2=vis('debt-bar-chart');r.tree2=vis('debt-treemap');setDebtChart('hist');return r;});
  ok(lay.tree&&lay.cells>=2&&lay.order,'the tree map shows by default in its own card above the pay-off tile');
  ok(lay.hist&&!lay.donut&&lay.btns===2,'the pay-off tile opens on the histogram with two buttons (Histogram | Donut)');
  ok(lay.donut2&&!lay.hist2&&lay.tree2,'Donut swaps the histogram for the donut; the tree map stays');
  await b.close(); console.log(fails?'FAILURES '+fails:'ALL PASSED');
})();
