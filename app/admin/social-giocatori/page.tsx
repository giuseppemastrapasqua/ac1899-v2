"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import AdminGuard from "../../../components/AdminGuard";
import {adminFetch} from "../../../lib/admin-fetch";
import {milanSquad} from "../../../lib/milan-squad";
import {parseSocialUrl} from "../../../lib/player-social-validation";
import type {PlayerSocialPost} from "../../../lib/player-social";
import styles from "../../social-giocatori/social.module.css";
type Form={id?:string;player:string;handle:string;url:string;title:string;context:string;post_date:string;featured:boolean;verified:boolean;status:"draft"|"published"};
const blank:Form={player:"",handle:"",url:"",title:"",context:"",post_date:"",featured:true,verified:false,status:"draft"};
function SocialEditor(){const [form,setForm]=useState<Form>({...blank}),[posts,setPosts]=useState<PlayerSocialPost[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState("");const formRef=useRef<HTMLFormElement>(null);
 async function load(){try{const res=await adminFetch('/api/admin/social-giocatori');const data=await res.json();if(!res.ok)throw new Error(data.error);setPosts(data.posts??[]);}catch{setMessage("Impossibile caricare la raccolta. Riprova.");}}
 useEffect(()=>{void load();},[]);
 function field<K extends keyof Form>(key:K,value:Form[K]){setForm(current=>({...current,[key]:value}));}
 async function save(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setMessage("");try{const response=await adminFetch('/api/admin/social-giocatori',{method:form.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});const data=await response.json();if(!response.ok){setMessage(data.error||"Salvataggio non riuscito.");return;}setForm({...blank});await load();setMessage(data.post.status==='published'?"Post pubblicato. Se selezionato per la home, compare tra gli ultimi tre in evidenza.":"Bozza salvata: non è visibile ai lettori.");}catch{setMessage("Connessione non disponibile. Riprova: i campi sono conservati.");}finally{setBusy(false);}}
 function edit(post:PlayerSocialPost){setForm({id:post.id,player:post.player,handle:post.handle,url:post.url,title:post.title,context:post.context,post_date:post.post_date??"",featured:post.featured,verified:post.verified,status:post.status});setMessage("");formRef.current?.scrollIntoView({behavior:'smooth',block:'start'});}
 const social=parseSocialUrl(form.url);
 return <main className="ac1899-home min-h-screen"><div className={styles.page}><header className={styles.hero}><Link href="/admin">Pannello redazione</Link><h1>Social dei calciatori</h1><p>Seleziona contenuti interessanti pubblicati dai giocatori: messaggi alla squadra, allenamenti, rientri, dopopartita e iniziative personali. Verifica autore e contesto prima di pubblicare.</p><Link href="/social-giocatori">Apri la sezione pubblica</Link></header>
 <form ref={formRef} className={styles.adminForm} onSubmit={save}><h2>{form.id?"Modifica il post":"Inserisci un post"}</h2>
 <label>Giocatore<input required minLength={3} maxLength={80} list="social-squad" value={form.player} onChange={e=>field('player',e.target.value)}/></label><datalist id="social-squad">{milanSquad.flatMap(g=>g.players.map(p=><option key={p[1]} value={p[1]}/>))}</datalist>
 <label>Nome del profilo originale<input maxLength={80} placeholder="@nomeprofilo" value={form.handle} onChange={e=>field('handle',e.target.value)}/></label>
 <label>Link originale del singolo post<input required type="url" maxLength={1000} placeholder="https://www.instagram.com/p/…/" value={form.url} onChange={e=>{field('url',e.target.value);field('verified',false);}}/></label><p>{social?"Piattaforma riconosciuta: "+social.platform:"Supportati post e Reel Instagram, post X, post/video Facebook e video TikTok. Incolla il link completo, non quello del profilo."}</p>
 <label>Titolo della scheda<input required minLength={8} maxLength={160} value={form.title} onChange={e=>field('title',e.target.value)}/></label>
 <label>Perché è interessante per i tifosi<textarea required rows={5} minLength={20} maxLength={1800} placeholder="Il contesto scritto dalla redazione, senza copiare la didascalia del giocatore." value={form.context} onChange={e=>field('context',e.target.value)}/></label>
 <label>Data del post originale (se nota)<input type="date" value={form.post_date} onChange={e=>field('post_date',e.target.value)}/></label>
 <label className={styles.check}><input type="checkbox" checked={form.featured} onChange={e=>field('featured',e.target.checked)}/>Mostra tra i post selezionati per la home</label>
 <label className={styles.check}><input type="checkbox" checked={form.verified} onChange={e=>field('verified',e.target.checked)}/>Ho verificato che il post è pubblico, proviene dal calciatore indicato e il contesto è corretto</label>
 <label>Stato<select value={form.status} onChange={e=>field('status',e.target.value as Form['status'])}><option value="draft">Bozza privata</option><option value="published">Pubblicato</option></select></label>
 <div className="flex flex-wrap gap-3"><button className={styles.button} disabled={busy}>{busy?"Salvataggio…":form.status==='published'?"Salva e pubblica":"Salva bozza"}</button>{form.id&&<button type="button" disabled={busy} onClick={()=>setForm({...blank})}>Annulla modifica</button>}</div>
 </form><p className={styles.status} role="status">{message}</p>
 <section className={styles.adminList}><h2>Raccolta redazionale ({posts.length})</h2>{!posts.length&&<p>Nessun post inserito. Incolla il primo link nel modulo qui sopra.</p>}{posts.map(post=><article key={post.id} className={styles.adminItem}><p className={styles.eyebrow}>{post.status==='published'?'PUBBLICATO':'BOZZA'} · {post.platform}{post.featured?' · IN HOME':''}</p><h3>{post.title}</h3><p>{post.player}</p><a href={post.url} target="_blank" rel="noopener noreferrer">Verifica l’originale</a><div><button type="button" className={styles.button} disabled={busy} onClick={()=>edit(post)}>Modifica</button>{post.status==='published'&&<Link href={'/social-giocatori/'+post.id}>Vedi sul sito</Link>}</div><p className={styles.meta}>Per ritirarlo dal sito, apri Modifica e salva come bozza.</p></article>)}</section>
 </div></main>;
}
export default function SocialAdminPage(){return <AdminGuard><SocialEditor/></AdminGuard>;}
