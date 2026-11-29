// ══════════════════════════════════════════════════════════════
// DATA EXPORT / IMPORT
// ══════════════════════════════════════════════════════════════

function exportData() {
  try {
    var keys = ['pos_ov1', 'pos_al1', 'pos_debt1', 'pos_biz1', 'pos_ach1', 'pos_house', 'pos_journey', 'vi_user', 'vi_debt', 'vi_ov'];
    var bundle = {};
    keys.forEach(function(k) {
      var v = localStorage.getItem(k);
      if (v) { try { bundle[k] = JSON.parse(v); } catch(e) { bundle[k] = v; } }
    });
    bundle._exported  = new Date().toISOString();
    bundle._version   = '0.5';
    var blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    var url  = URL.createObjectURL(blob);
    var a    = document.createElement('a');
    a.href   = url;
    a.download = 'vault-it-backup-' + new Date().toISOString().slice(0,10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported successfully');
  } catch(e) { showToast('Export failed: ' + e.message); }
}

function importData() {if(viBlockEdit())return;
  var input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = function(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(ev) {
      try {
        var bundle = JSON.parse(ev.target.result);
        Object.keys(bundle).forEach(function(k) {
          if (k.startsWith('_')) return;
          localStorage.setItem(k, JSON.stringify(bundle[k]));
        });
        showToast('Data imported. Reloading...');
        setTimeout(function() { location.reload(); }, 1200);
      } catch(e) { showToast('Import failed: ' + e.message); }
    };
    reader.readAsText(file);
  };
  input.click();
}

function uploadSbAvatar(input) {
  if (!input.files || !input.files[0]) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    var dataUrl = e.target.result;
    var av = document.getElementById('sb-avatar');
    if (av) { av.innerHTML = '<img src="' + dataUrl + '" style="width:100%;height:100%;object-fit:cover;object-position:center top">'; }
    try {
      var user = JSON.parse(localStorage.getItem('vi_user') || '{}');
      user.avatar = dataUrl;
      localStorage.setItem('vi_user', JSON.stringify(user));
      _vaultItUser = user;
    } catch(e) {}
    renderPioneerCard();
  };
  reader.readAsDataURL(input.files[0]);
}

var _sbEditMode = false;

function toggleProfileEdit() {
  _sbEditMode = !_sbEditMode;
  applySbProfileMode();
  var btn = document.getElementById('sb-edit-btn');
  if (btn) btn.textContent = _sbEditMode ? '✓' : '✏';
}

function applySbProfileMode() {
  var u = null;
  try { u = JSON.parse(localStorage.getItem('vi_user') || 'null'); } catch(e) {}
  var isComplete = u && u.name && u.email;
  var fields = document.getElementById('sb-profile-fields');
  var editBtn = document.getElementById('sb-edit-btn');
  var cta = document.getElementById('sb-profile-cta');
  if (isComplete && !_sbEditMode) {
    if (fields) fields.style.display = 'none';
    if (editBtn) editBtn.style.display = 'block';
    if (cta) cta.style.display = 'none';
  } else {
    if (fields) fields.style.display = 'block';
    if (editBtn) editBtn.style.display = isComplete ? 'block' : 'none';
    if (cta) cta.style.display = isComplete ? 'none' : 'block';
  }
}

