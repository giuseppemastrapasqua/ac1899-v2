"use client";
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import AdminGuard from '../../../components/AdminGuard';
import {adminFetch} from '../../../lib/admin-fetch';
type Row={id:string;title:string;source:string;date:string;foreign:boolean;status:string;sentAt:string|null;reason:string|null;body:string[];context:string;sourceUrl:string|null;category:string};
const labels:Record<string,string>={new:'Da lavorare',ready:'Bozza pronta',held:'Da verificare',published:'Pubblicato'};
function Portfolio(){
 const [rows,setRows]=useState<Row[]>([]),[status,setStatus]=useState('all'),[area,setArea]=useState('all'),[query,setQuery]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[checked,setChecked]=useState(''),[limited,setLimited]=useState(false);
 const load=useCallback(async()=>{setBusy(true);try{const r=await adminFetch('/api/admin/redazione');const d=await r.json();if(!r.ok)throw Error();setRows(d.rows);setChecked(d.checkedAt);setLimited(d.limited);setError('');}catch{setError('Impossibile aggiornare la raccolta. Riprova.');}finally{setBusy(false);}},[]);
 useEffect(()=>{void load();const timer=setInterval(()=>void load(),60000);return()=>clearInterval(timer);},[load]);
 const visible=rows.filter(r=>(status==='all'||r.status===status)&&(area==='all'||r.foreign===(area==='foreign'))&&(`${r.title} ${r.source}`).toLocaleLowerCase('it').includes(query.toLocaleLowerCase('it')));
 const time=(v:string)=>new Date(v).toLocaleTimeString('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});
 return <main className="ac1899-home min-h-screen px-4 py-8"><div className="mx-auto max-w-5xl space-y-5"><Link href="/admin">← Pannello redazione</Link><header><p className="text-red-700 font-bold">AC1899 · REDAZIONE</p><h1 className="text-4xl">Portafoglio notizie del giorno</h1><p>Le proposte raccolte restano consultabili. L’orario è quello della fonte, nel fuso italiano. Estero in priorità; nessuna pubblicazione automatica.</p></header>
 <div className="ac1899-box p-4 flex flex-wrap gap-4"><label>Cerca<input className="border rounded p-2 block" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Argomento o fonte"/></label><label>Stato<select className="border rounded p-2 block" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tutti</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Fonti<select className="border rounded p-2 block" value={area} onChange={e=>setArea(e.target.value)}><option value="all">Tutte</option><option value="foreign">Estere</option><option value="italian">Italiane</option></select></label><button disabled={busy} onClick={()=>void load()}>{busy?'Aggiornamento…':'Aggiorna'}</button></div>
 <p role="status">{error||`${visible.length} proposte${checked?' · aggiornato alle '+time(checked):''}`}</p>{limited&&<p>Raggiunto il limite di caricamento della raccolta: potrebbero esserci altre schede.</p>}
 {!busy&&!visible.length&&!error&&<p>Nessuna proposta corrisponde ai filtri. Le ricerche proseguono sul server.</p>}
 {visible.map(r=><article key={r.id} className="ac1899-box p-5 space-y-3"><p className="text-sm font-bold text-red-700">{r.foreign?'PRIORITÀ ESTERO':'ITALIA'} · {r.source} · {time(r.date)} · {labels[r.status]}</p><h2 className="text-2xl">{r.title}</h2>{r.sentAt&&<p className="text-sm">Bozza inviata via email alle {time(r.sentAt)}</p>}{r.reason&&<p>Verifica necessaria: {r.reason}</p>}
 <details><summary className="cursor-pointer font-bold">{r.body.length?'Leggi la bozza':'Leggi il materiale raccolto'}</summary><div className="space-y-3 pt-3">{r.body.length?r.body.map((p,i)=><p key={i}>{p}</p>):<><p className="font-bold">Materiale della fonte, ancora da riscrivere e verificare.</p><p>{r.context||'Testo integrale non disponibile.'}</p></>}</div></details>
 <div className="flex flex-wrap gap-4">{r.sourceUrl&&<a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">Apri la fonte</a>}{r.status==='published'&&<Link href={'/news/lettura/'+r.id}>Articolo pubblicato</Link>}</div><p className="text-sm text-gray-600">Per approvare in chat, indica il titolo della bozza. Una scheda conservata non è necessariamente un’ultimissima.</p></article>)}
 </div></main>;
}
export default function Page(){return <AdminGuard><Portfolio/></AdminGuard>;}
