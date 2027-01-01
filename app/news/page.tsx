import { isTestArticle } from "../../lib/article-seo";
import NewsAutoRefresh from "../../components/NewsAutoRefresh";
import Link from "next/link";
import styles from "../rabdo-home.module.css";
export const dynamic = "force-dynamic";
import { sectionMetadata } from "../../lib/site-seo";

export const metadata = sectionMetadata("/news");

import NewsArchive, { type ArchiveEntry } from "../../components/NewsArchive";
import { getOfficialMilanCover } from "../../lib/acmilan-news";
import { getLocalNews, localNewsHref } from "../../lib/local-news";
import { supabase } from "../../lib/supabase";

async function getEditorialArchive() {
  type EditorialRow = { id: number; title: string; created_at: string | null; category?: string; image_url?: string };
  const entries: ArchiveEntry[] = [];
  const size = 200;
  for (const table of ["news", "daily_editorials"] as const) {
    const isNews = table === "news";
    for (let offset = 0; ; offset += size) {
      let query = supabase.from(table)
        .select(isNews ? "id,title,created_at,category,image_url" : "id,title,created_at")
        .order("created_at", { ascending: false }).order("id")
        .range(offset, offset + size - 1).abortSignal(AbortSignal.timeout(5000));
      if (!isNews) query = query.eq("status", "published");
      const result = await query.overrideTypes<EditorialRow[], { merge: false }>();
      if (result.error || !result.data) break;
      for (const entry of result.data) {
        if (!entry.created_at || isTestArticle(entry.title)) continue;
        entries.push({ title: entry.title, date: entry.created_at, source: "Redazione AC1899",
          href: (isNews ? "/news/" : "/editoriali/") + entry.id,
          category: "category" in entry && typeof entry.category === "string" ? entry.category : "Editoriale",
          image: "image_url" in entry && typeof entry.image_url === "string" ? entry.image_url : undefined });
      }
      if (result.data.length < size) break;
    }
  }
  return entries;
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ q?: string; categoria?: string }> }) {
  const filters = await searchParams;
  const [local, editorial] = await Promise.all([getLocalNews(), getEditorialArchive()]);
  const translated = await Promise.all(local.map(async ({ id, title, date, source, category, coverSource, hideSource }) => ({
    title, date, source: hideSource ? "" : source, category, href: localNewsHref(id),
    image: coverSource ? await getOfficialMilanCover(coverSource) : undefined,
  })));
  const seen = new Set<string>();
  const entries = [...translated, ...editorial].filter(s => s.title && !isTestArticle(s.title) && Number.isFinite(Date.parse(s.date)) && Date.parse(s.date) <= Date.now()).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).filter(s => {const key=s.title.toLocaleLowerCase("it").replace(/[^\p{L}\p{N}]/gu,"");if(seen.has(key))return false;seen.add(key);return true;});
  return (
    <main className={styles.home}>
      <NewsAutoRefresh />
      <div className={styles.body}>
        <header className={styles.matchPageHeader}><Link href="/">Home / Notizie</Link><h1>{filters.categoria === "Mercato" ? "Calciomercato" : "Notizie rossonere"}</h1><p>Notizie ufficiali, rassegna stampa e articoli AC1899.</p></header>
        <NewsArchive key={`${filters.q ?? ""}:${filters.categoria ?? ""}`} entries={entries} initialQuery={filters.q} initialCategory={filters.categoria} />
      </div>
    </main>
  );
}

