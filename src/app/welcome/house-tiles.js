// ── HOUSE TYPE TILES: recorded clips (welcome, onboarding step 1, "Which home are you saving for?") ──
// Owner, 30 Nov 2026: "Needs to show the buildings in a lighter, contrasting a lot more against the background. And also, instead of
// circle containers, add them in their own rectangular viewport and just show them rotating ever so slightly, and put the ground plane in
// there. Don't actually have a 3D model, just have a recording of it rotating. Doesn't need to be interactable."
// This replaces the live 3D tiles (12 to 19 Nov: one WebGL canvas in a worker, drag to turn). Each tile is a plain button (wPickHouse
// is untouched; tap, Enter and Space pick as before) with a 4:3 viewport holding:
//   - the slate (hbtPaint), only until the still has loaded or if it cannot load;
//   - a still (img/homes/<type>-<night|day>.webp): the first paint, the picture for reduced motion and for a browser that cannot play;
//   - a short muted loop (WebM VP9, MP4 H.264 fallback) of the House builder's own finished model on its ground plate, swaying a few
//     degrees (made by tools/render_home_clips.js). No controls, never focusable, no input of its own.
// Nothing is fetched until the welcome is the screen in front (not under the sign-in card), so a signed-in user never downloads them.
// The clips play only while the tiles are in view and the tab is showing; they are dropped when the welcome closes. Reduced motion
// (the system setting or the app's own) shows the still and never makes a video. Night and Daylight have their own set.
var WHC_DIR = 'img/homes/';
var _whcInView = false;
function _whcHost() { return document.getElementById('w-htypes'); }
function _whcSurface() {   // 'login' (sign-in on top), 'welcome' (the onboarding is in front) or '' (closed)
  if (typeof _ahSurface === 'function') return _ahSurface();
  var wo = document.getElementById('welcome-overlay'); return wo && getComputedStyle(wo).display !== 'none' ? 'welcome' : '';
}
function _whcTheme() { return document.documentElement.getAttribute('data-theme') === 'light' ? 'day' : 'night'; }
function _whcReduced() { try { return (document.body && document.body.classList.contains('reduced-motion')) || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
function _whcDrop(b, only) {   // free one tile's video (its decoder and its download); only: that video, if it is still the tile's
  var v = b.querySelector('.ico video');
  if (!v || (only && v !== only)) return;
  b.classList.remove('play'); v._gone = true;
  try { v.pause(); v.querySelectorAll('source').forEach(function (s) { s.removeAttribute('src'); }); v.load(); } catch (e) {}
  if (v.parentNode) v.parentNode.removeChild(v);
}
function _whcVideo(b, src) {
  var v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.controls = false; v.preload = 'auto';
  ['muted', 'loop', 'autoplay', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback'].forEach(function (k) { v.setAttribute(k, ''); });
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.poster = src + '.webp'; v.setAttribute('data-src', src);
  [['webm', 'video/webm'], ['mp4', 'video/mp4']].forEach(function (f) { var s = document.createElement('source'); s.src = src + '.' + f[0]; s.type = f[1]; v.appendChild(s); });
  v.addEventListener('playing', function () { if (!v._gone) b.classList.add('play'); });
  var last = v.lastChild; if (last) last.addEventListener('error', function () { if (!v._gone) _whcDrop(b, v); });   // neither format plays here: the still stays (a dropped video's own late error never touches its successor)
  return v;
}
function viHomeClipsCheck() {
  var g = _whcHost(); if (!g) return;
  var sf = _whcSurface();
  if (!sf) { g.querySelectorAll('.w-ht').forEach(function (b) { _whcDrop(b); }); return; }   // the welcome closed: free the videos
  if (sf !== 'welcome') { g.querySelectorAll('.ico video').forEach(function (v) { try { v.pause(); } catch (e) {} }); return; }
  var th = _whcTheme(), red = _whcReduced(), run = _whcInView && !document.hidden;
  g.querySelectorAll('.w-ht').forEach(function (b) {
    var ic = b.querySelector('.ico'); if (!ic || !b.dataset.type) return;
    var src = WHC_DIR + b.dataset.type + '-' + th;
    var im = ic.querySelector('img.w-ht-still');
    if (!im) {
      im = document.createElement('img'); im.className = 'w-ht-still'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
      im.addEventListener('load', function () { b.classList.add('shot'); });
      im.addEventListener('error', function () { b.classList.remove('shot'); });   // the slate stays
      ic.appendChild(im);
    }
    if (im.getAttribute('src') !== src + '.webp') { b.classList.remove('shot'); im.src = src + '.webp'; }
    var v = ic.querySelector('video');
    if (v && (red || v.getAttribute('data-src') !== src)) { _whcDrop(b); v = null; }   // reduced motion, or the theme changed
    if (red) return;
    if (!v) { if (!run) return; v = _whcVideo(b, src); ic.appendChild(v); }
    if (run) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }   // refused (low-power mode, a data saver): the still stays
    else try { v.pause(); } catch (e) {}
  });
}
(function () {
  var g = _whcHost(); if (!g) return;
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(function (es) { _whcInView = es[es.length - 1].isIntersecting; viHomeClipsCheck(); }, { threshold: [0, 0.01] }).observe(g);
  else _whcInView = true;
  document.addEventListener('visibilitychange', viHomeClipsCheck);
  try { ['welcome-overlay', 'login-overlay'].forEach(function (id) { var ov = document.getElementById(id); if (ov) new MutationObserver(viHomeClipsCheck).observe(ov, { attributes: true, attributeFilter: ['style', 'class'] }); }); } catch (e) {}
  try { new MutationObserver(viHomeClipsCheck).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}
  try { if (document.body) new MutationObserver(viHomeClipsCheck).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}   // the app's own reduced-motion setting
  try { var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)'); if (mq && mq.addEventListener) mq.addEventListener('change', viHomeClipsCheck); } catch (e) {}
  window.addEventListener('load', function () { setTimeout(viHomeClipsCheck, 0); });
})();
// tests read this; nothing in the app depends on it
window.viHomeClips = {
  info: function () {
    var g = _whcHost(), o = { inView: _whcInView, surface: _whcSurface(), theme: _whcTheme(), reduced: _whcReduced(), tiles: [] };
    if (g) g.querySelectorAll('.w-ht').forEach(function (b) {
      var v = b.querySelector('.ico video'), im = b.querySelector('.ico img.w-ht-still');
      o.tiles.push({ type: b.dataset.type, still: im ? im.getAttribute('src') : '', shot: b.classList.contains('shot'), video: v ? v.getAttribute('data-src') : '', playing: !!(v && !v.paused), t: v ? v.currentTime : 0 });
    });
    return o;
  }
};
