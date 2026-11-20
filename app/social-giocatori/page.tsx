import Link from "next/link";
import {getPlayerSocialPosts,getSocialPlayers} from "../../lib/player-social";
import {socialPlatforms} from "../../lib/player-social-validation";
import {sectionMetadata} from "../../lib/site-seo";
import PlayerSocialCard from "../../components/PlayerSocialCard";
import styles from "./social.module.css";
export const dynamic="force-dynamic";
export const metadata=sectionMetadata("/social-giocatori");
export default async function SocialPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const params=await searchParams;const player=typeof params.giocatore==="string"?params.giocatore.slice(0,80):"";
 const platform=typeof params.piattaforma==="string"&&socialPlatforms.includes(params.piattaforma as typeof socialPlatforms[number])?params.piattaforma:"";
 const page=Math.min(1000,Math.max(1,Number.parseInt(String(params.pagina??"1"),10)||1));
 const [{posts,count},players]=await Promise.all([getPlayerSocialPosts({player,platform,page}),getSocialPlayers()]);
 const href=(n:number)=>"/social-giocatori?"+new URLSearchParams({...(player?{giocatore:player}:{}),...(platform?{piattaforma:platform}:{}),pagina:String(n)});
 return <main className="ac1899-home min-h-screen"><div className={styles.page}><header className={styles.hero}><span className={styles.eyebrow}>LE VOCI DEI PROTAGONISTI</span><h1>Il Milan sui social</h1><p className={styles.intro}>I messaggi dei calciatori, scelti per ciò che raccontano. Allenamenti, dopopartita e vita rossonera, con il contesto della redazione e il post originale.</p></header>
 <form className={styles.filters} action="/social-giocatori"><label>Giocatore<select name="giocatore" defaultValue={player}><option value="">Tutti i giocatori</option>{[...new Set([...players,...(player?[player]:[])])].map(name=><option key={name}>{name}</option>)}</select></label><label>Piattaforma<select name="piattaforma" defaultValue={platform}><option value="">Tutte le piattaforme</option>{socialPlatforms.map(name=><option key={name}>{name}</option>)}</select></label><button className={styles.button}>Mostra i post</button>{(player||platform)&&<Link href="/social-giocatori">Azzera filtri</Link>}</form>
 <p className={styles.meta}>{count} {count===1?"post selezionato":"post selezionati"}</p>
 {posts.length?<div className={styles.grid}>{posts.map(post=><PlayerSocialCard key={post.id} post={post}/>)}</div>:<div className={styles.empty}><h2>{player||platform?"Nessun post con questi filtri":"La selezione sta per cominciare"}</h2><p>{player||platform?"Prova un altro giocatore o torna alla raccolta completa.":"Pubblicheremo qui i contenuti più interessanti dei calciatori, con autore e fonte sempre riconoscibili."}</p></div>}
 {(page>1||page*12<count)&&<nav className={styles.pagination} aria-label="Pagine dei post social">{page>1&&<Link href={href(page-1)}>Precedenti</Link>}<span>Pagina {page}</span>{page*12<count&&<Link href={href(page+1)}>Successivi</Link>}</nav>}
 </div></main>;
}
