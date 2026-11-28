import { newsScanScopeAt } from "../../../lib/news-scan-scope";
import { timingSafeEqual } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { getLocalNews, type IngestionReport } from "../../../lib/local-news";

import { deliverEditorialDrafts } from "../../../lib/news-editorial-delivery";
import { publishVerifiedNews } from "../../../lib/news-publication";

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.AC1899_INGEST_SECRET;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    if (typeof body.verifyEmailId === "string" && /^[0-9a-f-]{36}$/i.test(body.verifyEmailId)) {
      if (!process.env.RESEND_API_KEY) return Response.json({ ok: false }, { status: 503 });
      const response = await fetch("https://api.resend.com/emails/" + body.verifyEmailId, {
        headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY },
        signal: AbortSignal.timeout(8000), cache: "no-store",
      });
      if (!response.ok) return Response.json({ ok: false, status: response.status }, { status: 502 });
      const receipt = await response.json();
      return Response.json({ ok: true, emailId: receipt.id, lastEvent: receipt.last_event, createdAt: receipt.created_at });
    }
    const recoverIds: string[] = Array.isArray(body.recoverIds) ? body.recoverIds.filter((id: unknown): id is string => typeof id === "string" && id.length < 150).slice(0, 4) : [];
    const scanScope = body.scanScope === "Estero" || body.scanScope === "Italia" ? body.scanScope : newsScanScopeAt(Date.now());
    const startedAt = Date.now();
    let report: IngestionReport | undefined;
    const acquisition = getLocalNews({ ingest: true, scanScope, onReport: value => { report = value; } })
      .catch(error => {
        console.error("[ac1899-news] Acquisizione fallita", error instanceof Error ? error.message : "unknown");
        return null;
      });

    // Normal scans can publish their own queue entries. A slow source cannot stop the existing queue.
    const publicationTask = Promise.race([acquisition, wait(8000, undefined, { ref: false })])
      .then(() => publishVerifiedNews(Date.now(), startedAt + 53500))
      .catch(error => {
        console.error("[ac1899-publication]", error instanceof Error ? error.message : "unknown");
        return { publishedIds: [] as string[], checked: 0, verified: 0, held: 0, failed: 1, outcomes: [] };
      });
    const deliveryTask = acquisition.then(stories => {
      if (!stories) return null;
      return deliverEditorialDrafts(report ? Date.parse(report.checkedAt) : Date.now(), recoverIds, scanScope);
    }).catch(error => {
      console.error("[ac1899-drafts] Invio non completato", error instanceof Error ? error.message : "unknown");
      return null;
    });
    const [stories, delivery, publication] = await Promise.all([acquisition, deliveryTask, publicationTask]);
    const archiveEntries = stories?.length ?? null;
    if (report) {
      report.persisted = publication.publishedIds.length;
      report.publishedIds = publication.publishedIds;
    }
    const ok = !!report?.rewriteConfigured && report.failed === 0 &&
      !!delivery?.mailConfigured && delivery.failed === 0 && publication.failed === 0;
    return Response.json({ ok, archiveEntries, report, delivery, publication }, { status: ok ? 200 : 503 });
  } catch (error) {
    console.error("[ac1899-news] Controllo fallito", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, error: "Controllo non completato. Consultare i log di acquisizione." }, { status: 503 });
  }
}
