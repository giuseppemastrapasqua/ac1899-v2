export const socialPlatforms = ["Instagram", "X", "Facebook", "TikTok"] as const;
export type SocialPlatform = typeof socialPlatforms[number];
export function parseSocialUrl(raw: string): { url: string; platform: SocialPlatform; embedUrl?: string } | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    const host = u.hostname.replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "");
    if (host === "instagram.com" && /^\/(p|reel)\/[A-Za-z0-9_-]+$/.test(path))
      return {url:"https://www.instagram.com"+path+"/",platform:"Instagram",embedUrl:"https://www.instagram.com"+path+"/embed/"};
    if ((host === "x.com" || host === "twitter.com") && /^\/[A-Za-z0-9_]{1,30}\/status\/\d+$/.test(path))
      return {url:"https://x.com"+path,platform:"X"};
    if (host === "facebook.com" && /^\/[A-Za-z0-9_.-]+\/(posts|videos)\/[A-Za-z0-9_.-]+$/.test(path))
      return {url:"https://www.facebook.com"+path,platform:"Facebook"};
    if (host === "tiktok.com" && /^\/@[A-Za-z0-9_.]+\/video\/\d+$/.test(path))
      return {url:"https://www.tiktok.com"+path,platform:"TikTok"};
    return null;
  } catch { return null; }
}
export function validateSocialPost(input: Record<string, unknown>) {
  const field = (key:string,max:number) => typeof input[key]==="string" ? (input[key] as string).trim().slice(0,max) : "";
  const player=field("player",80), handle=field("handle",80), title=field("title",160), context=field("context",1800);
  const social=parseSocialUrl(field("url",1000));
  if(player.length<3 || title.length<8 || context.length<20 || !social || !/^[\p{L}\p{N} @_.-]*$/u.test(handle)) return null;
  if(input.status!=="draft" && input.status!=="published") return null;
  if(input.status==="published" && input.verified!==true) return null;
  const date=field("post_date",50);
  if(date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date || Date.parse(date)>Date.now())) return null;
  return {player,handle,title,context,url:social.url,platform:social.platform,post_date:date || null,
    status:input.status as "draft"|"published",featured:input.featured===true,verified:input.verified===true};
}
