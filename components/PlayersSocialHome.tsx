import Link from "next/link";
import {getPlayerSocialPosts} from "../lib/player-social";
import PlayerSocialCard from "./PlayerSocialCard";
import styles from "../app/social-giocatori/social.module.css";
export default async function PlayersSocialHome() {
 let posts: Awaited<ReturnType<typeof getPlayerSocialPosts>>["posts"] = [];
 let unavailable=false;
 try { ({posts}=await getPlayerSocialPosts({featured:true,limit:3})); } catch { unavailable=true; }
 return <section className={styles.section} aria-labelledby="players-social-title"><header className={styles.heading}><div><span className={styles.eyebrow}>LE VOCI DEI PROTAGONISTI</span><h2 id="players-social-title">Il Milan sui social</h2><p className={styles.intro}>Allenamenti, emozioni e messaggi dei calciatori. I post scelti dalla redazione.</p></div><Link href="/social-giocatori">Vedi tutti i post</Link></header>{posts.length?<div className={styles.grid}>{posts.map(post=><PlayerSocialCard key={post.id} post={post}/>)}</div>:<div className={styles.empty}><h3>{unavailable?"Post momentaneamente non disponibili":"Le voci rossonere, in un solo posto"}</h3><p>{unavailable?"Riprova tra poco per leggere la selezione dei calciatori.":"Qui troverai i post dei calciatori selezionati per la community, sempre con il collegamento originale."}</p><Link className={styles.more} href="/social-giocatori">Esplora lo spazio social</Link></div>}</section>;
}
