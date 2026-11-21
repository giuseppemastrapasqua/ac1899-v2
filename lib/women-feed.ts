import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { parseWomenFeed, type WomenFeed } from "./women-feed-parser";
export type { WomenFeed } from "./women-feed-parser";
function db() { return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}}); }
const id="serie-a-women-2026";
export async function refreshWomenFeed() {
  const attempted=new Date().toISOString();
  try {
    const pages=await Promise.all(["classifiche","calendario"].map(async section=>{
      const r=await fetch(`https://www.acmilan.com/it/stagione/2026/${section}/serie-a-femminile`,{cache:"no-store",signal:AbortSignal.timeout(15000)});
      if(!r.ok) throw new Error("Women source unavailable"); return r.text();
    }));
    const payload=parseWomenFeed(pages[0],pages[1]);
    const {error}=await db().from("ac1899_sport_snapshot").upsert({id,payload,last_attempt_at:attempted,last_success_at:payload.checkedAt,last_error:null});
    if(error) throw new Error("Women storage write failed"); return payload;
  } catch(e) { await db().from("ac1899_sport_snapshot").update({last_attempt_at:attempted,last_error:"Women source refresh failed"}).eq("id",id);throw e; }
}
export const getWomenFeed=cache(async():Promise<WomenFeed|null>=>{
  const {data}=await db().from("ac1899_sport_snapshot").select("payload,last_error").eq("id",id).maybeSingle();
  if(!data?.payload) return null;
  return {...data.payload,stale:!!data.last_error||Date.now()-Date.parse(data.payload.checkedAt)>180000};
});
