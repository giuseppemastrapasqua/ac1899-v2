"use client";
import { useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import ClubCrest from "./ClubCrest";
import styles from "../app/rabdo-community.module.css";

const demoKey = "rabdo-community-preview-2027-01-01:";
type Fixture = {home:string;away:string;date?:string};
const exampleFixture:Fixture = {home:"Monza",away:"AC Milan",date:"2027-01-02"};
const clubName=(club:string)=>club==="AC Milan"?"Milan":club;
type SonglessIcon = "poll"|"prediction"|"ratings"|"quiz"|"lineup"|"questions";
function Icon({kind}: {kind:SonglessIcon}) {
  const paths:Record<SonglessIcon,React.ReactNode> = {
    poll:<><path d="M3 20h18M6 17v-6h3v6M11 17V4h3v13M16 17V8h3v9"/></>,
    prediction:<><path d="M4 5h16v14H4zM4 9h16M8 3v4M16 3v4M8 13h3M13 13h3M8 16h3M13 16h3"/></>,
    ratings:<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>,
    quiz:<><path d="M9.1 9a3 3 0 1 1 5 2.2c-1.6 1-2.1 1.7-2.1 3.3M12 18h.01"/><circle cx="12" cy="12" r="9"/></>,
    lineup:<><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 12h18M8 3v4h8V3M8 21v-4h8v4"/><circle cx="12" cy="12" r="3"/></>,
    questions:<><path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/></>,
  };
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

function usePreviewValue<T,>(key:string, initial:T) {
  const [value,setValue] = useState<T>(initial);
  useEffect(()=>{
    try {const saved=sessionStorage.getItem(demoKey+key);if(saved!==null)setValue(JSON.parse(saved) as T);}catch{}
  },[key]);
  function save(next:T) {setValue(next);try{sessionStorage.setItem(demoKey+key,JSON.stringify(next));}catch{}}
  function clear(){setValue(initial);try{sessionStorage.removeItem(demoKey+key);}catch{}}
  return [value,save,clear] as const;
}

const OPTIONS=["Un centravanti complementare a Ramos","Un’alternativa con caratteristiche simili","Un talento giovane da sviluppare","Prima investire in difesa"];
function CardHeading({kind,title,sub}: {kind:SonglessIcon;title:string;sub?:string}) {
  return <div className={styles.cardHeading}><span className={styles.icon}><Icon kind={kind}/></span><div><h3>{title}</h3>{sub&&<p>{sub}</p>}</div></div>;
}
function Notice({children}:{children:React.ReactNode}) {return <p className={styles.notice} role="status">{children}</p>}
function Poll() {
  const name=useId();
  const [vote,save,clear]=usePreviewValue<number|null>("poll",null);
  const [selection,setSelection]=useState<number|null>(null);
  const chosen=vote??selection;
  return <article className={styles.card} id="sondaggio">
    <CardHeading kind="poll" title="La community decide" sub="Sondaggio sul calciomercato"/>
    <h4>Quale profilo serve davvero al Milan?</h4>
    <div className={styles.pollOptions} role="radiogroup" aria-label="Scegli il profilo">
      {OPTIONS.map((option,i)=><label className={[styles.pollOption,chosen===i&&styles.selected].filter(Boolean).join(" ")} key={option}><input type="radio" name={name} checked={chosen===i} disabled={vote!==null} onChange={()=>setSelection(i)}/><span>{option}</span>{vote===i&&<b aria-hidden="true">✓</b>}</label>)}
    </div>
    {vote===null?<button className={styles.primary} type="button" disabled={selection===null} onClick={()=>selection!==null&&save(selection)}>Vota nell’anteprima</button>:<><Notice>Scelta registrata solo in questa sessione: <strong>{OPTIONS[vote]}</strong>. Le percentuali appariranno con i voti reali.</Notice><button className={styles.secondary} onClick={()=>{clear();setSelection(null)}}>Prova un’altra risposta</button></>}
  </article>;
}
type Score = {home:number;away:number};
type Entry = {name:string;score:Score};
type PredictionState = {entries:Entry[];result:Score|null};
const emptyPredictions:PredictionState = {entries:[],result:null};
const nicknameKey=(name:string)=>name.trim().toLocaleLowerCase("it-IT");
function predictionPoints(prediction:Score,result:Score|null) {
  if(!result)return {points:0,exact:0,correct:0};
  const exact=Number(prediction.home===result.home&&prediction.away===result.away);
  const correct=Number(Math.sign(prediction.home-prediction.away)===Math.sign(result.home-result.away));
  return {points:exact?3:correct?1:0,exact,correct};
}
function Prediction({fixture}: {fixture:Fixture}) {
  const key="ranking-v1-"+fixture.date+"-"+fixture.home+"-"+fixture.away;
  const [competition,save,clear]=usePreviewValue<PredictionState>(key,emptyPredictions);
  const [nick,setNick]=useState(""),[home,setHome]=useState(""),[away,setAway]=useState("");
  const [resultHome,setResultHome]=useState(""),[resultAway,setResultAway]=useState("");
  const [editor,setEditor]=useState(false),[message,setMessage]=useState("");
  const date=fixture.date&&Number.isFinite(Date.parse(fixture.date))?new Intl.DateTimeFormat("it-IT",{day:"numeric",month:"long",timeZone:"Europe/Rome"}).format(new Date(fixture.date)):null;
  const current=competition.entries.find(e=>nicknameKey(e.name)===nicknameKey(nick));
  const rows=competition.entries.map(e=>({...e,...predictionPoints(e.score,competition.result)})).sort((a,b)=>b.points-a.points||b.exact-a.exact||a.name.localeCompare(b.name,"it"));
  let previousRank=0;
  const standings=rows.map((entry,i)=>{const prev=rows[i-1];const rank=prev&&prev.points===entry.points&&prev.exact===entry.exact?previousRank:i+1;previousRank=rank;return {...entry,rank};});
  const valid=(n:string)=>/^[0-9]$/.test(n);
  function confirmPrediction(){
    const name=nick.trim();
    if(competition.result||name.length<2||name.length>24||!valid(home)||!valid(away))return;
    if(current){setMessage("Questo nickname ha già un pronostico: selezionalo in classifica per modificarlo.");return}
    save({...competition,entries:[...competition.entries,{name,score:{home:Number(home),away:Number(away)}}]});
    setMessage("Pronostico di prova registrato per "+name+".");
    setNick("");setHome("");setAway("");
  }
  function editPrediction(entry:Entry) {
    if(competition.result)return;
    setNick(entry.name);setHome(String(entry.score.home));setAway(String(entry.score.away));setMessage("");
    setEditor(true);
  }
  function updatePrediction() {
    if(competition.result||!current||!valid(home)||!valid(away))return;
    save({...competition,entries:competition.entries.map(e=>nicknameKey(e.name)===nicknameKey(nick)?{...e,score:{home:Number(home),away:Number(away)}}:e)});
    setMessage("Pronostico di prova aggiornato per "+current.name+".");setNick("");setHome("");setAway("");setEditor(false);
  }
  function settleResult(){
    if(!competition.entries.length||!valid(resultHome)||!valid(resultAway)||competition.result)return;
    save({...competition,result:{home:Number(resultHome),away:Number(resultAway)}});
    setMessage("Risultato simulato: classifica calcolata automaticamente. Non è il risultato ufficiale.");
    setEditor(false);setNick("");setHome("");setAway("");
  }
  const options=Array.from({length:10},(_,i)=><option key={i} value={i}>{i}</option>);
  return <article className={styles.card} id="pronostici">
    <CardHeading kind="prediction" title="Il tuo pronostico" sub="Una sfida gratuita, senza denaro"/>
    <div className={styles.fixtureTag}>{date?date+" · ":""}PARTITA DI PROVA</div>
    <div className={styles.fixture}>
      <div><ClubCrest team={fixture.home} size="large"/><strong>{clubName(fixture.home)}</strong><select aria-label={"Gol "+clubName(fixture.home)} value={home} disabled={!!competition.result} onChange={e=>setHome(e.target.value)}><option value="">–</option>{options}</select></div>
      <span className={styles.versus}>:</span>
      <div><ClubCrest team={fixture.away} size="large"/><strong>{clubName(fixture.away)}</strong><select aria-label={"Gol "+clubName(fixture.away)} value={away} disabled={!!competition.result} onChange={e=>setAway(e.target.value)}><option value="">–</option>{options}</select></div>
    </div>
    {!competition.result?<><label className={styles.nickLabel}>Nickname di prova<input type="text" maxLength={24} value={nick} disabled={editor} placeholder="Scegli il tuo nickname" onChange={e=>{setNick(e.target.value);setMessage("")}}/></label><button className={styles.primary} disabled={nick.trim().length<2||!valid(home)||!valid(away)} onClick={editor?updatePrediction:confirmPrediction}>{editor?"Aggiorna il pronostico":"Partecipa alla classifica di prova"}</button>{editor&&<button className={styles.secondary} onClick={()=>{setEditor(false);setNick("");setHome("");setAway("")}}>Annulla modifica</button>}</>:<Notice>Pronostici chiusi · risultato simulato <strong>{competition.result.home}–{competition.result.away}</strong>.</Notice>}
    {message&&<Notice>{message}</Notice>}
    <div className={styles.rules}><span><b>3 pt</b> risultato esatto</span><span><b>1 pt</b> esito corretto</span><span><b>0 pt</b> esito errato</span></div>
    <section className={styles.ranking} id="classifica">
      <div className={styles.rankingHead}><div><span className={styles.smallLabel}>STAGIONE 2026/27 · ANTEPRIMA</span><h4>Classifica della Curva</h4></div><span className={styles.rankingCount}>{competition.entries.length} {competition.entries.length===1?"partecipante":"partecipanti"}</span></div>
      {standings.length?<div className={styles.rankingTableWrap}><table className={styles.rankingTable}><thead><tr><th scope="col">Pos.</th><th scope="col">Tifoso</th><th scope="col" title="Pronostici inviati">Gioc.</th><th scope="col" title="Risultati esatti">Esatti</th><th scope="col">Pt</th></tr></thead><tbody>{standings.map(e=><tr key={nicknameKey(e.name)}><td className={styles.rankPosition}>{competition.result?e.rank:"–"}</td><td>{competition.result?<span>{e.name}</span>:<button className={styles.rankName} onClick={()=>editPrediction(e)} title="Modifica il pronostico dimostrativo">{e.name}</button>}</td><td>1</td><td>{competition.result?e.exact:"–"}</td><td className={styles.rankPoints}>{competition.result?e.points:"–"}</td></tr>)}</tbody></table></div>:<div className={styles.rankingEmpty}><strong>Sarà il tuo nome in cima?</strong><p>Inserisci un nickname e il tuo pronostico per provare la classifica.</p></div>}
      <p className={styles.rankingFoot}>{competition.result?"A parità di punti prevale il numero di risultati esatti; a ulteriore parità, stesso piazzamento.":"La classifica si aggiorna dopo il risultato finale. I pronostici non sono ancora valutati."}</p>
      <details className={styles.rankingTest}><summary>Prova l’aggiornamento della classifica</summary><p>Puoi aggiungere più nickname di prova e simulare un risultato finale. I dati non saranno condivisi con altri utenti.</p>{!competition.result&&<><div className={styles.finalInputs}><label>Gol {clubName(fixture.home)}<select aria-label="Gol finali di prova casa" value={resultHome} onChange={e=>setResultHome(e.target.value)}><option value="">–</option>{options}</select></label><label>Gol {clubName(fixture.away)}<select aria-label="Gol finali di prova ospiti" value={resultAway} onChange={e=>setResultAway(e.target.value)}><option value="">–</option>{options}</select></label></div><button className={styles.secondary} disabled={!competition.entries.length||!valid(resultHome)||!valid(resultAway)} onClick={settleResult}>Calcola i punti di prova</button></>}<button className={styles.resetRanking} onClick={()=>{clear();setNick("");setHome("");setAway("");setResultHome("");setResultAway("");setEditor(false);setMessage("")}}>Azzera solo la simulazione</button></details>
    </section>
  </article>;
}
const PLAYERS = ["Gonzalo Ramos","Christian Pulisic","Yunus Musah"];
function Ratings() {
  const [saved,save,clear]=usePreviewValue<Record<string,string>|null>("ratings",null);
  const [ratings,setRatings]=useState<Record<string,string>>({});
  const current=saved??ratings;
  const avg=saved?(Object.values(saved).reduce((a,b)=>a+Number(b),0)/PLAYERS.length).toLocaleString("it-IT",{maximumFractionDigits:2}):null;
  return <article className={styles.card} id="pagelle"><CardHeading kind="ratings" title="Le pagelle dei tifosi" sub="Giocatori di esempio · non legati a una gara reale"/>
    <p className={styles.copy}>Assegna un voto da 1 a 10. Dopo le partite potremo confrontare i voti reali della community con quelli di RABDO.</p>
    <div className={styles.ratingRows}>{PLAYERS.map(player=><label key={player}><span><span className={styles.avatar}>{player.split(" ").map(p=>p[0]).slice(0,2).join("")}</span>{player}</span><select value={current[player]??""} disabled={!!saved} onChange={e=>setRatings({...ratings,[player]:e.target.value})} aria-label={"Voto "+player}><option value="">Voto</option>{Array.from({length:19},(_,i)=>1+i*.5).map(n=><option key={n} value={n}>{n.toLocaleString("it-IT")}</option>)}</select></label>)}</div>
    {saved?<><Notice>Media delle tue pagelle: <strong>{avg}/10</strong>. Nessuna media pubblica ancora disponibile.</Notice><button className={styles.secondary} onClick={()=>{clear();setRatings({})}}>Riprova</button></>:<button className={styles.primary} disabled={!PLAYERS.every(p=>ratings[p])} onClick={()=>save(ratings)}>Salva le tue pagelle di prova</button>}
  </article>;
}
const QUESTIONS=[
  {q:"Che cosa misura l’xG di un tiro?",o:["La probabilità stimata che diventi gol","La velocità del pallone","Il valore di mercato del giocatore"],a:0,why:"Gli expected goals stimano la probabilità di segnare da un’occasione, secondo un modello statistico."},
  {q:"Perché una squadra in possesso occupa l’ampiezza?",o:["Per tenere sempre il pallone fermo","Per allargare le linee difensive e aprire spazi","Per aumentare il numero di difensori"],a:1,why:"L’ampiezza può costringere gli avversari a coprire più campo e creare linee di passaggio interne."},
  {q:"Che cosa significa superiorità numerica in una zona?",o:["Avere giocatori più alti","Avere più possesso palla","Avere più giocatori dell’avversario in quella zona"],a:2,why:"La superiorità numerica è locale: conta quanti giocatori partecipano alla situazione di gioco."}
];
function Quiz() {
  const [answers,save,clear]=usePreviewValue<number[]>("quiz",[]);
  const i=answers.length;
  const total=answers.filter((a,j)=>QUESTIONS[j]?.a===a).length;
  return <article className={styles.card} id="quiz"><CardHeading kind="quiz" title="RABDO Quiz" sub="Allenati a leggere il calcio"/>
    <div className={styles.quizProgress} aria-label={i+" domande completate su "+QUESTIONS.length}>{QUESTIONS.map((_,j)=><i key={j} className={j<i?styles.done:undefined}/>)}</div>
    {i<QUESTIONS.length?<><span className={styles.smallLabel}>DOMANDA {i+1} DI {QUESTIONS.length}</span><h4>{QUESTIONS[i].q}</h4><div className={styles.quizAnswers}>{QUESTIONS[i].o.map((choice,j)=><button type="button" key={choice} onClick={()=>save([...answers,j])}>{choice}<span aria-hidden="true">→</span></button>)}</div>{i>0&&<Notice>{answers[i-1]===QUESTIONS[i-1].a?"Corretta! ":"Non era la risposta corretta. "}{QUESTIONS[i-1].why}</Notice>}</>:<><div className={styles.quizScore}><strong>{total}/{QUESTIONS.length}</strong><span>RISPOSTE CORRETTE</span></div><div className={styles.quizReview}>{QUESTIONS.map((q,j)=><p key={q.q}><b>{answers[j]===q.a?"✓":"×"} {q.q}</b><span>{q.why}</span></p>)}</div><button className={styles.secondary} onClick={clear}>Ricomincia il quiz</button></>}
  </article>;
}
function Questions() {
  const [saved,save,clear]=usePreviewValue<string|null>("question",null);
  const [draft,setDraft]=useState("");
  return <article className={styles.card} id="domande"><CardHeading kind="questions" title="Chiedilo a RABDO" sub="Le vostre domande diventano video"/>
    {saved?<><Notice>Proposta salvata solo nella sessione di prova. Non è stata inviata alla redazione.</Notice><blockquote className={styles.questionQuote}>{saved}</blockquote><button className={styles.secondary} onClick={()=>{setDraft(saved);clear()}}>Modifica la proposta</button></>:<form className={styles.questionForm} onSubmit={(e:FormEvent)=>{e.preventDefault();if(draft.trim().length>=10)save(draft.trim())}}><label htmlFor="community-question">Che domanda faresti a RABDO?</label><textarea id="community-question" rows={4} maxLength={300} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Es. Come può il Milan creare più occasioni contro un blocco basso?"/><span className={styles.charCount}>{draft.length}/300</span><button className={styles.primary} disabled={draft.trim().length<10} type="submit">Invia una domanda di prova</button></form>}
    <p className={styles.copy}>Quando arriveranno domande interessanti, selezioneremo quelle che meritano un approfondimento e risponderemo in video sul canale RABDO. Le proposte saranno moderate prima di essere pubblicate.</p>
  </article>;
}
const FORMATIONS:Record<string,string[][]> = {
  "4-2-3-1":[["ATT"],["AS","TRQ","AD"],["MED","MED"],["TS","DC","DC","TD"],["POR"]],
  "4-4-2":[["ATT","ATT"],["ES","CC","CC","ED"],["TS","DC","DC","TD"],["POR"]],
  "3-4-2-1":[["ATT"],["TRQ","TRQ"],["ES","CC","CC","ED"],["DC","DC","DC"],["POR"]],
};
function Lineup(){
  const [formation,setFormation]=useState("4-2-3-1");
  const [names,setNames]=useState<Record<string,string>>({});
  const [message,setMessage]=useState("");
  const rows=FORMATIONS[formation];
  function download() {
    try {
      const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1350;
      const c=canvas.getContext("2d");if(!c)throw new Error();
      c.fillStyle="#101216";c.fillRect(0,0,1080,1350);
      c.fillStyle="#e03542";c.fillRect(64,55,14,64);
      c.fillStyle="#fff";c.font="bold 44px Arial";c.fillText("AC1899.IT  |  RABDO",96,101);
      c.font="bold 46px Arial";c.fillText("LA MIA FORMAZIONE",65,180);
      c.font="27px Arial";c.fillStyle="#adb3ba";c.fillText(formation+"  ·  Formazione proposta da un tifoso",65,225);
      const left=65,top=270,w=950,h=940;
      c.fillStyle="#193c31";c.fillRect(left,top,w,h);
      c.strokeStyle="#b1d0b6";c.lineWidth=3;c.strokeRect(left,top,w,h);
      c.beginPath();c.moveTo(left,top+h/2);c.lineTo(left+w,top+h/2);c.stroke();
      c.beginPath();c.arc(left+w/2,top+h/2,105,0,Math.PI*2);c.stroke();
      c.strokeRect(left+w*.26,top,w*.48,135);c.strokeRect(left+w*.26,top+h-135,w*.48,135);
      rows.forEach((row,ri)=>row.forEach((role,ci)=>{
        const x=left+w*(ci+1)/(row.length+1),y=top+h*(ri+1)/(rows.length+1);
        c.beginPath();c.arc(x,y,38,0,Math.PI*2);c.fillStyle="#bf252f";c.fill();c.strokeStyle="#f8c5c7";c.lineWidth=2;c.stroke();
        c.fillStyle="#fff";c.font="bold 22px Arial";c.textAlign="center";c.fillText(role,x,y+8);
        c.font="bold 22px Arial";c.fillStyle="#fff";const player=names[ri+"-"+ci]?.trim()||role;c.fillText(player.slice(0,20),x,y+65,Math.min(190,w/(row.length+1)-8));
      }));
      c.textAlign="left";c.fillStyle="#bbbfc6";c.font="26px Arial";c.fillText("ANTEPRIMA · NON È UNA FORMAZIONE UFFICIALE",65,1294);
      const link=document.createElement("a");link.download="la-mia-formazione-ac1899.png";link.href=canvas.toDataURL("image/png");link.click();setMessage("Immagine generata: puoi condividerla tu sui social.");
    } catch {setMessage("Non è stato possibile generare l’immagine su questo dispositivo.")}
  }
  return <article className={[styles.card,styles.lineupCard].join(" ")} id="formazione"><CardHeading kind="lineup" title="La tua formazione" sub="Scegli il modulo e scrivi i tuoi undici"/>
    <div className={styles.lineupTop}><label htmlFor="formation-module">Modulo</label><select id="formation-module" value={formation} onChange={e=>{setFormation(e.target.value);setNames({});setMessage("")}}>{Object.keys(FORMATIONS).map(f=><option key={f}>{f}</option>)}</select></div>
    <div className={styles.pitch} aria-label="Campo tattico modificabile"><span className={styles.pitchHalf}/><span className={styles.pitchCircle}/><span className={styles.penaltyTop}/><span className={styles.penaltyBottom}/>{rows.map((row,ri)=><div className={styles.pitchRow} key={ri}>{row.map((role,ci)=><label key={ci} className={styles.pitchPlayer}><span>{role}</span><input aria-label={"Giocatore "+role+" "+(ci+1)+" fila "+(ri+1)} value={names[ri+"-"+ci]??""} placeholder="Nome" maxLength={20} onChange={e=>{setNames({...names,[ri+"-"+ci]:e.target.value});setMessage("")}}/></label>)}</div>)}</div>
    <button className={styles.primary} type="button" onClick={download} disabled={!Object.values(names).some(n=>n.trim())}>Scarica la formazione come immagine</button>{message&&<Notice>{message}</Notice>}<p className={styles.copy}>Formazione libera: non rappresenta una formazione ufficiale o una rosa verificata.</p>
  </article>;
}

const features=[
  {kind:"ratings",id:"pagelle",title:"Dai i tuoi voti",text:"Le pagelle dei tifosi dopo ogni gara."},
  {kind:"quiz",id:"quiz",title:"Mettiti alla prova",text:"Tattica, storia e cultura calcistica."},
  {kind:"lineup",id:"formazione",title:"Fai il mister",text:"Crea la tua formazione e condividila."},
  {kind:"questions",id:"domande",title:"Chiedilo a RABDO",text:"Fai una domanda: potrà diventare un video."},
] as const;
export default function CommunityLab({full=false,fixture=exampleFixture}:{full?:boolean;fixture?:Fixture}) {
  return <div className={styles.community}>
    {!full && <div className={styles.sectionHead}><div><span className={styles.brandLabel}>AC1899.IT · COMMUNITY</span><h2>CURVA 1899</h2><p>Non limitarti a guardare la partita. Di’ la tua.</p></div><Link href="/community" className={styles.enter}>Entra nella community →</Link></div>}
    <p className={styles.demo}>Anteprima interattiva · le prove restano in questa sessione, senza voti pubblici o iscrizioni.</p>
    <div className={styles.mainGrid}><Poll/><Prediction fixture={fixture}/></div>
    {full?<><div className={styles.mainGrid}><Ratings/><Quiz/></div><div className={styles.mainGrid}><Lineup/><Questions/></div></>:<div className={styles.featureLinks}>{features.map(feature=><Link className={styles.featureLink} href={"/community#"+feature.id} key={feature.id}><span className={styles.icon}><Icon kind={feature.kind}/></span><div><strong>{feature.title}</strong><span>{feature.text}</span></div><span className={styles.arrow}>↗</span></Link>)}</div>}
  </div>;
}
