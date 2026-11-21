import { createClient } from "@supabase/supabase-js";
export type FanArticle = { id:string;title:string;summary:string;body:string;image_url:string;author_name:string;published_at:string;updated_at:string };
export type FanDraft = Omit<FanArticle,"author_name"> & {author_id:string;status:"draft"|"pending"|"changes_requested"|"published";review_note:string;version:number};
export const fanStatuses = {draft:"Bozza",pending:"In attesa di Rabdo",changes_requested:"Da rivedere",published:"Pubblicato"};
export function paragraphs(text:string) { return text.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean); }
// Anonymous request client keeps public reads separate from author sessions.
function publicDb(){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,cache:"no-store"})}});}
export async function getFanArticles(page=1,limit=12) {
 const {data,error,count}=await publicDb().from("ac1899_fan_published").select("*",{count:"exact"}).order("published_at",{ascending:false}).order("id").range((page-1)*limit,page*limit-1).abortSignal(AbortSignal.timeout(6000));
 if(error)throw new Error("Articoli dei tifosi momentaneamente non disponibili");
 return {articles:(data??[]) as FanArticle[],count:count??0};
}
export async function getFanArticle(id:string) {
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id))return null;
 const {data,error}=await publicDb().from("ac1899_fan_published").select("*").eq("id",id).maybeSingle();
 if(error)throw new Error("Articolo momentaneamente non disponibile");
 return data as FanArticle|null;
}
