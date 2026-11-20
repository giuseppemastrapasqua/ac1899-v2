import {createClient} from "@supabase/supabase-js";
import {requireAdmin} from "../../../../lib/require-admin";
import {validateSocialPost} from "../../../../lib/player-social-validation";
function client(request:Request){return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{global:{headers:{Authorization:request.headers.get("authorization")!}},auth:{persistSession:false,autoRefreshToken:false}});}
export async function GET(request:Request){const denied=await requireAdmin(request);if(denied)return denied;const {data,error}=await client(request).from("ac1899_player_social").select("*").order("created_at",{ascending:false}).limit(200);return error?Response.json({error:"Caricamento non riuscito"},{status:500}):Response.json({posts:data});}
async function save(request:Request,update:boolean){const denied=await requireAdmin(request);if(denied)return denied;
 try{const raw=await request.text();if(raw.length>12000)return Response.json({error:"Contenuto troppo lungo"},{status:413});const input=JSON.parse(raw);const value=validateSocialPost(input);if(!value)return Response.json({error:"Controlla giocatore, titolo, contesto, link del post e verifica dell’autore."},{status:400});
 const db=client(request);let previous:{published_at:string|null}|null=null;
 if(update){if(typeof input.id!=="string"||!/^[0-9a-f-]{36}$/i.test(input.id))return Response.json({error:"Post non valido"},{status:400});const {data,error}=await db.from("ac1899_player_social").select("published_at").eq("id",input.id).maybeSingle();if(error||!data)return Response.json({error:"Post non trovato"},{status:404});previous=data;}
 const row={...value,published_at:value.status==="published"?(previous?.published_at??new Date().toISOString()):null,updated_at:new Date().toISOString()};
 const result=update?await db.from("ac1899_player_social").update(row).eq("id",input.id).select("*").single():await db.from("ac1899_player_social").insert(row).select("*").single();
 if(result.error)return Response.json({error:result.error.code==="23505"?"Questo post è già nella raccolta.":"Salvataggio non riuscito."},{status:result.error.code==="23505"?409:500});return Response.json({post:result.data});
 }catch{return Response.json({error:"Richiesta non valida o connessione non disponibile."},{status:400});}}
export async function POST(request:Request){return save(request,false);}
export async function PUT(request:Request){return save(request,true);}
