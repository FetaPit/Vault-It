// Deck v5 visuals: every fragment has the FCA line, no investor name, no dashes.
const fs=require('fs'),d=__dirname+'/../site/pitch-eligent/v5-visuals/';let bad=0;
for(const f of fs.readdirSync(d).filter(f=>/^\d.*\.html$/.test(f))){const t=fs.readFileSync(d+f,'utf8');
 if(!/NOT REGULATED BY THE FCA\. NOT FINANCIAL ADVICE\./.test(t)){console.log('FAIL fca',f);bad++}
 if(/matt|—|–/i.test(t.replace(/<style>[\s\S]*?<\/style>/,''))){console.log('FAIL name or dash',f);bad++}}
console.log(bad?'FAILURES '+bad:'ALL PASSED');process.exit(bad?1:0);
