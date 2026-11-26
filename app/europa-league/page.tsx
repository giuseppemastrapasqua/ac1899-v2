import Link from "next/link";
import MatchCard from "../../components/MatchCard";
import { sectionMetadata } from "../../lib/site-seo";

export const metadata = sectionMetadata("/europa-league");

const milan = { name: "Milan", id: 489 };
const matchReport = "/news/lettura/web-749d5dd8d6921aa1dd";

export default function EuropaLeaguePage() {
  return (
    <main className="ac1899-home min-h-screen">
      <div className="home-section-inner space-y-6">
        <h1 className="text-4xl">Europa League 2026/27</h1>
        <div className="grid gap-4 md:grid-cols-2">
          <section aria-labelledby="latest-result">
            <h2 id="latest-result" className="mb-2 text-xl">Ultimo risultato</h2>
            <MatchCard home={{ name: "Olympiacos", id: 553 }} away={milan} date="2026-11-26"
              venue="Stadio Georgios Karaiskákis" competition="Europa League" league={3}
              value="2–4" status="FINITA" note="5ª giornata · Hutchinson, Cissé, Pulisic e Moreira" />
            <p className="mt-3 flex flex-wrap gap-4">
              <Link href={matchReport} className="font-semibold underline">Cronaca e tabellino</Link>
              <Link href="/news/lettura/web-1f215abdbc1dbfbcfc" className="font-semibold underline">Highlights</Link>
            </p>
          </section>
          <section aria-labelledby="next-match">
            <h2 id="next-match" className="mb-2 text-xl">Prossima partita</h2>
            <MatchCard home={milan} away={{ name: "Sunderland", id: 746 }} date="2026-12-10"
              venue="Stadio San Siro" competition="Europa League" league={3}
              value="21:00" status="CASA" note="6ª giornata · Orario italiano" />
          </section>
        </div>

        <section className="ac1899-box p-5" aria-labelledby="europa-standings">
          <h2 id="europa-standings" className="text-xl">Classifica Europa League</h2>
          <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Punti", 6], ["Partite", 5], ["Gol fatti", 8], ["Gol subiti", 9]].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm">{label}</dt>
                <dd className="text-2xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
          <p>Il Milan era 20° dopo le partite delle 18:45 del 26 novembre, nella classifica provvisoria della quinta giornata.</p>
          <p className="mt-3 flex flex-wrap gap-4">
            <Link href="/news/lettura/tmw-e06764c2041e7cc451" className="font-semibold underline">Il punto dopo il 2–4</Link>
            <a href="https://it.uefa.com/uefaeuropaleague/standings/" className="font-semibold underline">Classifica completa UEFA</a>
          </p>
        </section>

        <section aria-labelledby="europa-analysis">
          <h2 id="europa-analysis" className="mb-2 text-xl">Analisi delle partite</h2>
          <Link href={matchReport} className="font-semibold underline">La rimonta al Pireo</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/europa-league/analisi" className="font-semibold underline">Match Analyst · 4ª giornata</Link>
        </section>
      </div>
    </main>
  );
}
