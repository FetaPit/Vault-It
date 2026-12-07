// ═══════════════════════════════════════════════════════════════
// HOUSE BUILDER — LEVELS, GHOST BUILD, GAMIFICATION
// L1 First Deposit (ghost) → L2 Delete the Mortgage → L3 Upgrade
// ═══════════════════════════════════════════════════════════════
var HB_LEVELS=[{n:1,name:'First Deposit',ic:'vi-brick-wall'},{n:2,name:'Delete the Mortgage',ic:'vi-mortgage'},{n:3,name:'Upgrade',ic:'vi-rocket'}];   // the brand pack's own icons (owner, 1 Dec 2026, batch E): brick wall, mortgage, level; the pack's lock when locked
function hbLvIc(id,lk){return '<span class="hb-lv-ico"><svg class="vi-ic hb-lv-ic" aria-hidden="true"><use href="#'+id+'"/></svg>'+(lk?'<svg class="vi-ic hb-lv-lk" aria-hidden="true"><use href="#vi-lock"/></svg>':'')+'</span>';}   // the level's own icon, a small pack lock on its corner when locked (batch E)
var HB_BADGES=[[.01,'Site cleared'],[.05,'Foundations'],[.10,'10%'],[.25,'Quarter'],[.50,'Halfway'],[.75,'Three-quarters'],[1,'Deposit ready']];
function hbLevel(){return state.houseMode==='purchased'?2:1;}   // Level 3 is locked for everyone (owner, 1 Nov 2026: Pro, after the MVP); state.level3 is kept as saved
function hbView(){var v=+state.viewLevel,c=hbLevel();return(v>=1&&v<=c)?v:c;}
var HB_L3_LOCKED='Level 3: plan your next home. Coming later as part of Pro.';
function hbSetView(n){if(n>=3){toast(HB_L3_LOCKED);return;}if(n>hbLevel()){toast('Finish Level '+(n-1)+' to unlock Level '+n);return;}state.viewLevel=n;save();updateUI();}
function hbSetDepositPct(v){if(viBlockEdit())return;
  v=parseFloat(v);var inp=document.getElementById('depositPctInput');
  if(!(v>=1&&v<=60)){toast('Choose a deposit between 1% and 60%');if(inp)inp.value=Math.round((+state.depositPct||0)*10)/10;return;}   // one decimal, as updateUI shows it (an exact-pounds deposit keeps its full share underneath)
  state.depositPct=Math.round(v*10)/10;save();updateUI();
  toast('Deposit target: '+state.depositPct+'% = '+gbpFmt(depositTarget()));
}
function hbNoEmoji(t){return String(t||'').replace(/\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?/gu,'').trim();}   // the progress tile carries line icons, not emoji (Pedro, v0.8)
function hbStreak(){var el=document.getElementById('habit-streak-label');return el?(parseInt(String(el.textContent).replace(/\D/g,''))||0):0;}
// money the Budget could put towards the house: unassigned £ + what is already assigned to savings/investing
function hbBudget(){
  try{
    var s=bdState(),m=s.m;
    return{unassigned:Math.max(0,Math.round(s.left*100)/100),saving:Math.round((cfSum(m.by.sv||[])+cfSum(m.by.iv||[]))*100)/100,income:m.tIn};
  }catch(e){return{unassigned:0,saving:0,income:0};}
}
function hbMonthsTo(rem,monthly){if(rem<=0)return 0;if(!(monthly>0))return null;return Math.ceil(rem/monthly);}
function hbMonthsTxt(n){if(n===null)return '–';if(n===0)return 'done';var d=new Date();d.setMonth(d.getMonth()+n);return n+' mo · '+d.toLocaleDateString('en-GB',{month:'short',year:'numeric'});}
function hbUseMonthly(v){state.monthly=Math.max(0,Math.round(v));save();updateUI();toast('Plan set to '+gbpFmt(state.monthly)+' a month');}

