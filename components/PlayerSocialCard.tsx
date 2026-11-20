import Link from "next/link";
import type { PlayerSocialPost } from "../lib/player-social";
import styles from "../app/social-giocatori/social.module.css";
export default function PlayerSocialCard({post}:{post:PlayerSocialPost}) {
 return <article className={styles.card}>
   <header className={styles.cardTop}><span className={styles.avatar} aria-hidden="true">{post.player.split(" ").map(n=>n[0]).slice(0,2).join("")}</span><div><span className={styles.player}>{post.player}</span><span className={styles.platform}>{post.platform}{post.handle ? " · "+post.handle : ""}</span></div></header>
   <div className={styles.copy}><h3><Link href={"/social-giocatori/"+post.id}>{post.title}</Link></h3><p>{post.context.length>230?post.context.slice(0,227)+"…":post.context}</p>{post.post_date&&<p className={styles.meta}>Post del <time dateTime={post.post_date}>{new Date(post.post_date+"T12:00:00Z").toLocaleDateString("it-IT",{dateStyle:"long",timeZone:"Europe/Rome"})}</time></p>}<div className={styles.actions}><Link href={"/social-giocatori/"+post.id}>Leggi e commenta</Link><a href={post.url} target="_blank" rel="noopener noreferrer">Apri su {post.platform}</a></div></div>
 </article>;
}
