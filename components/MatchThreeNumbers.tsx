import Link from "next/link";

const metrics = [
  { label: "Tiri in porta", values: [8, 3], scale: 8, unit: "", note: "Milan più preciso: 8 nello specchio su 12 conclusioni, contro 3 su 15." },
  { label: "Gol attesi (xG)", values: [2.5, 1.03], scale: 3, unit: "", note: "Totali finali del modello riportato da bet365 News." },
  { label: "Grandi occasioni", values: [5, 3], scale: 5, unit: "", note: "Cinque opportunità rossonere; il Frosinone resta pericoloso." },
];

export default function MatchThreeNumbers() {
  return <section className="ac1899-box ac1899-signature space-y-4 p-4 sm:p-6" aria-labelledby="tre-numeri">
    <header>
      <h2 id="tre-numeri" className="text-3xl sm:text-4xl">La Partita in 3 Numeri</h2>
      <p className="text-sm font-semibold">Milan 5–1 Frosinone · Serie A · 22 novembre 2026</p>
    </header>
    <div className="grid gap-3 md:grid-cols-3">
      {metrics.map(({ label, values, scale, unit, note }) => <figure key={label} className="min-w-0 rounded-lg bg-gray-50 p-3">
        <figcaption className="mb-2 font-bold">{label}</figcaption>
        {["Milan", "Frosinone"].map((team, index) => <div key={team} className="mb-2">
          <div className="flex justify-between text-sm"><span>{team}</span><strong>{values[index].toLocaleString("it-IT")}{unit}</strong></div>
          <div aria-hidden="true" className="h-2 rounded bg-gray-200">
            <div className={index === 0 ? "h-full rounded bg-red-700" : "h-full rounded bg-gray-700"} style={{ width: values[index] / scale * 100 + "%" }} />
          </div>
        </div>)}
        <p className="mt-3 text-sm">{note}</p>
      </figure>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-gray-600">Fonti: Sky Sport (tiri in porta), bet365 News (xG e grandi occasioni) · Finale · Verifica del 23 novembre 2026.</p>
      <Link className="font-semibold" href="/campionato/analisi#match-analyst">Leggi l’analisi completa →</Link>
    </div>
  </section>;
}