function hbRenderLevels(){
  var el=document.getElementById('hb-levels');if(!el)return;
  var cur=hbLevel(),view=hbView();
  el.innerHTML=HB_LEVELS.map(function(l){
    var cls='hb-lv'+(l.n===view?' on':'')+(l.n<cur?' done':'')+(l.n>cur?' lock':'');
    if(l.n>=3)return '<button class="hb-lv lock" onclick="hbSetView(3)" title="'+HB_L3_LOCKED+'"><span>'+hbLvIc('vi-rocket',1)+'</span>Level 3\u00a0· '+l.name+' <span class="hb-own-pro">PRO</span></button>';   // locked for everyone (owner, 1 Nov)
    return '<button class="'+cls+'" onclick="hbSetView('+l.n+')" title="'+(l.n>cur?'Locked: finish Level '+(l.n-1):'')+'"><span>'+hbLvIc(l.ic,l.n>cur)+'</span>Level '+l.n+'\u00a0· '+l.name+(l.n<cur?' <b><svg class="vi-ic g" role="img" aria-label="Done"><use href="#vi-check"/></svg></b>':'')+'</button>';
  }).join('');
  hbLvCarousel(true);
}
// v0.97 (owner, 2 and 6 Dec 2026): under 600 px the Level pills are a one-line swipe row. The selected pill is brought whole into view, the next one
// is cut off, and a chevron shows only on a side with more to scroll. The chevrons are indicators (no taps); a swipe only pans, a tap still selects.
function hbLvCarousel(center){
  var el=document.getElementById('hb-levels');if(!el)return;
  var wrap=el.parentNode,l=wrap.querySelector('.hb-lv-chev.l'),r=wrap.querySelector('.hb-lv-chev.r');
  if(center){var on=el.querySelector('.hb-lv.on');if(on&&el.scrollWidth>el.clientWidth+4)el.scrollLeft=Math.max(0,on.offsetLeft-el.offsetLeft-12);}
  var more=el.scrollWidth>el.clientWidth+4;
  if(l)l.classList.toggle('show',more&&el.scrollLeft>3);
  if(r)r.classList.toggle('show',more&&el.scrollLeft+el.clientWidth<el.scrollWidth-4);
}
document.addEventListener('DOMContentLoaded',function(){var el=document.getElementById('hb-levels');if(!el)return;el.addEventListener('scroll',function(){hbLvCarousel(false);},{passive:true});if(window.ResizeObserver)new ResizeObserver(function(){hbLvCarousel(true);}).observe(el);});   // the observer also fires when the House tab is first shown
window.addEventListener('resize',function(){hbLvCarousel(true);});
// which brick row the deposit has reached (3D engine only): row n of N, £ per row, £ left to finish the row you are on
function hbRowStats(){
  var sm = hbSceneMode(), m = hb3dModelIfReady(sm.type, sm.floor); if (!m || !m.rows || sm.mode === 'site' && !(+state.saved > 0)) return m && m.rows ? { n: m.rows.n, row: 0, per: depositTarget() / m.rows.n, toRow: depositTarget() / m.rows.n, focus: !!m.focus, floor: sm.floor, p: 0 } : null;
  var dt = depositTarget(), n = m.rows.n, p = Math.max(0, Math.min(1, sm.p)), saved = p * dt;
  if (hbBrandModel(m) && !sm.upgrade) {   // brand build: the row is the course of the last brick laid; money left = bricks left in that course
    var bs = HB3D.brandStats(m, p), pb = HB3D.brandBrickValue(dt, bs.bricksTotal), toF = bs.bricksLaid ? 0 : Math.max(0, 0.03 * dt - saved);
    return { n: n, row: bs.row, per: bs.rowBricks * pb, toRow: toF + bs.rowLeft * pb, focus: !!m.focus, floor: sm.floor, p: p, brand: true, done: bs.bricksDone, bricks: bs.bricksLaid };
  }
  var row = p <= 0 ? 0 : Math.min(n, Math.floor(p * n - 1e-9) + 1), per = dt / n;
  return { n: n, row: row, per: per, toRow: p >= 0.9999 ? 0 : Math.max(0, Math.max(row, 1) * per - saved), focus: !!m.focus, floor: sm.floor, p: p };
}
function hbRenderHUD(){
  var el=document.getElementById('hb-hud');if(!el)return;
  var _hti=document.getElementById('house-tab-inner');if(_hti)_hti.setAttribute('data-lvl',String(hbView()));
  var view=hbView(),p=pct(),dt=depositTarget(),rem=Math.max(0,dt-(state.saved||0));
  var _bi=hbBrickInfo(),brickTotal=_bi?_bi.total:0,perBrick=_bi?_bi.perBrick:0;
  // the model can finish building on another path (the viewer) without this panel hearing about it: until the count is
  // known, look again every half second for up to 15 s, so it never stays on "Counting bricks…" (owner, 31 Oct: house builder)
  clearTimeout(window._hbHudRetry); window._hbHudWait=!_bi;   // hb3dModel re-renders this panel the moment a model lands, however late (the retries below are only a backstop)
  if(_bi)window._hbHudTries=0;else if((window._hbHudTries=(window._hbHudTries||0)+1)<=30)window._hbHudRetry=setTimeout(function(){try{hbRenderHUD();hbWriteStats();}catch(e){}},500);
  var _pb=document.getElementById('hb-plan-brick');if(_pb)_pb.textContent=_bi?'Each brick is worth about '+(window.VI_CURRENCY_SYMBOL||'£')+(perBrick*(window.VI_CURRENCY_RATE||1)).toFixed(2)+' of your deposit.':'';
  var _bLaid=_bi?Math.min(brickTotal,(hbBrandModel(_bi.model)?HB3D.brandStats(_bi.model,_isPro()?p:0.04):_bi.model.stats(_isPro()?p:0.04)).bricksLaid):0,_sym=window.VI_CURRENCY_SYMBOL||'£',_rate=window.VI_CURRENCY_RATE||1;
  var inp=document.getElementById('depositPctInput');if(inp&&document.activeElement!==inp)inp.value=Math.round((+state.depositPct||0)*10)/10;   // one decimal: an exact-pounds deposit from the welcome keeps its full share underneath
  var amt=document.getElementById('depositPctAmt');if(amt)amt.textContent='= '+gbpFmt(dt);
  if(view===1){
    var bud=hbBudget(),cur=+state.monthly>0?+state.monthly:0;
    var rows='',tip='';
    if(rem>0&&(bud.unassigned>0||bud.saving>0)){
      var sc=[['Right now',cur],['+ your £'+Math.round(bud.unassigned).toLocaleString('en-GB')+' unassigned',cur+bud.unassigned],['+ unassigned + £'+Math.round(bud.saving).toLocaleString('en-GB')+' already saving',cur+bud.unassigned+bud.saving]];
      if(bud.saving<=0)sc.pop();
      rows=sc.map(function(r){return '<tr><td>'+r[0]+' ('+gbpFmt(r[1])+'/mo)</td><td>'+hbMonthsTxt(hbMonthsTo(rem,r[1]))+'</td></tr>';}).join('');
      tip='<div class="hb-tip"><svg class="vi-ic hb-tip-ic" aria-hidden="true"><use href="#vi-info"/></svg> <b class="hb-tip-ttl">What your Budget could do for this deposit</b><br>You have <b>'+gbpFmt(bud.unassigned)+'</b> a month unassigned and <b>'+gbpFmt(bud.saving)+'</b> a month assigned to saving/investing. Time to reach your '+gbpFmt(dt)+' deposit:<table>'+rows+'</table>'
        +'<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">'+(bud.unassigned>0?'<button class="stk-btn" onclick="hbUseMonthly('+Math.round(cur+bud.unassigned)+')">Plan with +'+gbpFmt(bud.unassigned)+'</button>':'')+(bud.saving>0&&bud.unassigned>0?'<button class="stk-btn" onclick="hbUseMonthly('+Math.round(cur+bud.unassigned+bud.saving)+')">Plan with all '+gbpFmt(bud.unassigned+bud.saving)+'</button>':'')+'</div></div>';
    }
    var RS=hbRowStats(),_cs=window.VI_CURRENCY_SYMBOL||'£',_cr=window.VI_CURRENCY_RATE||1,rowHtml='';
    if(RS){
      rowHtml='<div class="hb-row"><div class="hb-row-n">'+(RS.focus?'FLOOR '+RS.floor+' · ':'')+'ROW <b>'+RS.row+'</b> <i>of '+RS.n+'</i></div>'
        +'<div class="hb-row-sub">'+(RS.brand&&RS.p>=0.999?'Keys are yours. Your deposit is funded.':RS.brand&&RS.done?'Brickwork done. The roof, glazing and finish come next.':RS.p>=0.9999?'Every row is built. Your deposit is funded.':_cs+(RS.brand?(RS.toRow*_cr).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}):Math.round(RS.toRow*_cr).toLocaleString('en-GB'))+' to finish this row · '+_cs+Math.round(RS.per*_cr).toLocaleString('en-GB')+' lays one row')+'</div>'
        +'<button class="stk-btn" onclick="hbJumpToRow()"><svg class="vi-ic" style="width:14px;height:14px;--vi-sw:1.5;vertical-align:-2px" aria-hidden="true"><use href="#vi-pin"/></svg> Show it on the house</button></div>';
    }
    // one progress tile (owner, 2 Nov, v0.8): the old Level 1 card and the PROGRESS card merged. One bar, one set of stats
    // with a line icon each, one milestone set with the house type's own names. Ids kept for updateUI and hbWriteStats.
    var _ic=function(n){return '<svg class="vi-ic" aria-hidden="true"><use href="#vi-'+n+'"/></svg>';};
    var _st=function(ic,v,l,id){return '<div class="hb-st-'+ic+'"><i class="hb-disc">'+_ic(ic)+'</i><div class="hb-txt"><b'+(id?' id="'+id+'"':'')+'>'+v+'</b><span>'+l+'</span></div></div>';};
    var _msl=(typeof MS_LABELS!=='undefined'&&(MS_LABELS[state.houseType]||MS_LABELS.terraced))||[],_mss=MS_PCTS.map(function(q,i){var hit=p>=q/100;
      return '<div class="ms'+(hit?' hit':'')+'" id="ms'+MS_IDS[i]+'"><div class="ms-dot"></div><div class="ms-lbl" id="msl-'+MS_IDS[i]+'"><b>'+q+'%</b> '+cfEsc(hbNoEmoji(_msl[i]))+'</div><div class="ms-tg"></div></div>';}).join('');
    var _nx=MS_PCTS.findIndex(function(q){return p<q/100;}),_next=_nx<0?'':'<div class="hb-pg-next">'+_ic('milestone')+'<span>Next: <b>'+MS_PCTS[_nx]+'%</b> · '+cfEsc(hbNoEmoji(_msl[_nx]))+' · '+gbpFmt(Math.max(0,MS_PCTS[_nx]/100*dt-(state.saved||0)))+' to go</span></div>';
    var _ticks=MS_PCTS.slice(0,-1).map(function(q){return '<i class="hb-tick'+(p>=q/100?' on':'')+'" style="left:'+q+'%"></i>';}).join('');
    el.innerHTML='<div class="card-lbl">LEVEL 1 · FIRST DEPOSIT <span class="vi-dim">· hologram build</span></div>'
      +'<div class="hb-pg">'
      +'<div class="hb-pg-main">'
      +'<div class="hb-pg-top"><span><b id="savedAmt">'+gbpFmt(state.saved||0)+'</b> saved</span><span><b id="ppct">'+(p*100).toFixed(1)+'%</b> of <span id="tgtAmt">'+gbpFmt(dt)+' deposit</span></span></div>'
      +'<div class="hb-xp hb-xp-ms"><div id="pbarFill" style="width:'+(p*100).toFixed(1)+'%"></div>'+_ticks+'</div>'
      +_next
      +rowHtml
      +(_bi&&hbBrandModel(_bi.model)?'<div class="hb-pg-note">Your house builds as a <b style="color:var(--em)">hologram</b>: 77% of the deposit lays the bricks, course by course, and the rest pays for the roof, glazing and finish. You are <b>'+(p*100).toFixed(1)+'%</b> of the way there. Full colour comes once you own it.</div>'
        :'<div class="hb-pg-note">Your house builds from the ground up as a <b style="color:var(--em)">hologram</b>: <b>'+(p*100).toFixed(1)+'%</b> of the deposit is <b>'+(p*100).toFixed(1)+'%</b> of the house. Full colour comes once you own it.</div>')
      +'</div>'
      +'<div class="hb-pg-side">'
      +'<div class="hb-stx hb-stx6">'
        +_st('brick',_bi?_bLaid.toLocaleString('en-GB'):'…','of '+(_bi?brickTotal.toLocaleString('en-GB'):'…')+' UK bricks','stBricks')
        +_st('target',gbpFmt(rem),'to go','stRemain')
        +_st('vault',gbpFmt(dt),(Math.round((+state.depositPct||0)*10)/10)+'% deposit of '+gbpFmt(state.target||0),'stDeposit')
        +_st('house-builder','…','roof tiles','stTiles')
        +_st('xp',(typeof wrTotalXp==='function'?wrTotalXp():0).toLocaleString('en-GB'),'XP','stXP')   // the Wealth Roadmap's XP, so the tile and the Roadmap agree (E9)
        +_st('streak',String(hbStreak()),'streak')
      +'</div>'
      +'<div class="hb-pg-note">'+(_bi?'Each brick ≈ '+_sym+(perBrick*_rate).toFixed(2)+' · real 215 × 102.5 × 65 mm bricks, laid course by course':'Counting bricks…')+'</div>'
      +'</div>'
      +'</div>'
      +'<div class="hb-twin">'+hbDepAcctHtml()
      +'<div class="hb-pg-tl"><div class="hb-sub-lbl hb-pg-ms">'+_ic('milestone')+' Milestones</div>'
      +'<div class="mss">'+_mss+'</div></div></div>'
      +'<div style="margin-top:12px"><button class="btn-add-data" onclick="hbOpenCalc()">Preview your mortgage</button></div>'
      +tip;
    try{hbWriteStats();}catch(e){}
    try{hbPaintMilestones(p);}catch(e){}
  } else {
    hbRenderL2(el);
  }
  if(view>=2&&state.houseMode==='purchased')el.insertAdjacentHTML('beforeend','<div class="hb-undo"><button type="button" class="btn-add-data hb-undo-btn" onclick="hbUndoPurchase()">Not bought yet? Back to Level 1</button></div>');
  hbBadgeToasts(p);
}
function hbBadgeToasts(p){
  var g=state.gam=state.gam||{seen:null};
  var now=HB_BADGES.filter(function(b){return p>=b[0];}).map(function(b){return b[1];});
  if(g.seen===null){g.seen=now;if((state.deposits||[]).length||state.saved>0)save();return;}   // first run: no toast spam for what is already earned (and nothing written for a brand-new user)
  now.forEach(function(n){if(g.seen.indexOf(n)<0){g.seen.push(n);toast('🏅 Badge unlocked: '+n+'!');save();}});
}
// ── v0.9.1 E26: the deposit's account (owner, 3 Nov: "select what type of account they have that money in. And treat it separately to
// the cash and savings ... pull the icon for the bank plus the interest rate ... include amount invested so the user knows which is the
// 25% government bonus ... give the option for the new bank account"). A note on the deposit (owner's Q5): the type, name, rate and
// paid in never change state.saved, the bricks, the levels or Cash and savings (the balance to date does, since v0.96, below).
// state.depAcct = {type, name, rate (AER %, absent = none), paidIn (£ the user put in since opening, absent = none)}; each new
// deposit copies {t, n, r} as deposit.acct. Old saves have none of these and load as they are.
// v0.96 (owner, 29 Nov 2026): "ask more accurate questions, and that you don't need to calculate anything. Just ask, what is the
// amount that you've paid in total over since opening, in brackets, surrender amount ... Then just say ask the total amount to date,
// total updated balance to date. If they've already provided that, then you don't need to ask that again."
// So the form asks two questions and the card shows the answers exactly as typed; the old bonus estimate (paid in x 25%,
// which assumed one tax year) is gone. Hand-worked: paid in £5,540, saved total £8,445 -> "Paid in since opening: £5,540 ·
// Balance to date: £8,445", nothing derived. A figure already known is not asked again: a stored paid in, and the balance (the
// saved total, which the onboarding pot and Lay the bricks fill).
// v0.96 owner's answers (29 Nov 2026): the bracket: "Drop the bracket"; a typed balance to date: "Yes, update the saved total"
// (this replaces the 3 Nov rule that the account note never changes the saved total). A balance that differs from the saved total
// becomes the saved total, logged as one dated adjustment, so the history still adds up to it:
//   saved £5,540, typed £8,445 -> deposits gets {amount: 2905, date: today, note: HB_ADJ_NOTE, adj: 1}, saved = 5,540 + 2,905 = £8,445.
//   typed £8,000 later with saved £12,045 -> {amount: -4045, ...}, saved £8,000. Equal (to the penny) -> nothing. The figure is
//   never negative (refused), so the saved total never goes below £0.
// Bricks, levels, badges and net worth follow the saved total exactly as for a logged deposit. XP: a logged deposit earns the house
// milestones' XP (hbMsXp); an adjustment is money the person did not newly save here, so each milestone it passes is latched at 0 XP
// (hbMsNoXp: paid once, never later) and reads "Balance update". No habit contribution is recorded. Net worth badges still follow
// net worth, as for a balance typed in Assets. The balance is not stored on the account: the saved total is the balance.
var HB_DEP_TYPES=[['lisa_cash','Lifetime ISA (cash)'],['lisa_ss','Lifetime ISA (stocks and shares)'],['cash_isa','Cash ISA'],['ss_isa','Stocks and shares ISA'],
  ['savings','Savings account'],['linked','Linked to another account'],['ftb_isa','First Time Buyer ISA (not open yet)']];
