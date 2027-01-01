"use client";

import { useState } from "react";
import PremiumNewsCard from "./PremiumNewsCard";
import styles from "../app/rabdo-home.module.css";

export type ArchiveEntry = { title: string; date: string; source: string; href: string; image?: string; category?: string };
const pageSize = 12;

export default function NewsArchive({ entries, initialQuery = "", initialCategory = "" }: { entries: ArchiveEntry[]; initialQuery?: string; initialCategory?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [source, setSource] = useState("");
  const [page, setPage] = useState(0);
  const [category, setCategory] = useState(initialCategory);
  const categories = [...new Set(["Mercato", ...entries.map(item => item.category).filter((value): value is string => !!value)])].sort((a, b) => a.localeCompare(b, "it"));
  const sources = [...new Set(entries.map(item => item.source))].sort((a, b) => a.localeCompare(b, "it"));
  const filtered = entries.filter(item => (!source || item.source === source) && (!category || item.category === category || (category === "Mercato" && /mercato|prestito|cessione|riscatto|rinnovo|trattativa|trasferimento|obiettivo di mercato|offerta per|interesse per/i.test(item.title + " " + item.category)))
    && (item.title + " " + item.category).toLocaleLowerCase("it").includes(query.trim().toLocaleLowerCase("it")));
  const shown = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <section id="rassegna-stampa" aria-label="Archivio notizie">
      <div className={styles.newsFilters}>
        <label className={styles.newsFilterLabel}>Cerca nell’archivio
          <input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} className={styles.newsFilterInput} placeholder="Giocatore, titolo o argomento" />
        </label>
        <label className={styles.newsFilterLabel}>Fonte
          <select value={source} onChange={event => { setSource(event.target.value); setPage(0); }} className={styles.newsFilterInput}>
            <option value="">Tutte le fonti</option>{sources.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className={styles.newsFilterLabel}>Argomento
          <select value={category} onChange={event => { setCategory(event.target.value); setPage(0); }} className={styles.newsFilterInput}><option value="">Tutti gli argomenti</option>{categories.map(name => <option key={name}>{name}</option>)}</select>
        </label>
      </div>
      <p className={styles.newsCounter} aria-live="polite">{filtered.length} articoli</p>
      <div className={styles.archiveNewsGrid}>
        {shown.map(item => <PremiumNewsCard key={item.href} story={item}/>)}
      </div>
      {filtered.length === 0 && <p className={styles.emptyNews}>Nessun articolo corrisponde ai filtri. Prova un altro nome o scegli tutti gli argomenti.</p>}
      {filtered.length > pageSize && <nav className={styles.newsPagination} aria-label="Pagine archivio">
        <button type="button" disabled={page === 0} onClick={() => setPage(value => value - 1)} className={styles.newsPageButton}>Precedente</button>
        <button type="button" disabled={(page + 1) * pageSize >= filtered.length} onClick={() => setPage(value => value + 1)} className={styles.newsPageButton}>Successiva</button>
      </nav>}
    </section>
  );
}

