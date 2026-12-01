// ═══════════════════════════════════════════════════════════════
// DEBT TRACKER JS
// ═══════════════════════════════════════════════════════════════
// debtState declared above init block
function saveDebtState(){try{localStorage.setItem(DEBT_KEY,JSON.stringify(debtState));}catch(e){}}
function debtTotal(){return debtState.debts.reduce(function(s,d){return s+d.balance;},0);}
// Add a debt: a pop-up over the page (it used to open at the foot of the Debt tab, out of sight)
var _debtFormReturn=null;
function showDebtForm(){
  var m=document.getElementById('debt-form-modal'),c=document.getElementById('debt-form-card');if(!m||!c)return;
  if(m.parentNode!==document.body)document.body.appendChild(m);   // out of the tab, so it always sits on top
  _debtFormReturn=document.activeElement;
  m.hidden=false;c.style.display='block';document.body.classList.add('vi-pop-open');
  var msg=document.getElementById('debt-form-msg');if(msg)msg.textContent='';
  setTimeout(function(){var f=document.getElementById('df-name');if(f)f.focus();},30);
}
function hideDebtForm(){
  var m=document.getElementById('debt-form-modal'),c=document.getElementById('debt-form-card');
  if(c)c.style.display='none';if(m)m.hidden=true;document.body.classList.remove('vi-pop-open');
  var back=_debtFormReturn;_debtFormReturn=null;if(back&&back.focus)setTimeout(function(){try{back.focus();}catch(e){}},0);
}
function saveDebt(){if(viBlockEdit())return;
  var n=document.getElementById('df-name').value.trim();
  var b=(parseFloat(document.getElementById('df-balance').value)||0)/(window.VI_CURRENCY_RATE||1);
  var r=parseFloat(document.getElementById('df-rate').value)||0;
  var m=(parseFloat(document.getElementById('df-min').value)||0)/(window.VI_CURRENCY_RATE||1);
  if(!n){var mm=document.getElementById('debt-form-msg');if(mm)mm.textContent='Give the debt a name, for example "Barclaycard".';var fn=document.getElementById('df-name');if(fn)fn.focus();return;}
  var dtype=(document.getElementById('di-type')||{}).value||'other';
  var prov=viClean((document.getElementById('df-provider')||{}).value||'').trim().slice(0,40);
  var nd={id:Date.now(),name:n,original:b,balance:b,rate:r,min:m,type:dtype};if(prov)nd.card={issuer:prov,network:'auto',last4:'',art:'',logo:''};   // provider only when typed: older saves keep their shape
  debtState.debts.push(nd);
  var dpv=document.getElementById('df-provider');if(dpv)dpv.value='';
  document.getElementById('df-name').value='';document.getElementById('df-balance').value='';document.getElementById('df-rate').value='';document.getElementById('df-min').value='';
  var dit=document.getElementById('di-type');if(dit)dit.value='credit';
  hideDebtForm();
  saveDebtState();renderDebtTab();updateKPIs();checkAchievements();
}
// Placeholder total created by the old onboarding questionnaire — let users replace it with real, separate debts.
function removeOnboardingDebt(){if(viBlockEdit())return;
  debtState.debts=debtState.debts.filter(function(d){return !d._onboarding;});
  saveDebtState();renderDebtTab();updateKPIs();
  showToast('Placeholder removed. Add each debt below');
  showDebtForm();
}
function deleteDebt(id){if(viBlockEdit())return;debtState.debts=debtState.debts.filter(function(d){return d.id!==id;});saveDebtState();renderDebtTab();updateKPIs();}
// (29 Nov 2026) The unused Clearbit card-logo table is gone: it would have told Clearbit which banks and lenders a person uses.

/* The floating Add debt pill steps aside while the in-page Add debt button is on screen (coordinator, 1 Dec 2026, batch E follow-up).
   Like the Feedback button it floats over the page while you scroll, as the owner asked; it is re-wired whenever the tab is drawn again. */
var _dfabIO=null,_dfabNode=null;
function debtFabWire(){
  var b=document.getElementById('debt-add-bottom'),f=document.getElementById('debt-fab');
  if(!b||!f||!('IntersectionObserver' in window)||b===_dfabNode)return;
  if(_dfabIO)_dfabIO.disconnect();
  _dfabNode=b;_dfabIO=new IntersectionObserver(function(es){es.forEach(function(e){f.classList.toggle('debt-fab-off',e.isIntersecting);});});_dfabIO.observe(b);
}
if(document.readyState==='complete')debtFabWire();else window.addEventListener('load',debtFabWire);
if(typeof renderDebtTab==='function'&&!renderDebtTab._fabWired){var _rdt=renderDebtTab;renderDebtTab=function(){var r=_rdt.apply(this,arguments);try{debtFabWire();}catch(e){}return r;};renderDebtTab._fabWired=true;}