// The First Time Buyer ISA has not opened: no rate, bonus or date is shown until gov.uk publishes them (coverage says April 2029, unconfirmed).
// Lifetime ISA rules: the one sourced constants block (fintech skill 3.1). Read at source on 6 Dec 2026 for the v0.98 Lifetime ISA tracker
// (GOV.UK Content API): GOV.UK "Lifetime ISA" (gov.uk/lifetime-isa, updated 29 Oct 2026) and "Individual Savings Accounts"
// (gov.uk/individual-savings-accounts). General information; any rule shown carries this source and date.
//  - limit 4000:     up to £4,000 each tax year, until you are 50 (gov.uk/lifetime-isa, "Overview")
//  - bonus 0.25:     the government adds a 25% bonus on what you put in (gov.uk/lifetime-isa, "Overview")
//  - bonusMax 1000:  the bonus is up to £1,000 a year (gov.uk/lifetime-isa, "Overview"). The app never calculates the bonus:
//                    the user types the bonus their provider shows (owner, 29 Nov 2026)
//  - firstMonths 12: a first home bought at least 12 months after the first payment, with a mortgage, through a conveyancer or
//                    solicitor (gov.uk/lifetime-isa, "Withdrawing money from your Lifetime ISA")
//  - cap 450000, capCharge 0.20: a property over £450,000 means a 20% withdrawal charge (gov.uk/lifetime-isa, "Withdrawing money from your Lifetime ISA")
//  - charge 0.25:    any other withdrawal before 60 costs a 25% withdrawal charge (gov.uk/lifetime-isa, "Withdrawing money from your Lifetime ISA")
//  - the tax year runs 6 April to 5 April (gov.uk/individual-savings-accounts); open from 18 to 39 (gov.uk/lifetime-isa, "Who can open a Lifetime ISA", not used:
//    no date of birth is asked)
var HB_LISA={limit:4000,bonus:0.25,bonusMax:1000,cap:450000,capCharge:0.20,charge:0.25,firstMonths:12,src:'GOV.UK, Lifetime ISA (gov.uk/lifetime-isa)',checked:'2026-12-06'};
var HB_FCA='Guidance, not advice. Not regulated by the FCA. Not financial advice.';
function hbDepTypeName(t){var r=HB_DEP_TYPES.filter(function(x){return x[0]===t;})[0];return r?r[1]:'Account';}
function hbDepIsLisa(t){return t==='lisa_cash'||t==='lisa_ss';}
function hbGbp0(v){return '£'+Math.round(v).toLocaleString('en-GB');}   // the gov.uk rules are in pounds, so these stay in pounds
// the person's own figures, shown as typed: whole pounds stay whole, pence stay (rounded half up to the penny once, here)
function hbGbpAsTyped(v){var p=Math.round((+v||0)*100);return '£'+(p/100).toLocaleString('en-GB',{minimumFractionDigits:p%100?2:0,maximumFractionDigits:2});}
function hbDepNum(v){return v!=null&&v!==''&&isFinite(+v)&&+v>=0;}
function hbDepBal(){var s=+state.saved;return isFinite(s)&&s>0?s:null;}   // the balance to date (the saved total), or null when nothing is known
var HB_Q_PAID='How much have you paid in, in total, since opening?',HB_Q_BAL='What is the total balance to date?',HB_ADJ_NOTE='Balance update from your provider';
function hbDepAcctHtml(){
  var a=state.depAcct,hd='<div class="hb-sub-lbl hb-da-hd"><svg class="vi-ic" aria-hidden="true"><use href="#vi-bank"/></svg> Deposit account</div>';
  if(!a||!a.type)return '<div class="hb-dacct" id="hb-dacct">'+hd+'<p class="hb-da-q">Where is this deposit held? Note the account to see its logo and rate here.</p><button type="button" class="stk-btn" onclick="hbOpenDepAcct()">Add the account</button></div>';
  var nm=String(a.name||'').trim(),sub=(nm?hbEsc(hbDepTypeName(a.type)):'')+(a.rate!=null?(nm?' <span class="hb-da-rate">· ':'<span class="hb-da-rate">')+hbEsc(a.rate)+'% AER</span>':''),out='<div class="hb-dacct on" id="hb-dacct">'+hd
    +'<div class="hb-da-row">'+hbBankLogo(nm)+'<div class="hb-da-txt"><b>'+hbEsc(nm||hbDepTypeName(a.type))+'</b><span>'+sub+'</span></div><button type="button" class="stk-btn" onclick="hbOpenDepAcct()">Edit</button></div>';
  var figs=[],bal=hbDepBal();
  if(hbDepNum(a.paidIn))figs.push('Paid in since opening: <b>'+hbGbpAsTyped(a.paidIn)+'</b>');
  if(bal!=null)figs.push('Balance to date: <b>'+hbGbpAsTyped(bal)+'</b>');
  if(figs.length)out+='<div class="hb-da-figs">'+figs.join(' · ')+'</div>';
  if(hbDepIsLisa(a.type)){
    var tgt=+state.target||0;
    if(!hbDepNum(a.paidIn))out+='<div class="hb-da-q">Tap Edit to add what you have paid in, in total, since opening.</div>';
    out+='<div class="hb-da-rules">Lifetime ISA rules (GOV.UK, read 6 December 2026): you can pay in up to '+hbGbp0(HB_LISA.limit)+' a tax year and the bonus is 25% of it, up to '+hbGbp0(HB_LISA.bonusMax)+' a year. For a first home costing over '+hbGbp0(HB_LISA.cap)+' a '+Math.round(HB_LISA.capCharge*100)+'% withdrawal charge applies'+(tgt>HB_LISA.cap?' (your target is '+hbGbp0(tgt)+')':'')+'. Taking money out for anything else before 60 costs a 25% withdrawal charge, unless you are terminally ill. Rules can change.</div>';
  }
  return out+'<div class="hb-da-fca">'+HB_FCA+'</div></div>';
}
// the bank list loads further down the page than the first house paint: until it has, show the plain bank icon
function hbBankLogo(nm){try{if(typeof STK_PLATFORMS!=='undefined'&&STK_PLATFORMS)return viBankLogo(nm);}catch(e){}return '<span class="cash-logo cash-logo-none" title="Bank account"><svg class="vi-ic" aria-hidden="true"><use href="#vi-bank"/></svg></span>';}
function hbDepLogChip(a){var nm=String(a.n||'').trim();return ' <span class="hb-da-log">'+hbBankLogo(nm)+hbEsc(nm||hbDepTypeName(a.t))+'</span>';}
function hbOpenDepAcct(){
  var o=document.getElementById('hbd-ov');if(o)o.remove();
  var a=state.depAcct||{},cur=a.type||'lisa_cash';
  var opts=HB_DEP_TYPES.map(function(t){return '<option value="'+t[0]+'"'+(t[0]==='ftb_isa'?' disabled':'')+(t[0]===cur?' selected':'')+'>'+t[1]+'</option>';}).join('');
  o=document.createElement('div');o.id='hbd-ov';o.className='hbc-ov';
  o.innerHTML='<div class="hbc" style="width:min(520px,100%)" role="dialog" aria-label="Deposit account"><div class="hbc-hd"><span>Where your deposit is held</span><span class="hbd-x" onclick="hbCloseDepAcct()" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();hbCloseDepAcct();}" role="button" tabindex="0" aria-label="Close">×</span></div>'
    +'<div class="hbc-body" style="grid-template-columns:1fr"><div id="hbd-in">'
    +'<p class="hbc-note full" style="margin:0 0 4px">A note on your house deposit. A new balance to date updates your saved total and bricks, logged as a balance update with no XP. Cash and savings stay the same.</p>'
    +'<div class="full"><label for="hbd-type">Account type</label><select id="hbd-type">'+opts+'</select></div>'
    +'<div class="full"><label for="hbd-name">Bank or provider</label><input id="hbd-name" type="text" maxlength="60" value="'+hbEsc(a.name||'')+'" placeholder="e.g. your bank or app"></div>'
    +'<div><label for="hbd-rate">Interest rate % AER</label><input id="hbd-rate" type="number" min="0" max="100" step="0.01" value="'+(a.rate!=null?a.rate:'')+'" placeholder="as your provider quotes"></div>'
    +hbDepQ('paid',HB_Q_PAID,'Paid in since opening',hbDepNum(a.paidIn)?+a.paidIn:null)
    +hbDepQ('bal',HB_Q_BAL,'Balance to date',hbDepBal())
    +'<p class="hbc-note full" style="margin:0">Use the figures your provider shows. The First Time Buyer ISA has not opened yet.</p>'
    +'<div class="full" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn-add-data" id="hbd-save" onclick="hbSaveDepAcct()">Save the account</button>'
    +(state.depAcct?'<button type="button" class="stk-btn" id="hbd-clear" onclick="hbClearDepAcct()">Remove</button>':'')+'<button type="button" class="stk-btn" onclick="hbCloseDepAcct()">Cancel</button></div>'
    +'<div class="hbc-note full">'+HB_FCA+'</div>'
    +'</div></div></div>';
  document.body.appendChild(o);
  var f=document.getElementById('hbd-type');if(f)f.focus();
}
// one question: asked when its figure is not known; when it is, the figure shows with Edit, which asks it again prefilled
function hbDepQ(id,q,lbl,v){var k=v!=null;
  return (k?'<div class="full hbd-known" id="hbd-'+id+'-known"><span>'+lbl+': <b>'+hbGbpAsTyped(v)+'</b></span><button type="button" class="stk-btn" onclick="hbDepAsk(\''+id+'\')" aria-label="Edit '+lbl.toLowerCase()+'">Edit</button></div>':'')
    +'<div class="full" id="hbd-'+id+'-q"'+(k?' hidden':'')+'><label for="hbd-'+id+'">'+q+'</label><input id="hbd-'+id+'" type="number" min="0" step="0.01" value="'+(k?v:'')+'" placeholder="in £"></div>';
}
function hbDepAsk(id){var k=document.getElementById('hbd-'+id+'-known'),q=document.getElementById('hbd-'+id+'-q'),i=document.getElementById('hbd-'+id);if(k)k.remove();if(q)q.hidden=false;if(i)try{i.focus();}catch(e){}}
function hbCloseDepAcct(){var o=document.getElementById('hbd-ov');if(o)o.remove();}
function hbSaveDepAcct(){if(viBlockEdit())return;
  var g=function(id){var e=document.getElementById('hbd-'+id);return e?String(e.value).trim():'';};
  var t=g('type'),ok=HB_DEP_TYPES.some(function(x){return x[0]===t&&t!=='ftb_isa';});
  if(!ok){toast('Choose an account type');return;}
  var a={type:t,name:g('name').slice(0,60)},rs=g('rate'),ps=g('paid'),bs=g('bal');
  if(rs!==''){var r=parseFloat(rs);if(!(isFinite(r)&&r>=0&&r<=100)){toast('Enter the rate as a percentage, for example 4.5');return;}a.rate=Math.round(r*100)/100;}
  if(ps!==''){var v=parseFloat(ps);if(!(isFinite(v)&&v>=0)){toast('Enter the amount you paid in');return;}a.paidIn=Math.round(v*100)/100;}
  // a known figure that was not edited sits prefilled in its hidden field, so it saves as it was (equal to the penny: no adjustment)
  var nb=null,s0=+state.saved;if(!isFinite(s0))s0=0;
  if(bs!==''){var bv=parseFloat(bs);if(!(isFinite(bv)&&bv>=0)){toast('Enter the balance to date in pounds, for example 8445');return;}
    if(Math.round(bv*100)!==Math.round(s0*100)&&state.houseMode!=='purchased')nb=Math.round(bv*100)/100;}   // after the purchase the deposit is spent: nothing to update
  state.depAcct=a;
  if(nb!==null)hbDepAdjust(nb,s0,a);
  save();hbCloseDepAcct();updateUI();
  toast(nb!==null?'Balance updated. Your saved total is now '+hbGbpAsTyped(nb):'Deposit account saved');
}
// the saved total becomes the balance to date (nb >= 0), with the difference logged as one dated adjustment; no XP, no habit credit
function hbDepAdjust(nb,s0,a){
  var p0=pct();try{hbMsXp(p0);}catch(e){}   // first settle the XP the saved total has already earned, so only what the adjustment passes is latched at 0
  var dep={amount:Math.round((nb-s0)*100)/100,date:new Date().toLocaleDateString('en-GB'),note:HB_ADJ_NOTE,adj:1};
  if(a&&a.type){dep.acct={t:a.type,n:a.name||''};if(a.rate!=null)dep.acct.r=a.rate;}
  state.saved=Math.max(0,nb);if(!Array.isArray(state.deposits))state.deposits=[];state.deposits.push(dep);
  try{hbMsNoXp(pct());}catch(e){}
  try{prevP=pct();}catch(e){}   // like the onboarding pot: the bricks move to the new total without the milestone celebration
}
function hbClearDepAcct(){if(viBlockEdit())return;delete state.depAcct;save();hbCloseDepAcct();updateUI();toast('Deposit account removed');}
// L2 / L3 panels
function hbSetOver(v){var cur=hbcRead().raw;cur.over=Math.max(0,Math.round(v));state.calc=cur;save();updateUI();toast('Plan: overpay '+hbMoney(cur.over)+' a month');}
var HB_TRADEOFF='<div class="hb-tradeoff" style="margin-top:8px;font-size:max(.5rem,var(--vi-fs-1));color:var(--t3);line-height:1.5">Money overpaid is not invested or saved. Check your lender\'s overpayment limit (often 10% a year) and any early repayment charges. Illustrative only. Not regulated by the FCA. Not financial advice.</div>';
// Level 2 onboarding (docs/HOUSE_BUILDER_LEVEL2_GAMIFICATION.md, phase 2): the mortgage as the lender states it, entered in about a minute on purchase day.
// Every figure is the person's own: the balance starts from their price minus their deposit; lender, rate, fix end and term stay blank until typed.
function hbMortgageLine(){
  var m=state.mortgage; if(!m) return '<div style="font-size:max(.52rem,var(--vi-fs-1));color:var(--t3);margin:4px 0 6px">Enter your mortgage (lender, rate, fix end, term) so the dates and interest below use your real figures.</div>';
  var bits=[]; if(m.lender) bits.push(hbEsc(m.lender)); if(m.rate!=null) bits.push(m.rate+'%'+(m.fixEnd?' fixed until '+hbFmtMonth(m.fixEnd):'')); else if(m.fixEnd) bits.push('fixed until '+hbFmtMonth(m.fixEnd)); if(m.termYears) bits.push(m.termYears+' years left');
  return '<div class="hb-mline" style="font-family:\'Share Tech Mono\',monospace;font-size:max(.56rem,var(--vi-fs-2));color:var(--teal);margin:4px 0 6px">'+(bits.join(' · ')||'Mortgage entered')+'</div>';
}
function hbEsc(v){return String(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hbFmtMonth(ym){try{return new Date(ym+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'short',year:'numeric'});}catch(e){return ym;}}
function hbOpenMortgageEntry(first){
  hbCloseCalc(); var o=document.getElementById('hbm-ov'); if(o) o.remove();
  var m=state.mortgage||{}, bal=state.mortgageBalance||0, pu=state.purchase||{}, adv=m.adv||{}, borrowed0=Math.round((+pu.price||0)-(+pu.deposit||0));
  o=document.createElement('div'); o.id='hbm-ov'; o.className='hbc-ov';
  o.innerHTML='<div class="hbc" style="width:min(560px,100%)" role="dialog" aria-label="Your mortgage"><div class="hbc-hd"><span>Your mortgage, in a minute <span style="font-weight:400;font-size:11px;color:var(--t3)">· your figures only · illustrative, not advice</span></span><span style="cursor:pointer;font-size:20px;padding:0 6px" onclick="hbCloseMortgageEntry()" role="button" aria-label="Close">×</span></div>'
    +'<div class="hbc-body" style="grid-template-columns:1fr"><div id="hbm-in">'
    +'<p class="hbc-note full" style="margin:0 0 4px">Level 1 built your deposit. Level 2 is what is left to pay: <b>'+hbMoney(hbL2Base())+'</b>. Copy the figures from your lender\'s offer; leave anything you do not have yet blank.</p>'
    +'<div><label for="hbm-lender">Lender</label><input id="hbm-lender" type="text" maxlength="60" value="'+hbEsc(m.lender||'')+'" placeholder="e.g. your bank"></div>'
    +'<div><label for="hbm-bal">Balance owed £</label><input id="hbm-bal" type="number" min="0" step="1" value="'+bal+'"></div>'
    +'<div><label for="hbm-rate">Interest rate %</label><input id="hbm-rate" type="number" min="0" step="0.01" value="'+(m.rate!=null?m.rate:'')+'" placeholder="on your offer"></div>'
    +'<div><label for="hbm-fix">Fixed rate ends</label><input id="hbm-fix" type="month" value="'+hbEsc(m.fixEnd||'')+'"></div>'
    +'<div><label for="hbm-term">Years left on the term</label><input id="hbm-term" type="number" min="1" max="40" step="1" value="'+(m.termYears||'')+'" placeholder="e.g. 25"></div>'
    // the real schedule (owner, 29 Nov 2026): when it started and how much was borrowed; the amount starts from their own price and deposit
    +'<div><label for="hbm-start">Mortgage started</label><input id="hbm-start" type="month" max="'+hbYmOf(new Date())+'" value="'+hbEsc(m.start||(first&&/^\d{4}-\d{2}/.test(pu.date||'')?pu.date.slice(0,7):''))+'"></div>'
    +'<div><label for="hbm-borrowed">Amount borrowed £</label><input id="hbm-borrowed" type="number" min="0" step="1" value="'+(m.borrowed>0?m.borrowed:(borrowed0>0?borrowed0:''))+'"></div>'
    +'<p class="hbc-note full" style="margin:0">With the start month, amount, rate and years left, your house follows your real repayments: early payments are mostly interest, so your share grows slowly at first.</p>'
    +'<details class="full hbm-adv"'+(adv.on?' open':'')+'><summary>Advanced: use my statement figures</summary><div class="hbm-adv-g">'
    +'<label class="hbm-adv-on"><input id="hbm-adv" type="checkbox"'+(adv.on?' checked':'')+'> Build my house from my latest statement</label>'
    +'<div><label for="hbm-sbal">Balance on your statement £</label><input id="hbm-sbal" type="number" min="0" step="1" value="'+(adv.bal!=null?adv.bal:'')+'"></div>'
    +'<div><label for="hbm-sat">Statement date</label><input id="hbm-sat" type="month" max="'+hbYmOf(new Date())+'" value="'+hbEsc(adv.at||'')+'"></div>'
    +'<div><label for="hbm-sover">Monthly overpayment £</label><input id="hbm-sover" type="number" min="0" step="1" value="'+(adv.over>0?adv.over:'')+'" placeholder="0"></div>'
    +'<p class="hbc-note" style="margin:0">From that balance and month, your rate and years left carry it forward month by month.</p></div></details>'
    +'<div class="full" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn-add-data" id="hbm-save" onclick="hbSaveMortgageEntry()">Save my mortgage</button><button type="button" class="stk-btn" id="hbm-later" onclick="hbCloseMortgageEntry()">'+(first?'Later':'Cancel')+'</button></div>'
    +'<div class="hbc-note full">Illustrative only. Not regulated by the FCA. Not financial advice.</div>'
    +'</div></div></div>';
  document.body.appendChild(o);
  var f=document.getElementById('hbm-lender'); if(f) f.focus();
}
function hbCloseMortgageEntry(){var o=document.getElementById('hbm-ov');if(o)o.remove();}
function hbSaveMortgageEntry(){if(viBlockEdit())return;
  var g=function(id){var e=document.getElementById('hbm-'+id);return e?String(e.value).trim():'';};
  var bal=parseFloat(g('bal')),rate=parseFloat(g('rate')),term=parseInt(g('term'),10),fix=g('fix'),lender=g('lender').slice(0,60);
  if(!(isFinite(bal)&&bal>=0)){toast('Enter the balance your lender shows');return;}
  var start=g('start'),borrowed=parseFloat(g('borrowed')),advOn=!!(document.getElementById('hbm-adv')||{}).checked,sbal=parseFloat(g('sbal')),sat=g('sat'),sover=parseFloat(g('sover')),nowYm=hbYmOf(new Date());
  if(start&&!(hbYmOk(start)&&start<=nowYm)){toast('Enter the month your mortgage started (not in the future)');return;}
  if(advOn&&!(isFinite(sbal)&&sbal>=0&&hbYmOk(sat)&&sat<=nowYm)){toast('Enter the balance and date from your statement');return;}
  var old=state.mortgage||{},termY=isFinite(term)&&term>0?term:null,N0=hbL2Now(),a0=N0.mode!=='typed'?N0.anchor:null;   // a0: where the schedule ran from before this save
  state.mortgage={lender:lender,rate:isFinite(rate)&&rate>=0?rate:null,fixEnd:/^\d{4}-\d{2}$/.test(fix)?fix:null,termYears:termY,entered:new Date().toISOString().slice(0,10)};
  // additive fields (29 Nov 2026): old saves have none of them and keep using the typed balance. The years left count from termFrom,
  // kept from the last save while the years are unchanged, so saving again does not push the end of the term back.
  if(termY)state.mortgage.termFrom=(old.termYears===termY&&hbYmOk(old.termFrom))?old.termFrom:(old.termYears===termY&&/^\d{4}-\d{2}/.test(old.entered||'')?String(old.entered).slice(0,7):nowYm);
  if(hbYmOk(start))state.mortgage.start=start;
  if(isFinite(borrowed)&&borrowed>0)state.mortgage.borrowed=Math.round(borrowed);
  if(advOn||isFinite(sbal)||hbYmOk(sat)||sover>0)state.mortgage.adv={on:advOn,bal:isFinite(sbal)&&sbal>=0?Math.round(sbal):null,at:hbYmOk(sat)?sat:null,over:isFinite(sover)&&sover>0?Math.round(sover):0};
  // overFrom (QC, 29 Nov 2026; see hbL2Inputs): when the schedule is first turned on or its start moves, only payments logged from now on
  // count as overpayments, so older logs (most likely regular payments) never overstate the equity. Kept while the schedule stays on.
  var N1=hbL2Now(),a1=N1.mode!=='typed'?N1.anchor:null,from0=hbOverFrom(old),moved=!!a1&&a1!==a0;
  if(a1&&(from0||moved))state.mortgage.overFrom=from0||new Date().toISOString();
  state.mortgageBalance=Math.round(bal);
  // the calculator and the Level 2 what-ifs run on the same figures
  var c=Object.assign({},state.calc||{});c.bal=Math.round(bal);c._set=true;
  if(state.mortgage.rate!=null){c.p1rate=state.mortgage.rate;if(!c.p1type||c.p1type==='tracker')c.p1type='fixed';}
  if(state.mortgage.termYears){c.termY=state.mortgage.termYears;c.termM=0;}
  if(state.mortgage.fixEnd){var now=new Date(),fe=new Date(state.mortgage.fixEnd+'-01T00:00:00Z');c.p1months=Math.max(1,(fe.getUTCFullYear()-now.getFullYear())*12+(fe.getUTCMonth()-now.getMonth()));}
  state.calc=c;save();hbCloseMortgageEntry();updateUI();
  var pr=hbL2Progress();toast('Level 2 is the '+hbMoney(hbL2Base())+' left to pay.'+(pr>0?' You have already built '+(Math.floor(pr*1000)/10).toFixed(1)+'% of it.':' Every payment builds it in full colour.'));
  if(moved){var e=hbL2Earlier(a1,hbOverFrom(state.mortgage));if(e.n>0)hbAskEarlierPayments(e,a1);}   // ask once, when the schedule starts or moves
}
// £ with pence only when there are pence (logged payments): £10,000 and £3,334.98
function hbMoneyP(n){n=Math.round((+n||0)*100)/100;return '£'+n.toLocaleString('en-GB',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});}
// Asked once when the schedule is turned on or its start moves, in the app's own modal. No (the default, also on close) leaves the earlier
// payments out, so the equity is never overstated; Yes moves overFrom back to the start month, so they count as overpayments.
function hbAskEarlierPayments(e,anchor){
  var o=document.getElementById('hbo-ov');if(o)o.remove();
  o=document.createElement('div');o.id='hbo-ov';o.className='hbc-ov';o.dataset.anchor=anchor;
  o.innerHTML='<div class="hbc" style="width:min(460px,100%)" role="dialog" aria-modal="true" aria-labelledby="hbo-q"><div class="hbc-hd"><span>Your logged payments</span><span style="cursor:pointer;font-size:20px;padding:0 6px" onclick="hbAnswerEarlier(false)" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();hbAnswerEarlier(false);}" role="button" tabindex="0" aria-label="Close">×</span></div>'
    +'<div class="hbc-body" style="grid-template-columns:1fr"><div>'
    +'<p id="hbo-q" style="margin:0 0 8px;color:var(--text);line-height:1.5">You have '+e.n+' logged payment'+(e.n===1?'':'s')+' ('+hbMoneyP(e.sum)+'). Count '+(e.n===1?'it as an overpayment':'them as overpayments')+' on top of your repayments?</p>'
    +'<p class="hbc-note" style="margin:0">Your schedule already includes your regular monthly payments. Choose yes only if '+(e.n===1?'this was an extra payment':'these were extra payments')+', or they would be counted twice.</p>'
    +'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn-add-data" id="hbo-no" onclick="hbAnswerEarlier(false)">No, leave '+(e.n===1?'it':'them')+' out</button><button type="button" class="stk-btn" id="hbo-yes" onclick="hbAnswerEarlier(true)">Yes, count '+(e.n===1?'it':'them')+'</button></div>'
    +'<div class="hbc-note">Illustrative only. Not regulated by the FCA. Not financial advice.</div>'
    +'</div></div></div>';
  o.addEventListener('keydown',function(ev){if(ev.key==='Escape')hbAnswerEarlier(false);});
  document.body.appendChild(o);var f=document.getElementById('hbo-no');if(f)f.focus();
}
function hbAnswerEarlier(yes){var o=document.getElementById('hbo-ov'),anchor=o&&o.dataset.anchor;if(o)o.remove();
  if(!yes||!hbYmOk(anchor)||!state.mortgage||viBlockEdit())return;
  state.mortgage.overFrom=anchor+'-01';save();updateUI();
  var N=hbL2Now();toast(N.lumpN+' logged overpayment'+(N.lumpN===1?'':'s')+' ('+hbMoneyP(N.lumpSum)+') now counted');
}
function hbL2Sims(){var c=hbcRead();return{c:c,base:hbSimulate(c.base),scn:hbSimulate(c.scn)};}
// which basis the Level 2 house uses, in one plain line, then the working (owner, 29 Nov 2026)
function hbL2BasisHtml(N){
  var fm=function(ym){return ym?hbFmtDate(ym+'-01'):'';},io=N.repayment==='interest-only',t,w='',bp=N.budPay>0?N.budPay:0;
  var nextW=function(){return bp?(N.capital<0?'Next payment '+hbMoneyP(bp)+': '+hbMoney(N.interest)+' interest, so '+hbMoney(-N.capital)+' is added to what you owe.':'Next payment '+hbMoneyP(N.pay)+': '+hbMoney(N.interest)+' interest, '+hbMoney(N.capital)+' off the loan.')
    :'Next payment about '+hbMoney(N.pay)+': '+hbMoney(N.interest)+' interest, '+hbMoney(N.capital)+' off the loan.';};
  if(N.mode==='real'){t='<b>Real schedule</b> · '+N.rate+'% '+(io?'interest only':N.repayment==='part'?'part and part':'repayment')+', '+fm(N.anchor)+' to '+fm(N.end)+'. ';
    t+=bp?'':io?'Interest-only payments do not pay off the loan, so your share stays at your deposit plus any capital you pay.':'Early payments are mostly interest, so your share of the house grows slowly at first.';
    if(N.interest!=null)w=nextW()+' '+N.k+' of '+N.n+' payments made.';}
  else if(N.mode==='estimate'){t='<b>Estimate</b> · equal steps from '+fm(N.anchor)+' to '+fm(N.end)+(io?', interest only, so your share stays at your deposit plus any capital you pay':'')+'. Add your interest rate to follow your real schedule: early payments are mostly interest, so your share grows slowly at first.';}
  else if(N.mode==='manual'){t='<b>Your statement figures</b> · '+hbMoney((state.mortgage&&state.mortgage.adv&&state.mortgage.adv.bal)||0)+' owed in '+fm(N.anchor)+(N.how==='schedule'?', then '+N.rate+'% to '+fm(N.end):N.how==='equal'?', then equal steps to '+fm(N.end)+' (an estimate: add your rate)':' (add your rate and years left to carry it forward)')+(N.over>0?', overpaying '+hbMoney(N.over)+' a month':'')+'.';
    if(N.interest!=null)w=nextW();}
  else t='<b>Your typed balance</b> · the house uses the balance you typed. Add when your mortgage started and the amount borrowed to follow your real schedule.';
  // the Budget mortgage (owner, 29 Nov 2026): which payment the schedule uses, said plainly, and what it does to the balance
  if(bp&&N.how==='schedule'){t=t.replace(/\s+$/,'')+' From your Budget: '+hbMoneyP(bp)+' a month.';
    if(N.short)t+=' <span class="hb-basis-warn">Your payment does not cover the interest.</span> At '+hbMoneyP(bp)+' a month the interest is about '+hbMoney(N.bal*N.rate/1200)+', so what you owe grows each month and the mortgage is never paid off at this payment.';
    else if(N.flat)t+=' <span class="hb-basis-warn">Your payment only covers the interest</span>, so what you owe stays the same and the mortgage is never paid off at this payment.';
    else if(N.notCleared)t+=' <span class="hb-basis-warn">At this payment the mortgage is not paid off by '+fm(N.end)+'.</span>';
    else t+=' Early payments are mostly interest, so your share of the house grows slowly at first.';}
  else if(bp)t=t.replace(/\s+$/,'')+' Your Budget has '+hbMoneyP(bp)+' a month for your mortgage: '+(N.mode==='typed'?'add when your mortgage started and the amount borrowed':'add your interest rate')+' so your house follows it.';
  // the logged overpayments the schedule counts, and any earlier ones left out (QC, 29 Nov 2026)
  if(N.mode!=='typed'){var lo=N.lumpN>0?N.lumpN+' logged overpayment'+(N.lumpN===1?'':'s')+' ('+hbMoneyP(N.lumpSum)+') counted':'No overpayments logged',sk=N.skip||{};
    if(sk.n>0)lo+='. '+sk.n+' earlier logged payment'+(sk.n===1?'':'s')+' ('+hbMoneyP(sk.sum)+') left out: your repayments already count '+(sk.n===1?'it':'them');
    w+=(w?' ':'')+lo+'.';}
  // overpayments stay manual (owner, 29 Nov 2026): what the Budget sets aside is never added for them; a prompt when money is unassigned
  var op=0,u=0;try{op=typeof bdMortgageOverPay==='function'?bdMortgageOverPay():0;u=Math.round(hbBudget().unassigned);}catch(e){}
  var od='';
  if(op>0&&N.bal>0)od+='You set aside '+hbMoneyP(op)+' a month for overpayments in your Budget. Log each one here when you pay. ';
  if(u>0&&N.bal>0)od+='Want to pay it off sooner? Set money aside for overpayments in your Budget and log them here when you pay. <a href="#" class="hb-mtg-link" onclick="bdOpenMortgage();return false">Open your Budget</a>';
  return '<div class="hb-basis">'+t+(w?'<span class="hb-basis-w">'+w+'</span>':'')+(od?'<span class="hb-basis-o">'+od+'</span>':'')+'<span class="hb-basis-w">Interest worked monthly. Illustrative only. Not regulated by the FCA. Not financial advice.</span></div>';
}
function hbRenderL2(el){
  var N=hbL2Now(),bal=N.bal,eq=N.equity,eqp=N.own*100;   // one balance for the house, the bar, the tiles and the sentence below (hbL2Schedule)
  var S2=hbL2Sims(),base=S2.base,scn=S2.scn,bud=hbBudget(),u=Math.round(bud.unassigned),sv=Math.round(bud.saving);
  var sched=N.how==='schedule',noRate=N.mode!=='typed'&&!sched,dl=[],cmp;
  if(sched){   // the tiles run on from today to the same end month, at their rate, worked monthly as above
    // Logged overpayments (owner, 29 Nov 2026: "1") stay overpayments: the run starts from what the contract alone leaves today (cBal) with
    // the capital overpaid so far (cBal - bal) paid at once, so the regular payment is unchanged and the term shortens (keep the payment).
    var D=Math.max(0,N.cBal-bal);if(D>0.005)dl=[{month:1,amount:D}];
    var ov={loan:N.cBal,termMonths:Math.max(1,N.n-N.k),start:hbAddMonths(new Date(N.anchor+'-01T00:00:00Z'),N.k).toISOString().slice(0,10),repayment:N.repayment,ioAmount:Math.min(N.io,N.cBal),
      products:[{months:null,type:'fixed',rate:N.rate}],interestMode:'monthly',outcome:'term',fees:{arrangement:0,addToLoan:false,other:0},fixedPay:N.budPay||0};   // the Budget payment, when set, runs on from today too
    var so=S2.c.scn.over||{};
    S2.c.base=Object.assign({},S2.c.base,ov,{over:{monthly:N.over,stepUpPct:0,lumps:dl,roundUp:false}});   // the path they are on: the what-ifs below compare with it
    S2.c.scn=Object.assign({},S2.c.scn,ov,{over:Object.assign({},so,{monthly:(+so.monthly||0)+N.over,lumps:dl.concat(so.lumps||[])})});
    var con=hbSimulate(Object.assign({},S2.c.base,{over:{monthly:0,stepUpPct:0,lumps:[],roundUp:false}}));   // the contract alone, from today
    base=hbSimulate(S2.c.base);scn=hbSimulate(S2.c.scn);
    cmp=bal<=0?{interestSaved:N.intSavedAll,monthsSaved:N.shaved}:hbCompare(con,scn);
    if(bal>0)cmp.interestSaved+=N.intSaved;   // interest slain = the contract's interest less the path's, to date and from today
  }else cmp=hbCompare(base,scn);
  var rows='';
  var hu=Math.round(u/2);
  [[hu,'half your unassigned '+hbMoney(hu)],[u,'your unassigned '+hbMoney(u)],[u+sv,'unassigned + savings '+hbMoney(u+sv)]].forEach(function(x,i){   // three what-ifs from their own Budget (Octalysis doc: spare money nudge)
    if(noRate||bal<=0)return;   // no rate entered: no interest figure is worked (never a guessed rate)
    if(!(x[0]>0)||(i===0&&hu===u)||(i===2&&!(sv>0)))return;
    var sc=hbSimulate(Object.assign({},S2.c.base,{over:{monthly:x[0]+(sched?N.over:0),stepUpPct:0,lumps:dl,roundUp:false}})),cm=hbCompare(base,sc);
    rows+='<tr><td>+'+hbMoney(x[0])+'/mo ('+x[1].split(' ').slice(0,-1).join(' ')+')</td><td>'+hbYM(cm.monthsSaved)+' sooner</td><td>'+hbMoney(cm.interestSaved)+' less interest</td></tr>';
  });
  var tip=rows?'<div class="hb-tip"><svg class="vi-ic hb-tip-ic" aria-hidden="true"><use href="#vi-info"/></svg> <b class="hb-tip-ttl">What your Budget could do for this mortgage</b><br>Unassigned <b>'+hbMoney(u)+'</b>/mo · already saving <b>'+hbMoney(sv)+'</b>/mo.<table>'+rows+'</table><div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">'+(u>0?'<button class="stk-btn" onclick="hbSetOver('+u+')">Plan: overpay '+hbMoney(u)+'</button>':'')+(u+sv>0&&sv>0?'<button class="stk-btn" onclick="hbSetOver('+(u+sv)+')">Plan: overpay '+hbMoney(u+sv)+'</button>':'')+'</div>'+HB_TRADEOFF+'</div>':'';
  el.innerHTML='<div class="card-lbl">LEVEL 2 · DELETE THE MORTGAGE</div>'
    +hbMortgageLine()
    +'<div style="display:flex;justify-content:space-between;font-family:\'Share Tech Mono\',monospace;font-size:max(.62rem,var(--vi-fs-2));color:var(--text)"><span>Paid off '+hbMoney(Math.max(0,hbL2Base()-bal))+' of '+hbMoney(hbL2Base())+'</span><span>'+(Math.floor(hbL2Progress()*1000)/10).toFixed(1)+'%</span></div>'
    +'<div class="hb-xp"><div style="width:'+(hbL2Progress()*100).toFixed(1)+'%"></div></div>'
    +'<div class="hb-stx hb-stx4"><div><svg class="vi-ic" aria-hidden="true"><use href="#vi-mortgage"/></svg><b>'+hbMoney(bal)+'</b><span>still owed</span></div><div><svg class="vi-ic" aria-hidden="true"><use href="#vi-keys"/></svg><b>'+(bal<=0?'Now':noRate?(N.free||N.end?hbFmtDate((N.free||N.end)+'-01'):'–'):(scn.balloon>0?'–':hbFmtDate(scn.payoffDate)))+'</b><span>mortgage-free</span></div>'
      +(noRate?'<div><svg class="vi-ic" aria-hidden="true"><use href="#vi-coins"/></svg><b>–</b><span>interest slain · add your rate</span></div><div><svg class="vi-ic" aria-hidden="true"><use href="#vi-calendar"/></svg><b>–</b><span>months shaved · add your rate</span></div></div>'
      :'<div><svg class="vi-ic" aria-hidden="true"><use href="#vi-coins"/></svg><b class="'+(cmp.interestSaved>0?'hbc-good':'')+'">'+hbMoney(cmp.interestSaved)+'</b><span>interest slain'+(scn.totalInterest>=0.5?' · '+hbMoney(scn.totalInterest)+' left':'')+'</span></div><div><svg class="vi-ic" aria-hidden="true"><use href="#vi-calendar"/></svg><b>'+hbYM(Math.max(0,cmp.monthsSaved))+'</b><span>months shaved</span></div></div>')
    +'<div style="font-size:max(.5rem,var(--vi-fs-1));color:var(--t3)">Your Level 2 house is what was left to pay after your deposit goal. Full-colour bricks are what you have paid off; the hologram is what is left. '+(eq<0?'<span style="color:var(--re)">Negative equity: £'+(-eq).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})+'</span>: your home is valued at less than the mortgage left.':'You own '+hbMoney(eq)+' of your home ('+eqp.toFixed(1)+'%).')+'</div>'
    +hbL2BasisHtml(N)
    +'<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn-add-data" onclick="hbOpenMortgageEntry(false)">'+(state.mortgage?'Your mortgage':'Enter your mortgage')+'</button><button class="btn-add-data" onclick="hbOpenCalc()">Open mortgage calculator</button></div>'
    +tip+hbL3Card();
}

// <<HB_MORTGAGE_ENGINE
