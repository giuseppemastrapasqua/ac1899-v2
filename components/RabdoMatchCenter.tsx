import Link from "next/link";
import ClubCrest from "./ClubCrest";
import type { SerieAFeed } from "../lib/serie-a-feed";
import type { LeagueMatch } from "../lib/serie-a-parser";
import type { StandingRow } from "../lib/home-standings";
import styles from "../app/rabdo-match.module.css";

const formatDate = new Intl.DateTimeFormat("it-IT", { weekday:"short", day:"numeric", month:"long", timeZone:"Europe/Rome" });
const formatDay = new Intl.DateTimeFormat("it-IT", { day:"numeric", month:"short", timeZone:"Europe/Rome" });
const formatTime = new Intl.DateTimeFormat("it-IT", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Rome" });
const lastUpdated = new Intl.DateTimeFormat("it-IT", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"Europe/Rome" });

function teamName(team: string) { return team === "AC Milan" ? "Milan" : team; }
function validDate(match: LeagueMatch) { return Number.isFinite(Date.parse(match.date)); }
function isMilan(match: LeagueMatch) { return match.home === "AC Milan" || match.away === "AC Milan"; }
function outcome(match: LeagueMatch) {
  const home = match.homeGoals ?? 0, away = match.awayGoals ?? 0;
  const delta = isMilan(match) && match.home === "AC Milan" ? home - away : away - home;
  return delta > 0 ? ["V", "Vittoria", "win"] as const : delta < 0 ? ["P", "Sconfitta", "loss"] as const : ["N", "Pareggio", "draw"] as const;
}
function TeamFlag({ team }: { team: string }) {
  return <div className={`${styles.team} ${team === "AC Milan" ? styles.milanTeam : ""}`}><ClubCrest team={team} size="large"/><strong>{teamName(team)}</strong></div>;
}
function ResultRow({ match }: { match: LeagueMatch }) {
  const completed = match.finished && match.homeGoals !== null && match.awayGoals !== null;
  const running = match.live && match.homeGoals !== null && match.awayGoals !== null;
  const [short, label, key] = completed ? outcome(match) : ["", "", ""] as const;
  return <div className={styles.resultRow}><time dateTime={match.date}>{formatDay.format(new Date(match.date))}</time><span className={`${styles.homeClub} ${match.home === "AC Milan" ? styles.rosonero : ""}`}><span>{teamName(match.home)}</span><ClubCrest team={match.home}/></span><strong className={styles.resultScore}>{completed || running ? `${match.homeGoals} : ${match.awayGoals}` : formatTime.format(new Date(match.date))}</strong><span className={`${styles.awayClub} ${match.away === "AC Milan" ? styles.rosonero : ""}`}><ClubCrest team={match.away}/><span>{teamName(match.away)}</span></span><span className={`${styles.resultTag} ${key ? styles[key] : ""}`} aria-label={label || (running ? "In corso" : "In programma")}>{short || (running ? "LIVE" : "–")}</span></div>;
}
function Table({ rows, full, provisional = false }: { rows: StandingRow[]; full?: boolean; provisional?: boolean }) {
  return <div className={styles.tableWrap}><table className={styles.table}><caption className={styles.srOnly}>{provisional ? "Classifica Serie A provvisoria" : "Classifica Serie A"}</caption><thead><tr><th scope="col">POS</th><th scope="col" className={styles.clubColumn}>SQUADRA</th><th scope="col">PG</th>{full && <><th scope="col">V</th><th scope="col">N</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GS</th></>}<th scope="col">PT</th></tr></thead><tbody>{rows.map(r => <tr key={r[1]} className={r[1] === "AC Milan" ? styles.selected : ""}><td>{r[0]}</td><th scope="row" className={styles.clubColumn}><span className={styles.tableClub}><ClubCrest team={r[1]}/><span>{teamName(r[1])}</span></span></th><td>{r[3]}</td>{full && <><td>{r[4]}</td><td>{r[5]}</td><td>{r[6]}</td><td>{r[7]}</td><td>{r[8]}</td></>}<td className={styles.points}>{r[2]}</td></tr>)}</tbody></table></div>;
}
export default function RabdoMatchCenter({ feed, full = false, videoHref, videoAvailable = false }: { feed: SerieAFeed | null; full?: boolean; videoHref?: string; videoAvailable?: boolean }) {
  const now = Date.now();
  const matches = feed?.fixturesAvailable ? feed.matches.filter(m => isMilan(m) && validDate(m)).sort((a,b) => Date.parse(a.date) - Date.parse(b.date)) : [];
  const completed = matches.filter(m => m.finished && m.homeGoals !== null && m.awayGoals !== null && Date.parse(m.date) <= now);
  const recent = completed.slice(-5);
  const upcoming = matches.filter(m => !m.finished && !m.live && Date.parse(m.date) > now);
  const current = !feed?.stale ? matches.find(m => m.live && Date.parse(m.date) <= now) : undefined;
  const next = current || upcoming[0];
  const last = recent[recent.length - 1];
  const table = feed?.fixturesAvailable ? [...feed.rows].sort((a,b) => a[0]-b[0]) : [];
  const milan = table.find(r => r[1] === "AC Milan");
  const miniRows = table.length ? table.slice(0, Math.min(5, table.length)) : [];
  if (milan && !miniRows.some(r => r[1] === "AC Milan")) miniRows.push(milan);
  const updated = feed?.checkedAt && Number.isFinite(Date.parse(feed.checkedAt)) ? lastUpdated.format(new Date(feed.checkedAt)) : "";
  const goals = milan ? milan[7] + milan[8] : 0;
  const showVideo = !!videoHref && videoAvailable && next?.home === "Monza" && next.away === "AC Milan";
  return <div className={styles.center}>
    <div className={styles.statusLine}><span className={styles.competition}><span aria-hidden="true" /> SERIE A <b>2026/27</b></span><span className={styles.source}>{feed?.fixturesAvailable && updated ? <>{feed.stale ? "Ultimo dato disponibile: " : "Aggiornamento: "}{updated} · {feed.source}{feed.provisional && " · Dati provvisori"}</> : "Dati aggiornati non disponibili"}</span></div>
    <div className={styles.topGrid}>
      <article className={styles.fixture} aria-label={current ? "Partita in corso" : "Prossima partita"}>
        <div className={styles.fixtureHeader}><span className={styles.eyebrow}>{current ? "PARTITA IN CORSO" : "PROSSIMA PARTITA"}</span>{next && <time dateTime={next.date}>{formatDate.format(new Date(next.date))}</time>}</div>
        {next ? <><div className={styles.duel}><TeamFlag team={next.home}/><div className={styles.duelTime}>{current && current.homeGoals !== null && current.awayGoals !== null ? <><strong>{current.homeGoals}:{current.awayGoals}</strong><span>IN CORSO</span></> : <><strong>{formatTime.format(new Date(next.date))}</strong><span>CALCIO D’INIZIO</span></>}</div><TeamFlag team={next.away}/></div><div className={styles.fixtureFooter}><span>{current ? "Risultato provvisorio" : next.home === "AC Milan" ? "In casa" : "In trasferta"}</span>{showVideo ? <a href={videoHref} target="_blank" rel="noopener noreferrer" className={styles.cta}>▶ Guarda il prepartita</a> : <Link href="/campionato/analisi" className={styles.cta}>Analisi dell’avversario <span aria-hidden="true">→</span></Link>}</div></> : <div className={styles.unavailable}><h3>Calendario rossonero</h3><p>Il prossimo incontro sarà mostrato quando è disponibile un calendario verificato.</p><Link className={styles.cta} href="/campionato">Consulta il calendario →</Link></div>}
      </article>
      <article className={styles.rankCard}><div className={styles.cardHeader}><h3>Classifica</h3><Link href={full ? "#classifica-completa" : "/match-center#classifica-completa"}>Completa →</Link></div>{miniRows.length ? <Table rows={miniRows} provisional={feed?.provisional}/> : <p className={styles.empty}>Classifica non disponibile.</p>}{milan && <div className={styles.rankBottom}><span>POSIZIONE MILAN</span><strong>{milan[0]}°</strong><span><b>{milan[2]}</b> punti</span></div>}</article>
    </div>
    <div className={styles.bottomGrid}>
      <article className={styles.statCard}><div className={styles.cardHeader}><h3>Ultimo risultato</h3>{last && <time dateTime={last.date}>{formatDay.format(new Date(last.date))}</time>}</div>{last ? <><div className={styles.lastScore}><div><span className={styles.clubSmall}><ClubCrest team={last.home} size="medium"/>{teamName(last.home)}</span><strong>{last.homeGoals}</strong></div><span className={styles.lastDivider}>:</span><div><span className={styles.clubSmall}><ClubCrest team={last.away} size="medium"/>{teamName(last.away)}</span><strong>{last.awayGoals}</strong></div></div><Link className={styles.textLink} href="/match">Risultati e report →</Link></> : <p className={styles.empty}>Risultato non disponibile.</p>}</article>
      <article className={styles.statCard}><div className={styles.cardHeader}><h3>Forma recente</h3><span>ULTIME {recent.length || 5}</span></div>{recent.length ? <><div className={styles.formStrip}>{recent.map(m => { const [short,label,key] = outcome(m); return <div key={m.id} title={`${teamName(m.home)} ${m.homeGoals}:${m.awayGoals} ${teamName(m.away)} · ${label}`} className={styles.formItem}><span className={`${styles.formBadge} ${styles[key]}`} aria-label={label}>{short}</span><ClubCrest team={m.home === "AC Milan" ? m.away : m.home}/><small>{teamName(m.home === "AC Milan" ? m.away : m.home).slice(0,3).toUpperCase()}</small></div> })}</div><div className={styles.legend}><span><i className={styles.win}/> Vittoria</span><span><i className={styles.draw}/> Pareggio</span><span><i className={styles.loss}/> Sconfitta</span></div></> : <p className={styles.empty}>Storico delle partite non disponibile.</p>}</article>
      <article className={styles.statCard}><div className={styles.cardHeader}><h3>Bilancio stagionale</h3><span>IN CAMPIONATO</span></div>{milan ? <><div className={styles.goalSummary}><div><strong>{milan[7]}</strong><span>Gol fatti</span></div><div><strong>{milan[8]}</strong><span>Gol subiti</span></div><div><strong>{milan[7]-milan[8]>0?"+":""}{milan[7]-milan[8]}</strong><span>Differenza</span></div></div>{goals > 0 && <div className={styles.goalBar} aria-label={`${milan[7]} gol fatti, ${milan[8]} gol subiti`}><span style={{width:`${milan[7]/goals*100}%`}}/><span style={{width:`${milan[8]/goals*100}%`}}/></div>}<div className={styles.statNote}>{milan[4]} vinte · {milan[5]} pari · {milan[6]} perse</div></> : <p className={styles.empty}>Numeri stagionali non disponibili.</p>}</article>
    </div>
    {full && <><div className={styles.detailGrid}><section className={styles.detailPanel} aria-labelledby="calendario-milan"><div className={styles.cardHeader}><h3 id="calendario-milan">Calendario Milan</h3><span>ORA ITALIANA</span></div><h4>Prossimi incontri</h4>{upcoming.length ? upcoming.slice(0,8).map(m => <ResultRow key={m.id} match={m}/>) : <p className={styles.empty}>Calendario non disponibile.</p>}<h4>Ultimi incontri</h4>{recent.length ? [...recent].reverse().map(m => <ResultRow key={m.id} match={m}/>) : <p className={styles.empty}>Risultati non disponibili.</p>}</section><section id="classifica-completa" className={styles.detailPanel} aria-labelledby="classifica-title"><div className={styles.cardHeader}><h3 id="classifica-title">Classifica completa</h3>{feed?.provisional && <span>PROVVISORIA</span>}</div>{table.length ? <Table rows={table} full provisional={feed?.provisional}/> : <p className={styles.empty}>Classifica non disponibile.</p>}</section></div></>}
    <div className={styles.quickLinks}><Link href="/campionato/analisi"><span>Analisi tattica</span><b aria-hidden="true">↗</b></Link><Link href="/milan"><span>Rosa e statistiche</span><b aria-hidden="true">↗</b></Link><Link href="/europa-league"><span>Europa League</span><b aria-hidden="true">↗</b></Link><Link href="/avversario"><span>Analisi avversario</span><b aria-hidden="true">↗</b></Link></div>
  </div>;
}