function renderPioneerCard() {
  var wrap = document.getElementById('sb-pioneer-card');
  if (!wrap) return;
  try {
    var u = JSON.parse(localStorage.getItem('vi_user') || 'null');
    if (!u || !u.name) {
      wrap.innerHTML = '<div style="text-align:center;padding:10px 0;font-family:\'Share Tech Mono\',monospace;font-size:max(.42rem,var(--vi-fs-1));color:var(--t3);letter-spacing:.08em">COMPLETE PROFILE TO UNLOCK CARD</div>';
      applySbProfileMode();
      return;
    }
    // ── Level & XP ──
    var xp      = (typeof wrTotalXp === 'function') ? wrTotalXp() : 0;   // the Wealth Roadmap total, as currentLevel() (R22)
    var lv      = (typeof currentLevel === 'function') ? currentLevel() : {n:'Scout',xp:0};
    var nxt     = (typeof nextLevel   === 'function') ? nextLevel()    : null;
    var lvIdx   = (typeof LVS !== 'undefined') ? LVS.findIndex(function(v){return v.n===lv.n;}) + 1 : 1;
    var xpPct   = nxt ? Math.min(100,Math.round((xp-lv.xp)/(nxt.xp-lv.xp)*100)) : 100;
    var xpToNxt = nxt ? (nxt.xp - xp) : 0;
    var lvColors= ['#44c0b9','#44c0b9','#44c0b9','#c9a84c','#c9a84c','#e040fb','#e040fb','#f0d878','#f0d878'];
    var lvColor = lvColors[Math.min(lvIdx-1, lvColors.length-1)] || '#44c0b9';
    // ── Adoption number ──
    var pioneerNum = u.pioneerNum || localStorage.getItem('vi_pioneer_num') || '';
    var ALPHA_TOTAL = 33;
    var numDisplay = pioneerNum
      ? String(pioneerNum).padStart(3,'0')
      : (isPioneer() ? '···' : '- -');
    var denomDisplay = '/' + String(ALPHA_TOTAL).padStart(3,'0');
    // ── Avatar ──
    var initials = (u.name||'?').split(' ').map(function(w){return w[0];}).join('').toUpperCase().slice(0,2);
    var avatarContent = u.avatar
      ? '<img src="' + u.avatar + '" alt="' + (u.name||'') + '">'
      : '<span style="font-size:1.1rem;color:var(--em)">' + initials + '</span>';
    // ── Rarity ──
    var pioneer = isPioneer();
    var rarityStars = pioneer ? '✦✦✦' : '✦';
    var rarityLabel = pioneer ? 'GENESIS' : 'SAMPLE';   // with the card wall an account in the app is on a plan; without one this card is only seen on the sample
    var joined = u.joined ? new Date(u.joined).getFullYear() : new Date().getFullYear();
    var saveArch  = u.saveArch  || '';
    var spendArch = u.spendArch || '';
    var job   = u.job   || '';
    var dream = u.dream || '';
    wrap.innerHTML =
      '<div class="pioneer-card-wrap">' +
        '<div class="pioneer-card">' +
          // Header band
          '<div class="pc-header">' +
            '<span class="pc-logo wm" role="img" aria-label="Vault-It">Vault<i class="dot"></i><b>It</b></span>' +
            '<div class="pc-rarity">' +
              '<span class="pc-rarity-stars" style="color:' + lvColor + '">' + rarityStars + '</span>' +
              '<span class="pc-rarity-label">' + rarityLabel + '</span>' +
            '</div>' +
          '</div>' +
          // Body — avatar + info
          '<div class="pc-body">' +
            '<div class="pc-avatar-wrap">' +
              '<div class="pc-avatar-inner">' + avatarContent + '</div>' +
            '</div>' +
            '<div class="pc-info">' +
              '<div class="pc-name">' + (u.name||'Pioneer') + '</div>' +
              '<div class="pc-level-row">' +
                '<span class="pc-level-badge" style="background:' + lvColor + '22;color:' + lvColor + ';border:1px solid ' + lvColor + '55">LV.' + lvIdx + ' · ' + lv.n.toUpperCase() + '</span>' +
              '</div>' +
              '<div class="pc-xp-track"><div class="pc-xp-fill" style="width:' + xpPct + '%;background:linear-gradient(90deg,' + lvColor + ',var(--brass))"></div></div>' +
              '<div class="pc-xp-meta">' + xp.toLocaleString() + ' XP' + (nxt ? ' · ' + xpToNxt.toLocaleString() + ' to ' + nxt.n : ' · MAX') + '</div>' +
            '</div>' +
          '</div>' +
          // Roles
          (job || dream ? '<div class="pc-roles">' +
            (job   ? '<div style="font-family:\'Share Tech Mono\',monospace;font-size:max(.38rem,var(--vi-fs-1));color:var(--t2);margin-bottom:1px">▸ ' + job   + '</div>' : '') +
            (dream ? '<div style="font-family:\'Share Tech Mono\',monospace;font-size:max(.38rem,var(--vi-fs-1));color:var(--go)">◈ ' + dream + '</div>' : '') +
          '</div>' : '') +
          // Archetypes
          (saveArch || spendArch ? '<div class="pc-archetypes">' +
            (saveArch  ? '<span class="pc-archetype gold">' + saveArch.split(' ').slice(0,3).join(' ') + '</span>' : '') +
            (spendArch ? '<span class="pc-archetype">' + spendArch.split(' ').slice(0,3).join(' ') + '</span>' : '') +
          '</div>' : '') +
          // Adoption number footer (a Lifetime account shows its licence badge and member number in that place: migration 020)
          '<div class="pc-footer">' +
            (viIsLifetimeCard() ? viLifeFooterHtml() : '<div>' +
              '<div style="font-family:\'Share Tech Mono\',monospace;font-size:max(.28rem,var(--vi-fs-1));color:rgb(var(--brass-rgb) / .45);letter-spacing:.14em;margin-bottom:1px">PIONEER · GENESIS</div>' +
              '<div class="pc-adoption-num">' + numDisplay + '<span class="pc-adoption-denom">' + denomDisplay + '</span></div>' +
            '</div>') +
            '<div class="pc-footer-meta">' +
              'VAULT-IT<br>' +
              joined + ' · PIONEER<br>' +
              (pioneer ? '◆ PIONEER' : '◈ ' + lv.n.toUpperCase()) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (viIsLifetimeCard() ? '<button type="button" class="pc-share" onclick="viShareCard()">Share my card</button>' : '');
    if (viIsLifetimeCard()) { try { viMemberNumberAsk(); } catch(e) {} }
    applySbProfileMode();
  } catch(e) { console.warn('[Vault-It] renderPioneerCard error:', e); }
}

