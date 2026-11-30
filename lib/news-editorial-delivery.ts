import { isEditoriallyExcluded } from "./news-review-policy";
import { newsScanScopeAt, type NewsScanScope } from "./news-scan-scope";
import { sourceSendCounts, sourceHourlyLimit, distinctSourceBatch } from "./news-source-policy";
import { resolvePublisherArticle } from "./publisher-article";
import { isCurrentNewsWindow, newsWindowMs } from "./news-freshness";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { articleContext, generateBrief, isForeignNewsSource, approvedSourceSearches, type LocalNews } from "./local-news";

const recipient = process.env.AC1899_EDITORIAL_EMAIL;
function editorialChatUrl(): string | null {
  try {
    const url = new URL(process.env.AC1899_EDITORIAL_CHAT_URL || "");
    // A private conversation link, never a public shared transcript.
    return url.protocol === "https:" && url.hostname === "chatgpt.com" &&
      !url.username && !url.password && /^\/(?:g\/[^/]+\/)?c\/[a-zA-Z0-9-]+$/.test(url.pathname)
      ? url.href : null;
  } catch { return null; }
}
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
type Editorial = { status: "ready" | "held" | "duplicate"; title?: string; body?: string[]; reason?: string; version?: string; sentAt?: string; deliveredBy?: string; recipient?: string; providerMessageId?: string; verificationNotifiedAt?: string };
type Candidate = { story: LocalNews; context: string; discoveredAt?: string; editorial?: Editorial; sourceRetries?: number; editorialReview?: { status?: string; publicUpdateApplied?: boolean }; briefRetryVersion?: number; deliveryFailure?: { code: string; at: string; attempts: number } };

