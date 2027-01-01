import type { Metadata } from "next";
import Link from "next/link";
import { getSerieAFeed } from "../../lib/serie-a-feed";
import RabdoMatchCenter from "../../components/RabdoMatchCenter";
import styles from "../rabdo-home.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title:"Match Center | AC1899.IT · RABDO", description:"Calendario, risultati, forma recente e classifica del Milan in Serie A.", alternates:{canonical:"/match-center"} };
export default async function MatchCenterPage() {
  const feed = await getSerieAFeed().catch(() => null);
  const videoAvailable = Date.now() >= Date.parse("2027-01-01T20:00:00+01:00");
  return <main className={styles.home}><div className={styles.body}>
    <div className={styles.matchPageHeader}><Link href="/">Home /</Link><h1>Match Center</h1><p>Partite, risultati, forma e classifica del Milan.</p></div>
    <RabdoMatchCenter feed={feed} full videoHref="https://youtu.be/d1CbOhQlXas" videoAvailable={videoAvailable}/>
    <div className={styles.fineprint}><span>Dati: archivio sportivo AC1899. Orari e risultati soggetti agli aggiornamenti della fonte.</span><Link href="/">Torna alla home →</Link></div>
  </div></main>;
}
