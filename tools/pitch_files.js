// The investor deck files, no longer published (owner, 1 Jan 2027: old ask and old prices). The sources stay in site/pitch-eligent.
// Only the deck tests and the PDF export tools use this list: addDecks() copies the decks into a throwaway build, never into dist/ for Cloudflare.
const fs = require('fs'), path = require('path');
const SRC = 'site/pitch-eligent/';
const pages = { 'index.html': 'pitch-Eligent', 'presenter.html': 'pitch-Eligent-presenter', 'answers.html': 'pitch-Eligent-answers', 'alternate.html': 'pitch-Alternate' };
const assets = ['house-build.mp4', 'house-still.jpg', 'nw3d-live.js', 'live-nw.jpg', 'live-trk.jpg', 'logo-full.png', 'logo-mid.png', 'founder.jpg', 'Vault-It-alternate-deck-Dec-2026.pdf',
  'fonts/chakra-petch-400.woff2', 'fonts/chakra-petch-700.woff2', 'fonts/chakra-petch-figures-700.woff2', 'house-poster.jpg', 'clip-app.mp4', 'clip-app.jpg', 'sam-persona.svg'];
const DECKS = Object.entries(pages).flatMap(([f, n]) => [[SRC + f, n + '.html'], [SRC + f, n.toLowerCase() + '.html']]).concat(assets.map((a) => [SRC + 'pitch/' + a, 'pitch/' + a]));
function addDecks(dist) {
  for (const [from, to] of DECKS) {
    const out = path.join(dist, 'landing', to); fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(path.join(__dirname, '..', from), out);
  }
}
module.exports = { DECKS, addDecks };
