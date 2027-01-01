"use client";
import { useState } from "react";
import styles from "../app/rabdo-match.module.css";

// Stable club IDs, using the existing API-Sports media provider.
const ids: Record<string,number> = {
  "AC Milan":489, Milan:489, Monza:1579, Inter:505, Juventus:496, Lazio:487,
  Roma:497, "AS Roma":497, Como:895, Atalanta:499, Frosinone:512, Bologna:500,
  Napoli:492, Torino:503, Cagliari:490, Genoa:495, Sassuolo:488, Lecce:867,
  Fiorentina:502, Udinese:494, Venezia:517, Parma:523,
};
export default function ClubCrest({team,size="small"}:{team:string;size?:"small"|"large"|"medium"}) {
  const id=ids[team];
  const [failed,setFailed]=useState<number>();
  const classes=[styles.crest, size==="large" ? styles.crestLarge : size==="medium" ? styles.crestMedium : styles.crestSmall].join(" ");
  return <span className={classes} aria-hidden="true">{id && id!==failed
    ? <img src={`https://media.api-sports.io/football/teams/${id}.png`} alt="" loading={size==="large"?"eager":"lazy"} decoding="async" onError={()=>setFailed(id)}/>
    : <span className={styles.crestFallback}>{team.replace(/^AC /,"").slice(0,3).toUpperCase()}</span>}</span>;
}
