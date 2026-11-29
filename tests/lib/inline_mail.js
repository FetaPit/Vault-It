// Edge-function tests compile one index.ts on its own, so the shared mail adapter is pasted in where it is imported.
const fs = require('fs'), path = require('path');
const MAIL = path.join(__dirname, '../../supabase/functions/_shared/mail.ts');
module.exports = (src) => {
  const body = fs.readFileSync(MAIL, 'utf8').replace(/^export /gm, '');
  return src.replace(/import \{[^}]*\} from '\.\.\/_shared\/mail\.ts'\n/, body + '\n');
};
module.exports.MAIL = MAIL;
