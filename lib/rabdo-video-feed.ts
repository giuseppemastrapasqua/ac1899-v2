import { supabase } from "./supabase";

export type RabdoVideo = {
  href: string;
  image: string;
  category: string;
  title: string;
  publishedAt?: string;
};

function youtubeId(href: string): string | undefined {
  try {
    const url = new URL(href);
    if (url.protocol !== "https:") return;
    let id: string | null | undefined;
    if (url.hostname === "youtu.be") id = url.pathname.split("/")[1];
    if (["www.youtube.com", "youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (/^\/(shorts|live|embed)\//.test(url.pathname)) id = url.pathname.split("/")[2];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : undefined;
  } catch { return; }
}

const ownCreators = new Set(["rabdo", "rabdoac1899", "ac1899itrabdo", "rabdoac1899it", "rabdomante", "rabdomanterossonero"]);
const creatorKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

// Reuse the editorial video archive. Never display videos from other creators
// as RABDO releases, and never label a future publication as new.
export async function getRabdoVideos(base: RabdoVideo[], now: number): Promise<RabdoVideo[]> {
  const entries = new Map<string, RabdoVideo>();
  for (const video of base) {
    const id = youtubeId(video.href);
    if (id) entries.set(id, video);
  }
  try {
    const { data } = await supabase.from("creator_videos")
      .select("creator,title,youtube_url,published_at,category")
      .or("creator.ilike.%rabdo%,creator.ilike.%rabdomante%")
      .order("published_at", { ascending: false }).limit(50)
      .abortSignal(AbortSignal.timeout(2500));
    const seen = new Set<string>();
    for (const row of data ?? []) {
      if (typeof row.youtube_url !== "string" || typeof row.published_at !== "string") continue;
      const id = youtubeId(row.youtube_url);
      const time = Date.parse(row.published_at);
      if (!id || seen.has(id) || !Number.isFinite(time) || time > now) continue;
      const known = entries.get(id);
      // A configured scheduled release remains unavailable until its scheduled time.
      if (known?.publishedAt && Date.parse(known.publishedAt) > now) continue;
      if (known) {
        entries.set(id, { ...known, publishedAt: row.published_at });
        seen.add(id);
      } else if (typeof row.creator === "string" && ownCreators.has(creatorKey(row.creator)) && typeof row.title === "string" && row.title.trim()) {
        entries.set(id, { href: `https://youtu.be/${id}`, image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, category: typeof row.category === "string" && row.category.trim() ? row.category : "RABDO LAB", title: row.title, publishedAt: row.published_at });
        seen.add(id);
      }
    }
  } catch { /* The configured episode list is the resilient fallback. */ }
  return [...entries.values()].sort((a,b) => (Date.parse(b.publishedAt ?? "") || 0) - (Date.parse(a.publishedAt ?? "") || 0));
}
