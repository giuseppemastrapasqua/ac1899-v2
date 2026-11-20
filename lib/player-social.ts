import { supabase } from "./supabase";
import { parseSocialUrl, type SocialPlatform } from "./player-social-validation";
export type PlayerSocialPost = {id:string;player:string;handle:string;title:string;context:string;url:string;platform:SocialPlatform;post_date:string|null;published_at:string;featured:boolean;status:"draft"|"published";verified:boolean};
export async function getPlayerSocialPosts({player,platform,page=1,featured=false,limit=12}:{player?:string;platform?:string;page?:number;featured?:boolean;limit?:number}={}) {
  let query=supabase.from("ac1899_player_social").select("*",{count:"exact"}).eq("status","published").lte("published_at",new Date().toISOString());
  if(player) query=query.eq("player",player);
  if(platform) query=query.eq("platform",platform);
  if(featured) query=query.eq("featured",true);
  const {data,error,count}=await query.order("published_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*limit,page*limit-1).abortSignal(AbortSignal.timeout(5000));
  if(error) throw new Error("Impossibile caricare i post dei calciatori");
  return {posts:((data??[]) as PlayerSocialPost[]).filter(p=>!!parseSocialUrl(p.url)),count:count??0};
}
export async function getSocialPlayers() {
  const {data,error}=await supabase.from("ac1899_player_social").select("player").eq("status","published").lte("published_at",new Date().toISOString()).order("player").limit(1000);
  if(error)throw new Error("Impossibile caricare i giocatori");
  return [...new Set((data??[]).map(p=>p.player as string))];
}
export async function getPlayerSocialPost(id:string) {
  if(!/^[0-9a-f-]{36}$/i.test(id))return null;
  const {data,error}=await supabase.from("ac1899_player_social").select("*").eq("id",id).eq("status","published").lte("published_at",new Date().toISOString()).maybeSingle();
  if(error)throw new Error("Impossibile caricare il post");
  return data && parseSocialUrl(data.url) ? data as PlayerSocialPost : null;
}
