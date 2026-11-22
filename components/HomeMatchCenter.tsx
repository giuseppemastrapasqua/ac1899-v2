import Link from "next/link";
import MatchCard, { type MatchTeam } from "./MatchCard";
import SerieALive from "./SerieALive";
import { getSerieAFeed } from "../lib/serie-a-feed";

type Fixture = {
  fixture: { date: string; venue?: { name?: string }; status: { short: string } };
  league: { id: number; season: number };
  teams: { home: MatchTeam; away: MatchTeam };
  goals: { home: number | null; away: number | null };
};

const officialFixtures: Fixture[] = [
  { fixture: { date: "2026-11-22T18:00:00+01:00", venue: { name: "San Siro" }, status: { short: "FT" } }, league: { id: 135, season: 2026 }, teams: { home: { name: "AC Milan", id: 489 }, away: { name: "Frosinone", id: 512 } }, goals: { home: 5, away: 1 } },
];

const scorers = [
  { rank: 1, name: "Alphadjo Cissè", goals: 6 },
  { rank: 2, name: "Adrien Rabiot", goals: 5 },
  { rank: 2, name: "Christian Pulisic", goals: 5 },
  { rank: 4, name: "Diego Moreira", goals: 4 },
  { rank: 5, name: "Gonçalo Ramos", goals: 3 },
  { rank: 6, name: "Ardon Jashari", goals: 1 },
];

const assists = [
  { rank: 1, name: "Adrien Rabiot", total: 6 },
  { rank: 2, name: "Diego Moreira", total: 4 },
  { rank: 3, name: "Samuel Chukwueze", total: 2 },
  { rank: 3, name: "Luka Modrić", total: 2 },
  { rank: 3, name: "Gonçalo Ramos", total: 2 },
];

const panel = "ac1899-box min-w-0 p-3";
const caption = "mt-3 text-xs text-gray-400";

function fixtureDate(date: string) {
  return new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Rome" }).format(new Date(date));
}

export default async function HomeMatchCenter() {
  const feed = await getSerieAFeed();
  const recent = [...feed.matches].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)).findLast(m => Date.parse(m.date) >= Date.parse(officialFixtures[0].fixture.date) && m.finished && (m.home === "AC Milan" || m.away === "AC Milan"));
  const last: Fixture = recent ? { fixture: { date: recent.date, status: { short: "FT" } }, league: { id: 135, season: 2026 }, teams: { home: { name: recent.home }, away: { name: recent.away } }, goals: { home: recent.homeGoals, away: recent.awayGoals } } : officialFixtures[0];
  const season = 2026;

  return (
    <section aria-labelledby="match-center-title">
      <h2 id="match-center-title" className="scroll-mt-24 mb-4 border-b border-gray-200 pb-3 text-3xl">Match Center</h2>
      <div className="grid items-stretch gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2.2fr)]">
      <div className="grid min-w-0 content-start gap-3 xl:row-span-2 xl:grid-rows-subgrid">
      <div className={panel}>
        <h3 className="mb-2 text-xl">Risultati</h3>
        <p className="text-sm text-gray-400">Serie A {season ? season + "/" + String(season + 1).slice(-2) : ""}</p>
        <h3 className="mt-4 font-semibold">Ultimo risultato</h3>
        <div className="mt-2">
          <MatchCard home={last.teams.home} away={last.teams.away} date={last.fixture.date}
            venue={last.fixture.venue?.name} competition="Serie A" league={135}
            value={last.goals.home + "–" + last.goals.away} status="FINITA" note={fixtureDate(last.fixture.date)} />
        </div>
      </div>

      <section className={panel}><h3 className="mb-2 text-xl">Il tabellino</h3><p className="text-sm">Milan–Frosinone 5–1 · 22 novembre 2026</p><p className="mt-2 text-xs">4′ Calvani (aut.), 19′ Ramos, 25′ Masini, 48′ Jashari, 62′ Cissé, 68′ Pulisic.</p><Link className="mt-3 inline-block text-sm font-semibold" href="/campionato/analisi">Formazioni, cambi e analisi →</Link><p className="mt-2 text-xs text-gray-500">Fonte: MilanNews (Italia).</p></section>
      </div>

      <div className="grid min-w-0 content-start gap-3 xl:row-span-2 xl:grid-rows-subgrid">
      <div className={panel}>
        <h3 className="mb-1 text-xl font-bold">Classifica marcatori</h3>
        <p className="mb-3 text-sm text-gray-600">AC Milan · Serie A 2026/27</p>
        <table className="w-full text-left text-xs">
          <thead>
            <tr><th scope="col">Pos.</th><th scope="col">Giocatore</th><th scope="col" className="text-right">Gol</th></tr>
          </thead>
          <tbody>
            {scorers.map(player => (
              <tr key={player.name} className={player.rank === 1 ? "border-t border-gray-200 bg-red-50 font-semibold" : "border-t border-gray-200"}>
                <td className="py-1">{player.rank}</td>
                <td>{player.name}</td>
                <td className="text-right font-bold tabular-nums">{player.goals}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={caption}>FotMob · rilevazione dopo Milan–Frosinone, 22 novembre 2026</p>
      </div>
      <div className={panel}>
        <h3 className="mb-1 text-xl font-bold">Classifica assist</h3>
        <p className="mb-3 text-sm text-gray-600">AC Milan · Serie A 2026/27</p>
        <table className="w-full text-left text-xs">
          <thead>
            <tr><th scope="col">Pos.</th><th scope="col">Giocatore</th><th scope="col" className="text-right">Assist</th></tr>
          </thead>
          <tbody>
            {assists.map(player => (
              <tr key={player.name} className={player.rank === 1 ? "border-t border-gray-200 bg-red-50 font-semibold" : "border-t border-gray-200"}>
                <td className="py-1">{player.rank}</td>
                <td>{player.name}</td>
                <td className="text-right font-bold tabular-nums">{player.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={caption}>FotMob · rilevazione del 22 novembre 2026</p>
      </div>
      </div>
      <div className={panel + " flex flex-col self-stretch md:col-span-2 xl:col-span-1 xl:row-span-2"}>
        <SerieALive initial={feed} />
      </div>
      </div>
    </section>
  );
}
