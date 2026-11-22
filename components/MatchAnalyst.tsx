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
          <h4 className="font-bold">Il punto da migliorare</h4>
          <p>Il punteggio premia l’attacco, ma la rete di Masini e gli interventi richiesti a Maignan e Gila nella ripresa ricordano che la protezione dell’area resta un tema. La valutazione riguarda gli episodi osservati, senza attribuire valori statistici non disponibili.</p>
        </article>
        <section className="ac1899-box space-y-4 p-4 text-sm" aria-labelledby="match-data">
          <h3 id="match-data" className="text-xl">Dati verificati della partita</h3>
          <table className="w-full text-left tabular-nums">
            <thead><tr className="bg-gray-50"><th scope="col" className="p-2">Dato</th><th scope="col" className="p-2 text-right">Milan</th><th scope="col" className="p-2 text-right">Frosinone</th></tr></thead>
            <tbody>{[["Gol finali", "5", "1"], ["Gol primo tempo", "2", "1"], ["Gol secondo tempo", "3", "0"]].map(([label, home, away]) =>
              <tr key={label} className="border-t border-gray-100"><th scope="row" className="p-2 font-medium">{label}</th><td className="p-2 text-right">{home}</td><td className="p-2 text-right">{away}</td></tr>)}</tbody>
          </table>
          <p className="rounded-lg bg-gray-50 p-3 text-gray-600">Possesso, tiri, passaggi, xG e mappe di posizione: dati non ancora verificati per questa partita.</p>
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
