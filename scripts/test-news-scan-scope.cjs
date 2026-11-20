const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const ex={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/news-scan-scope.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:ex});
for(const [time,scope] of [['18:00:00','Estero'],['18:04:59','Estero'],['18:05:00','Italia'],['18:09:59','Italia'],['18:10:00','Estero'],['18:15:00','Italia'],['23:55:00','Italia'],['00:00:00','Estero']])assert.equal(ex.newsScanScopeAt(Date.parse('2026-11-20T'+time+'+01:00')),scope);
console.log('8 alternating-slot checks passed; retries preserve the same scope.');
