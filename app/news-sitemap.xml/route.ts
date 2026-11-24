import { createClient } from "@supabase/supabase-js";
import { getLocalNews, localNewsHref } from "../../lib/local-news";
import { siteUrl } from "../../lib/site-seo";
import { supabase } from "../../lib/supabase";
import { isTestArticle } from "../../lib/article-seo";

export const dynamic = "force-dynamic";
const escapeXml = (value: string) => value.replace(/[<>&"']/g, char => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[char]!));

export async function GET() {
  const now = new Date();
  const since = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();
  const entries: { path: string; title: string; date: string }[] = [];
  const visible = new Set((await getLocalNews()).map(story => story.id));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("News sitemap: configurazione server assente");
  const archiveClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const archive = await archiveClient.from("ac1899_news_archive").select("id,story,published_at")
    .gte("published_at", since).lte("published_at", now.toISOString()).order("published_at", { ascending: false }).limit(1000);
  if (archive.error) throw new Error("News sitemap: archivio non disponibile");
  for (const item of archive.data || []) {
    const story = item.story as { title?: string };
    if (visible.has(item.id) && story.title && !isTestArticle(story.title))
      entries.push({ path: localNewsHref(item.id), title: story.title, date: item.published_at });
  }
  for (const table of ["news", "daily_editorials"] as const) {
    let query = supabase.from(table).select("id,title,created_at").gte("created_at", since)
      .lte("created_at", now.toISOString()).order("created_at", { ascending: false }).limit(1000);
    if (table === "daily_editorials") query = query.eq("status", "published");
    const result = await query;
    if (result.error) throw new Error("News sitemap: articoli non disponibili");
    for (const item of result.data || []) if (item.id > 0 && !isTestArticle(item.title))
      entries.push({ path: (table === "news" ? "/news/" : "/editoriali/") + item.id, title: item.title, date: item.created_at });
  }
  const unique = [...new Map(entries.map(entry => [entry.path, entry])).values()]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 1000);
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">' +
    unique.map(entry => '<url><loc>' + escapeXml(siteUrl + entry.path) + '</loc><news:news><news:publication><news:name>AC1899</news:name><news:language>it</news:language></news:publication><news:publication_date>' +
      escapeXml(new Date(entry.date).toISOString()) + '</news:publication_date><news:title>' + escapeXml(entry.title) + '</news:title></news:news></url>').join("") + '</urlset>';
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
