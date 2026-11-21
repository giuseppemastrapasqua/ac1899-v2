import Link from "next/link";
import NewsCover from "./NewsCover";
import type {FanArticle} from "../lib/fan-articles";
import styles from "../app/milan-sui-social/fans.module.css";
export default function FanArticleCard({article}:{article:FanArticle}) {
 const href="/milan-sui-social/"+article.id;
 return <article className={styles.card}><Link href={href} tabIndex={-1} aria-hidden="true"><NewsCover image={article.image_url||undefined} title={article.title} category="La voce dei tifosi"/></Link><div className={styles.cardCopy}><p className={styles.eyebrow}>LA VOCE DEI TIFOSI</p><h3><Link href={href}>{article.title}</Link></h3><p>{article.summary||article.body.slice(0,180)+"…"}</p><p className={styles.byline}>Di <strong>{article.author_name}</strong></p><Link className={styles.more} href={href}>Leggi l’articolo</Link></div></article>;
}
