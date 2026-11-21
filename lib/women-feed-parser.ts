import type { StandingRow } from "./home-standings";
export type WomenGame = { id: string; date: string; round: string; venue: string; home: string; away: string; homeScore: number | null; awayScore: number | null; finished: boolean; path: string; goals: { minute: number; name: string; home: boolean }[] };
export type WomenFeed = { rows: StandingRow[]; games: WomenGame[]; scorers: { name: string; goals: number }[]; checkedAt: string; stale?: boolean };
const plain = (s: string) => s.replace(/<[^>]*>/g," ").replace(/&nbsp;|&#160;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
export function parseWomenFeed(table: string, calendar: string): WomenFeed {
  const rows: StandingRow[] = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].flatMap(m => {
    const cells = [...m[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(c=>c[1]);
    const name = m[1].match(/alt="([^"]+) logo"/)?.[1];
    if (!name || cells.length < 11) return [];
    const values = [cells[0],...cells.slice(3,10)].map(v=>Number(plain(v)));
    return [[values[0],name === "Milan" ? "AC Milan" : name,...values.slice(1)] as StandingRow];
  });
  if (rows.length !== 12 || new Set(rows.map(r=>r[1])).size!==12 || rows.some(r=>r[3]!==r[4]+r[5]+r[6] || r[2]!==3*r[4]+r[5] || r.filter((_,i)=>i!==1).some(v=>!Number.isInteger(v)||Number(v)<0))) throw new Error("Invalid women table");
  let flight = "";
  for (const m of calendar.matchAll(/self\.__next_f\.push\((\[.*?\])\)/g)) {
    try { const chunk=JSON.parse(m[1]); if(chunk[0]===1 && typeof chunk[1]==="string") flight+=chunk[1]; } catch { /* ignore unrelated payload */ }
  }
  const found = new Map<string, any>();
  function walk(value: any) {
    if (!value || typeof value!=="object") return;
    if(value.type==="game" && value.gamePath?.startsWith("2026-27-serie-a-women-") && value.competition?.url==="serie-a-femminile") { found.set(value.providerId,value); return; }
    for(const child of Object.values(value)) walk(child);
  }
  for(const line of flight.split("\n")) { try { walk(JSON.parse(line.slice(line.indexOf(":")+1))); } catch { /* RSC references are not objects */ } }
  const scorerMap = new Map<string,number>();
  const games: WomenGame[] = [...found.values()].map(m=>{
    const finished=m.status==="Played";
    const milan=m.homeTeam.name==="Milan" ? m.homeTeam : m.awayTeam;
    if(finished) for(const g of milan.goals ?? []) if(g.type!=="OG") scorerMap.set(g.scorerName,(scorerMap.get(g.scorerName)??0)+1);
    return { id:m.providerId,date:m.datetime,round:m.matchDay,venue:m.stadiumName,home:m.homeTeam.name,away:m.awayTeam.name,homeScore:finished?m.homeTeam.score:null,awayScore:finished?m.awayTeam.score:null,finished,path:m.gamePath,goals:[...(m.homeTeam.goals??[]).map((g:any)=>({minute:g.timeMin,name:g.scorerName,home:true})),...(m.awayTeam.goals??[]).map((g:any)=>({minute:g.timeMin,name:g.scorerName,home:false}))].sort((a,b)=>a.minute-b.minute) };
  }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  const milan=rows.find(r=>r[1]==="AC Milan"); const played=games.filter(m=>m.finished);
  if(!milan || games.length<8 || played.length!==milan[3] || played.reduce((sum,m)=>sum+(m.home==="Milan"?m.homeScore!:m.awayScore!),0)!==milan[7]) throw new Error("Women calendar/table not synchronized");
  return { rows,games,scorers:[...scorerMap].map(([name,goals])=>({name,goals})).sort((a,b)=>b.goals-a.goals||a.name.localeCompare(b.name)),checkedAt:new Date().toISOString() };
}
