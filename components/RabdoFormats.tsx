import Link from "next/link";
import { RABDO_FORMATS, formatVideos, episodeCode, RABDO_CHANNEL } from "../lib/rabdo-formats";
import type { RabdoVideo } from "../lib/rabdo-video-feed";
import { contentFreshness } from "../lib/content-freshness";
import styles from "../app/rabdo-home.module.css";

export default function RabdoFormats({ videos, now }: { videos: RabdoVideo[]; now: number }) {
  return <>
    <div className={styles.sectionTitle}><h2>RABDO Lab</h2><span aria-hidden="true"/><a href={RABDO_CHANNEL} target="_blank" rel="noopener noreferrer">Tutti i video <span aria-hidden="true">→</span></a></div>
    <p className={styles.formatIntro}>Il calcio, oltre il risultato. Sei format originali, un solo metodo: capire il gioco.</p>
    <div className={styles.formatGrid}>
      {RABDO_FORMATS.map(format => {
        const latest = formatVideos(videos, format.slug, now)[0];
        const fresh = contentFreshness(latest?.publishedAt, now, "video");
        return <article className={styles.formatCard} key={format.slug}>
          <Link className={styles.formatCover} href={`/rabdo-lab/${format.slug}`} aria-label={`Esplora ${format.title}`}>
            <img src={format.image} alt="" loading="lazy" decoding="async"/>
            <div className={styles.formatCoverShade}/>
            <h3>{format.title}</h3>
          </Link>
          <div className={styles.formatBody}>
            <p>{format.description}</p>
            {latest ? <a className={styles.formatEpisode} href={latest.href} target="_blank" rel="noopener noreferrer">
              <img src={latest.image} alt="" loading="lazy"/>
              <div><span className={fresh ? styles.formatNewText : styles.formatEpisodeLabel}>{fresh ? "NUOVO VIDEO" : "ULTIMO EPISODIO"}{episodeCode(latest) ? " · " + episodeCode(latest) : ""}</span><strong>{latest.title}</strong></div>
              <span className={styles.formatPlay} aria-hidden="true">▶</span>
            </a> : <div className={styles.formatEmpty}><span className={styles.formatEmptyIcon} aria-hidden="true">▶</span><div><strong>Il primo episodio deve ancora uscire</strong><span>Qui troverai i video del format.</span></div></div>}
            <Link className={styles.formatLink} href={`/rabdo-lab/${format.slug}`}>Esplora il format <span aria-hidden="true">→</span></Link>
          </div>
        </article>;
      })}
    </div>
  </>;
}
