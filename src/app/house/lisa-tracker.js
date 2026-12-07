// ═══════════════════════════════════════════════════════════════
// LIFETIME ISA TRACKER: v0.98 Pro (owner, 30 Nov 2026, pick 2). The user's own figures, information not advice.
// Queue: "Lifetime ISA tracker next to the deposit goal (owner, 30 Nov 2026, pick 2)." Intent card: shots/qc/lisa-tracker.intent.md.
// Owner, 29 Nov 2026: "you don't need to calculate anything. Just ask ..." -> the bonus is asked, never worked out here.
// Owner, 6 Dec 2026: rules as general information with the GOV.UK source and the date actually read; never guess a figure.
// Every rule figure comes from HB_LISA (src/app/house/levels.js: the one sourced constants block, read at GOV.UK 6 Dec 2026).
// Saved shape (additive, every field optional; old saves without it load as "nothing entered"):
//   state.lisa = {paidTY:number, ty:'2026-27', bonus:number, first:'YYYY-MM'}
//   paidTY: paid in during the tax year ty; bonus: government bonus received to date, as the provider shows; first: month of the
//   first payment. No figure is derived from these except "left this tax year" (limit minus paid) and the 12-month month.
// The helpers above the END line are pure (no DOM, no state writes); tests/test_v098_lisa_tracker.js loads only that part.

