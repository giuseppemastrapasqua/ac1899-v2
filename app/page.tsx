import type { Metadata } from "next";
import Link from "next/link";
import { getSerieAFeed } from "../lib/serie-a-feed";
import { supabase } from "../lib/supabase";
import { isTestArticle } from "../lib/article-seo";
import styles from "./rabdo-home.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "AC1899.IT · RABDO | Il calcio, oltre il risultato" },
  description: "Analisi tattica, scouting, documentari e Match Center: il calcio oltre il risultato, con Rabdo.",
  alternates: { canonical: "/" },
  openGraph: { title: "AC1899.IT · Il calcio, oltre il risultato", description: "Analisi, tattica e storie del Milan.", url: "/", images: ["/rabdo/hero.webp"] },
};

const YT = "https://www.youtube.com/@rabdoac1899";
const VIDEO = {
  mercato: "https://youtu.be/EO_1uYqHL60",
  monza: "https://youtu.be/d1CbOhQlXas",
  krosche: "https://youtu.be/d2WD8cFbZQM",
  storia: "https://youtu.be/kJAZY1CI2Go",
};
const premiere = Date.parse("2027-01-01T20:00:00+01:00");

type MarketStory = { id: string | number; title: string; created_at: string };
const dateFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Rome" });
const updateFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });
const background = (file: string) => ({ backgroundImage: `linear-gradient(90deg, rgba(7,8,9,.93), rgba(7,8,9,.4) 57%, rgba(7,8,9,.03)), url('/rabdo/${file}.webp')` });

function SectionTitle({ title, href, action }: { title: string; href?: string; action?: string }) {
  return <div className={styles.sectionTitle}><h2>{title}</h2><span aria-hidden="true"/>{href && <Link href={href}>{action || "Esplora"} <span aria-hidden="true">→</span></Link>}</div>;
}
function VideoCard({ image, category, title, description, href, episode }: { image: string; category: string; title: string; description: string; href: string; episode?: string }) {
  return <a className={styles.videoCard} href={href} target="_blank" rel="noopener noreferrer">
    <div className={styles.thumb}><img src={`/rabdo/${image}.webp`} alt="" loading="lazy"/><span className={styles.play} aria-hidden="true">▶</span></div>
    <div className={styles.cardText}><div className={styles.kicker}>{category}{episode && <span> · {episode}</span>}</div><h3>{title}</h3><p>{description}</p><span className={styles.cardLink}>Guarda il video →</span></div>
  </a>;
}

async function getMarketStories(): Promise<MarketStory[]> {
  try {
    const { data, error } = await supabase.from("news").select("id,title,created_at")
      .ilike("category", "%mercato%").order("created_at", { ascending: false }).limit(12).abortSignal(AbortSignal.timeout(4500));
    if (error || !data) return [];
    const seen = new Set<string>();
    return data.filter((s: MarketStory) => {
      if (!s.title || !s.created_at || isTestArticle(s.title) || !Number.isFinite(Date.parse(s.created_at)) || Date.parse(s.created_at) > Date.now()) return false;
      const key = s.title.toLocaleLowerCase("it").replace(/[^\p{L}\p{N}]/gu, "");
      if (seen.has(key)) return false;
      seen.add(key); return true;
    }).slice(0, 4);
  } catch { return []; }
}