// ── Lifetime licence card (v0.96 Part G, owner 29 Nov 2026) ──
// A Lifetime account (the server's is_founder, mirrored as vi_founder) gets a "Lifetime licence" badge with the brand book icon and its member number on the card,
// and a "Share my card" button. The number comes from the server alone (vi_member_number(), network/own-db.js): 0 reads "Founder #000", buyers "#001" to "#100".
function viIsLifetimeCard() { try { return typeof isFounder === 'function' && isFounder(); } catch(e) { return false; } }
function viLifeFooterHtml() {
  var lbl = (typeof viMemberNumberValue === 'function') ? viMemberLabel(viMemberNumberValue()) : '';
  return '<div class="pc-life">' +
    '<span class="pc-life-badge"><svg class="pc-life-ic" viewBox="0 0 100 100" aria-hidden="true"><use href="#tier-lifetime"/></svg><span>Lifetime licence</span></span>' +
    (lbl ? '<div class="pc-life-num" id="pc-life-num">' + lbl + '</div>' : '') +
  '</div>';
}
// What the picture says: the name, the level, the archetypes, the badge and the number. Nothing else (no email, job, figure or XP).
function viCardFacts() {
  var u = {}; try { u = JSON.parse(localStorage.getItem('vi_user') || '{}') || {}; } catch(e) {}
  var lv = (typeof currentLevel === 'function') ? currentLevel() : { n: 'Scout' };
  var lvIdx = (typeof LVS !== 'undefined') ? LVS.findIndex(function(v){ return v.n === lv.n; }) + 1 : 1;
  var colors = ['#44c0b9','#44c0b9','#44c0b9','#c9a84c','#c9a84c','#e040fb','#e040fb','#f0d878','#f0d878'];
  var arch = [u.saveArch, u.spendArch].filter(Boolean).map(function(a){ return String(a).split(' ').slice(0,3).join(' ').replace(/[<>\u0000-\u001f]/g, ''); });
  return { name: String(u.name || 'Pioneer').replace(/[\u0000-\u001f]/g, '').slice(0, 40), level: 'LV.' + Math.max(1, lvIdx) + ' · ' + String(lv.n).toUpperCase(),
    color: colors[Math.min(Math.max(lvIdx, 1) - 1, colors.length - 1)] || '#44c0b9', arch: arch.slice(0, 2), badge: 'Lifetime licence', num: viMemberLabel(viMemberNumberValue()) };
}
function viLifeIconImage() {   // the brand book Lifetime icon, from the page's own sprite, as a picture (a data address: nothing is fetched)
  return new Promise(function(resolve) {
    try {
      var sym = document.getElementById('tier-lifetime'), defs = document.getElementById('tier-metal');
      if (!sym || !defs) return resolve(null);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><defs>' + defs.parentNode.innerHTML + '</defs>' + sym.innerHTML + '</svg>';
      var img = new Image(); img.onload = function() { resolve(img); }; img.onerror = function() { resolve(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch(e) { resolve(null); }
  });
}
async function viDrawCardPng() {   // 1200 x 675, still (no animation), drawn on a canvas in this browser; resolves to a PNG Blob
  var f = viCardFacts(), W = 1200, H = 675;
  try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('800 60px "Chakra Petch"'), document.fonts.load('700 40px "Chakra Petch Figures"'), document.fonts.load('400 24px "Share Tech Mono"')]); } catch(e) {}
  var icon = await viLifeIconImage();
  var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
  var CP = '"Chakra Petch","Helvetica Neue",Arial,sans-serif', FIG = '"Chakra Petch Figures","Chakra Petch",Arial,sans-serif', MONO = '"Share Tech Mono",monospace';
  var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#44c0b9'); g.addColorStop(.3, '#c9a84c'); g.addColorStop(.55, '#e040fb'); g.addColorStop(.78, '#4488ff'); g.addColorStop(1, '#44c0b9');
  x.fillStyle = g; x.fillRect(0, 0, W, H);                                   // the holographic edge, held still
  x.fillStyle = '#0b1218'; x.fillRect(8, 8, W - 16, H - 16);
  var f2 = x.createLinearGradient(0, 0, W, H); f2.addColorStop(0, 'rgba(68,192,185,.10)'); f2.addColorStop(.5, 'rgba(201,168,76,.10)'); f2.addColorStop(1, 'rgba(224,64,251,.08)');
  x.fillStyle = f2; x.fillRect(8, 8, W - 16, H - 16);
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = '800 38px ' + CP; x.fillStyle = '#f0d878'; x.fillText('VAULT', 56, 90);   // the wordmark: Vault, the brick, It
  var vw = x.measureText('VAULT').width; x.fillStyle = '#c9a84c'; x.fillRect(56 + vw + 8, 70, 22, 12);
  x.fillStyle = '#44c0b9'; x.fillText('IT', 56 + vw + 38, 90);
  x.font = '800 92px ' + CP; x.fillStyle = '#ffffff';
  var name = f.name; while (x.measureText(name).width > W - 112 && name.length > 1) name = name.slice(0, -1); if (name !== f.name) name += '…';
  x.fillText(name, 56, 250);
  x.font = '800 34px ' + CP; var lw = x.measureText(f.level).width + 40;           // the level pill
  x.fillStyle = f.color + '33'; x.fillRect(56, 286, lw, 58); x.strokeStyle = f.color + '99'; x.lineWidth = 2; x.strokeRect(56, 286, lw, 58);
  x.fillStyle = f.color; x.fillText(f.level, 76, 328);
  var ax = 56; x.font = '400 30px ' + MONO;                                        // archetypes
  f.arch.forEach(function(a, i) { var aw = x.measureText(a).width + 36; x.fillStyle = i ? 'rgba(68,192,185,.12)' : 'rgba(201,168,76,.12)'; x.fillRect(ax, 378, aw, 52); x.strokeStyle = i ? 'rgba(68,192,185,.4)' : 'rgba(201,168,76,.45)'; x.lineWidth = 2; x.strokeRect(ax, 378, aw, 52); x.fillStyle = i ? '#44c0b9' : '#c9a84c'; x.fillText(a, ax + 18, 414); ax += aw + 14; });
  x.fillStyle = 'rgba(201,168,76,.35)'; x.fillRect(56, 470, W - 112, 2);
  if (icon) x.drawImage(icon, 56, 500, 110, 110);                                  // Lifetime licence badge
  x.font = '700 40px ' + CP; x.fillStyle = '#f0d878'; x.fillText(f.badge, icon ? 186 : 56, 566);
  if (f.num) { x.font = '700 72px ' + FIG; x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.fillText(f.num, W - 56, 580); x.textAlign = 'left'; }
  return new Promise(function(resolve) { c.toBlob(function(b) { resolve(b); }, 'image/png'); });
}
var _viShareBusy = false;
async function viShareCard() {
  if (_viShareBusy || !viIsLifetimeCard()) return;
  _viShareBusy = true;
  try {
    var blob = await viDrawCardPng();
    if (!blob) { showToast('Could not make the picture'); return; }
    var file = new File([blob], 'vault-it-card.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {   // the phone's share sheet, with the picture only
      try { await navigator.share({ files: [file], title: 'My Vault-It card' }); return; }
      catch(e) { if (e && e.name === 'AbortError') return; }                               // cancelled: nothing more; any other refusal falls through to the download
    }
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'vault-it-card.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
    showToast('Card saved as a picture');
  } catch(e) { try { showToast('Could not share the card'); } catch(e2) {} }
  finally { _viShareBusy = false; }
}

