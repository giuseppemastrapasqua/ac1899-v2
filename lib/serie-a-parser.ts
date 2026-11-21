import type { StandingRow } from "./home-standings";
export type LeagueMatch = { id: string; date: string; home: string; away: string; homeGoals: number | null; awayGoals: number | null; status: string; live: boolean; finished: boolean };
function payloads(html: string): Record<string, any>[] {
  return [...html.matchAll(/<script\b[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(match => {
    try { return [JSON.parse(match[1])]; } catch { return []; }
  });
}
const teamName = (name: string) => name === "Milan" ? "AC Milan" : name;
export function parseSkyStandings(html: string): StandingRow[] {
  const list = payloads(html).flatMap(p => p.rankingLists ?? []).find(p => String(p.seasonId) === "2026" && String(p.competitionId) === "21");
  const rows: StandingRow[] = (list?.teams ?? []).map((r: any) => [r.position, teamName(r.teamName), r.points, r.games, r.gamesWon, r.gamesDraw, r.gamesLost, r.goalsScored, r.goalsConceded]);
  if (rows.length !== 20 || new Set(rows.map(r => r[1])).size !== 20 || !rows.some(r => r[1] === "AC Milan") || rows.some(r => !r[1] || r.filter((_,i) => i !== 1).some(n => !Number.isInteger(n) || Number(n) < 0) || r[3] !== r[4] + r[5] + r[6] || r[2] !== r[4] * 3 + r[5])) throw new Error("Invalid Serie A standings");
  return rows.sort((a,b) => a[0] - b[0]);
}
export function parseSkyCalendar(html: string): LeagueMatch[] {
  const payload = payloads(html).find(p => Array.isArray(p.competitionMatchList));
  const raw = payload?.competitionMatchList.flatMap((round: any) => round.matchDayList.flatMap((day: any) => day.matchList)) ?? [];
  if (raw.length < 10 || !raw.some((m: any) => m.date?.startsWith("2026-") && (m.home?.name === "Milan" || m.away?.name === "Milan"))) throw new Error("Invalid Serie A calendar");
  return raw.map((m: any): LeagueMatch => {
    const finished = ["FullTime", "AfterExtraTime", "AfterPenalties"].includes(m.status);
    const live = ["FirstHalf", "HalfTime", "SecondHalf", "ExtraFirstHalf", "ExtraSecondHalf", "PenaltyShootout"].includes(m.status);
    const score = (value: unknown) => (finished || live) && Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null;
    return { id: String(m.id), date: m.date, home: teamName(m.home.name), away: teamName(m.away.name), homeGoals: score(m.home.goal), awayGoals: score(m.away.goal), status: m.status, finished, live };
  }).sort((a: LeagueMatch,b: LeagueMatch) => Date.parse(a.date)-Date.parse(b.date));
}