// The UK tax year containing a local date: 6 April to 5 April (gov.uk/individual-savings-accounts). 6 April starts the new year,
// 5 April (all day) ends the old one. No argument: today. Returns null for a date that is not a valid Date.
//   lisaTaxYear(new Date(2027,3,5)) -> {start: 6 Apr 2026, end: 5 Apr 2027, label:'2026 to 2027', key:'2026-27'}
function lisaIsDate(d){return Object.prototype.toString.call(d)==='[object Date]'&&isFinite(d.getTime());}   // works across frames too
function lisaTaxYear(date){
  var d=arguments.length?date:new Date();
  if(!lisaIsDate(d))return null;
  var y=d.getFullYear(),m=d.getMonth(),sy=(m>3||(m===3&&d.getDate()>=6))?y:y-1;
  return {start:new Date(sy,3,6),end:new Date(sy+1,3,5),label:sy+' to '+(sy+1),key:sy+'-'+String((sy+1)%100).padStart(2,'0')};
}
function lisaNum(v){   // the user's own entry: a finite number >= 0 (numbers or numeric strings), else null; '' and null are missing
  if(v==null||v===''||typeof v==='boolean'||typeof v==='object')return null;
  var n=+v;return isFinite(n)&&n>=0?n:null;
}
// Paid in this tax year against the yearly limit. Worked in pence so floats never leak (4000 - 3999.7 is £0.30, not 0.3000000000002).
// paid: the entry parsed (junk, NaN, negative or empty -> 0); left = max(0, limit - paid); over = paid > limit by more than half a penny.
// limit: defaults to HB_LISA.limit when missing or junk.
function lisaYearLeft(paidTY,limit){
  var paid=lisaNum(paidTY)||0,lim=lisaNum(limit);
  if(lim==null)lim=HB_LISA.limit;
  var pp=Math.round(paid*100),lp=Math.round(lim*100);
  return {paid:paid,left:Math.max(0,lp-pp)/100,over:paid>lim+0.005};
}
function lisaParseMonth(s){   // 'YYYY-MM' (as <input type="month"> gives) -> {y, m} with m 1 to 12, else null
  if(typeof s!=='string')return null;
  var x=/^(\d{4})-(\d{2})$/.exec(s.trim());if(!x)return null;
  var y=+x[1],m=+x[2];return m>=1&&m<=12?{y:y,m:m}:null;
}
// The 12-month rule: a first home bought "at least 12 months after you make your first payment" (gov.uk/lifetime-isa, HB_LISA.firstMonths).
// Only the month M of the first payment is known, not the day. A payment on day d of M is 12 months old on day d of M+12 (or the
// day after, on the strict reading of "at least 12 months"). The latest d can be is the last day of M, so the one date that is
// never earlier than the real one, for any day of M and either reading, is the 1st of month M+13. We return that month: it can be
// up to a month later than the real date (a payment on 1 January really qualifies from 1 January a year on), never earlier.
//   lisaFirstHomeFrom('2026-01') -> {y:2027, m:2, met}: from 1 February 2027.
// met: today (local, default the device date) is on or after that 1st. null for junk or a month after today's month.
function lisaFirstHomeFrom(firstYYYYMM,today){
  var p=lisaParseMonth(firstYYYYMM);if(!p)return null;
  var t=lisaIsDate(today)?today:new Date();
  if(p.y*12+p.m>t.getFullYear()*12+t.getMonth()+1)return null;   // a first payment in the future is not a real entry
  var k=p.y*12+(p.m-1)+(HB_LISA.firstMonths+1),y=Math.floor(k/12),m=k%12+1;
  return {y:y,m:m,met:t.getTime()>=new Date(y,m-1,1).getTime()};
}
function lisaTyLabel(key){   // '2025-26' -> '2025 to 2026', or null when the key is not a tax year
  var x=/^(\d{4})-(\d{2})$/.exec(typeof key==='string'?key:'');
  return x&&+x[2]===(+x[1]+1)%100?x[1]+' to '+(+x[1]+1):null;
}
// The saved state.lisa, normalised for display. st: state.lisa, or the whole state (then st.lisa is read). today: default the device date.
// Junk is dropped field by field (null). paidTY counts only when it was saved for the current tax year; a figure saved for any
// other tax year (or with no tax year) is returned as stalePaid with stale:true and its label, never as paidTY.
// Returns {paidTY, tyKey, tyLabel, bonus, first, stale, stalePaid, current}.
function lisaFigures(st,today){
  var s=st&&typeof st==='object'?(st.lisa&&typeof st.lisa==='object'?st.lisa:st):{};
  var t=lisaIsDate(today)?today:new Date(),cur=lisaTaxYear(t).key;
  var paid=lisaNum(s.paidTY),lbl=lisaTyLabel(s.ty),key=lbl?s.ty:null,bonus=lisaNum(s.bonus);
  var first=lisaFirstHomeFrom(s.first,t)?String(s.first).trim():null,counted=paid!=null&&key===cur;
  return {paidTY:counted?paid:null,tyKey:key,tyLabel:lbl,bonus:bonus,first:first,stale:paid!=null&&!counted,stalePaid:paid!=null&&!counted?paid:null,current:cur};
}
// Target price over the Lifetime ISA property cap (HB_LISA.cap, £450,000): a 20% withdrawal charge applies (HB_LISA.capCharge).
// Compared in pence: £450,000 exactly is not over; junk, empty or negative is not over.
function lisaOverCap(price){
  var p=lisaNum(price);
  return p!=null&&isFinite(p)&&Math.round(p*100)>Math.round(HB_LISA.cap*100);
}
// LISA TRACKER: END OF PURE HELPERS (the UI goes below this line)
// ── The card (House tab, Level 1, under the deposit progress tile; shown when the deposit account is a Lifetime ISA). Pro. ──
// Saved shape (additive, v0.98): state.lisa = {paidTY, ty, bonus, first}: paid in this tax year and the tax year it is for, the
// government bonus received to date as the provider shows it, and the month of the first payment. All typed by the user.
function lisaMonthName(y, m) { return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
function lisaGbp(v) { return typeof hbGbpAsTyped === 'function' ? hbGbpAsTyped(v) : '£' + (+v || 0).toLocaleString('en-GB'); }
function hbRenderLisa() {
  var el = document.getElementById('hb-lisa'); if (!el) return;
  var a = state.depAcct, isL = !!(a && typeof hbDepIsLisa === 'function' && hbDepIsLisa(a.type));
  if (!isL || (typeof hbLevel === 'function' && hbLevel() !== 1)) { el.style.display = 'none'; return; }   // Level 2 has bought: the deposit is spent
  el.style.display = '';
  var gate = document.getElementById('hb-lisa-gate'), body = document.getElementById('hb-lisa-body'); if (!gate || !body) return;
  var locked = false; try { locked = typeof viPro === 'function' && !viPro() && typeof viPaid === 'function' && viPaid(); } catch (e) {}   // the same Pro check as the Mortgage ready check
  gate.style.display = locked ? '' : 'none'; body.style.display = locked ? 'none' : '';
  if (locked) { body.innerHTML = ''; return; }
  var f = lisaFigures(state.lisa || {}), ty = lisaTaxYear(new Date()), L = HB_LISA, h = '';
  var yl = lisaYearLeft(f.paidTY == null ? 0 : f.paidTY, L.limit), pctUsed = Math.min(100, yl.paid * 100 / L.limit);
  var fh = f.first ? lisaFirstHomeFrom(f.first) : null, bal = typeof hbDepBal === 'function' ? hbDepBal() : null;
  h += '<div class="hb-ready-grid">'
    + '<div class="hb-ready-row" data-lisa="ty"><span class="hb-ready-k">Paid in, ' + ty.label + '</span>'
    + '<span class="hb-ready-v">' + (f.paidTY == null ? 'Not added' : lisaGbp(f.paidTY)) + '</span>'
    + (f.paidTY == null ? '<span class="hb-ready-n">' + (f.stale ? '<span class="hb-lisa-stale">Your figure of ' + lisaGbp(f.stalePaid) + ' is for ' + (f.tyLabel || 'an earlier tax year') + '. It is not counted.</span>' : 'Add what you have paid in since 6 April.') + '</span>'
      : '<div class="hb-lisa-bar" aria-hidden="true"><i style="width:' + pctUsed.toFixed(1) + '%"></i></div><span class="hb-ready-n">' + (yl.over ? 'More than the ' + hbGbp0(L.limit) + ' yearly limit. Check the figure with your provider.' : lisaGbp(yl.left) + ' of the ' + hbGbp0(L.limit) + ' yearly limit left') + '</span>')
    + '</div>'
    + '<div class="hb-ready-row" data-lisa="bonus"><span class="hb-ready-k">Government bonus received</span>'
    + '<span class="hb-ready-v">' + (f.bonus == null ? 'Not added' : lisaGbp(f.bonus)) + '</span>'
    + '<span class="hb-ready-n">' + (f.bonus == null ? 'As your provider shows it, to date.' : 'To date, as your provider shows it') + '</span></div>'
    + '<div class="hb-ready-row" data-lisa="first"><span class="hb-ready-k">12 months after your first payment</span>'
    + '<span class="hb-ready-v">' + (fh ? (fh.met ? 'Met' : lisaMonthName(fh.y, fh.m)) : 'Not added') + '</span>'
    + '<span class="hb-ready-n">' + (fh ? 'First payment ' + lisaMonthName(+f.first.slice(0, 4), +f.first.slice(5, 7)) + (fh.met ? '' : '. Met from 1 ' + lisaMonthName(fh.y, fh.m)) : 'Add the month of your first payment.') + '</span></div>'
    + '</div>';
  var figs = [];
  if (a && typeof hbDepNum === 'function' && hbDepNum(a.paidIn)) figs.push('Paid in since opening: <b>' + lisaGbp(a.paidIn) + '</b>');
  if (bal != null) figs.push('Balance to date: <b>' + lisaGbp(bal) + '</b>');
  if (figs.length) h += '<p class="hb-ready-p">' + figs.join(' · ') + '</p>';
  if (lisaOverCap(state.target)) h += '<p class="hb-ready-p hb-lisa-stale">Your target price of ' + hbGbp0(+state.target) + ' is over ' + hbGbp0(L.cap) + '. For a first home over ' + hbGbp0(L.cap) + ', a ' + Math.round(L.capCharge * 100) + '% withdrawal charge applies.</p>';
  h += '<button type="button" class="stk-btn hb-lisa-btn" onclick="hbOpenLisa()">Update my figures</button>';
  h += '<div class="hb-ready-ex"><div class="hb-ready-exh">Lifetime ISA rules</div><ul class="hb-lisa-rules">'
    + '<li>You can pay in up to ' + hbGbp0(L.limit) + ' each tax year (6 April to 5 April), until you are 50.</li>'
    + '<li>The government adds a ' + Math.round(L.bonus * 100) + '% bonus, up to ' + hbGbp0(L.bonusMax) + ' a year.</li>'
    + '<li>For a first home: buy at least ' + L.firstMonths + ' months after your first payment, with a mortgage, through a conveyancer or solicitor. Over ' + hbGbp0(L.cap) + ', a ' + Math.round(L.capCharge * 100) + '% withdrawal charge applies.</li>'
    + '<li>Taking money out for anything else before 60 costs a ' + Math.round(L.charge * 100) + '% withdrawal charge, unless you are terminally ill.</li>'
    + '</ul><p class="hb-ready-p hb-ready-n" style="margin-top:6px">Source: GOV.UK, Lifetime ISA and Individual Savings Accounts, read 6 December 2026. Rules can change.</p></div>'
    + '<p class="hb-ready-p">You enter the figures. We do not connect to your ISA provider.</p>'
    + '<p class="hb-ready-fca">General information. Not regulated by the FCA. Not financial advice.</p>';
  body.innerHTML = h;
}
function hbOpenLisa() {
  var o = document.getElementById('hbl-ov'); if (o) o.remove();
  var f = lisaFigures(state.lisa || {}), ty = lisaTaxYear(new Date()), v = function (n) { return n == null ? '' : n; };
  o = document.createElement('div'); o.id = 'hbl-ov'; o.className = 'hbc-ov';
  o.innerHTML = '<div class="hbc" style="width:min(520px,100%)" role="dialog" aria-label="Lifetime ISA figures"><div class="hbc-hd"><span>Your Lifetime ISA figures</span><span class="hbd-x" onclick="hbCloseLisa()" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();hbCloseLisa();}" role="button" tabindex="0" aria-label="Close">×</span></div>'
    + '<div class="hbc-body" style="grid-template-columns:1fr">'
    + '<p class="hbc-note full" style="margin:0 0 4px">Use the figures your provider shows. Leave a field empty if you do not know it.</p>'
    + '<div class="full"><label for="hbl-ty">How much have you paid in this tax year (' + ty.label + ')?</label><input id="hbl-ty" type="number" min="0" step="0.01" placeholder="in £" value="' + v(f.paidTY) + '"></div>'
    + '<div class="full"><label for="hbl-bonus">How much government bonus have you received to date?</label><input id="hbl-bonus" type="number" min="0" step="0.01" placeholder="in £" value="' + v(f.bonus) + '"></div>'
    + '<div class="full"><label for="hbl-first">When did you make your first payment?</label><input id="hbl-first" type="month" value="' + v(f.first) + '"></div>'
    + '<div class="full" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn-add-data" id="hbl-save" onclick="hbSaveLisa()">Save</button><button type="button" class="stk-btn" onclick="hbCloseLisa()">Cancel</button></div>'
    + '<div class="hbc-note full">General information. Not regulated by the FCA. Not financial advice.</div>'
    + '</div></div>';
  document.body.appendChild(o);
  var i = document.getElementById('hbl-ty'); if (i) try { i.focus(); } catch (e) {}
}
function hbCloseLisa() { var o = document.getElementById('hbl-ov'); if (o) o.remove(); }
function hbSaveLisa() {
  if (typeof viBlockEdit === 'function' && viBlockEdit()) return;
  var g = function (id) { var e = document.getElementById('hbl-' + id); return e ? String(e.value).trim() : ''; };
  var prev = state.lisa && typeof state.lisa === 'object' ? state.lisa : {}, n = Object.assign({}, prev), ty = lisaTaxYear(new Date());
  var tyS = g('ty'), bS = g('bonus'), fS = g('first');
  if (tyS !== '') { var p = lisaNum(tyS); if (p == null) { toast('Enter what you have paid in this tax year, in pounds'); return; } n.paidTY = Math.round(p * 100) / 100; n.ty = ty.key; }
  else { delete n.paidTY; delete n.ty; }
  if (bS !== '') { var b = lisaNum(bS); if (b == null) { toast('Enter the bonus received, in pounds'); return; } n.bonus = Math.round(b * 100) / 100; } else delete n.bonus;
  if (fS !== '') { if (!lisaFirstHomeFrom(fS)) { toast('Choose the month of your first payment (not in the future)'); return; } n.first = fS; } else delete n.first;
  state.lisa = n; save(); hbCloseLisa(); updateUI(); toast('Lifetime ISA figures saved');
}
if (typeof updateUI === 'function') (function () { var _u = updateUI; updateUI = function () { _u.apply(this, arguments); try { hbRenderLisa(); } catch (e) { console.error('[Vault-It] hbRenderLisa', e); } }; })();
