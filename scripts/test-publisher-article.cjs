const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const code=ts.transpileModule(fs.readFileSync('lib/publisher-article.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function moduleWith(fetch){const exports={};vm.runInNewContext(code,{exports,URL,AbortSignal,TextDecoder,fetch});return exports;}
const title='Milan prepara nuova offerta per il centrocampista francese';
const ex=moduleWith(()=>{throw Error('unexpected fetch')});
assert.equal(ex.findPublisherArticle('<a href="/sport/milan-offerta">'+title+'</a>',title,'example.com'),'https://example.com/sport/milan-offerta');
assert.equal(ex.findPublisherArticle('<a href="https://evil.test/article">'+title+'</a>',title,'example.com'),undefined);
assert.equal(ex.findPublisherArticle('<a href="https://example.com.evil.test/article">'+title+'</a>',title,'example.com'),undefined);
assert.equal(ex.findPublisherArticle('<a href="/different">Milan cambia allenatore domani</a>',title,'example.com'),undefined);
assert.equal(ex.publisherUrl('https://user:secret@example.com/a','example.com'),undefined);
assert.equal(ex.publisherUrl('http://example.com/a','example.com'),undefined);
assert.equal(ex.findPublisherArticle('<item><title><![CDATA['+title+']]></title><link>https://example.com/a</link></item>',title,'example.com'),'https://example.com/a');
(async()=>{
 let calls=[];
 const m=moduleWith(async(url,opts)=>{calls.push(url);assert.equal(opts.cache,'no-store');return {ok:true,status:200,text:async()=>calls.length===1?'<link rel="alternate" type="application/rss+xml" href="/feed.xml">':'<item><title>'+title+'</title><link>https://example.com/article</link></item>'};});
 assert.equal(await m.resolvePublisherArticle('example.com',title),'https://example.com/article');assert.equal(calls.length,2);
 let n=0;const blocked=moduleWith(async()=>{n++;return {status:302,headers:{get:()=> 'https://evil.test/private'}};});assert.equal(await blocked.resolvePublisherArticle('example.com',title),undefined);assert.equal(n,1);
 const latin=await ex.readPublisherText({headers:{get:()=> 'text/xml; charset=ISO-8859-1'},arrayBuffer:async()=>Uint8Array.from([0x4d,0x69,0x6c,0xe3,0x6f]).buffer});assert.equal(latin,'Milão');
 const long=moduleWith(async()=>({ok:true,status:200,text:async()=>' '.repeat(1600000)+'<a href="/article">'+title+'</a>'}));
 assert.equal(await long.resolvePublisherArticle('example.com',title),'https://example.com/article');
 const sections=moduleWith(async u=>({ok:true,status:200,text:async()=>u==='https://example.com/'?'<a href="/italia">Italia</a><a href="https://evil.test/section">Milan</a>':'<a href="/article">'+title+'</a>'}));
 assert.equal(await sections.resolvePublisherArticle('example.com',title),'https://example.com/article');
 console.log('10 checks passed: exact publisher title, unrelated article rejection, allowed hosts, HTTPS, credentials, RSS fallback, no-store, external redirect rejection.');
})().catch(e=>{console.error(e);process.exit(1)});
