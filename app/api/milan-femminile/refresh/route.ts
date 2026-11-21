import { timingSafeEqual } from "node:crypto";
import { refreshWomenFeed } from "../../../../lib/women-feed";
export const maxDuration = 30;
export async function POST(request: Request) {
  const secret = process.env.AC1899_INGEST_SECRET;
  const supplied = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return Response.json({ ok: false }, { status: 401 });
  try {
    const feed = await refreshWomenFeed();
    return Response.json({ ok: true, checkedAt: feed.checkedAt, matches: feed.games.length, teams: feed.rows.length });
  } catch { return Response.json({ ok: false, error: "Aggiornamento dati non riuscito" }, { status: 503 }); }
}
