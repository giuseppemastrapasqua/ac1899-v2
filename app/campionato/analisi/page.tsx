import { sectionMetadata } from "../../../lib/site-seo";
import MatchAnalyst from "../../../components/MatchAnalyst";
export const metadata = sectionMetadata("/campionato/analisi");

const previousMeetings = [
  ["22 novembre 2026", "Milan", 5, 1, "Frosinone"],
  ["3 febbraio 2024", "Frosinone", 2, 3, "Milan"],
  ["2 dicembre 2023", "Milan", 3, 1, "Frosinone"],
  ["19 maggio 2019", "Milan", 2, 0, "Frosinone"],
  ["26 dicembre 2018", "Frosinone", 0, 0, "Milan"],
  ["1 maggio 2016", "Milan", 3, 3, "Frosinone"],
  ["20 dicembre 2015", "Frosinone", 2, 4, "Milan"],
] as const;

function PreviousMeetings() {
  return <section className="ac1899-box space-y-4 p-4 sm:p-5" aria-labelledby="precedenti-milan-frosinone">
    <header>
      <h2 id="precedenti-milan-frosinone" className="text-3xl">Milan–Frosinone · Precedenti</h2>
      <p className="text-sm text-gray-600">Sette incontri di Serie A, dal 2015 al 2026.</p>
    </header>
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {([["Vittorie Milan", 5], ["Pareggi", 2], ["Vittorie Frosinone", 0], ["Gol Milan–Frosinone", "20–9"]] as const).map(([label, value]) =>
        <div key={label} className="rounded-lg bg-gray-100 p-3"><dt className="text-sm">{label}</dt><dd className="text-2xl font-bold">{value}</dd></div>
      )}
    </dl>
    <p className="text-sm">A San Siro, tre vittorie del Milan e un pareggio. In trasferta, due vittorie e un pareggio. Cinque gare su sette hanno avuto almeno quattro gol.</p>
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Risultati dei precedenti Milan–Frosinone">
      <table className="w-full text-sm tabular-nums">
        <thead className="bg-gray-100"><tr><th scope="col" className="p-2 text-left">Data</th><th scope="col" className="p-2 text-left">Casa</th><th scope="col" className="p-2">Esito</th><th scope="col" className="p-2 text-left">Trasferta</th></tr></thead>
        <tbody>{previousMeetings.map(([date, home, homeGoals, awayGoals, away]) => (
          <tr key={date} className="border-b border-gray-100">
            <td className="p-2">{date}</td><td className="p-2">{home}</td><td className="p-2 text-center font-bold">{homeGoals}–{awayGoals}</td><td className="p-2">{away}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
    <p className="text-xs text-gray-600">Fonti: ArenaRete e CiociariaNews (precedenti fino al 2024); MilanNews (Italia), gara del 22 novembre 2026.</p>
  </section>;
}


export default function CampionatoAnalisiPage() {
  return <main className="ac1899-home min-h-screen">
    <div className="home-section-inner space-y-5">
      <h1 className="text-4xl">Match Analyst AI · Serie A</h1>
      <MatchAnalyst />
      <PreviousMeetings />
    </div>
  </main>;
}
