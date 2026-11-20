import {createClient} from "@supabase/supabase-js";
import {requireAdmin} from "../../../../lib/require-admin";
import {isForeignNewsSource} from "../../../../lib/local-news";
export async function GET(request:Request){
 const denied=await requireAdmin(request);if(denied)return denied;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return Response.json({error:"Archivio non disponibile"},{status:503});
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const now=Date.now(), day=(v:number)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(v);
 const [queue,archive]=await Promise.all([
  db.from('ac1899_news_queue').select('id,candidate').gte('candidate->story->>date',new Date(now-36*3600000).toISOString()).order('id').limit(1000),
  db.from('ac1899_news_archive').select('id,story').order('published_at',{ascending:false}).limit(1000),
 ]);
 if(queue.error||archive.error)return Response.json({error:"Caricamento non riuscito"},{status:503});
 const published=new Set(archive.data.map(r=>r.id)),publishedUrls=new Set(archive.data.map(r=>r.story?.coverSource).filter(Boolean));
 const rows=(queue.data??[]).flatMap(({id,candidate:c})=>{
  const s=c?.story;if(!s||!Number.isFinite(Date.parse(s.date))||day(Date.parse(s.date))!==day(now))return [];
  const sourceUrl=typeof s.coverSource==='string'&&s.coverSource.startsWith('https://')?s.coverSource:null;
  const status=published.has(id)||(sourceUrl&&publishedUrls.has(sourceUrl))?'published':c.editorial?.status==='ready'?'ready':c.editorial?.status==='held'?'held':'new';
  return [{id,title:c.editorial?.title||s.title,source:s.source,date:s.date,foreign:s.edition==='Estero'||isForeignNewsSource(s.source),status,sentAt:c.editorial?.sentAt??null,reason:c.editorial?.reason??null,body:Array.isArray(c.editorial?.body)?c.editorial.body:[],context:typeof c.context==='string'?c.context:'',sourceUrl,category:s.category}];
 }).sort((a,b)=>Number(b.foreign)-Number(a.foreign)||Date.parse(b.date)-Date.parse(a.date));
 return Response.json({rows,checkedAt:new Date(now).toISOString(),limited:queue.data.length===1000},{headers:{'Cache-Control':'private, no-store'}});
}
