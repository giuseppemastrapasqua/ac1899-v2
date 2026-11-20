import { isCurrentNewsWindow } from "./news-freshness";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { articleContext, generateBrief, isForeignNewsSource, type LocalNews } from "./local-news";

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
type Editorial = { status: "ready" | "held" | "duplicate"; title?: string; body?: string[]; reason?: string; version?: string; sentAt?: string; verificationNotifiedAt?: string };
type Candidate = { story: LocalNews; context: string; editorial?: Editorial; sourceRetries?: number };

// Private drafts only. This worker has no archive INSERT or publishing path.
export async function deliverEditorialDrafts(checkedAt = Date.now(), recoverIds: string[] = []) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const [queue, archive] = await Promise.all([
    client.from("ac1899_news_queue").select("id,candidate,attempted_at").order("attempted_at", { ascending: true, nullsFirst: true }).limit(200),
    client.from("ac1899_news_archive").select("id,story").order("published_at", { ascending: false }).limit(150),
  ]);
  if (queue.error || archive.error) throw new Error("Lettura redazione non disponibile");
  const related = (archive.data ?? []).map(row => ({ id: row.id, title: row.story.title, date: row.story.date, summary: (row.story.body ?? []).join(" ").slice(0, 800) }));
  const known = new Set(related.map(row => row.id));
  for (const row of queue.data ?? []) {
    const c = row.candidate as Candidate;
    if (c.editorial?.status === "ready") related.push({ id: row.id, title: c.editorial.title!, date: c.story.date, summary: c.editorial.body!.join(" ").slice(0,800) });
  }
  const day = (date: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date(date));
  const today = day(new Date().toISOString());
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
    c.editorial.reason?.startsWith("Fonte integrale insufficiente") && !!c.story.coverSource &&
    /\b(milannews\.it|tuttomercatoweb\.com)\//.test(c.story.coverSource) &&
    (c.sourceRetries ?? 0) < 2 && (!attempted || Date.now() - Date.parse(attempted) > 10 * 60 * 1000);
  const pending = (queue.data ?? []).filter(row => {
    const c = row.candidate as Candidate;
    return (isCurrentNewsWindow(c.story.date, checkedAt) || recovering(row)) && !(c.story.source === "Pianeta Milan" && pianetaSent >= 2) && !known.has(row.id) && (!c.editorial || canRetrySource(c, row.attempted_at) || (c.editorial.status === "ready" && !c.editorial.sentAt) || (c.editorial.status === "held" && c.editorial.reason?.startsWith("Fonte integrale insufficiente") && !c.editorial.verificationNotifiedAt));
  }).sort((a,b) => {
    const priority = (candidate: Candidate) => (candidate.story.edition === "Estero" || isForeignNewsSource(candidate.story.source)) && !!candidate.story.coverSource ? 1 : 0;
    return priority(b.candidate as Candidate) - priority(a.candidate as Candidate) ||
      (b.candidate as Candidate).story.date.localeCompare((a.candidate as Candidate).story.date);
  });
  const result = { pending: pending.length, drafted: 0, sent: 0, held: 0, duplicates: 0, failed: 0, notified: 0, mailConfigured: !!process.env.RESEND_API_KEY && !!recipient };
  const deadline = Date.now() + 35000;
  for (const row of pending.slice(0,4)) {
    if (Date.now() > deadline) break;
    const c = row.candidate as Candidate;
    if (c.story.source === "Pianeta Milan" && pianetaSent >= 2) continue;
    try {
      if (canRetrySource(c, row.attempted_at) || (recovering(row) && c.editorial?.status === "held" && c.editorial.reason?.startsWith("Fonte integrale insufficiente"))) { c.sourceRetries = (c.sourceRetries ?? 0) + 1; delete c.editorial; }
      if (!c.editorial) {
        const context = c.story.coverSource ? await articleContext(c.story.coverSource, c.context) : c.context;
        if (!c.story.coverSource || context.length < 350) {
          c.editorial = { status: "held", reason: "Fonte integrale insufficiente: verifica redazionale necessaria" };
          result.held++;
        } else {
          const brief = await generateBrief(c.story.title, context.slice(0,9000), related.filter(x => x.id !== row.id));
          if (brief && "duplicateOf" in brief) { c.editorial = { status: "duplicate", reason: brief.duplicateOf }; result.duplicates++; }
          else if (brief && "body" in brief) {
            c.editorial = { status: "ready", title: brief.title, body: brief.body, version: createHash("sha256").update(JSON.stringify(brief)).digest("hex") };
            related.push({ id: row.id, title: brief.title, date: c.story.date, summary: brief.body.join(" ").slice(0,800) });
            result.drafted++;
          } else { c.editorial = { status: "held", reason: "Materiale non sufficiente o non pertinente" }; result.held++; }
        }
        const saved = await client.from("ac1899_news_queue").update({ candidate: c, attempted_at: new Date().toISOString() }).eq("id",row.id);
        if (saved.error) throw saved.error;
      }
      const e = c.editorial;
      if (e?.status === "held" && e.reason?.startsWith("Fonte integrale insufficiente") && !e.verificationNotifiedAt) {
        if (!process.env.RESEND_API_KEY || !recipient) { result.failed++; continue; }
        const chatUrl = editorialChatUrl();
        const label = recovering(row) ? "RECUPERO SEGNALAZIONE DA VERIFICARE" : "SEGNALAZIONE DA VERIFICARE";
        const note = "Il testo integrale non è stato recuperato. Questa è una segnalazione della fonte, non una bozza verificata e pronta da pubblicare. La pubblicazione richiede prima la verifica e poi il tuo OK sul testo completo.";
        const lines = [label, c.story.title, "Fonte: " + c.story.source, "Pubblicazione fonte: " + c.story.date, note, ...(c.story.coverSource ? ["Articolo originale: " + c.story.coverSource] : []), "ID: " + row.id, ...(chatUrl ? ["Apri ChatGPT: " + chatUrl] : [])];
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST", signal: AbortSignal.timeout(8000),
          headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "ac1899-verification-" + row.id },
          body: JSON.stringify({ from: "AC1899 Redazione <noreply@ac1899.it>", to: [recipient], subject: "[" + label + "] " + c.story.title, text: lines.join("\n\n"), html: lines.map(line => "<p>" + escape(line) + "</p>").join("") + (chatUrl ? '<p><a href="' + escape(chatUrl) + '">Apri ChatGPT</a></p>' : "") }),
        });
        if (!response.ok) throw new Error("Invio segnalazione HTTP " + response.status);
        e.verificationNotifiedAt = new Date().toISOString();
        const saved = await client.from("ac1899_news_queue").update({ candidate: c }).eq("id", row.id);
        if (saved.error) throw saved.error;
        result.notified++;
        if (c.story.source === "Pianeta Milan") pianetaSent++;
        continue;
      }
      if (e?.status !== "ready" || e.sentAt) continue;
      const titleKey = (title: string) => title.normalize("NFKD").toLocaleLowerCase("it").replace(/[^\p{L}\p{N}]/gu, "");
      const sameTitle = related.find(item => item.id !== row.id && titleKey(item.title) === titleKey(e.title!));
      if (sameTitle) {
        c.editorial = { status: "duplicate", reason: sameTitle.id };
        const saved = await client.from("ac1899_news_queue").update({ candidate: c }).eq("id", row.id);
        if (saved.error) throw saved.error;
        result.duplicates++; continue;
      }
      if (!process.env.RESEND_API_KEY || !recipient) { result.failed++; continue; }
      const paragraphs = e.body!;
      const chatUrl = editorialChatUrl();
      const approval = "Apri la chat e scrivi: OK pubblica " + row.id + ". Il link non pubblica automaticamente e non basta rispondere a questa email.";
      const approvalHtml = chatUrl ? '<p><a href="' + escape(chatUrl) + '" style="display:inline-block;background:#c40020;color:#ffffff;padding:14px 20px;border-radius:8px;font-weight:bold;text-decoration:none">Apri ChatGPT e dai l’OK</a></p><p>' + escape(approval) + '</p>' : "<p>Bozza privata: torna in chat e dai l’OK per pubblicarla.</p>";
      const text = [e.title!, ...paragraphs, "Fonte: " + c.story.source, c.story.coverSource!, "Pubblicazione fonte: " + c.story.date, "Bozza privata. Rispondi con il tuo OK in chat per pubblicare questo testo.", "ID: " + row.id, ...(chatUrl ? ["Apri ChatGPT e dai l’OK: " + chatUrl, approval] : [])].join("\n\n");
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST", signal: AbortSignal.timeout(8000),
        headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "ac1899-draft-" + row.id + "-" + e.version },
        body: JSON.stringify({ from: "AC1899 Redazione <noreply@ac1899.it>", to: [recipient], subject: (recovering(row) ? "[BOZZA RECUPERATA DA APPROVARE] " : "[BOZZA DA APPROVARE] ") + e.title, text, html: "<h1>" + escape(e.title!) + "</h1>" + paragraphs.map(p=>"<p>"+escape(p)+"</p>").join("") + "<p>Fonte: " + escape(c.story.source) + " — <a href=\"" + escape(c.story.coverSource!) + "\">Articolo originale</a></p>" + approvalHtml + "<p>ID: " + escape(row.id) + "</p>" }),
      });
      if (!response.ok) throw new Error("Invio bozze HTTP " + response.status);
      e.sentAt = new Date().toISOString();
      const saved = await client.from("ac1899_news_queue").update({ candidate: c }).eq("id",row.id);
      if (saved.error) throw saved.error;
      result.sent++;
      if (c.story.source === "Pianeta Milan") pianetaSent++;
    } catch (error) { result.failed++; console.error("[ac1899-drafts]",row.id,error instanceof Error ? error.message : "failed"); }
  }
  return result;
}
