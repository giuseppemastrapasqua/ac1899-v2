import Link from "next/link";
import {getFanArticles,type FanArticle} from "../lib/fan-articles";
import FanArticleCard from "./FanArticleCard";
import styles from "../app/milan-sui-social/fans.module.css";
export default async function PlayersSocialHome(){
 let articles:FanArticle[]=[];let unavailable=false;
 try{({articles}=await getFanArticles(1,3));}catch{unavailable=true;}
 return <section className={styles.section} aria-labelledby="fans-title"><header className={styles.heading}><div><span className={styles.eyebrow}>LA VOCE DEI TIFOSI</span><h2 id="fans-title">Il Milan sui social</h2><p className={styles.intro}>Opinioni, storie e analisi dei tifosi. I contributi scelti da Rabdo.</p></div><Link className={styles.more} href="/milan-sui-social">Tutti gli articoli</Link></header>{articles.length?<div className={styles.grid}>{articles.map(article=><FanArticleCard key={article.id} article={article}/>)}</div>:<div className={styles.empty}><h3>{unavailable?"Articoli momentaneamente non disponibili":"La tua passione, le vostre storie"}</h3><p>{unavailable?"Riprova tra poco per leggere i contributi della community.":"Uno spazio per i tifosi invitati da Rabdo. Ogni articolo viene letto e approvato prima di arrivare qui."}</p><Link className={styles.more} href="/milan-sui-social">Scopri lo spazio dei tifosi</Link></div>}</section>;
}
