// Resolve indexed titles through the publisher's own public links, never an invented slug.
const plain = (value: string) => value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ").replace(/&(?:amp|quot|apos|nbsp|#39);/g,v=>({"&amp;":"&","&quot;":'"',"&apos;":"'","&nbsp;":" ","&#39;":"'"}[v]!)).replace(/\s+/g," ").trim();
const normalized = (value:string) => plain(value).normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
export function publisherUrl(value:string,host:string,base = "https://"+host+"/"):string|undefined {
 try { const url=new URL(value.replace(/&amp;/g,"&"),base);
   if(url.protocol!=="https:" || url.username || url.password || url.port || !(url.hostname===host || url.hostname.endsWith("."+host))) return;
   if(!url.pathname || url.pathname==="/" || /\.(?:jpg|png|pdf|xml)$/i.test(url.pathname)) return;
   url.hash=""; return url.href;
 } catch { return; }
}
function titleMatches(a:string,b:string) {
 const x=normalized(a),y=normalized(b);
 // Exact title match avoids mistaking related articles for the indexed story.
 return x.length>=20 && (x===y || (y.startsWith(x+" ") && y.length<=x.length+60));
}
export function publisherArticleLinks(html:string,host:string,matches:(title:string)=>boolean,limit=2) {
 const links=new Map<string,{url:string;title:string}>();
 for(const [,attrs,body] of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a>/gi)) {
  const href=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];if(!href)continue;
  const title=plain(attrs.match(/\b(?:title|aria-label)=["']([^"']+)["']/i)?.[1] || body);
  if(title.length<25 || title.length>240 || !matches(title))continue;
  const url=publisherUrl(href,host);if(!url)continue;
  // Navigation and topic pages have no source timestamp; never make candidates from them.
  if(/\/(?:tag|tags|saber-mais|topic|topics|author|autori|search|ricerca)\//i.test(new URL(url).pathname))continue;
  links.set(url,{url,title});if(links.size>=limit)break;
 }
 return [...links.values()];
}
export function findPublisherArticle(html:string,title:string,host:string,base="https://"+host+"/"):string|undefined {
 for(const [,item] of html.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
  const name=item.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const url=item.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i)?.[1];
  if(name && url && titleMatches(title,name)) { const link=publisherUrl(plain(url),host,base);if(link)return link; }
 }
 for(const [,json] of html.matchAll(/<script\b[^>]*(?:type=["']application\/ld\+json["']|id=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/gi)) {
  try {
   let remaining=10000;
   const visit=(value:unknown,depth=0):string|undefined => {
    if(!value || typeof value!=="object" || depth>15 || --remaining<0)return;
    if(Array.isArray(value)){for(const entry of value){const found=visit(entry,depth+1);if(found)return found;}return;}
    const record=value as Record<string,unknown>;
    const name=record.headline ?? record.title ?? record.name;
    if(typeof name==="string" && titleMatches(title,name)) {
     for(const key of ["url","canonicalUrl","link","@id"])if(typeof record[key]==="string") { const found=publisherUrl(record[key] as string,host,base);if(found)return found; }
    }
    for(const entry of Object.values(record)){const found=visit(entry,depth+1);if(found)return found;}
   };
   const found=visit(JSON.parse(json));if(found)return found;
  } catch { /* Invalid structured data is not an article link. */ }
 }
 for(const [,attrs,body] of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a>/gi)) {
  const href=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];if(!href)continue;
  const label=attrs.match(/\b(?:title|aria-label)=["']([^"']+)["']/i)?.[1];
  const alt=body.match(/<img\b[^>]*alt=["']([^"']+)["']/i)?.[1];
  if(!titleMatches(title,body) && !(label && titleMatches(title,label)) && !(alt && titleMatches(title,alt)))continue;
  const link=publisherUrl(href,host,base);if(link)return link;
 }
}
export async function readPublisherText(response:Response):Promise<string> {
 const charset=response.headers?.get("content-type")?.match(/charset=([\w-]+)/i)?.[1];
 if(charset && /^(?:iso-8859-1|latin1|windows-1252)$/i.test(charset)) return new TextDecoder(charset).decode(await response.arrayBuffer());
 return response.text();
}
export async function readPublisherPage(url:string,host:string):Promise<string|undefined> {
 const response=await fetch(url,{cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(3000)});
 if(response.status>=300 && response.status<400){
  const location=response.headers.get("location");if(!location)return;
  const target=new URL(location,url);
  if(target.protocol!=="https:" || target.username || target.password || target.port || !(target.hostname===host || target.hostname.endsWith("."+host)))return;
  const redirected=await fetch(target.href,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000)});
  return redirected.ok ? (await readPublisherText(redirected)).slice(0,5000000) : undefined;
 }
 return response.ok ? (await readPublisherText(response)).slice(0,5000000) : undefined;
}
export async function resolvePublisherArticle(host:string,title:string):Promise<string|undefined> {
 // A title often leaves the front page before Google indexes it. Follow the
 // publisher's own Milan/Italy section as well as its advertised RSS feed.
 const root="https://"+host+"/";
 try {
  const html=await readPublisherPage(root,host);if(!html)return;
  const found=findPublisherArticle(html,title,host);if(found)return found;
  const fallbacks=new Set<string>();
  const tag=[...html.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).find(x=>/type=["']application\/(?:rss|atom)\+xml["']/i.test(x));
  const href=tag?.match(/href=["']([^"']+)["']/i)?.[1];
  if(href) {
   const feed=new URL(href.replace(/&amp;/g,"&"),root);
   if(feed.protocol==="https:" && !feed.username && !feed.password && !feed.port && (feed.hostname===host || feed.hostname.endsWith("."+host)))fallbacks.add(feed.href);
  }
  const sections:[number,string][]=[];
  for(const [,attrs,body] of html.matchAll(/<a\b([^>]*?)>([\s\S]*?)<\/a>/gi)) {
   const label=normalized(body),href=attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
   if(!href || !/^(?:ac milan|milan|italia|italy|italie|internacional|international)$/.test(label))continue;
   const link=publisherUrl(href,host,root);
   if(link && !/\/(?:detalhe|noticias|news|article)\//i.test(new URL(link).pathname))sections.push([/milan/.test(label)?0:/itali/.test(label)?1:2,link]);
  }
  for(const [,link] of sections.sort((a,b)=>a[0]-b[0])) {fallbacks.add(link);if(fallbacks.size>=2)break;}
  // Two public, same-publisher fallbacks maximum; no guessed article URLs.
  const pages=await Promise.allSettled([...fallbacks].slice(0,2).map(async url=>{
   const page=await readPublisherPage(url,host);return page?findPublisherArticle(page,title,host,url):undefined;
  }));
  return pages.flatMap(result=>result.status==="fulfilled" && result.value?[result.value]:[])[0];
 } catch { return; }
}
