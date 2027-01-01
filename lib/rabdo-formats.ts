import type { RabdoVideo } from "./rabdo-video-feed";

export const RABDO_CHANNEL = "https://www.youtube.com/@rabdoac1899";
export const RABDO_VIDEO = {
  mercato: "https://youtu.be/EO_1uYqHL60",
  monza: "https://youtu.be/d1CbOhQlXas",
  krosche: "https://youtu.be/d2WD8cFbZQM",
  storia: "https://youtu.be/kJAZY1CI2Go",
};
export const MONZA_PREMIERE = Date.parse("2027-01-01T20:00:00+01:00");
export const RABDO_BASE_VIDEOS: RabdoVideo[] = [
  { href: RABDO_VIDEO.mercato, image: "/rabdo/mercato.webp", category: "MERCATO · EP.1/27", title: "Le alternative a Ramos", publishedAt: "2027-01-01" },
  { href: RABDO_VIDEO.monza, image: "/rabdo/match.webp", category: "MATCH LAB · EP.2/27", title: "Monza–Milan: la partita da leggere", publishedAt: "2027-01-01T20:00:00+01:00" },
  { href: RABDO_VIDEO.storia, image: "/rabdo/storia.webp", category: "STORIE ROSSONERE", title: "La voglia di esserci" },
  { href: RABDO_VIDEO.krosche, image: "/rabdo/krosche.webp", category: "SCOUTING LAB", title: "Il metodo Krösche" },
];

export const RABDO_FORMATS = [
  { slug: "match-lab", title: "MATCH LAB", description: "Prima e dopo il fischio d’inizio. Leggere le partite attraverso tattica, dati e scelte decisive.", image: "/rabdo/match.webp", subjects: "Analisi prepartita · Analisi postpartita" },
  { slug: "tactics-lab", title: "TACTICS LAB", description: "Imparare a leggere il calcio: movimenti, spazi, pressing e principi di gioco, spiegati sul campo.", image: "/rabdo/tattica.webp", subjects: "Principi di gioco · Situazioni tattiche" },
  { slug: "scouting-lab", title: "SCOUTING LAB", description: "Oltre il nome, il profilo. Talenti emergenti, statistiche e compatibilità tattica.", image: "/rabdo/format-scouting.webp", subjects: "Analisi dei giocatori · Profili di mercato" },
  { slug: "var-lab", title: "VAR LAB", description: "Gli episodi arbitrali letti attraverso il regolamento, distinguendo fatti, interpretazioni e opinioni.", image: "/rabdo/format-var.webp", subjects: "Regolamento · Decisioni arbitrali" },
  { slug: "football-business", title: "FOOTBALL BUSINESS", description: "Il calcio fuori dal campo: bilanci, proprietà, strategie e sostenibilità delle società.", image: "/rabdo/format-business.webp", subjects: "Economia del calcio · Strategie societarie" },
  { slug: "originals", title: "RABDO ORIGINALS", description: "Docufilm e storie di calcio. Persone, memoria e percorsi oltre i novanta minuti.", image: "/rabdo/storia.webp", subjects: "Documentari · Storie originali" },
] as const;
export type RabdoFormat = typeof RABDO_FORMATS[number];
export type RabdoFormatSlug = RabdoFormat["slug"];

const explicit: Record<string, RabdoFormatSlug> = {
  [RABDO_VIDEO.monza]: "match-lab",
  [RABDO_VIDEO.mercato]: "scouting-lab",
  [RABDO_VIDEO.krosche]: "scouting-lab",
  [RABDO_VIDEO.storia]: "originals",
};

export function videoFormat(video: RabdoVideo): RabdoFormatSlug | undefined {
  if (explicit[video.href]) return explicit[video.href];
  const category = video.category.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[-_]/g," ");
  // Match explicit editorial categories, not incidental words in the title.
  if (/\bvar lab\b|\barbitraggio\b|\bepisodi arbitrali\b|^var\b/.test(category)) return "var-lab";
  if (/\bfootball business\b|\beconomia\b|\bbilanci\b|\bfinanza\b/.test(category)) return "football-business";
  if (/\bmatch lab\b|\bpre match\b|\bpost match\b|\bprepartita\b|\bpostpartita\b/.test(category)) return "match-lab";
  if (/\btactics lab\b|\btattica\b|\btecnica tattica\b/.test(category)) return "tactics-lab";
  if (/\bscouting\b|\bmercato\b|\bwonderkids\b/.test(category)) return "scouting-lab";
  if (/\boriginals\b|\bdocumentari?\b|\bdocufilm\b|\bstorie\b|\brabdo doc\b/.test(category)) return "originals";
}
export function formatVideos(videos: RabdoVideo[], slug: RabdoFormatSlug, now: number): RabdoVideo[] {
  return videos.filter(video => videoFormat(video) === slug && (!video.publishedAt || Date.parse(video.publishedAt) <= now))
    .sort((a,b) => (Date.parse(b.publishedAt ?? "") || 0) - (Date.parse(a.publishedAt ?? "") || 0));
}
export function episodeCode(video: RabdoVideo): string | undefined {
  return (video.category.match(/\bEP\.?\s*\d+\s*\/\s*\d{2,4}\b/i) ?? video.title.match(/\bEP\.?\s*\d+\s*\/\s*\d{2,4}\b/i))?.[0].toUpperCase();
}
