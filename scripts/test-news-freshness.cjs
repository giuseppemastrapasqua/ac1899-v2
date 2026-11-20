const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');const ex={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/news-freshness.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:ex,Intl,Date});
const check=ex.isCurrentNewsWindow,at=Date.parse('2026-11-20T11:15:00+01:00');
assert.equal(check('2026-11-20T11:10:00+01:00',at),true);assert.equal(check('2026-11-20T11:15:00+01:00',at),true);assert.equal(check('2026-11-20T11:09:59+01:00',at),false);assert.equal(check('2026-11-20T11:15:01+01:00',at),false);assert.equal(check('2026-11-19T11:14:00+01:00',at),false);assert.equal(check('2026-11-20',at),false);assert.equal(check('invalid',at),false);
assert.equal(check('2026-11-19T23:59:00+01:00',Date.parse('2026-11-20T00:02:00+01:00')),false);
console.log('8 checks passed: exact five-minute window, source day in Rome, unknown times and future dates.');