// Private drafts only. This worker has no archive INSERT or publishing path.
export async function deliverEditorialDrafts(checkedAt = Date.now(), recoverIds: string[] = [], scanScope: NewsScanScope = newsScanScopeAt(checkedAt)) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const [queue, archive] = await Promise.all([
    client.from("ac1899_news_queue").select("id,candidate,attempted_at,publication_outcome").gte("candidate->story->>date", new Date(checkedAt - 26 * 60 * 60 * 1000).toISOString()).order("candidate->story->>date", { ascending: false }).limit(1000),
    client.from("ac1899_news_archive").select("id,story").order("published_at", { ascending: false }).limit(1000),
  ]);
  if (queue.error || archive.error) throw new Error("Lettura redazione non disponibile");
  const approvedHosts = approvedSourceSearches();
  for (const row of queue.data ?? []) {
    const c = row.candidate as Candidate;
    if (!c.story.coverSource && !c.story.publisherHost) c.story.publisherHost = approvedHosts.find(source => source.source === c.story.source)?.host;
  }
  const related = (archive.data ?? []).map(row => ({ id: row.id, title: row.story.title, date: row.story.date, summary: (row.story.body ?? []).join(" ").slice(0, 800) }));
  const known = new Set(related.map(row => row.id));
  const published = new Map<string, LocalNews>((archive.data ?? []).flatMap(row =>
    row.story.automaticallyPublished ? [[row.id, row.story as LocalNews]] : []));
  for (const row of queue.data ?? []) {
    const c = row.candidate as Candidate;
    if (c.editorial?.status === "ready") related.push({ id: row.id, title: c.editorial.title!, date: c.story.date, summary: c.editorial.body!.join(" ").slice(0,800) });
  }
  const day = (date: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date(date));
  const today = day(new Date(checkedAt).toISOString());
  const sentCounts = sourceSendCounts(queue.data ?? [], checkedAt);
  // Editorial choice: at most two Pianeta Milan drafts emailed per Rome day.
  let pianetaSent = (queue.data ?? []).filter(row => {
    const candidate = row.candidate as Candidate;
    return candidate.story.source === "Pianeta Milan" && (candidate.editorial?.sentAt || candidate.editorial?.verificationNotifiedAt) && day(candidate.editorial.sentAt || candidate.editorial.verificationNotifiedAt!) === today;
  }).length;
  // Explicit, authenticated recovery only: retain source time and never label it as breaking news.
  const recovery = new Set(recoverIds.slice(0, 4));
  const recovering = (row: { id: string; candidate: unknown }) => {
    const c = row.candidate as Candidate;
    return recovery.has(row.id) && Number.isFinite(Date.parse(c.story.date)) &&
      Date.parse(c.story.date) <= checkedAt && day(c.story.date) === day(new Date(checkedAt).toISOString());
  };
  const canRetrySource = (c: Candidate, attempted: string | null) => c.editorial?.status === "held" &&
    c.editorial.reason?.startsWith("Fonte integrale insufficiente") && !!(c.story.coverSource || c.story.publisherHost) &&
    (c.sourceRetries ?? 0) < 2 && (!attempted || Date.now() - Date.parse(attempted) > 30 * 1000);
  const deferredBySource: Record<string, number> = {};
  const pending = (queue.data ?? []).filter(row => {
    const c = row.candidate as Candidate;
    if (isEditoriallyExcluded(c.editorialReview) || row.publication_outcome === "irrelevant") return false;
    if (!recovering(row) && (isForeignNewsSource(c.story.source) ? "Estero" : "Italia") !== scanScope) return false;
    if (!recovering(row) && c.deliveryFailure && (c.deliveryFailure.attempts >= 3 || checkedAt - Date.parse(c.deliveryFailure.at) < 5 * 60 * 1000)) return false;
    const live = published.get(row.id);
    // Publication time must not make an older original eligible for a fresh email.
    const sourceDate = (live as (LocalNews & { sourcePublishedAt?: string }) | undefined)?.sourcePublishedAt ?? c.story.date;
    const publishedEligible = live && !c.editorial?.sentAt && (recovering(row) ||
      (isCurrentNewsWindow(sourceDate, checkedAt) && checkedAt - Date.parse(sourceDate) <= 60 * 60 * 1000));
    const legacyUnexplainedHold = c.editorial?.status === "held" && c.editorial.reason === "Materiale non sufficiente o non pertinente" && c.briefRetryVersion !== 5;
    const draftEligible = (recovering(row) || ((isForeignNewsSource(c.story.source) ? "Estero" : "Italia") === scanScope && isCurrentNewsWindow(c.story.date, checkedAt) && checkedAt - Date.parse(c.story.date) <= 60 * 60 * 1000)) && !known.has(row.id) && (!c.editorial || legacyUnexplainedHold || (recovering(row) && c.editorial.status === "held") || canRetrySource(c, row.attempted_at) || (c.editorial.status === "ready" && !c.editorial.sentAt));
    if ((!draftEligible && !publishedEligible) || (c.story.source === "Pianeta Milan" && pianetaSent >= 2)) return false;
    if (!recovering(row) && (sentCounts.get(c.story.source) ?? 0) >= sourceHourlyLimit(c.story.source)) {
      deferredBySource[c.story.source] = (deferredBySource[c.story.source] ?? 0) + 1;
      return false;
    }
    return true;
  }).sort((a,b) => {
    const priority = (candidate: Candidate) => (candidate.story.edition === "Estero" || isForeignNewsSource(candidate.story.source)) ? (candidate.story.coverSource ? 2 : 1) : 0;
    const stage = (candidate: Candidate) => candidate.editorial?.status === "ready" ? 2 : !candidate.editorial ? 1 : 0;
    const ageGroup = (candidate: Candidate) => Math.floor((checkedAt - Date.parse(candidate.story.date)) / (15 * 60 * 1000));
    return Number(recovering(b)) - Number(recovering(a)) ||
      stage(b.candidate as Candidate) - stage(a.candidate as Candidate) ||
      (sentCounts.get((a.candidate as Candidate).story.source) ?? 0) - (sentCounts.get((b.candidate as Candidate).story.source) ?? 0) ||
      ageGroup(a.candidate as Candidate) - ageGroup(b.candidate as Candidate) ||
      priority(b.candidate as Candidate) - priority(a.candidate as Candidate) ||
      (b.candidate as Candidate).story.date.localeCompare((a.candidate as Candidate).story.date);
  });
  const result = { pending: pending.length, drafted: 0, sent: 0, held: 0, duplicates: 0, failed: 0, notified: 0, mailConfigured: !!process.env.RESEND_API_KEY && !!recipient,
    deferredBySource, sourceOutcomes: [] as { id: string; source: string; outcome: string; reason?: string }[] };
  const deadline = Date.now() + 40000;
  for (const row of distinctSourceBatch(pending, 4)) {
    const c = row.candidate as Candidate;
    const live = published.get(row.id);
    if (Date.now() > deadline - (live || c.editorial?.status === "ready" ? 9000 : 32000)) break;
    if (c.story.source === "Pianeta Milan" && pianetaSent >= 2) continue;
    try {
      if (live) {
        c.editorial = {
          status: "ready", title: live.title, body: live.body,
          version: createHash("sha256").update(JSON.stringify({ title: live.title, body: live.body })).digest("hex"),
        };
      }
      if (c.editorial?.status === "held" && c.editorial.reason === "Materiale non sufficiente o non pertinente" && c.briefRetryVersion !== 5) {
        c.briefRetryVersion = 5;
        delete c.editorial;
      }
      if (canRetrySource(c, row.attempted_at) || (recovering(row) && c.editorial?.status === "held")) { c.sourceRetries = (c.sourceRetries ?? 0) + 1; delete c.editorial; }
      if (!c.editorial) {
        if (!c.story.coverSource && c.story.publisherHost) c.story.coverSource = await resolvePublisherArticle(c.story.publisherHost, c.story.title);
        const context = c.story.coverSource ? await articleContext(c.story.coverSource, c.context) : c.context;
        // Keep the recovered source text available for review even when rewriting
        // declines the story; otherwise the portfolio would still show only a title.
        c.context = context.slice(0,9000);
        if (!c.story.coverSource || context.length < 350) {
          c.editorial = { status: "held", reason: "Fonte integrale insufficiente: verifica redazionale necessaria" };
          result.held++;
        } else {
          const brief = await generateBrief(c.story.title, context.slice(0,9000), related.filter(x => x.id !== row.id));
          if (brief && "duplicateOf" in brief) { c.editorial = { status: "duplicate", reason: brief.duplicateOf }; result.duplicates++; }
          else if (brief && "holdReason" in brief) { c.editorial = { status: "held", reason: "Scarto editoriale: " + brief.holdReason }; result.held++; }
          else if (brief && "body" in brief) {
            c.editorial = { status: "ready", title: brief.title, body: brief.body, version: createHash("sha256").update(JSON.stringify(brief)).digest("hex") };
            related.push({ id: row.id, title: brief.title, date: c.story.date, summary: brief.body.join(" ").slice(0,800) });
            result.drafted++;
          } else { throw new Error("Riscrittura senza esito classificato"); }
        }
        const saved = await client.from("ac1899_news_queue").update({ candidate: c, attempted_at: new Date().toISOString() }).eq("id",row.id);
        if (saved.error) throw saved.error;
      }
      const e = c.editorial;
      // Only complete, verified drafts are emailed. Held candidates remain private.
      if (e?.status !== "ready" || e.sentAt) {
        result.sourceOutcomes.push({ id: row.id, source: c.story.source, outcome: e?.status ?? "held", reason: e?.reason });
        continue;
      }
      const titleKey = (title: string) => title.normalize("NFKD").toLocaleLowerCase("it").replace(/[^\p{L}\p{N}]/gu, "");
      const sameTitle = related.find(item => item.id !== row.id && titleKey(item.title) === titleKey(e.title!));
      if (!live && sameTitle) {
        c.editorial = { status: "duplicate", reason: sameTitle.id };
        const saved = await client.from("ac1899_news_queue").update({ candidate: c }).eq("id", row.id);
        if (saved.error) throw saved.error;
        result.duplicates++; result.sourceOutcomes.push({id:row.id,source:c.story.source,outcome:"duplicate",reason:sameTitle.id}); continue;
      }
      if (!process.env.RESEND_API_KEY || !recipient) { result.failed++; continue; }
      const paragraphs = e.body!;
      const chatUrl = editorialChatUrl();
      const articleUrl = live && "https://ac1899.it/news/lettura/" + encodeURIComponent(row.id);
      const status = live ? "Notizia pubblicata su AC1899.it." : "Bozza in verifica redazionale.";
      const linksHtml = (articleUrl ? '<p><a href="' + articleUrl + '">Leggi su AC1899.it</a></p>' : "") +
        (chatUrl ? '<p><a href="' + escape(chatUrl) + '">Apri la chat di redazione</a></p>' : "");
      const delayed = checkedAt - Date.parse(c.story.date) > newsWindowMs;
      const dateLabel = (value: string) => new Intl.DateTimeFormat("it-IT", {timeZone:"Europe/Rome",dateStyle:"short",timeStyle:"short"}).format(new Date(value));
      const timing = "Pubblicazione fonte: " + dateLabel(c.story.date) + " (Roma). " + (c.discoveredAt ? "Prima rilevazione: " + dateLabel(c.discoveredAt) + ". " : "") +
        (live ? "Pubblicazione su AC1899.it: " + dateLabel(live.date) + "." : "Recupero bozza: " + dateLabel(new Date(checkedAt).toISOString()) + ".");
      const source = "Fonte: " + c.story.source + (live?.sourceCountry ? " (" + live.sourceCountry + ")" : "");
      const original = live?.coverSource ?? c.story.coverSource!;
      const subject = (live ? "[PUBBLICATA] " : (recovering(row) || delayed ? "[BOZZA RECUPERATA] " : "[BOZZA IN VERIFICA] ")) + e.title;
      const text = [e.title!, ...paragraphs, source, original, timing, status, "ID: " + row.id,
        ...(articleUrl ? [articleUrl] : []), ...(chatUrl ? ["Apri la chat di redazione: " + chatUrl] : [])].join("\n\n");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST", signal: AbortSignal.timeout(8000),
        headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "ac1899-draft-" + row.id + "-" + e.version },
        body: JSON.stringify({ from: "AC1899 Redazione <noreply@ac1899.it>", to: [recipient], subject, text,
          html: "<h1>" + escape(e.title!) + "</h1>" + paragraphs.map(p => "<p>" + escape(p) + "</p>").join("") +
            '<p>' + escape(source) + ' — <a href="' + escape(original) + '">Articolo originale</a></p><p>' +
            escape(timing) + '</p><p>' + escape(status) + '</p>' + linksHtml + "<p>ID: " + escape(row.id) + "</p>" }),

      });
      if (!response.ok) throw new Error("Invio bozze HTTP " + response.status);
      const receipt = typeof response.json === "function" ? await response.json() as {id?:string} : {};
      delete c.deliveryFailure;
      e.sentAt = new Date().toISOString();
      e.deliveredBy = "resend";
      e.recipient = recipient;
      if (typeof receipt.id === "string") e.providerMessageId = receipt.id;
      const saved = await client.from("ac1899_news_queue").update({ candidate: c }).eq("id",row.id);
      if (saved.error) throw saved.error;
      result.sent++;
      result.sourceOutcomes.push({id:row.id,source:c.story.source,outcome:"sent"});
      if (c.story.source === "Pianeta Milan") pianetaSent++;
    } catch (error) {
      const status = typeof error === "object" && error !== null && "status" in error && typeof error.status === "number" ? error.status : undefined;
      const code = status ? "Servizio riscrittura/invio HTTP " + status
        : error instanceof Error && error.message.startsWith("Riscrittura") ? error.message : "Errore tecnico nella preparazione o nell’invio";
      c.deliveryFailure = { code, at: new Date().toISOString(), attempts: (c.deliveryFailure?.attempts ?? 0) + 1 };
      await client.from("ac1899_news_queue").update({ candidate: c, attempted_at: c.deliveryFailure.at }).eq("id", row.id);
      result.failed++;
      result.sourceOutcomes.push({ id: row.id, source: c.story.source, outcome: "failed", reason: code });
      console.error("[ac1899-drafts]", row.id, code);
    }
  }
  return result;
}