export default async function Home() {
  const [market, feed] = await Promise.all([getMarketStories(), getSerieAFeed().catch(() => null)]);
  const now = Date.now();
  const monzaPublished = now >= premiere;
  const milanGames = (feed?.matches || []).filter(m => [m.home, m.away].includes("AC Milan"));
  const last = milanGames.filter(m => m.finished && Date.parse(m.date) <= now && m.homeGoals !== null && m.awayGoals !== null).sort((a,b) => Date.parse(b.date) - Date.parse(a.date))[0];
  const next = milanGames.filter(m => !m.finished && !m.live && Date.parse(m.date) > now).sort((a,b) => Date.parse(a.date) - Date.parse(b.date))[0];
  const table = feed?.fixturesAvailable ? feed.rows.find(r => r[1] === "AC Milan") : undefined;
  const feedTime = feed?.checkedAt && Number.isFinite(Date.parse(feed.checkedAt)) ? updateFormat.format(new Date(feed.checkedAt)) : "";
  return <main className={styles.home}>
    <div className={styles.ticker} aria-label="In evidenza">
      <a href={VIDEO.mercato} target="_blank" rel="noopener noreferrer"><img src="/rabdo/mercato.webp" alt=""/><div><span>MERCATO · EP.1/27</span><strong>Le alternative a Ramos</strong></div></a>
      {monzaPublished ? <a href={VIDEO.monza} target="_blank" rel="noopener noreferrer"><img src="/rabdo/match.webp" alt=""/><div><span>MATCH LAB · EP.2/27</span><strong>Monza–Milan: la partita da leggere</strong></div></a> : <Link href="#match-center"><img src="/rabdo/match.webp" alt=""/><div><span>MATCH LAB · 1 GEN, 20:00</span><strong>Monza–Milan: la partita da leggere</strong></div></Link>}
      <a href={VIDEO.storia} target="_blank" rel="noopener noreferrer"><img src="/rabdo/storia.webp" alt=""/><div><span>STORIE ROSSONERE</span><strong>La voglia di esserci</strong></div></a>
    </div>

    <section className={styles.opening} aria-label="In primo piano">
      <article className={styles.hero}>
        <div className={styles.heroContent}><span className={styles.heroLabel}>RABDO LAB</span><h1>IL CALCIO,<br/>OLTRE IL RISULTATO.</h1><p>Analisi, tattica e storie del Milan.</p><a className={styles.primary} href={monzaPublished ? VIDEO.monza : VIDEO.mercato} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> Guarda l’ultimo video</a></div>
      </article>
      <div className={styles.side}>
        <article className={styles.sideStory} style={background("match")}>
          <div className={styles.sideContent}><span className={styles.heroLabel}>PRE MATCH · EP.2/27</span><h2>Monza–Milan:<br/>la partita da leggere.</h2>{monzaPublished ? <a href={VIDEO.monza} target="_blank" rel="noopener noreferrer">Guarda l’analisi →</a> : <p className={styles.scheduled}>In uscita oggi alle 20:00</p>}</div>
        </article>
        <a className={`${styles.sideStory} ${styles.scoutSide}`} href={VIDEO.krosche} target="_blank" rel="noopener noreferrer">
          <img src="/rabdo/krosche.webp" alt="Copertina del video sul metodo Krösche"/>
          <div className={styles.scoutShade}><span className={styles.heroLabel}>SCOUTING LAB</span><h2>Il metodo Krösche</h2><span className={styles.cardLink}>Guarda lo studio →</span></div>
        </a>
      </div>
    </section>

    <div className={styles.body}>
      <section id="rabdo-lab" className={styles.section} aria-label="RABDO Lab">
        <SectionTitle title="RABDO Lab" href={YT} action="Tutti i video"/>
        <div className={styles.editorialGrid}>
          <Link className={styles.featureCard} href="#match-center" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/tattica.webp')"}}><span>TATTICA</span><h3>Imparare a leggere la partita</h3><p>Movimenti, principi e scelte di gioco.</p></Link>
          <Link className={styles.featureCard} href="#scouting" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/match.webp')"}}><span>SCOUTING</span><h3>Oltre il nome, il profilo</h3><p>Analisi tecnica, numeri e compatibilità.</p></Link>
          <Link className={styles.featureCard} href="#documentari" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/storia.webp')"}}><span>DOCUMENTARI</span><h3>Le storie dietro il calcio</h3><p>Il racconto oltre i novanta minuti.</p></Link>
        </div>
      </section>

      <section id="match-center" className={styles.section}>
        <SectionTitle title="Match Center" href="/campionato" action="Campionato"/>
        <div className={styles.matchPanel} id="ai-room">
          <div className={styles.matchHead}><span className={styles.kicker}>SERIE A</span>{feedTime && feed?.fixturesAvailable && <span className={styles.dataSource}>{feed.stale ? "Ultimo aggiornamento disponibile: " : "Aggiornamento: "}{feedTime} · {feed.source}</span>}</div>
          <div className={styles.matchGrid}>
            <Link href="/match" className={styles.matchBlock}><span className={styles.kicker}>ULTIMA PARTITA</span>{last ? <><div className={styles.score}><span>{last.home}</span><strong>{last.homeGoals} : {last.awayGoals}</strong><span>{last.away}</span></div><p>{dateFormat.format(new Date(last.date))} · Risultato finale</p></> : <><h3>Risultati e report</h3><p>Consulta i risultati e le partite disputate.</p></>}<span className={styles.cardLink}>Risultati →</span></Link>
            <Link href="/campionato/analisi" className={styles.matchBlock}><span className={styles.kicker}>LA PROSSIMA</span>{next ? <><h3>{next.home} – {next.away}</h3><p>{updateFormat.format(new Date(next.date))}</p></> : <><h3>Verso la prossima gara</h3><p>Calendario e analisi dell’avversario.</p></>}<span className={styles.cardLink}>Analisi tattica →</span></Link>
            <Link href="/campionato" className={styles.matchBlock}><span className={styles.kicker}>CLASSIFICA</span>{table ? <><div className={styles.standing}><strong>{table[0]}°</strong><span>{table[2]} punti<br/>{table[3]} partite</span></div><p>AC Milan</p></> : <><h3>Serie A</h3><p>Classifica e statistiche aggiornate nella sezione campionato.</p></>}<span className={styles.cardLink}>Classifica →</span></Link>
          </div>
        </div>
        <div className={styles.matchActions}><Link href="/campionato/analisi">Match Analyst</Link><Link href="/milan">Rosa e statistiche</Link><Link href="/europa-league" id="europa">Europa League</Link><Link href="/avversario">Analisi avversario</Link></div>
        {!monzaPublished && <p className={styles.notice}>EP.2/27 · L’analisi video Monza–Milan è programmata per il 1° gennaio alle 20:00 (ora italiana).</p>}
      </section>

      <section id="scouting" className={styles.section}>
        <SectionTitle title="Scouting Center" href="/wonderkids" action="Esplora i talenti"/>
        <div className={styles.videoGrid}>
          <VideoCard image="mercato" category="SCOUTING & MERCATO" episode="EP.1/27" title="Endrick e le alternative a Ramos" description="Quale profilo serve al Milan: un’alternativa o un attaccante complementare?" href={VIDEO.mercato}/>
          <VideoCard image="krosche" category="METODO SCOUTING" title="Il metodo Krösche" description="I difensori scelti in passato e i profili da valutare. Analisi, non indiscrezioni." href={VIDEO.krosche}/>
        </div>
        <div className={styles.matchActions}><Link href="/wonderkids">Wonderkids</Link><Link href="/mercato">Operazioni di mercato</Link><Link href="/statistiche">Statistiche</Link></div>
      </section>

      <section id="documentari" className={styles.section}>
        <SectionTitle title="Documentari e storie"/>
        <div className={styles.docGrid}>
          <VideoCard image="voglia" category="STORIE ROSSONERE" title="La voglia di esserci" description="Un viaggio nel sentimento rossonero, tra memoria e futuro." href={VIDEO.storia}/>
          <article className={styles.upcomingDoc} style={background("storia")}><div><span className={styles.kicker}>IN PREPARAZIONE · RABDO DOC</span><h3>Gonzalo Ramos</h3><p>La storia, il percorso e l’identità del centravanti. Un documentario in lavorazione.</p></div></article>
        </div>
      </section>

      <section id="notizie" className={styles.section}>
        <SectionTitle title="Notizie di mercato" href="/news?categoria=Mercato" action="Tutte le notizie"/>
        {market.length ? <div className={styles.newsGrid}>{market.map(s => <Link className={styles.newsItem} href={`/news/${s.id}`} key={s.id}><time dateTime={s.created_at}>{dateFormat.format(new Date(s.created_at))}</time><h3>{s.title}</h3><span aria-hidden="true">→</span></Link>)}</div> : <div className={styles.emptyNews}><p>Consulta le notizie e gli aggiornamenti di mercato nell’archivio della redazione.</p><Link href="/news?categoria=Mercato">Apri l’archivio mercato →</Link></div>}
      </section>
      <section className={styles.join}><div><span className={styles.kicker}>RABDO SU YOUTUBE</span><h2>Il calcio si capisce insieme.</h2><p>Guarda le analisi complete e condividi la tua lettura nei commenti.</p></div><a className={styles.primary} href={YT} target="_blank" rel="noopener noreferrer">Vai al canale RABDO →</a></section>
      <div className={styles.fineprint}><span>AC1899.IT è un progetto editoriale indipendente. Le immagini illustrative non sono riprese di partite.</span><Link href="/archivio-home">Archivio del sito</Link><Link href="/community">Community</Link></div>
    </div>
  </main>;
}
