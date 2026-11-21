import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { serieA, type StandingRow } from "./home-standings";
import { parseSkyCalendar, parseSkyStandings, type LeagueMatch } from "./serie-a-parser";

export type SerieAFeed = {
  rows: StandingRow[]; matches: LeagueMatch[]; source: string; checkedAt: string;
  tableUpdated: string; stale: boolean; fixturesAvailable: boolean; provisional: boolean;
};
const origin = "https://sport.sky.it/calcio/serie-a/";
async function page(path: string) {
  const res = await fetch(origin + path, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error("Serie A source HTTP " + res.status);
  const html = await res.text();
  if (html.length > 4_000_000) throw new Error("Serie A source size");
  return html;
}
function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Sport storage unavailable");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
const id = "serie-a-2026";
export async function refreshSerieAFeed() {
  const db = database();
  const attemptedAt = new Date().toISOString();
  try {
    const [tableHtml, calendarHtml] = await Promise.all([page("classifica"), page("calendario-risultati")]);
    const matches = parseSkyCalendar(calendarHtml);
    const payload: SerieAFeed = {
      rows: parseSkyStandings(tableHtml), matches, source: "Sky Sport · Opta", checkedAt: new Date().toISOString(),
      tableUpdated: tableHtml.match(/Aggiornato:\s*([^<]+)/)?.[1] ?? "", stale: false,
      fixturesAvailable: true, provisional: matches.some(m => m.live),
    };
    const { error } = await db.from("ac1899_sport_snapshot").upsert({ id, payload, last_success_at: payload.checkedAt, last_attempt_at: attemptedAt, last_error: null });
    if (error) throw new Error("Sport storage write failed");
    return payload;
  } catch (error) {
    // Keep the previous complete snapshot if either source or validation fails.
    const { data: previous } = await db.from("ac1899_sport_snapshot").select("id").eq("id", id).maybeSingle();
    if (previous) await db.from("ac1899_sport_snapshot").update({ last_attempt_at: attemptedAt, last_error: "Source refresh failed" }).eq("id",id);
    console.error("[serie-a] scheduled refresh failed", error instanceof Error ? error.message : "unknown");
    throw error;
  }
}
export const getSerieAFeed = cache(async (): Promise<SerieAFeed> => {
  try {
    const { data, error } = await database().from("ac1899_sport_snapshot").select("payload,last_error").eq("id",id).maybeSingle();
    if (!error && data?.payload) {
      const feed = data.payload as SerieAFeed;
      return { ...feed, stale: !!data.last_error || Date.now() - Date.parse(feed.checkedAt) > 180_000 };
    }
  } catch { console.warn("[serie-a] snapshot unavailable"); }
  return { rows: serieA, matches: [], source: "Archivio verificato al 15 novembre 2026", checkedAt: "2026-11-15T12:00:00Z", tableUpdated: "15/11/2026", fixturesAvailable: false, provisional: false, stale: true };
});
