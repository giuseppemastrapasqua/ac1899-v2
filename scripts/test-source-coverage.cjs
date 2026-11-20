const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const playerExports={};vm.runInNewContext(compile('lib/player-news-sources.ts'),{exports:playerExports});
async function run(failHost,scope="Tutte"){
 const searches=[];let report;
 const chain={select(){return this},order(){return this},limit(){return Promise.resolve({data:[],error:null})}};
 const exports={};
 vm.runInNewContext(compile('lib/local-news.ts'),{exports,URL,URLSearchParams,AbortSignal,Date,Set,Map,process:{env:{NEXT_PUBLIC_SUPABASE_URL:'https://example.invalid',SUPABASE_SERVICE_ROLE_KEY:'test'}},console:{info(){},warn(){},error(){}},require:n=>{
 if(n==='@supabase/supabase-js')return {createClient:()=>({from:()=>chain})};
 if(n==='next/cache')return {unstable_cache:f=>f};
 if(n==='openai')return {default:class{}};
 if(n==='./player-news-sources')return playerExports;
 if(n==='./milan-squad')return {milanSquad:[]};
 if(n==='./acmilan-news')return {getOfficialMilanNews:async()=>[]};
 if(n==='./news-freshness')return {newsWindowMs:300000,isCurrentNewsWindow:()=>false};
 if(n==='./news-scan-scope')return {newsScanScopeAt:()=> 'Estero'};
 if(n==='./publisher-article')return {resolvePublisherArticle:async()=>undefined,readPublisherText:r=>r.text(),readPublisherPage:async()=>undefined};
 if(n==='./article-text')return {extractArticleText:()=>''};
 if(n==='./api-football')return {getMilanLiveNews:async()=>[]};
 return require(n);
 },fetch:async (url,options)=>{assert.equal(options.cache,"no-store","Acquisition must bypass persistent cache: "+url);const parsed=new URL(url);if(parsed.hostname==='news.google.com'){const q=parsed.searchParams.get('q');searches.push(q);if(failHost&&q.includes('site:'+failHost+' '))return {ok:false,status:503};}return {ok:true,text:async()=>'<rss><channel></channel></rss>'};}});
 const configured=exports.approvedSourceSearches();
 for(const name of ["TuttoMercatoWeb","MilanNews","Pianeta Milan","AC Milan","Radio Rossonera"])assert.equal(exports.isForeignNewsSource(name),false,name);
 await exports.getLocalNews({ingest:true,scanScope:scope,onReport:r=>report=r});
 for(const source of configured){const expected=scope==='Tutte'||(exports.isForeignNewsSource(source.source)?'Estero':'Italia')===scope;assert.equal(searches.filter(q=>q.includes('site:'+source.host+' ')).length,expected?1:0,source.host);assert.equal(report.sourceChecks.some(r=>r.host===source.host),expected);}
 assert.equal(report.scanScope,scope);
 for(const group of playerExports.playerNewsSources)for(const [host] of group.outlets)assert.ok(configured.some(s=>s.host===host));
 for(const host of ['fotospor.com.tr','fanatik.com.tr','aspor.com.tr']){const source=configured.find(s=>s.host===host);assert.ok(source,host);assert.equal(source.country,'TR');}
 for(const host of ['sportico.com','nbcsports.com','frontofficesports.com'])assert.equal(configured.find(s=>s.host===host).country,'US');
 assert.equal(configured.find(s=>s.host==='marca.com').locale,'es-ES');
 assert.ok(configured.length>60);assert.equal(new Set(configured.map(s=>s.host)).size,configured.length);
 if(failHost)assert.ok(report.sourceChecks.some(r=>r.host===failHost&&r.status==='error'));
 return configured.length;
}
(async()=>{const count=await run();await run('lequipe.fr');await run(null,'Estero');await run(null,'Italia');console.log(count+' hosts individually queried; all player sources included; failures reported; no publications.');})().catch(e=>{console.error(e);process.exit(1)});
