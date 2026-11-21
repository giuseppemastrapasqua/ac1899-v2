import { cache } from "react";
import { unstable_cache } from "next/cache";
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
// Cache only successful parses. Next retains the previous successful value if revalidation fails.
const table = unstable_cache(async () => {
  const html = await page("classifica");
  return { rows: parseSkyStandings(html), updated: html.match(/Aggiornato:\s*([^<]+)/)?.[1] ?? "", checkedAt: new Date().toISOString() };
}, ["serie-a-table-v1"], { revalidate: 60 });
const calendar = unstable_cache(async () => ({ matches: parseSkyCalendar(await page("calendario-risultati")), checkedAt: new Date().toISOString() }), ["serie-a-calendar-v1"], { revalidate: 60 });

export const getSerieAFeed = cache(async (): Promise<SerieAFeed> => {
  const [t, c] = await Promise.allSettled([table(), calendar()]);
  const data = t.status === "fulfilled" ? t.value : null;
  const fixtures = c.status === "fulfilled" ? c.value : null;
  if (!data || !fixtures) console.warn("[serie-a] feed unavailable", { standings: !!data, calendar: !!fixtures });
  const checkedAt = data?.checkedAt ?? "2026-11-15T12:00:00Z";
  return {
    rows: data?.rows ?? serieA, matches: fixtures?.matches ?? [], source: data ? "Sky Sport · Opta" : "Archivio verificato al 15 novembre 2026",
    checkedAt, tableUpdated: data?.updated ?? "15/11/2026", fixturesAvailable: !!fixtures,
    stale: !data || !fixtures || Date.now() - Math.min(Date.parse(checkedAt), Date.parse(fixtures?.checkedAt ?? checkedAt)) > 180_000,
    provisional: !!fixtures?.matches.some(match => match.live),
  };
});
