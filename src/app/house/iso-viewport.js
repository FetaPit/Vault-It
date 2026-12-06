// ═══════════════════════════════════════════════════════════════
// HOUSE ISO VIEWPORT — full gesture control
//   Mouse:   drag = orbit (when orbit mode on) / pan (off)
//   Touch:   1-finger = pan, 2-finger = orbit, pinch = zoom
//   Buttons: +/- zoom, orbit toggle (mouse-only), reset
// ═══════════════════════════════════════════════════════════════

var _orbitMode = false; // toggled by HUD button

function _houseSetZoom(z, ax, ay) {
  if (hb3dActive() && HB3DAPP.viewer) {
    var z3 = Math.max(0.5, Math.min(hb3dMaxZoom(), z));
    HB3DAPP.viewer.setZoom(z3 / _HZ_DEFAULT); _houseZoom = z3; _updateHUD(); return;
  }
  _houseZoom = Math.max(0.5, Math.min(6, z)); _updateHUD();   // the still picture does not zoom
  redraw();
}

function houseZoomIn()  { _houseSetZoom(_houseZoom * 1.2); }
function houseZoomOut() { _houseSetZoom(_houseZoom / 1.2); }

function toggleOrbitMode() {
  _orbitMode = !_orbitMode;
  if (hb3dActive() && HB3DAPP.viewer) HB3DAPP.viewer.setPanMode(!_orbitMode);
  var btn = document.getElementById('hud-orbit-toggle');
  var ico = document.getElementById('hud-orbit-icon');
  if (btn) btn.classList.toggle('orbit-active', _orbitMode);
  if (ico) ico.textContent = _orbitMode ? '⟳' : '✥';
  _updateHUD();
}

function toggleVpGuide(id) {
  var el = document.getElementById('vp-guide-' + id);
  if (el) { var on = el.classList.toggle('open'); var t = el.querySelector('.vp-guide-tab'); if (t) t.setAttribute('aria-expanded', String(on)); }
}

function _updateHUD() {
  var zEl = document.getElementById('hud-zoom-val');
  var aEl = document.getElementById('hud-angle-val');
  var mEl = document.getElementById('hud-mode-val');
  if (zEl) zEl.textContent = 'ZOOM ' + _houseZoom.toFixed(1) + '×';
  if (aEl) aEl.textContent = 'YAW ' + Math.round((_viewAngle * 180 / Math.PI) % 360) + '°';
  if (mEl) mEl.textContent = _orbitMode ? 'ORBIT MODE' : 'PAN MODE';
}

// The 3D view handles its own gestures (OrbitControls on its canvas); the still picture is still. Escape closes the expanded stage.
window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && _isExpanded) toggleExpand(); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { _updateHUD(); }); else _updateHUD();


/* the "i" button (owner, 1 Dec 2026, batch E: "I mean I for information"): how to use the tile and how to operate the 3D viewport, in a dialog.
   Focus moves in and stays in (Tab and Shift+Tab loop), Escape or the backdrop closes it and the focus goes back to the button. Nothing moves or fades, so
   reduced motion needs no special case. */
function hbOpenInfo() {
  var old = document.getElementById('hb-info-ov'); if (old) old.remove();
  var from = document.activeElement, o = document.createElement('div'); o.id = 'hb-info-ov'; o.className = 'hbc-ov';
  o.innerHTML = '<div class="hbc hb-info" role="dialog" aria-modal="true" aria-labelledby="hb-info-t" tabindex="-1">'
    + '<div class="hbc-hd"><span id="hb-info-t">How to use this tile</span><button type="button" class="hbd-x" id="hb-info-x" aria-label="Close">&times;</button></div>'
    + '<div class="hb-info-body">'
    + '<h3>Build your home</h3><p>Add what you save and your home builds, brick by brick. Type an amount under the viewport and choose Lay the bricks. Your deposit goal sets how many bricks the home needs.</p>'
    + '<h3>Home type</h3><p>Tap Home type, top right of the viewport, to see a snapshot of your build and to change the type of home. Your savings stay the same.</p>'
    + '<h3>The 3D viewport</h3><ul>'
    + '<li><b>Drag</b> to turn the home, up and down too.</li>'
    + '<li><b>Two fingers</b>, or right-drag with a mouse, to move the view.</li>'
    + '<li><b>Pinch</b> or <b>scroll</b> to zoom in and out. The plus and minus buttons zoom too.</li>'
    + '<li>The <b>drag mode</b> button switches what a drag does: turn the home or move the view.</li>'
    + '<li><b>Expand</b> fills the screen. The same button, or Escape, brings it back.</li></ul>'
    + '<div class="hb-info-ft"><button type="button" class="btn-add-data" id="hb-info-ok">Got it</button></div>'
    + '</div></div>';
  function close() { document.removeEventListener('keydown', key, true); o.remove(); try { if (from && from.focus) from.focus(); } catch (e) {} }
  function key(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = [].filter.call(o.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.getClientRects().length > 0; });
    if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!o.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
  o.addEventListener('click', function (e) { if (e.target === o) close(); });
  document.body.appendChild(o);
  document.addEventListener('keydown', key, true);
  o.querySelector('#hb-info-x').addEventListener('click', close); o.querySelector('#hb-info-ok').addEventListener('click', close);
  o.querySelector('#hb-info-ok').focus();
}
