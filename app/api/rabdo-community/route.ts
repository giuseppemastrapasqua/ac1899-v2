import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSerieAFeed } from "../../../lib/serie-a-feed";
import type { CommunityData, CommunityFixture, CommunityQuestion } from "../../../lib/rabdo-community-types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const response = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store, max-age=0" },
});
const reject = (error: string, status = 400) => response({ error }, status);
const database = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Community storage not configured");
  return createClient(url, key, {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
};
async function identity(db: SupabaseClient, request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return { uid: null, nickname: null, admin: false };
  const { data: { user }, error } = await db.auth.getUser(token);
  if (error || !user || user.is_anonymous || !user.email_confirmed_at) return { uid:null,nickname:null,admin:false };
  const [profile, administrator] = await Promise.all([
    db.from("community_profiles").select("nickname").eq("id",user.id).maybeSingle(),
    user.email ? db.from("admins").select("id").eq("email",user.email).maybeSingle() : Promise.resolve({data:null,error:null}),
  ]);
  if (profile.error || administrator.error) throw new Error("Community identity lookup failed");
  return { uid:user.id, nickname:typeof profile.data?.nickname === "string" ? profile.data.nickname : null, admin:!!administrator.data };
}
async function currentPoll(db: SupabaseClient) {
  const { data, error } = await db.from("rabdo_polls").select("id,question,options,video_url,closes_at")
    .lte("opens_at",new Date().toISOString()).order("opens_at",{ascending:false}).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if (error) throw new Error("Poll lookup failed");
  return data;
}
async function nextFixture(): Promise<CommunityFixture | null> {
  const feed = await getSerieAFeed();
  if (!feed.fixturesAvailable) return null;
  const now=Date.now();
  const match=feed.matches.filter(m=>(m.home==="AC Milan"||m.away==="AC Milan") && !m.finished && !m.live && Number.isFinite(Date.parse(m.date)) && Date.parse(m.date)>now).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))[0];
  return match ? {id:match.id,date:match.date,home:match.home,away:match.away,open: !feed.stale && !/postpon|cancel|suspend|abandon/i.test(match.status)} : null;
}
async function getQuestions(db: SupabaseClient): Promise<CommunityQuestion[]> {
  const {data:questions,error}=await db.from("rabdo_questions").select("id,user_id,question,status,created_at").order("created_at",{ascending:false}).limit(100);
  if(error) throw new Error("Questions lookup failed");
  const items=questions??[];
  if(!items.length) return [];
  const {data:profiles,error:profileError}=await db.from("community_profiles").select("id,nickname").in("id",[...new Set(items.map(q=>q.user_id))]);
  if(profileError) throw new Error("Questions profile lookup failed");
  const names=new Map((profiles??[]).map(p=>[p.id,p.nickname]));
  return items.map(q=>({id:q.id,question:q.question,status:q.status,created_at:q.created_at,nickname:names.get(q.user_id)||"Tifoso"}));
}
export async function GET(request: Request) {
  try {
    const db=database();
    const [person,poll,fixture,rank]=await Promise.all([
      identity(db,request),currentPoll(db),nextFixture().catch(()=>null),
      db.from("rabdo_prediction_leaderboard").select("nickname,points,exact,played").order("points",{ascending:false}).order("exact",{ascending:false}).order("played",{ascending:false}).order("nickname",{ascending:true}).limit(20),
    ]);
    if(rank.error) throw new Error("Leaderboard lookup failed");
    const [totals,vote,prediction,questions]=await Promise.all([
      poll ? db.from("rabdo_poll_totals").select("choice,votes").eq("poll_id",poll.id) : Promise.resolve({data:[],error:null}),
      person.uid && poll ? db.from("rabdo_poll_votes").select("choice").eq("poll_id",poll.id).eq("user_id",person.uid).maybeSingle() : Promise.resolve({data:null,error:null}),
      person.uid && fixture ? db.from("rabdo_predictions").select("home_goals,away_goals").eq("match_id",fixture.id).eq("user_id",person.uid).maybeSingle() : Promise.resolve({data:null,error:null}),
      person.admin ? getQuestions(db) : Promise.resolve(undefined),
    ]);
    if(totals.error||vote.error||prediction.error) throw new Error("Community activity lookup failed");
    const votes:number[]=poll ? poll.options.map((_:string,i:number)=>Number(totals.data?.find(row=>row.choice===i)?.votes??0)) : [];
    const result:CommunityData={
      poll:poll ? {...poll,open:Date.parse(poll.closes_at)>Date.now(),votes,total:votes.reduce((a,b)=>a+b,0)} : null,
      fixture,leaderboard:rank.data??[],account:!!person.uid&&!!person.nickname,nickname:person.nickname,
      vote:vote.data?.choice??null,prediction:prediction.data?{home:prediction.data.home_goals,away:prediction.data.away_goals}:null,
      admin:person.admin,questions,
    };
    return response(result);
  } catch(e) { console.error("[rabdo-community] read failed", e instanceof Error ? e.message : "unknown"); return reject("Community temporaneamente non disponibile. Riprova tra poco.",503); }
}
export async function POST(request:Request) {
  try {
    if (!request.headers.get("content-type")?.includes("application/json")) return reject("Formato non valido.",415);
    if (Number(request.headers.get("content-length")||0)>10000) return reject("Richiesta troppo grande.",413);
    const raw=await request.text(); if(raw.length>10000) return reject("Richiesta troppo grande.",413);
    let b:Record<string,unknown>; try { b=JSON.parse(raw); if(!b||typeof b!=="object"||Array.isArray(b)) return reject("Richiesta non valida."); } catch {return reject("Richiesta non valida.");}
    const db=database(), person=await identity(db,request);
    if(!person.uid) return reject("Accedi con il tuo account confermato per partecipare.",401);
    if(b.action==="publish-poll" || b.action==="question-status") {
      if(!person.admin) return reject("Operazione riservata alla redazione.",403);
      if(b.action==="publish-poll"){
        const question=typeof b.question==="string"?b.question.trim():"";
        const options=Array.isArray(b.options)?b.options.map(x=>typeof x==="string"?x.trim():""):[];
        const days=Number(b.days);
        const video=typeof b.video==="string"?b.video.trim():"";
        if(question.length<5||question.length>240||options.length<2||options.length>5||options.some(x=>x.length<1||x.length>100)||new Set(options.map(x=>x.toLowerCase())).size!==options.length||!Number.isInteger(days)||days<1||days>30) return reject("Controlla domanda, opzioni e durata.");
        if(video&&!/^https:\/\/(?:youtu\.be\/[A-Za-z0-9_-]{11}|www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11})$/.test(video)) return reject("Inserisci un link YouTube valido.");
        const {error}=await db.from("rabdo_polls").insert({id:crypto.randomUUID(),question,options,video_url:video||null,closes_at:new Date(Date.now()+days*86400000).toISOString()});
        if(error) throw new Error("Poll publication failed");
        return response({ok:true,message:"Sondaggio pubblicato."});
      }
      if(typeof b.id!=="string"||!["new","read","selected"].includes(String(b.status))) return reject("Stato non valido.");
      const {error}=await db.from("rabdo_questions").update({status:b.status}).eq("id",b.id);
      if(error) throw new Error("Question update failed");
      return response({ok:true,message:"Stato aggiornato."});
    }
    if(!person.nickname) return reject("Completa il profilo community prima di partecipare.",403);
    if(b.action==="vote"){
      const poll=await currentPoll(db);
      if(!poll||poll.id!==b.pollId||Date.parse(poll.closes_at)<=Date.now()) return reject("Questo sondaggio è chiuso.",409);
      const choice=b.choice;
      if(typeof choice!=="number"||!Number.isInteger(choice)||choice<0||choice>=poll.options.length) return reject("Seleziona un’opzione valida.");
      const {error}=await db.from("rabdo_poll_votes").insert({poll_id:poll.id,user_id:person.uid,choice});
      if(error?.code==="23505") return reject("Hai già votato questo sondaggio.",409);
      if(error) throw new Error("Vote write failed");
      return response({ok:true,message:"Voto registrato!"});
    }
    if(b.action==="predict"){
      const fixture=await nextFixture();
      if(!fixture||fixture.id!==b.matchId||!fixture.open||Date.parse(fixture.date)<=Date.now()) return reject("Pronostici chiusi o calendario non aggiornato.",409);
      const home=b.home, away=b.away;
      if(typeof home!=="number"||typeof away!=="number"||!Number.isInteger(home)||!Number.isInteger(away)||home<0||home>20||away<0||away>20) return reject("Inserisci un risultato valido (0–20 gol).");
      const {error}=await db.from("rabdo_predictions").insert({match_id:fixture.id,user_id:person.uid,kickoff:fixture.date,home_goals:home,away_goals:away});
      if(error?.code==="23505") return reject("Hai già salvato il tuo pronostico.",409);
      if(error) throw new Error("Prediction write failed");
      return response({ok:true,message:"Pronostico registrato!"});
    }
    if(b.action==="ask"){
      const question=typeof b.question==="string"?b.question.trim():"";
      if(question.length<10||question.length>500) return reject("Scrivi una domanda tra 10 e 500 caratteri.");
      const {count,error:countError}=await db.from("rabdo_questions").select("id",{count:"exact",head:true}).eq("user_id",person.uid).gte("created_at",new Date(Date.now()-86400000).toISOString());
      if(countError) throw new Error("Question rate check failed");
      if((count??0)>=3) return reject("Puoi inviare al massimo tre domande ogni 24 ore.",429);
      const {error}=await db.from("rabdo_questions").insert({user_id:person.uid,question});
      if(error) throw new Error("Question write failed");
      return response({ok:true,message:"Domanda inviata alla redazione. Grazie!"});
    }
    return reject("Operazione non valida.");
  } catch(e) { console.error("[rabdo-community] write failed",e instanceof Error?e.message:"unknown"); return reject("Non siamo riusciti a salvare. Riprova tra poco.",503); }
}
