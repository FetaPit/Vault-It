// The same card, served as ptlive.design/chrisbowsercopy: runs every check of test_chris_card.js against the ptlive build
// (own address, QR decoding to https://ptlive.design/chrisbowsercopy, /chrisbowsercopy/ asset paths, Get yours link).
require('playwright');   // the test runner sorts browser tests by this line, so this one runs in the browser shards, not the server job
process.env.PTLIVE = '1';
require('./test_chris_card.js');
