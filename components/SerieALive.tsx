"use client";
import { useEffect, useState } from "react";
import type { SerieAFeed } from "../lib/serie-a-feed";
import StandingsTable from "./StandingsTable";
const romeDay = (date: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(date);
const time = (date: string) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" }).format(new Date(date));
export default function SerieALive({ initial, mode = "full" }: { initial: SerieAFeed; mode?: "full" | "table" | "summary" }) {
  const [feed, setFeed] = useState(initial);
  const [error, setError] = useState(false);
  useEffect(() => { setFeed(initial); }, [initial]);
  useEffect(() => {
    let controller: AbortController | undefined;
    async function refresh() {
      if (document.hidden) return;
      controller?.abort(); controller = new AbortController();
      try {
        const res = await fetch("/api/serie-a", { cache: "no-store", signal: controller.signal });
        if (!res.ok) throw new Error("feed");
        const data: SerieAFeed = await res.json();
        if (!Array.isArray(data.rows) || data.rows.length !== 20 || !Array.isArray(data.matches)) throw new Error("feed");
        setFeed(data); setError(false);
      } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setError(true); }
    }
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); controller?.abort(); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const today = romeDay(new Date());
  const matches = feed.matches.filter(m => romeDay(new Date(m.date)) === today);
  const milan = feed.rows.find(r => r[1] === "AC Milan");
  const notice = <p className="mt-3 text-xs text-gray-500">{error || feed.stale ? "Aggiornamento temporaneamente non disponibile. Ultimi dati ricevuti: " : ""}{feed.source} · {feed.tableUpdated ? "Dati fonte: " + feed.tableUpdated + " · " : ""}Controllo server: {time(feed.checkedAt)}{feed.provisional ? " · Classifica provvisoria a partite in corso" : ""} · Aggiornamento automatico ogni minuto.</p>;
  if (mode === "summary") return <>{milan && <div className="my-3 flex gap-6"><div><strong className="text-3xl">{milan[0]}°</strong><p>Posizione</p></div><div><strong className="text-3xl">{milan[2]}</strong><p>Punti</p></div><div><strong className="text-3xl">{milan[3]}</strong><p>Partite</p></div></div>}{notice}</>;
  return <div>
    {mode === "full" && <section className="mb-5" aria-labelledby="serie-a-today"><h3 id="serie-a-today" className="mb-3 text-xl font-bold">Serie A · Risultati di oggi</h3><p className="mb-2 text-sm text-gray-500">{new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" }).format(new Date())}</p>
    {matches.length ? <ul className="grid gap-2 sm:grid-cols-2">{matches.map(m => <li key={m.id} className="rounded-lg border border-gray-200 p-3"><div className="flex justify-between gap-3 text-sm font-semibold"><span>{m.home} – {m.away}</span><strong>{m.homeGoals !== null && m.awayGoals !== null ? m.homeGoals + "–" + m.awayGoals : "—"}</strong></div><p className="mt-1 text-xs text-gray-500">{time(m.date)} · {m.finished ? "FINITA" : m.status === "HalfTime" ? "INTERVALLO" : m.live ? "IN CORSO" : m.status === "PreMatch" ? "DA GIOCARE" : "STATO DA CONFERMARE"}</p></li>)}</ul> : <p className="text-sm">{feed.fixturesAvailable ? "Nessuna partita di Serie A in programma oggi." : "Risultati temporaneamente non disponibili."}</p>}</section>}
    <h3 className="mb-2 text-xl font-bold">Classifica Serie A · 20 squadre</h3><StandingsTable rows={feed.rows} title="Classifica completa Serie A" expanded compact />{notice}
  </div>;
}
