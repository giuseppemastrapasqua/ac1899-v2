import { milanFrosinoneStats, matchStatsSource } from "../lib/milan-frosinone-stats";

const goals = [
  ["4′", "Autogol di Calvani", "1–0"],
  ["19′", "Ramos", "2–0"],
  ["25′", "Masini", "2–1"],
  ["48′", "Jashari", "3–1"],
  ["62′", "Cissé", "4–1"],
  ["68′", "Pulisic", "5–1"],
];

const teams = [
  { name: "Milan", formation: "4-4-1-1", coach: "Rúben Amorim",
    starters: "Maignan; Gila, De Winter, Diawara, Bartesaghi; Moreira, Musah, Modrić, Pulisic; Rabiot; Ramos",
    changes: "Intervallo: Jashari per Bartesaghi; 51′ Cissé per Ramos; 71′ Pavlović per Diawara ed Estupiñán per Musah; 81′ Hutchinson per Pulisic." },
  { name: "Frosinone", formation: "3-4-1-2", coach: "Massimiliano Alvini",
    starters: "Palmisani; Cittadini, Calvani, Monterisi; Oyono, Calò, Masini, Tchato; Schmid; Ghedjemis, Kvernadze",
    changes: "Intervallo: Amey per Cittadini; 63′ Terzić per Tchato e Birligea per Kvernadze; 74′ Zerbin per Schmid; 76′ El Azzouzi per Calò." },
];

export default function MatchAnalyst() {
  return (
    <section id="match-analyst" aria-labelledby="match-analyst-title" className="ac1899-box ac1899-signature space-y-5 p-4 sm:p-5">
      <header className="border-b border-gray-200 pb-3">
        <h2 id="match-analyst-title" className="text-3xl">Match Analyst AI · Milan–Frosinone</h2>
        <p className="mt-1 text-sm text-gray-600">Serie A · 12ª giornata · San Siro · 22 novembre 2026 · Finale</p>
        <p className="mt-3 text-4xl font-bold tabular-nums" aria-label="Milan 5, Frosinone 1">MILAN 5–1 FROSINONE</p>
      </header>
      <section aria-labelledby="match-goals">
        <h3 id="match-goals" className="mb-3 text-xl">Cronologia dei gol</h3>
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {goals.map(([minute, player, score]) => <li key={minute} className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
            <strong className="block text-lg">{minute} · {score}</strong>{player}
          </li>)}
        </ol>
        <p className="mt-2 text-xs text-gray-600">Minuti secondo la cronaca MilanNews (Italia). Intervallo: 2–1.</p>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <article className="ac1899-box space-y-4 p-4 text-sm leading-relaxed" aria-labelledby="match-tactics">
          <h3 id="match-tactics" className="text-xl">Analisi tattica · La forza delle transizioni</h3>
          <p>Il Milan apre con l’autorete di Calvani e raddoppia con Ramos. Il Frosinone resta però dentro la partita: Masini accorcia e il 2–1 all’intervallo lascia il confronto aperto.</p>
          <p>La lettura di AC1899: la profondità cercata dopo la riconquista è il tema decisivo. Moreira e Rabiot collegano il recupero del pallone all’attacco dello spazio; il gol di Ramos riassume questa capacità di risalire rapidamente il campo.</p>
          <h4 className="font-bold">Il cambio che apre la ripresa</h4>
          <p>Jashari entra per Bartesaghi, Musah si sposta sulla sinistra e lo svizzero firma subito il 3–1 su invito di Rabiot. Cissé subentra poi a Ramos e segna il quarto gol, convalidato dopo il controllo VAR. Pulisic completa il risultato con una ripartenza personale.</p>
          <h4 className="font-bold">Meno conclusioni, più precisione</h4>
          <p>Il Milan conclude 12 volte contro le 15 degli ospiti, ma centra lo specchio in 8 occasioni contro 3: il 66,7% dei propri tiri, contro il 20% del Frosinone. Il dato sostiene una lettura basata sulla qualità delle ripartenze, più che sul volume offensivo.</p>
          <p>Gli xG della rilevazione scelta sono 2,50 contro 1,03, con 5 grandi occasioni a 3. Il 5–1 fotografa anche una serata molto efficace sotto porta: non va scambiato per la misura esatta delle opportunità costruite.</p>
          <h4 className="font-bold">Il punto da migliorare</h4>
          <p>I 9 angoli e i 15 tiri del Frosinone invitano a non confondere il largo successo con l’assenza di rischi. Il 53,5% di possesso e l’83% di passaggi riusciti descrivono un Milan capace di gestire il pallone; la priorità resta ridurre le occasioni concesse quando l’avversario supera la prima pressione. È la lettura editoriale di AC1899, non una conclusione automatica del punteggio.</p>
        </article>
        <section className="ac1899-box space-y-4 p-4 text-sm" aria-labelledby="match-data">
          <h3 id="match-data" className="text-xl">Dati verificati della partita</h3>
          <table className="w-full text-left tabular-nums">
            <thead><tr className="bg-gray-50"><th scope="col" className="p-2">Dato</th><th scope="col" className="p-2 text-right">Milan</th><th scope="col" className="p-2 text-right">Frosinone</th></tr></thead>
            <tbody>{milanFrosinoneStats.map(([label, home, away]) =>
              <tr key={label} className="border-t border-gray-100"><th scope="row" className="p-2 font-medium">{label}</th><td className="p-2 text-right">{home}</td><td className="p-2 text-right">{away}</td></tr>)}</tbody>
          </table>
          <div className="rounded-lg bg-gray-50 p-3">
            <h4 className="mb-2 font-bold">Gol attesi · Totali finali</h4>
            {([["Milan", 2.5], ["Frosinone", 1.03]] as const).map(([name, value]) => <div key={name} className="mb-2">
              <div className="flex justify-between"><span>{name}</span><strong>{value.toLocaleString("it-IT", { minimumFractionDigits: 2 })}</strong></div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded bg-gray-200"><div className={name === "Milan" ? "h-full bg-red-700" : "h-full bg-gray-700"} style={{ width: value / 3 * 100 + "%" }} /></div>
            </div>)}
            <p className="mt-2 text-xs text-gray-600">Fonte xG: bet365 News. Totali finali, non andamento minuto per minuto. Gli xG dipendono dal modello del fornitore; l’autogol non corrisponde a una conclusione rossonera.</p>
          </div>
          <p className="text-xs text-gray-600">{matchStatsSource}</p>
          <h4 className="font-bold">Ramos · Condizioni da valutare</h4>
          <p>Il centravanti lascia il campo per un problema fisico. In assenza di un bollettino non è possibile indicare diagnosi o tempi di recupero.</p>
          <p className="text-xs text-gray-600">Fonte dei fatti di gara: MilanNews (Italia). Analisi editoriale AC1899.</p>
        </section>
      </div>
      <section aria-labelledby="match-lineups">
        <h3 id="match-lineups" className="mb-3 text-xl">Formazioni ufficiali e sostituzioni</h3>
        <div className="grid gap-4 md:grid-cols-2">{teams.map(team => <article key={team.name} className="ac1899-box p-4 text-sm leading-relaxed">
          <h4 className="font-bold">{team.name} · {team.formation}</h4>
          <p className="mb-2 text-gray-600">Allenatore: {team.coach}</p>
          <p>{team.starters}.</p>
          <p className="mt-2"><strong>Cambi:</strong> {team.changes}</p>
        </article>)}</div>
      </section>
    </section>
  );
}
