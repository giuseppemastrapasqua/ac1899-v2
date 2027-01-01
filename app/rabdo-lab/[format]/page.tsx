import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RABDO_BASE_VIDEOS, RABDO_CHANNEL, RABDO_FORMATS, formatVideos, episodeCode } from "../../../lib/rabdo-formats";
import { getRabdoVideos } from "../../../lib/rabdo-video-feed";
import { contentFreshness } from "../../../lib/content-freshness";
import NewsAutoRefresh from "../../../components/NewsAutoRefresh";
import styles from "../../rabdo-home.module.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ format: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { format: slug } = await params;
  const format = RABDO_FORMATS.find(item => item.slug === slug);
  return format ? { title: format.title + " · RABDO Lab", description: format.description, alternates: { canonical: "/rabdo-lab/" + format.slug }, openGraph: { images: [format.image] } } : { title: "RABDO Lab" };
}

export default async function FormatPage({ params }: Props) {
  const { format: slug } = await params;
  const format = RABDO_FORMATS.find(item => item.slug === slug);
  if (!format) notFound();
  const now = Date.now();
  const videos = formatVideos(await getRabdoVideos(RABDO_BASE_VIDEOS, now), format.slug, now);
  const localDate = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" });
  return <main className={styles.home}>
    <NewsAutoRefresh/>
    <div className={styles.body}>
      <nav className={styles.formatBreadcrumb} aria-label="Percorso"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/#rabdo-lab">RABDO Lab</Link><span aria-hidden="true">/</span><span>{format.title}</span></nav>
      <header className={styles.formatPageHero} style={{ backgroundImage: `linear-gradient(90deg,rgba(8,9,10,.94) 5%,rgba(8,9,10,.72) 44%,rgba(8,9,10,.06)),url('${format.image}')` }}>
        <div><span className={styles.heroLabel}>RABDO LAB</span><h1>{format.title}</h1><p>{format.description}</p><p className={styles.formatSubjects}>{format.subjects}</p></div>
      </header>
      <nav className={styles.formatNav} aria-label="Format RABDO Lab">
        {RABDO_FORMATS.map(item => <Link key={item.slug} href={`/rabdo-lab/${item.slug}`} aria-current={item.slug === format.slug ? "page" : undefined}>{item.title}</Link>)}
      </nav>
      <section className={styles.section} aria-labelledby="format-episodes">
        <div className={styles.sectionTitle}><h2 id="format-episodes">Tutti gli episodi</h2><span aria-hidden="true"/></div>
        {videos.length ? <div className={styles.formatArchive}>
          {videos.map(video => {
            const fresh = contentFreshness(video.publishedAt, now, "video");
            const date = video.publishedAt && Number.isFinite(Date.parse(video.publishedAt)) ? localDate.format(new Date(video.publishedAt)) : undefined;
            return <a className={[styles.formatArchiveCard, fresh && styles.freshCard].filter(Boolean).join(" ")} key={video.href} href={video.href} target="_blank" rel="noopener noreferrer">
              <div className={styles.formatArchiveImage}><img src={video.image} alt="" loading="lazy"/>{fresh && <span className={`${styles.freshBadge} ${styles.hotBadge}`}>NUOVO VIDEO</span>}<span className={styles.play} aria-hidden="true">▶</span></div>
              <div><p>{[episodeCode(video), date].filter(Boolean).join(" · ") || format.title}</p><h3>{video.title}</h3><span className={styles.cardLink}>Guarda su YouTube →</span></div>
            </a>;
          })}
        </div> : <div className={styles.formatArchiveEmpty}><div><h3>Nessun episodio pubblicato</h3><p>Il format è pronto: gli episodi compariranno qui quando saranno pubblicati nell’archivio RABDO.</p><Link className={styles.formatLink} href="/#rabdo-lab">Scopri gli altri format →</Link></div></div>}
      </section>
      <section className={styles.join}><div><h2>Il calcio, oltre il risultato.</h2><p>Segui RABDO su YouTube per i prossimi episodi.</p></div><a className={styles.primary} href={RABDO_CHANNEL} target="_blank" rel="noopener noreferrer">Vai al canale RABDO →</a></section>
      <div className={styles.fineprint}><span>AC1899.IT · Progetto editoriale indipendente. Le copertine dei format sono immagini illustrative.</span><Link href="/#rabdo-lab">Torna a RABDO Lab</Link></div>
    </div>
  </main>;
}
