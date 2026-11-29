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

// ── The profile card (v0.96 redesign, option C; owner 29 Nov 2026: card "A with B's wall", the alpha number "Keep it", "give mor breathing space on cards and
// reduce size of brick slightly", "I likw this design"). A licence for the account's tier: the wordmark and the tier, the initials (or photo), name, level and XP,
// the tier medal, a wall of the 20 Wealth Roadmap levels laid up to the current one, the archetypes, and a footer with the old alpha adoption number (only where the
// account has one), "Member since" (Vaulter, Pioneer) or the server's member number (Lifetime). One markup; the CSS (profile/pioneer-card.css) lays it out as a
// landscape card from 420 px wide and as the compact side bar card below that. Everything on it comes from the app's own values: nothing is made up.
var VI_CARD_TIERS = { vaulter: { word: 'Vaulter', medal: 'tier-founder' }, pioneer: { word: 'Pioneer', medal: 'tier-pioneer' }, lifetime: { word: 'Lifetime licence', medal: 'tier-lifetime' } };
var VI_CARD_ARCH_IC = { 'The Squirrel': 'vi-repeat', 'The Sniper': 'vi-target', 'The Investor': 'vi-trend-base', 'The Tidal Saver': 'vi-water', 'The Minimalist': 'vi-check', 'Experience Seeker': 'vi-ticket', 'Comfort Spender': 'vi-bag', 'Impulse Reactor': 'vi-bolt' };
var VI_ALPHA_TOTAL = 33;   // the alpha testers' adoption numbers run 001 to 033
function _vcEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function viCardTier() {   // 'vaulter' | 'pioneer' | 'lifetime' | 'none' (no plan: the sample, or free access)
  if (viIsLifetimeCard()) return 'lifetime';
  var t = 'none'; try { t = (typeof viTierId === 'function') ? viTierId() : 'none'; } catch(e) {}
  return t === 'founder' ? 'lifetime' : (t === 'vaulter' || t === 'pioneer') ? t : 'none';
}
function viCardArchName(a) { return String(a || '').replace(/^[^A-Za-z]+/, '').replace(/[<>\u0000-\u001f]/g, '').split(' ').slice(0, 3).join(' ').trim().slice(0, 28); }   // "🐿️ The Squirrel" -> "The Squirrel"
function viCardAlpha(u) {   // the old alpha adoption number ("007/033"), as the card has always read it: the profile's pioneerNum or vi_pioneer_num. '' when the account has none.
  var n = (u && u.pioneerNum) || ''; if (!n) { try { n = localStorage.getItem('vi_pioneer_num') || ''; } catch(e) {} }
  n = String(n).trim(); if (!/^\d{1,3}$/.test(n) || !+n) return '';
  return String(+n).padStart(3, '0') + '/' + String(VI_ALPHA_TOTAL).padStart(3, '0');
}
// The card's facts, for the card and for the shared picture alike.
function viCardFacts() {
  var u = {}; try { u = JSON.parse(localStorage.getItem('vi_user') || '{}') || {}; } catch(e) {}
  var xp = (typeof wrTotalXp === 'function') ? wrTotalXp() : 0;   // the Wealth Roadmap total, as currentLevel() (R22)
  var lv = (typeof currentLevel === 'function') ? currentLevel() : { n: 'Spare Change', xp: 0 };
  var nxt = (typeof nextLevel === 'function') ? nextLevel() : null;
  var total = (typeof LVS !== 'undefined' && LVS.length) ? LVS.length : 20;
  var n = (typeof LVS !== 'undefined') ? Math.max(1, LVS.findIndex(function(v) { return v.n === lv.n; }) + 1) : 1;
  var pct = nxt ? Math.max(0, Math.min(100, Math.round((xp - lv.xp) / (nxt.xp - lv.xp) * 100))) : 100;
  var tier = viCardTier(), free = false; try { free = typeof viFree === 'function' && viFree(); } catch(e) {}
  var name = String(u.name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
  var initials = name.split(/\s+/).filter(Boolean).map(function(w) { return w.charAt(0); }).join('').toUpperCase().slice(0, 2) || '?';
  var joined = u.joined ? new Date(u.joined).getFullYear() : NaN; if (!(joined > 2000)) joined = new Date().getFullYear();
  return { name: name, initials: initials, avatar: /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(u.avatar || '') ? u.avatar : '',
    xp: xp, n: n, total: total, lvName: String(lv.n), next: nxt ? String(nxt.n) : '', toNext: nxt ? Math.max(0, nxt.xp - xp) : 0, pct: pct,
    tier: tier, word: VI_CARD_TIERS[tier] ? VI_CARD_TIERS[tier].word : (free ? 'Free access' : 'Sample'), medal: VI_CARD_TIERS[tier] ? VI_CARD_TIERS[tier].medal : '',
    save: viCardArchName(u.saveArch), spend: viCardArchName(u.spendArch), alpha: viCardAlpha(u), since: joined,
    num: tier === 'lifetime' && typeof viMemberNumberValue === 'function' ? viMemberLabel(viMemberNumberValue()) : '' };
}
function viCardAskArch(kind) {   // the "Choose ... archetype" chip opens the profile fields at that question
  _sbEditMode = true; applySbProfileMode();
  var b = document.getElementById('sb-edit-btn'); if (b) b.textContent = '✓';
  var s = document.getElementById(kind === 'spend' ? 'sb-spend-arch' : 'sb-save-arch'); if (s) { try { s.focus(); s.scrollIntoView({ block: 'center' }); } catch(e) {} }
}
function viCardHtml(f) {
  var fmt = function(v) { return Number(v).toLocaleString('en-GB'); };
  var ic = function(id, cls) { return '<svg class="vi-ic ' + (cls || '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var medal = function(cls, labelled) { return f.medal ? '<svg class="vc-medal ' + cls + '" viewBox="0 0 100 100"' + (labelled ? ' role="img" aria-label="' + _vcEsc(f.word) + ' tier medal"' : ' aria-hidden="true"') + '><use href="#' + f.medal + '"/></svg>' : ''; };
  var chip = function(name, kind) {
    if (name) return '<span class="vc-chip ' + kind + '" aria-label="' + (kind === 'save' ? 'Saving' : 'Spending') + ' archetype: ' + _vcEsc(name) + '">' + (VI_CARD_ARCH_IC[name] ? ic(VI_CARD_ARCH_IC[name]) : '') + '<span>' + _vcEsc(name) + '</span></span>';
    return '<button type="button" class="vc-chip ask" onclick="viCardAskArch(\'' + kind + '\')">' + ic('vi-plus') + '<span>Choose ' + (kind === 'save' ? 'saving' : 'spending') + ' archetype</span></button>';
  };
  var wall = '';   // 5 courses of 4, the bottom course is levels 1 to 4; laid up to the current level, the next brick fills with the XP towards it
  for (var c = 4; c >= 0; c--) {
    wall += '<div class="vc-course' + (c % 2 ? ' odd' : '') + '">';
    for (var k = 0; k < 4; k++) {
      var i = c * 4 + k, on = i < f.n, nx = i === f.n && !!f.next;
      wall += '<i class="' + (on ? 'on' : '') + (nx ? ' next' : '') + (i === f.n - 1 ? ' cur' : '') + '"' + (nx ? ' style="--p:' + f.pct + '%"' : '') + '></i>';
    }
    wall += '</div>';
  }
  var lbl = String(f.num || ''), sp = lbl.lastIndexOf(' ');
  var right = f.tier === 'lifetime'
    ? '<div class="vc-num pc-life">' + (lbl ? '<div class="vc-numin" id="pc-life-num">' + (sp > 0 ? '<span class="vc-numlbl">' + _vcEsc(lbl.slice(0, sp)) + '</span> ' : '') + '<span class="vc-numval">' + _vcEsc(lbl.slice(sp + 1)) + '</span></div>' : '') + '</div>'
    : '<div class="vc-num vc-since"><span class="vc-numlbl">Member since</span> <span class="vc-numval">' + f.since + '</span></div>';
  return '<article class="vc" data-tier="' + f.tier + '" aria-label="Profile card, ' + _vcEsc(f.name) + ', level ' + f.n + ' ' + _vcEsc(f.lvName) + ', ' + _vcEsc(f.word) + '">' +
    '<div class="vc-face">' +
      '<i class="vc-cb tl"></i><i class="vc-cb tr"></i><i class="vc-cb bl"></i><i class="vc-cb br"></i>' +
      '<header class="vc-top"><div class="vc-brand"><span class="wm" role="img" aria-label="Vault-It">Vault<i class="dot"></i><b>It</b></span><span class="vc-tier">' + _vcEsc(f.word) + '</span></div>' + medal('vc-medal-sm', true) + '</header>' +
      '<div class="vc-main' + (f.medal ? '' : ' no-medal') + '">' +
        '<div class="vc-av" aria-hidden="true">' + (f.avatar ? '<img src="' + _vcEsc(f.avatar) + '" alt="">' : '<span>' + _vcEsc(f.initials) + '</span>') + '</div>' +
        '<div class="vc-id">' +
          '<div class="vc-name">' + _vcEsc(f.name) + '</div>' +
          '<div class="vc-lvrow"><span class="vc-pill">LV ' + f.n + '</span><span class="vc-lvname">' + _vcEsc(f.lvName) + '</span></div>' +
          '<div class="vc-xp">' + fmt(f.xp) + ' XP · ' + (f.next ? '<span class="vc-nb">' + fmt(f.toNext) + ' to ' + _vcEsc(f.next) + '</span>' : 'Max') + '</div>' +
        '</div>' + medal('vc-medal-lg', false) +
      '</div>' +
      '<div class="vc-lower">' +
        '<div class="vc-wall" role="img" aria-label="' + (f.next ? 'Level ' + f.n + ' of ' + f.total + ': ' + f.pct + ' percent of the way to level ' + (f.n + 1) : 'Level ' + f.n + ' of ' + f.total) + '">' + wall + '</div>' +
        '<div class="vc-side"><span class="vc-lvof">Level ' + f.n + ' of ' + f.total + '</span><div class="vc-arch">' + chip(f.save, 'save') + chip(f.spend, 'spend') + '</div></div>' +
      '</div>' +
      '<footer class="vc-foot">' + (f.alpha ? '<div class="vc-adopt"><span class="vc-numlbl">Alpha</span> <span class="vc-adoptval">' + f.alpha + '</span></div>' : '<span></span>') + right + '</footer>' +
    '</div>' +
  '</article>';
}
var _vcIO = null;
function viCardWatch(el) {   // the foil and the brick pulse run only while the card is on screen (the side bar closed = off screen = still)
  if (!el) return;
  if (!('IntersectionObserver' in window)) { el.classList.add('is-on'); return; }
  if (!_vcIO) _vcIO = new IntersectionObserver(function(es) { es.forEach(function(e) { e.target.classList.toggle('is-on', e.isIntersecting); }); });
  _vcIO.disconnect(); _vcIO.observe(el);
}
function renderPioneerCard() {
  var wrap = document.getElementById('sb-pioneer-card');
  if (!wrap) return;
  try {
    var u = JSON.parse(localStorage.getItem('vi_user') || 'null');
    if (!u || !u.name) {
      wrap.innerHTML = '<div class="vc-empty">Complete your profile to unlock your card</div>';
      applySbProfileMode();
      return;
    }
    var life = viIsLifetimeCard();
    wrap.innerHTML = viCardHtml(viCardFacts()) +
      (life ? '<button type="button" class="pc-share" onclick="viShareCard()"><svg class="vi-ic" aria-hidden="true"><use href="#vi-download"/></svg>Share my card</button>' : '');
    viCardWatch(wrap.querySelector('.vc'));
    if (life) { try { viMemberNumberAsk(); } catch(e) {} }
    applySbProfileMode();
  } catch(e) { console.warn('[Vault-It] renderPioneerCard error:', e); }
}

// ── Lifetime licence card (v0.96 Part G, owner 29 Nov 2026) ──
// A Lifetime account (the server's is_founder, mirrored as vi_founder) gets the "Lifetime licence" tier and medal and its member number on the card,
// and a "Share my card" button. The number comes from the server alone (vi_member_number(), network/own-db.js): 0 reads "Founder #000", buyers "#001" to "#100".
function viIsLifetimeCard() { try { return typeof isFounder === 'function' && isFounder(); } catch(e) { return false; } }
function viTierIconImage(id) {   // a brand book tier medal, from the page's own sprite, as a picture (a data address: nothing is fetched)
  return new Promise(function(resolve) {
    try {
      var sym = id && document.getElementById(id), defs = document.getElementById('tier-metal');
      if (!sym || !defs) return resolve(null);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><defs>' + defs.parentNode.innerHTML + '</defs>' + sym.innerHTML + '</svg>';
      var img = new Image(); img.onload = function() { resolve(img); }; img.onerror = function() { resolve(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch(e) { resolve(null); }
  });
}
// The shared picture: 1200 x 675, the card's Night look held still, drawn on a canvas in this browser; resolves to a PNG Blob. What it says: the name and initials,
// the tier, the level (pill, name, the wall and "Level n of 20"), the archetypes, the alpha number where there is one, and the member number. Nothing else
// (Part G: no email, job, XP or money figure, and no photo).
async function viDrawCardPng() {
  var f = viCardFacts(), W = 1200, H = 675;
  try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('700 60px "Chakra Petch"'), document.fonts.load('300 30px "Chakra Petch"'), document.fonts.load('700 40px "Chakra Petch Figures"'), document.fonts.load('400 24px "Share Tech Mono"'), document.fonts.load('800 40px "Syne"')]); } catch(e) {}
  var medal = await viTierIconImage(f.medal);
  var T = { vaulter: ['#44C0B9', '#44C0B9', '#A9ECE8'], pioneer: ['#B9A2E0', '#9B7EC8', '#D9C9F2'], lifetime: ['#E8C56A', '#C9A84C', '#F3E2A8'] }[f.tier] || ['#44C0B9', '#44C0B9', '#A9ECE8'];
  var tc = T[0], ta = T[1], tl = T[2];
  var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
  var CP = '"Chakra Petch","Helvetica Neue",Arial,sans-serif', FIG = '"Chakra Petch Figures","Chakra Petch",Arial,sans-serif', MONO = '"Share Tech Mono",monospace', SYNE = '"Syne","Helvetica Neue",Arial,sans-serif';
  var rr = function(x0, y0, w, h, r) { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
  var spaced = function(t, x0, y0, sp, align) {   // letter-spaced capitals for the small labels; one fillText call per label
    try { x.letterSpacing = sp + 'px'; } catch(e) {}
    x.textAlign = align || 'left'; x.fillText(t, x0, y0); x.textAlign = 'left'; try { x.letterSpacing = '0px'; } catch(e) {}
  };
  x.fillStyle = '#080808'; x.fillRect(0, 0, W, H);
  var g = x.createLinearGradient(0, 0, W, H); [[0, ta], [.18, '#44C0B9'], [.36, '#C9A84C'], [.56, '#E040FB'], [.76, '#4488FF'], [1, ta]].forEach(function(s) { g.addColorStop(s[0], s[1]); });
  rr(20, 20, W - 40, H - 40, 34); x.fillStyle = g; x.fill();                                    // the holographic rim, held still
  rr(24, 24, W - 48, H - 48, 31); x.fillStyle = '#0A1018'; x.fill();
  x.save(); rr(24, 24, W - 48, H - 48, 31); x.clip();
  var rg = x.createRadialGradient(W * .9, H * .14, 0, W * .9, H * .14, W * .62); rg.addColorStop(0, ta + '3A'); rg.addColorStop(1, ta + '00'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(68,192,185,.05)'; for (var y = 24; y < H; y += 4) x.fillRect(24, y, W - 48, 1);   // the scan lines
  x.restore();
  x.strokeStyle = ta; x.globalAlpha = .6; x.lineWidth = 2.5;                                         // corner brackets
  [[44, 44, 1, 1], [W - 44, 44, -1, 1], [44, H - 44, 1, -1], [W - 44, H - 44, -1, -1]].forEach(function(q) { x.beginPath(); x.moveTo(q[0], q[1] + 20 * q[3]); x.lineTo(q[0], q[1]); x.lineTo(q[0] + 20 * q[2], q[1]); x.stroke(); });
  x.globalAlpha = 1; x.textBaseline = 'alphabetic';
  // header: the wordmark (Vault in the text colour, the brick, It in teal) and the tier
  x.font = '800 44px ' + SYNE; x.fillStyle = '#E8E8E8'; x.fillText('Vault', 86, 116);
  var vw = x.measureText('Vault').width; x.fillStyle = '#44C0B9'; rr(86 + vw + 4, 100, 14, 8, 2); x.fill(); x.fillText('It', 86 + vw + 22, 116);
  x.font = '400 22px ' + MONO; x.fillStyle = tc; spaced(f.word.toUpperCase(), W - 86, 112, 4, 'right');
  // identity: the initials tile, the name, the level pill and name
  rr(86, 166, 132, 132, 10); x.fillStyle = '#0A1A1C'; x.fill(); x.lineWidth = 3; x.strokeStyle = ta; x.stroke();
  x.font = '700 50px ' + CP; x.fillStyle = tc; x.textAlign = 'center'; x.fillText(f.initials, 152, 250); x.textAlign = 'left';
  x.font = '700 54px ' + CP; x.fillStyle = '#E8E8E8';
  var name = f.name || 'Vault-It member', maxW = W - 86 - 260 - 258; while (x.measureText(name).width > maxW && name.length > 1) name = name.slice(0, -1); if (name !== (f.name || 'Vault-It member')) name += '…';
  x.fillText(name, 258, 214);
  var pill = 'LV ' + f.n; x.font = '300 24px ' + CP; var pw = x.measureText(pill).width + 36;
  rr(258, 236, pw, 40, 20); x.lineWidth = 2; x.strokeStyle = ta; x.stroke(); x.fillStyle = tc; x.fillText(pill, 276, 264);
  x.font = '700 30px ' + CP; x.fillStyle = tc; x.fillText(f.lvName, 258 + pw + 18, 266);
  if (medal) { x.save(); x.shadowColor = ta + '73'; x.shadowBlur = 24; x.drawImage(medal, W - 86 - 220, 146, 220, 220); x.restore(); }
  // the wall of the 20 levels
  var bw = 88, bh = 34, gap = 6, wx = 86, wy = 344;
  for (var cr = 4; cr >= 0; cr--) {
    var row = 4 - cr, off = cr % 2 ? (bw / 2 + gap / 2) : 0;
    for (var k = 0; k < 4; k++) {
      var i = cr * 4 + k, bx = wx + off + k * (bw + gap), by = wy + row * (bh + gap);
      rr(bx, by, bw, bh, 5);
      if (i < f.n) { var bg = x.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, tl); bg.addColorStop(1, ta); x.fillStyle = bg; x.fill(); }
      else { x.fillStyle = '#13202A'; x.fill(); x.lineWidth = 2; x.strokeStyle = i === f.n && f.next ? ta : 'rgba(21,48,47,.9)'; x.stroke();
        if (i === f.n && f.next && f.pct > 0) { x.save(); rr(bx, by, bw, bh, 5); x.clip(); x.fillStyle = ta + 'BF'; x.fillRect(bx, by, bw * f.pct / 100, bh); x.restore(); } }
    }
  }
  // beside the wall: Level n of 20 and the archetype chips
  var sx = wx + 4 * (bw + gap) + bw / 2 + 56;
  x.font = '400 22px ' + MONO; x.fillStyle = '#9AA0A6'; spaced(('Level ' + f.n + ' of ' + f.total).toUpperCase(), sx, 376, 3);
  var ay = 402; x.font = '400 24px ' + MONO;
  [[f.save, '#E8C56A'], [f.spend, '#44C0B9']].forEach(function(a) {
    if (!a[0]) return; var aw = x.measureText(a[0]).width + 40;
    x.fillStyle = a[1] + '17'; x.fillRect(sx, ay, aw, 48); x.lineWidth = 2; x.strokeStyle = a[1] + '73'; x.strokeRect(sx, ay, aw, 48);
    x.fillStyle = a[1]; x.fillText(a[0], sx + 20, ay + 32); ay += 62;
  });
  // the footer: the alpha number (small) and the member number
  x.fillStyle = '#15302F'; x.fillRect(86, 566, W - 172, 2);
  if (f.alpha) { x.font = '400 18px ' + MONO; x.fillStyle = '#9AA0A6'; spaced('ALPHA', 86, 602, 3); x.font = '400 24px ' + MONO; spaced(f.alpha, 86, 632, 2); }
  var lbl = String(f.num || ''), sp = lbl.lastIndexOf(' ');
  if (f.tier === 'lifetime' && lbl) {
    if (sp > 0) { x.font = '400 18px ' + MONO; x.fillStyle = '#9AA0A6'; spaced(lbl.slice(0, sp).toUpperCase(), W - 86, 602, 3, 'right'); }
    x.font = '700 44px ' + FIG; x.fillStyle = tc; x.textAlign = 'right'; x.fillText(lbl.slice(sp + 1), W - 86, 640); x.textAlign = 'left';
  } else if (f.tier !== 'lifetime') {
    x.font = '400 18px ' + MONO; x.fillStyle = '#9AA0A6'; spaced('MEMBER SINCE', W - 86, 602, 3, 'right');
    x.font = '700 44px ' + FIG; x.fillStyle = '#E8E8E8'; x.textAlign = 'right'; x.fillText(String(f.since), W - 86, 640); x.textAlign = 'left';
  }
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