function saveProfile() {if(viBlockEdit())return;
  var nm    = document.getElementById('sb-profile-name');
  var em    = document.getElementById('sb-profile-email');
  var job   = document.getElementById('sb-profile-job');
  var dream = document.getElementById('sb-profile-dream');
  var sa    = document.getElementById('sb-save-arch');
  var sp    = document.getElementById('sb-spend-arch');
  try {
    var user = JSON.parse(localStorage.getItem('vi_user') || '{}');
    if (nm    && nm.value.trim())    user.name      = nm.value.trim();
    if (em    && em.value.trim())    user.email     = em.value.trim();
    if (job   && job.value.trim())   user.job       = job.value.trim();
    if (dream && dream.value.trim()) user.dream     = dream.value.trim();
    if (sa    && sa.value)           user.saveArch  = sa.value;
    if (sp    && sp.value)           user.spendArch = sp.value;
    user.joined = user.joined || new Date().toISOString();
    localStorage.setItem('vi_user', JSON.stringify(user));
    _vaultItUser = user;
    renderPioneerCard();
    showToast('Profile saved ✓');
    if (user.email) syncProfileToList(user);
    if (user.job) viSaveAnswers({ job: user.job, source: 'profile' });   // the profession, to our own database (migration 018); quiet if it is not there yet
  } catch(e) {}
}

function syncProfileToList(user) {
  var formId = localStorage.getItem('convertkit_form_id') || '';
  var apiKey = localStorage.getItem('convertkit_api_key') || '';
  if (formId) {
    var payload = { api_key: apiKey, email_address: user.email, first_name: user.name || '',
      fields: { source: 'vault-it-profile', profession: user.job || '', dream_profession: user.dream || '',
        saving_archetype: user.saveArch || '', spending_archetype: user.spendArch || '',
        joined: user.joined || new Date().toISOString() } };
    fetch('https://api.convertkit.com/v3/forms/' + formId + '/subscribe', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    }).catch(function(){});
  }
}
