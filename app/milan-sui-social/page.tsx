import Link from "next/link";
import {getFanArticles} from "../../lib/fan-articles";
import {sectionMetadata} from "../../lib/site-seo";
import FanArticleCard from "../../components/FanArticleCard";
import styles from "./fans.module.css";
export const dynamic="force-dynamic";
export const metadata=sectionMetadata("/milan-sui-social");
export default async function FansPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const params=await searchParams;const page=Math.max(1,Math.min(1000,parseInt(String(params.pagina||"1"),10)||1));
 const {articles,count}=await getFanArticles(page);
 return <main className="ac1899-home min-h-screen"><div className={styles.page}><header className={styles.hero}><span className={styles.eyebrow}>LA VOCE DEI TIFOSI</span><h1>Il Milan sui social</h1><p className={styles.intro}>Il Milan raccontato da chi lo vive. Opinioni, storie e analisi dei tifosi invitati da Rabdo, selezionate e approvate prima della pubblicazione.</p><div className={styles.actions}><Link className={styles.secondary} href="/scrivi">Sei un autore invitato? Scrivi qui</Link></div></header>
 {articles.length?<div className={styles.grid}>{articles.map(article=><FanArticleCard key={article.id} article={article}/>)}</div>:<section className={styles.empty}><h2>Uno spazio per le vostre idee rossonere</h2><p>I primi articoli dei tifosi saranno pubblicati qui dopo la revisione di Rabdo. L’accesso alla scrittura è su invito personale.</p></section>}
 {(page>1||page*12<count)&&<nav className={styles.pagination} aria-label="Pagine degli articoli dei tifosi">{page>1&&<Link href={"?pagina="+(page-1)}>Precedenti</Link>}<span>Pagina {page}</span>{page*12<count&&<Link href={"?pagina="+(page+1)}>Successivi</Link>}</nav>}
 </div></main>;
}
