"use client";
import { useCallback,useEffect,useState,type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import type { CommunityData } from "../lib/rabdo-community-types";
import ClubCrest from "./ClubCrest";
import styles from "./rabdo-community.module.css";

const dateFormat = new Intl.DateTimeFormat("it-IT",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Rome"});
const shortName = (name:string) => name==="AC Milan"?"Milan":name;
const formatDate = (date:string) => dateFormat.format(new Date(date));

export default function RabdoCommunity({compact=false}:{compact?:boolean}) {
  const [data,setData]=useState<CommunityData|null>(null);
  const [token,setToken]=useState<string|null>(null);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const [feedback,setFeedback]=useState<{text:string;error:boolean}|null>(null);
  const [busy,setBusy]=useState(false);
  const [choice,setChoice]=useState<number|null>(null);
  const [home,setHome]=useState(""),[away,setAway]=useState("");
  const [question,setQuestion]=useState("");
  const [pollQuestion,setPollQuestion]=useState("");
  const [pollOptions,setPollOptions]=useState("");
  const [pollDays,setPollDays]=useState("3");
  const [pollVideo,setPollVideo]=useState("");
  useEffect(()=>{
    let active=true;
    void supabase.auth.getSession().then(({data})=>{if(active){setToken(data.session?.access_token??null);setReady(true);}}).catch(()=>{if(active)setReady(true);});
    const {data:auth}=supabase.auth.onAuthStateChange((_event,session)=>{if(active){setToken(session?.access_token??null);setReady(true);}});
    return()=>{active=false;auth.subscription.unsubscribe();};
  },[]);
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    try{
      const result=await fetch("/api/rabdo-community",{cache:"no-store",headers:token?{Authorization:"Bearer "+token}:{},signal});
      const json=await result.json(); if(!result.ok)throw new Error(json.error||"Community non disponibile");
      if(signal?.aborted)return;
      setData(json);setError(""); 
    }catch(e){if(signal?.aborted)return;setError(e instanceof Error?e.message:"Community non disponibile");}
  },[token]);
  useEffect(()=>{if(!ready)return;const controller=new AbortController();setData(null);void refresh(controller.signal);return()=>controller.abort();},[ready,refresh]);
  useEffect(()=>{setChoice(null);},[data?.poll?.id]);
  useEffect(()=>{setHome("");setAway("");},[data?.fixture?.id]);
  async function submit(action:Record<string,unknown>,onSuccess?:()=>void){
    if(busy||!token)return;
    setBusy(true);setFeedback(null);
    try {
      const result=await fetch("/api/rabdo-community",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(action)});
      const json=await result.json();
      setFeedback({text:json.message||json.error||"Operazione non riuscita.",error:!result.ok});
      if(result.ok)onSuccess?.();
      await refresh();
    }catch{setFeedback({text:"Connessione non disponibile. Riprova.",error:true});}
    finally{setBusy(false);}
  }
  const poll=data?.poll, fixture=data?.fixture;
  const account=data?.account===true;
  const requireAccount=()=> <Link href="/iscriviti" className={styles.button}>Accedi o iscriviti gratis <span aria-hidden="true">→</span></Link>;
  const voteEvent=(event:FormEvent)=>{event.preventDefault();if(choice!==null&&poll)void submit({action:"vote",pollId:poll.id,choice});};
  const predictEvent=(event:FormEvent)=>{event.preventDefault();if(fixture&&home!==""&&away!=="")void submit({action:"predict",matchId:fixture.id,home:Number(home),away:Number(away)});};
  return <section id={compact?"community":"community-hub"} className={`${styles.community} ${compact?styles.compact:styles.full}`} aria-label="RABDO Community">
    <header className={styles.masthead}>
      <div className={styles.mastCopy}>
        <div className={styles.wordmark}><span className={styles.mark} aria-hidden="true"/>RABDO<span className={styles.wordmarkThin}> COMMUNITY</span></div>
        <h2>La tua opinione<br className={styles.mobileBreak}/> conta.</h2>
        <p>Vota, pronostica e fai la tua domanda a Rabdo.</p>
      </div>
      {compact?<Link className={styles.mastLink} href="/community">Entra nella community <span aria-hidden="true">↗</span></Link>:<Link className={styles.mastLink} href="/">{'Torna alla home'} <span aria-hidden="true">↗</span></Link>}
    </header>
    <div className={styles.content}>
      {!compact&&data?.nickname&&<p className={styles.accountBar}>Ciao, <strong>{data.nickname}</strong> <Link href="/iscriviti">Il mio account</Link></p>}
      {error&&<div role="alert" className={styles.alert}>{error} <button type="button" onClick={()=>void refresh()}>Riprova</button></div>}
      {feedback&&<p role={feedback.error?"alert":"status"} className={`${styles.feedback} ${feedback.error?styles.feedbackError:""}`}>{feedback.text}</p>}
      <div className={styles.grid}>
        <article className={styles.poll} id={compact?undefined:"sondaggio"}>
          <div className={styles.cardHead}><span className={styles.label}>IL SONDAGGIO DI RABDO</span>{poll&&<span className={styles.status}><i/> {poll.open?"APERTO":"CONCLUSO"}</span>}</div>
          {poll ? <>
            <h3>{poll.question}</h3>
            <form onSubmit={voteEvent}>
              <fieldset disabled={busy||!poll.open||data?.vote!==null&&!isNaN(Number(data?.vote))} className={styles.answers}>
                <legend className={styles.srOnly}>Scegli una risposta</legend>
                {poll.options.map((option,i)=>{
                  const percent=poll.total?Math.round((poll.votes[i]||0)*100/poll.total):0;
                  const selected=choice===i||data?.vote===i;
                  return <label key={option} className={`${styles.answer} ${selected?styles.chosen:""}`}>
                    <span className={styles.answerFill} style={{width:percent+"%"}} aria-hidden="true"/>
                    <input type="radio" name={compact?"home-poll":"poll"} value={i} checked={selected} onChange={()=>setChoice(i)}/>
                    <strong>{option}</strong><span className={styles.percent}>{poll.total?percent+"%":"—"}</span>
                  </label>;
                })}
              </fieldset>
              <div className={styles.pollMeta}><span>{poll.total} {poll.total===1?"voto":"voti"} · {poll.open?"fino al ":"chiuso il "}{formatDate(poll.closes_at)}</span>{poll.video_url&&<a href={poll.video_url} target="_blank" rel="noopener noreferrer">Guarda il video ↗</a>}</div>
              {data?.vote!==null&&data?.vote!==undefined?<p className={styles.saved}>✓ Hai votato: {poll.options[data.vote]}</p>:poll.open?(account?<button className={styles.button} disabled={busy||choice===null}>Registra il voto →</button>:requireAccount()):null}
            </form>
          </>:<><h3>{data?"Nessun sondaggio in pubblicazione":"Caricamento del sondaggio…"}</h3><p className={styles.muted}>{data?"Torna per il prossimo episodio.": "Stiamo recuperando le ultime votazioni."}</p></>}
        </article>
        <div className={styles.side}>
          <article className={styles.match} id={compact?undefined:"pronostico"}>
            <div className={styles.cardHead}><span className={styles.label}>PRONOSTICO GRATUITO</span><span className={styles.smallLabel}>SERIE A</span></div>
            {fixture?<><div className={styles.fixture}>
              <div className={styles.team}><ClubCrest team={fixture.home} size="large"/><strong>{shortName(fixture.home)}</strong></div>
              <div className={styles.versus}><time dateTime={fixture.date}>{formatDate(fixture.date)}</time><strong>VS</strong></div>
              <div className={styles.team}><ClubCrest team={fixture.away} size="large"/><strong>{shortName(fixture.away)}</strong></div>
            </div>
            {compact?<Link href="/community#pronostico" className={styles.darkButton}>{data?.prediction?"Guarda il tuo pronostico":"Fai il tuo pronostico"} →</Link>:data?.prediction?<p className={styles.saved}>✓ Pronostico salvato: {data.prediction.home} – {data.prediction.away}</p>:fixture.open?<form onSubmit={predictEvent}>
              <div className={styles.score}><label>{shortName(fixture.home)}<input type="number" min="0" max="20" required inputMode="numeric" value={home} onChange={event=>setHome(event.target.value)} aria-label={"Gol "+shortName(fixture.home)}/></label><span>–</span><label>{shortName(fixture.away)}<input type="number" min="0" max="20" required inputMode="numeric" value={away} onChange={event=>setAway(event.target.value)} aria-label={"Gol "+shortName(fixture.away)}/></label></div>
              {account?<button disabled={busy||home===""||away===""} className={styles.darkButton}>Salva il pronostico →</button>:requireAccount()}
            </form>:<p className={styles.muted}>Pronostici sospesi: attendiamo un aggiornamento del calendario.</p>}</>:<p className={styles.muted}>{data?"Prossima partita non ancora disponibile.":"Caricamento della prossima partita…"}</p>}
            <p className={styles.pointsHint}>3 punti risultato esatto · 1 punto esito corretto. Nessuna scommessa o quota d’ingresso.</p>
          </article>
          {compact&&<article className={styles.askTeaser}><div><span className={styles.label}>CHIEDILO A RABDO</span><h3>La prossima domanda è la tua.</h3></div><Link href="/community#chiedilo" className={styles.roundLink} aria-label="Invia una domanda a Rabdo">↗</Link></article>}
        </div>
      </div>
      {compact?<div className={styles.bottomBar}><span><strong>Classifica dei tifosi</strong> · {data?.leaderboard.length? "Scopri chi guida la classifica":"La gara comincia con il prossimo risultato"}</span><Link href="/community#classifica">Vai alla classifica →</Link></div>:<div className={styles.lowerGrid}>
        <article id="classifica" className={styles.board}>
          <div className={styles.cardHead}><span className={styles.label}>CLASSIFICA TIFOSI</span><span className={styles.smallLabel}>2026/27</span></div>
          <h3>La sfida della stagione.</h3>
          <p className={styles.muted}>Punti calcolati sui risultati finali presenti nel Match Center. A parità di punti conta il numero di risultati esatti.</p>
          {data?.leaderboard.length?<div className={styles.tableWrap}><table><caption className={styles.srOnly}>Classifica pronostici</caption><thead><tr><th>POS</th><th>TIFOSO</th><th>PT</th><th>ESATTI</th><th>PG</th></tr></thead><tbody>{data.leaderboard.map((row,i)=><tr key={row.nickname}><td>{i+1}</td><th scope="row">{row.nickname}</th><td><strong>{row.points}</strong></td><td>{row.exact}</td><td>{row.played}</td></tr>)}</tbody></table></div>:<p className={styles.empty}>{data?"La classifica partirà al termine della prima partita con pronostici registrati. Nessun punteggio ancora.":"Caricamento della classifica…"}</p>}
        </article>
        <article id="chiedilo" className={styles.ask}>
          <div className={styles.cardHead}><span className={styles.label}>CHIEDILO A RABDO</span></div>
          <h3>Cosa vuoi che analizziamo?</h3>
          <p className={styles.muted}>Tattica, mercato, regolamento o storia del calcio. Le domande più interessanti potranno diventare una puntata.</p>
          <form onSubmit={event=>{event.preventDefault();void submit({action:"ask",question},()=>setQuestion(""));}}><label htmlFor="community-question" className={styles.srOnly}>La tua domanda</label><textarea id="community-question" rows={4} minLength={10} maxLength={500} required placeholder="Scrivi la tua domanda…" value={question} onChange={event=>setQuestion(event.target.value)}/><small>{question.length}/500 · La domanda sarà visibile solo alla redazione. Il nickname potrà essere citato nel video.</small>{account?<button className={styles.button} disabled={busy||question.trim().length<10}>Invia a RABDO →</button>:requireAccount()}</form>
        </article>
      </div>}
      {!compact&&data?.admin&&<section id="redazione" className={styles.admin}>
        <div className={styles.cardHead}><span className={styles.label}>AREA REDAZIONE · PRIVATA</span></div>
        <div className={styles.lowerGrid}>
          <article><h3>Pubblica il prossimo sondaggio</h3><form className={styles.adminForm} onSubmit={event=>{event.preventDefault();void submit({action:"publish-poll",question:pollQuestion,options:pollOptions.split("\n").map(v=>v.trim()).filter(Boolean),days:Number(pollDays),video:pollVideo},()=>{setPollQuestion("");setPollOptions("");setPollVideo("");});}}>
            <label>Domanda<input value={pollQuestion} onChange={e=>setPollQuestion(e.target.value)} required maxLength={240}/></label>
            <label>Risposte (una per riga, da 2 a 5)<textarea value={pollOptions} onChange={e=>setPollOptions(e.target.value)} required rows={4}/></label>
            <label>Durata (giorni)<input type="number" min="1" max="30" value={pollDays} onChange={e=>setPollDays(e.target.value)} required/></label>
            <label>Link YouTube (opzionale)<input type="url" value={pollVideo} onChange={e=>setPollVideo(e.target.value)}/></label>
            <button className={styles.button} disabled={busy}>Pubblica sondaggio</button>
          </form></article>
          <article><h3>Domande ricevute</h3>{data.questions?.length?data.questions.map(q=><div key={q.id} className={styles.questionRow}><strong>{q.nickname}</strong><small>{formatDate(q.created_at)}</small><p>{q.question}</p><label>Stato <select value={q.status} disabled={busy} onChange={e=>void submit({action:"question-status",id:q.id,status:e.target.value})}><option value="new">Nuova</option><option value="read">Letta</option><option value="selected">Scelta per un video</option></select></label></div>):<p className={styles.empty}>Nessuna domanda ricevuta.</p>}</article>
        </div>
      </section>}
    </div>
  </section>;
}
