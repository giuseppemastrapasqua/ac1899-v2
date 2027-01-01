import type { Metadata } from "next";
import Link from "next/link";
import { getSerieAFeed } from "../lib/serie-a-feed";
import { supabase } from "../lib/supabase";
import { isTestArticle } from "../lib/article-seo";
import { getLocalNews, localNewsHref } from "../lib/local-news";
import { getOfficialMilanCover } from "../lib/acmilan-news";
import { getHDNewsCover } from "../lib/news-cover-hd";
import PremiumNewsCard, { type PremiumStory } from "../components/PremiumNewsCard";
import NewsAutoRefresh from "../components/NewsAutoRefresh";
import { isMarketStory } from "../lib/news-topic";
import RabdoMatchCenter from "../components/RabdoMatchCenter";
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

type Story = PremiumStory & { coverSource?: string };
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

async function getHomeStories(): Promise<{market: PremiumStory[]; news: PremiumStory[]}> {
  const [manual, archive] = await Promise.all([
    (async (): Promise<Story[]> => {
      try {
        const { data, error } = await supabase.from("news").select("id,title,category,image_url,created_at")
          .order("created_at", { ascending: false }).limit(80).abortSignal(AbortSignal.timeout(4500));
        if (error || !data) return [];
        return data.map(row => ({ title:row.title, date:row.created_at, category:row.category, image:row.image_url || undefined, href:`/news/${row.id}` }));
      } catch { return []; }
    })(),
    getLocalNews({ ingest: false }).then(stories => stories.map(s => ({ title:s.title, date:s.date, category:s.category, source:s.hideSource?"":s.source, coverSource:s.coverSource, href:localNewsHref(s.id) }))).catch((): Story[] => []),
  ]);
  const seen = new Set<string>();
  const all: Story[] = [...manual, ...archive].sort((a,b) => Date.parse(b.date) - Date.parse(a.date)).filter(s => {
    if (!s.title || !s.date || isTestArticle(s.title) || !Number.isFinite(Date.parse(s.date)) || Date.parse(s.date) > Date.now()) return false;
    const key = s.title.toLocaleLowerCase("it").replace(/[^\p{L}\p{N}]/gu, "");
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  const selectedMarket = all.filter(isMarketStory).slice(0,4);
  const marketUrls=new Set(selectedMarket.map(s=>s.href));
  const selectedNews = all.filter(s => !marketUrls.has(s.href)).slice(0,7);
  const withCover = async (s:Story): Promise<PremiumStory> => ({ ...s, image:s.image || (s.coverSource ? await getOfficialMilanCover(s.coverSource).catch(()=>undefined) : undefined) });
  const [market,news] = await Promise.all([Promise.all(selectedMarket.map(withCover)),Promise.all(selectedNews.map(withCover))]);
  if(news.length===7){
    // Prefer the newest article with a genuinely high-resolution original photo.
    // The remaining articles retain their date ordering and are never removed.
    let index=0;
    let hd=await getHDNewsCover(news[0].image,selectedNews[0].coverSource).catch(()=>undefined);
    if(!hd){
      const alternatives=await Promise.all(news.slice(1).map((story,i)=>getHDNewsCover(story.image,selectedNews[i+1].coverSource).catch(()=>undefined)));
      const found=alternatives.findIndex(Boolean);
      if(found!==-1){index=found+1;hd=alternatives[found];}
    }
    if(hd){
      const [lead]=news.splice(index,1);
      news.push({...lead,image:hd.image,imageWidth:hd.width,imageHeight:hd.height});
    }else{
      // The large tile uses native-HD RABDO artwork (marked illustrative) if no
      // genuine photo qualifies. Small cards still use their source images.
      const [lead]=news.splice(0,1);
      news.push({...lead,image:undefined});
    }
  }
  return {market,news};
}

export default async function Home() {
  const [{market,news}, feed] = await Promise.all([getHomeStories(), getSerieAFeed().catch(() => null)]);
  const now = Date.now();
  const monzaPublished = now >= premiere;
  return <main className={styles.home}>
    <NewsAutoRefresh />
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
      <section id="calciomercato" className={styles.section}>
        <SectionTitle title="Calciomercato" href="/news?categoria=Mercato" action="Tutto il mercato"/>
        {market.length ? <div className={styles.marketNewsGrid}>{market.map(s=><PremiumNewsCard key={s.href} story={s}/>)}</div> : <div className={styles.emptyNews}><Link href="/news?categoria=Mercato">Apri le notizie di mercato →</Link></div>}
        <div className={styles.marketCallout}><img src="/rabdo/mercato.webp" alt="" loading="lazy"/><div><span className={styles.kicker}>RABDO · SCOUTING &amp; MERCATO</span><strong>Quale attaccante serve al Milan?</strong><p>Le alternative a Ramos, tra dati, profili e caratteristiche.</p></div><a className={styles.primary} href={VIDEO.mercato} target="_blank" rel="noopener noreferrer">▶ Guarda l’analisi</a></div>
      </section>

      <section id="match-center" className={styles.section}>
        <SectionTitle title="Match Center" href="/match-center" action="Apri Match Center"/>
        <div id="ai-room"><RabdoMatchCenter feed={feed} videoHref={VIDEO.monza} videoAvailable={monzaPublished}/></div>
        {!monzaPublished && <p className={styles.notice}>EP.2/27 · L’analisi video Monza–Milan è programmata per il 1° gennaio alle 20:00 (ora italiana).</p>}
      </section>

      <section id="notizie" className={styles.section}>
        <SectionTitle title="Ultime notizie" href="/news" action="Tutte le notizie"/>
        {news.length ? <div className={`${styles.newsFrontGrid} ${news.length===7?styles.newsFrontFeatured:""}`}>{news.map((s,i)=><PremiumNewsCard key={s.href} story={s} featured={news.length===7 && i===news.length-1}/>)}</div> : <div className={styles.emptyNews}><Link href="/news">Consulta l’archivio della redazione →</Link></div>}
      </section>

      <section id="rabdo-lab" className={styles.section} aria-label="RABDO Lab">
        <SectionTitle title="RABDO Lab" href={YT} action="Tutti i video"/>
        <div className={styles.editorialGrid}>
          <Link className={styles.featureCard} href="#match-center" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/tattica.webp')"}}><span>TATTICA</span><h3>Imparare a leggere la partita</h3><p>Movimenti, principi e scelte di gioco.</p></Link>
          <Link className={styles.featureCard} href="#scouting" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/match.webp')"}}><span>SCOUTING</span><h3>Oltre il nome, il profilo</h3><p>Analisi tecnica, numeri e compatibilità.</p></Link>
          <Link className={styles.featureCard} href="#documentari" style={{backgroundImage:"linear-gradient(0deg,#070809 2%,transparent 80%),url('/rabdo/storia.webp')"}}><span>DOCUMENTARI</span><h3>Le storie dietro il calcio</h3><p>Il racconto oltre i novanta minuti.</p></Link>
        </div>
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

      <section className={styles.join}><div><span className={styles.kicker}>RABDO SU YOUTUBE</span><h2>Il calcio si capisce insieme.</h2><p>Guarda le analisi complete e condividi la tua lettura nei commenti.</p></div><a className={styles.primary} href={YT} target="_blank" rel="noopener noreferrer">Vai al canale RABDO →</a></section>
      <div className={styles.fineprint}><span>AC1899.IT è un progetto editoriale indipendente. Le immagini illustrative non sono riprese di partite.</span><Link href="/archivio-home">Archivio del sito</Link><Link href="/community">Community</Link></div>
    </div>
  </main>;
}
