const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const policy={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/news-source-policy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:policy,Date,Map,Set});
const review={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/news-review-policy.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:review});
const source=ts.transpileModule(fs.readFileSync('lib/news-editorial-delivery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const freshExports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/news-freshness.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:freshExports,Intl,Date});
async function run({key=true,fail=false,duplicate=false,sent=false,age=60000,held=false,notified=false,recover=false,competition=false,scope="Italia",sourceName="Sky Sport",history=[],alternatives=[],published=false}={}) {
 const row={id:'candidate',candidate:{story:{id:'candidate',title:'Milan nuova notizia',date:new Date(Date.now()-age).toISOString(),source:sourceName,coverSource:'https://sport.sky.it/article',body:[]},context:'x'.repeat(600),...(sent?{editorial:{status:'ready',title:'Testo',body:['Testo articolo verificato'],version:'abc',sentAt:'2026-11-19'}}:{})}};
 if(held) { row.candidate.context='short'; row.candidate.editorial={status:'held',reason:'Fonte integrale insufficiente: verifica redazionale necessaria',...(notified?{verificationNotifiedAt:new Date().toISOString()}:{})}; }
 const rows=competition?[{id:'blocked-foreign',candidate:{story:{...row.candidate.story,id:'blocked-foreign',edition:'Estero',date:new Date(Date.now()-30*60000).toISOString()},context:'short',editorial:{status:'held',reason:'Fonte integrale insufficiente: verifica redazionale necessaria'}}},row]:[row];
 rows.push(...history,...alternatives);
 const archive=published?[{id:row.id,story:{...row.candidate.story,automaticallyPublished:true,title:'Articolo già online',date:new Date(Date.now()-500).toISOString(),body:['Paragrafo originale già pubblicato.']}}]:[];
 let emails=0,writes=[],lastEmail;
 function query(table){return {select(){return this},gte(){return this},order(){return this},limit(){return Promise.resolve({data:table==='ac1899_news_queue'?rows:archive,error:null})},update(payload){return {eq:async(k,id)=>{writes.push({...payload,id});return {error:null}}}}}}
 const exports={};vm.runInNewContext(source,{exports,require:n=>n==='./news-review-policy'?review:n==='./news-source-policy'?policy:n==='./news-scan-scope'?{newsScanScopeAt:()=> 'Italia'}:n==='./publisher-article'?{resolvePublisherArticle:async()=>undefined}:n==='@supabase/supabase-js'?{createClient:()=>({from:query})}:n==='./news-freshness'?freshExports:n==='./local-news'?{approvedSourceSearches:()=>[],isForeignNewsSource:()=>false,articleContext:async(u,c)=>c,generateBrief:async()=>duplicate?{duplicateOf:'existing'}:{title:'Titolo originale',body:['Paragrafo originale sufficientemente completo.']}}:require(n),process:{env:{NEXT_PUBLIC_SUPABASE_URL:'https://test.invalid',SUPABASE_SERVICE_ROLE_KEY:'test',AC1899_EDITORIAL_EMAIL:'editor@example.com',...(key?{RESEND_API_KEY:'test'}:{})}},console:{error(){}},Intl,URL,AbortSignal,fetch:async(url,init)=>{emails++;lastEmail=JSON.parse(init.body);assert.ok(init.headers['Idempotency-Key']);assert.equal(JSON.parse(init.body).to[0],'editor@example.com');assert.ok(JSON.parse(init.body).html.includes('Pubblicazione fonte:'));if(age>300000)assert.ok(JSON.parse(init.body).subject.includes('RECUPERATA'));return {ok:!fail,status:fail?500:200}}});
 const result=await exports.deliverEditorialDrafts(Date.now(),recover?[row.id]:[],scope);return {result,emails,writes,row,lastEmail};
}
(async()=>{
 let r=await run();assert.equal(r.result.sent,1);assert.ok(r.row.candidate.editorial.sentAt);
 r=await run({fail:true});assert.equal(r.result.sent,0);assert.equal(r.result.failed,1);assert.equal(r.row.candidate.editorial.sentAt,undefined);
 r=await run({key:false});assert.equal(r.emails,0);assert.equal(r.result.mailConfigured,false);
 r=await run({duplicate:true});assert.equal(r.emails,0);assert.equal(r.result.duplicates,1);
 r=await run({sent:true});assert.equal(r.emails,0);r=await run({age:6*60*1000});assert.equal(r.emails,1);assert.equal(r.result.pending,1);r=await run({age:-60000});assert.equal(r.emails,0);r=await run({age:61*60000});assert.equal(r.emails,0);r=await run({age:61*60000,recover:true});assert.equal(r.emails,1);r=await run({age:26*60*60*1000});assert.equal(r.emails,0);
 r=await run({held:true});assert.equal(r.emails,0);assert.equal(r.result.sent,0);assert.equal(r.row.candidate.editorial.verificationNotifiedAt,undefined);
 r=await run({held:true,notified:true});assert.equal(r.emails,0);
 r=await run({held:true,fail:true});assert.equal(r.result.failed,0);assert.equal(r.emails,0);assert.equal(r.row.candidate.editorial.verificationNotifiedAt,undefined);
 r=await run({held:true,age:6*60*1000});assert.equal(r.emails,0);
 r=await run({held:true,age:6*60*1000,recover:true});assert.equal(r.emails,0);
 r=await run({competition:true});assert.equal(r.writes[0].id,'candidate');assert.equal(r.emails,1);
 r=await run({scope:'Estero'});assert.equal(r.emails,0);
 r=await run({sourceName:'MilanNews',history:[1,2].map(i=>({id:'old'+i,candidate:{story:{id:'old'+i,title:'Previous '+i,date:new Date(Date.now()-120000).toISOString(),source:'MilanNews',body:[]},context:'',editorial:{status:'ready',title:'Previous '+i,body:['Previous article.'],sentAt:new Date(Date.now()-120000).toISOString()}}}))});assert.equal(r.emails,0);assert.equal(r.result.deferredBySource.MilanNews,1);
 r=await run({published:true,scope:'Estero'});assert.equal(r.emails,1);assert.ok(r.lastEmail.subject.startsWith('[PUBBLICATA]'));assert.ok(r.lastEmail.text.includes('https://ac1899.it/news/lettura/candidate'));
 r=await run({published:true,sent:true});assert.equal(r.emails,0);
 console.log('Delivery checks passed: delivery, retry, missing key, duplicates, already sent; no archive writes.');
})().catch(e=>{console.error(e);process.exit(1)});
