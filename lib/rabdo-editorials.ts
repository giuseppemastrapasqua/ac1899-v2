import { supabase } from "./supabase";
import { isTestArticle } from "./article-seo";
export async function getRabdoEditorials() {
  const { data, error } = await supabase.from("news")
    .select("id,title,subtitle,image_url,created_at")
    .or("subtitle.ilike.%Il punto di Rabdo%,category.eq.Editoriale")
    .not("created_at", "is", null).lte("created_at", new Date().toISOString())
    .order("created_at", { ascending: false }).abortSignal(AbortSignal.timeout(8000));
  if (error) throw new Error("Impossibile caricare gli editoriali di Rabdo");
  return (data ?? []).filter(item => !isTestArticle(item.title));
}
