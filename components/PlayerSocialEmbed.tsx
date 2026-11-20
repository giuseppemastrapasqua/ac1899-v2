"use client";
import {useState} from "react";
import {parseSocialUrl} from "../lib/player-social-validation";
import styles from "../app/social-giocatori/social.module.css";
export default function PlayerSocialEmbed({url,player}:{url:string;player:string}) {
 const [load,setLoad]=useState(false);const social=parseSocialUrl(url);
 if(!social)return null;
 if(!social.embedUrl)return <p><a href={social.url} target="_blank" rel="noopener noreferrer">Guarda il post originale di {player} su {social.platform}</a></p>;
 return <div className={styles.embed}>{load?<><iframe src={social.embedUrl} title={"Post Instagram di "+player} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/><button type="button" onClick={()=>setLoad(false)}>Chiudi anteprima</button></>:<><p>Il contenuto è ospitato su Instagram. Caricandolo, il tuo browser si collegherà alla piattaforma esterna.</p><button type="button" className={styles.button} onClick={()=>setLoad(true)}>Mostra il post Instagram</button></>}<p>Se il post non è disponibile qui, <a href={social.url} target="_blank" rel="noopener noreferrer">aprilo su Instagram</a>.</p></div>;
}
