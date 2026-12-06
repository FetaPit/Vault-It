// ═══════════════════════════════════════════════════════════════
// MORTGAGE READY CHECK — v0.97 Pro (owner, 30 Nov 2026, pick 3). Information only: an illustration, not an offer.
// Brief: docs/plans/2026-11-30-v097-pro-features.md. Uses only the user's own figures (house price, amount saved, deposit target %)
// and the app's existing dated example rate table (HB_RATE_BANDS, mortgage.js). No income and no borrowing figure. Writes nothing.
// ═══════════════════════════════════════════════════════════════
var HB_RATE_SOURCE='Rightmove, December 2026';   // the source and date of HB_RATE_BANDS (mortgage.js); change both together
// the example band a loan to value sits in ({max, rate}), or null above the table (over 95%). A value on a band's edge is inside it.
function hbReadyBand(ltv){for(var i=0;i<HB_RATE_BANDS.length;i++)if(ltv<=HB_RATE_BANDS[i][0]+1e-9)return{max:HB_RATE_BANDS[i][0],rate:HB_RATE_BANDS[i][1]};return null;}
// Pure. LTV = (price - saved) / price. Rounded once for display, the safe way round: LTV up and the deposit share down to one decimal,
// so neither ever reads better than it is; "more" (to reach the next band down) rounds up to the pound. Money is kept unrounded and rounded once, at display (hbMoney). Goal = depositTarget() for the same figures.
function hbReadyCheck(price,saved,depositPct){
  price=+price||0;if(!(price>0))return{ok:false};
  saved=Math.max(0,+saved||0);var dp=+depositPct>0?+depositPct:20;   // the same 20% default as depositTarget()
  var up=function(x){return Math.ceil(x*10-1e-9)/10;},down=function(x){return Math.floor(x*10+1e-9)/10;};
  var goal=price*dp/100,loanNow=Math.max(0,price-saved),ltvRaw=loanNow*100/price,ltvGoalRaw=Math.max(0,price-goal)*100/price;
  var next=null;
  for(var i=HB_RATE_BANDS.length-1;i>=0;i--){var lim=HB_RATE_BANDS[i][0];
    if(lim<ltvRaw-1e-9){var need=price*(100-lim)/100-saved;next={max:lim,rate:HB_RATE_BANDS[i][1],more:Math.max(0,Math.ceil(need-1e-7))};break;}}
  return{ok:true,price:price,saved:saved,depositPct:dp,goal:goal,loanNow:loanNow,
    depPctNow:down(Math.min(100,saved*100/price)),ltvNow:up(ltvRaw),ltvGoal:up(ltvGoalRaw),
    bandNow:saved>=price-0.005?null:hbReadyBand(ltvRaw),bandGoal:hbReadyBand(ltvGoalRaw),next:next,covered:saved>=price-0.005,source:HB_RATE_SOURCE};
}
function hbReadyPct(n){return (+n).toFixed(1)+'%';}
function hbReadyRate(b){return b?'the up to '+b.max+'% band: '+b.rate.toFixed(2)+'%':'';}
function hbRenderReady(){
  var el=document.getElementById('hb-ready');if(!el)return;
  if(typeof hbLevel==='function'&&hbLevel()!==1){el.style.display='none';return;}   // Level 2 has bought: the check is for buyers
  el.style.display='';
  var gate=document.getElementById('hb-ready-gate'),body=document.getElementById('hb-ready-body');if(!gate||!body)return;
  var locked=false;try{locked=typeof viPro==='function'&&!viPro()&&typeof viPaid==='function'&&viPaid();}catch(e){}   // the same Pro check as the Entrepreneur tab (viBizGate)
  gate.style.display=locked?'':'none';body.style.display=locked?'none':'';
  if(locked){body.innerHTML='';return;}
  var r=hbReadyCheck(state.target,state.saved,state.depositPct),h='';
  if(!r.ok){body.innerHTML='<p class="hb-ready-p">Set your house price above to see your loan to value.</p>';return;}
  h+='<div class="hb-ready-grid">'
    +'<div class="hb-ready-row"><span class="hb-ready-k">Deposit saved</span><span class="hb-ready-v">'+hbMoney(r.saved)+'</span><span class="hb-ready-n">'+hbReadyPct(r.depPctNow)+' of '+hbMoney(r.price)+'</span></div>'
    +'<div class="hb-ready-row"><span class="hb-ready-k">Loan to value today</span><span class="hb-ready-v">'+hbReadyPct(r.ltvNow)+'</span><span class="hb-ready-n">'+(r.covered?'Your savings cover the price':'Price less deposit saved: '+hbMoney(r.loanNow))+'</span></div>'
    +'<div class="hb-ready-row"><span class="hb-ready-k">At your deposit target</span><span class="hb-ready-v">'+hbReadyPct(r.ltvGoal)+'</span><span class="hb-ready-n">'+hbMoney(r.goal)+' deposit ('+(Math.round(r.depositPct*10)/10)+'%)</span></div>'
    +'</div>';
  if(r.next)h+='<p class="hb-ready-p hb-ready-step">'+'With '+hbMoney(r.next.more)+' more saved, loan to value would be '+r.next.max+'%.</p>';
  else if(!r.covered)h+='<p class="hb-ready-p hb-ready-step">You are in the lowest loan to value band of the example.</p>';
  h+='<div class="hb-ready-ex"><div class="hb-ready-exh">Example rates</div>'
    +'<p class="hb-ready-p">Average two-year fixed rates by loan to value ('+r.source+').</p>'
    +'<p class="hb-ready-p">Your loan to value today '+(r.covered?'is 0%, so no loan and no example rate':r.bandNow?'falls in '+hbReadyRate(r.bandNow):'is over '+HB_RATE_BANDS[HB_RATE_BANDS.length-1][0]+'%: no example rate')+'.</p>'
    +'<p class="hb-ready-p">At your deposit target, '+(r.bandGoal?hbReadyRate(r.bandGoal):'over '+HB_RATE_BANDS[HB_RATE_BANDS.length-1][0]+'% loan to value, no example rate')+'.</p>'
    +'<p class="hb-ready-p hb-ready-ill">An illustration, not an offer. Lenders set their own rates and criteria. Rates change often and these may be out of date. Check current rates with lenders or a broker.</p></div>'
    +'<p class="hb-ready-p hb-ready-what">Loan to value is the mortgage as a share of the price.</p>'
    +'<p class="hb-ready-fca">Information only. Not regulated by the FCA. Not financial advice.</p>';
  body.innerHTML=h;
}
(function(){var _u=updateUI;updateUI=function(){_u.apply(this,arguments);try{hbRenderReady();}catch(e){console.error('[Vault-It] hbRenderReady',e);}};})();
