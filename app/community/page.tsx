import type { Metadata } from "next";
import Link from "next/link";
import CommunityLab from "../../components/CommunityLab";
import styles from "../rabdo-home.module.css";
import community from "../rabdo-community.module.css";

export const metadata: Metadata = { title:"Curva 1899 · Community RABDO", description:"Sondaggi, pronostici, pagelle, quiz, formazione e domande a RABDO.", alternates:{canonical:"/community"}, robots:{index:false,follow:true} };
export default function CommunityPage(){
  return <main className={styles.home}><div className={styles.body}>
    <nav className={styles.formatBreadcrumb} aria-label="Percorso"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Curva 1899</span></nav>
    <header className={community.hubHero}><div><span className={community.brandLabel}>AC1899.IT · COMMUNITY</span><h1>CURVA 1899</h1><p>Il calcio si capisce insieme. Vota, pronostica, crea la tua formazione e proponi il prossimo video.</p></div></header>
    <nav className={community.hubNav} aria-label="Sezioni della community">{[["sondaggio","Sondaggi"],["pronostici","Pronostici"],["classifica","Classifica"],["pagelle","Pagelle"],["quiz","Quiz"],["formazione","Formazione"],["domande","Domande a RABDO"]].map(([id,label])=><a href={"#"+id} key={id}>{label}</a>)}</nav>
    <CommunityLab full/>
    <section className={styles.join}><div><h2>La tua voce, il nostro prossimo video.</h2><p>Segui le analisi di RABDO su YouTube.</p></div><a className={styles.primary} target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/@rabdoac1899">Vai al canale RABDO →</a></section>
    <div className={styles.fineprint}><Link href="/community/bet">Archivio pronostici precedente</Link><Link href="/">Torna alla home</Link></div>
  </div></main>;
}
