"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "../app/rabdo-home.module.css";
import { contentFreshness } from "../lib/content-freshness";

export type PremiumStory = { title: string; date: string; href: string; category?: string; source?: string; image?: string; coverId?: string; imageWidth?: number; imageHeight?: number };

const formatDate = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Rome" });
const formatTime = new Intl.DateTimeFormat("it-IT", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Rome" });
export default function PremiumNewsCard({ story, featured = false, referenceTime }: { story: PremiumStory; featured?: boolean; referenceTime?: number }) {
  const [failed, setFailed] = useState<string>();
  const [loadedCover, setLoadedCover] = useState<{id:string; image:string}>();
  useEffect(() => {
    if (story.image || !story.coverId) return;
    const controller = new AbortController();
    const id=story.coverId;
    fetch("/api/news-cover?id="+encodeURIComponent(id),{signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{if(typeof data?.image==="string")setLoadedCover({id,image:data.image})}).catch(()=>{});
    return ()=>controller.abort();
  },[story.image,story.coverId]);
  const candidate = story.image || (loadedCover && loadedCover.id===story.coverId ? loadedCover.image : undefined);
  const supplied = candidate && (/^https:\/\//i.test(candidate) || /^\/(?!\/)/.test(candidate)) && candidate !== failed ? candidate : undefined;
  const fallback = !featured && /mercato|scouting/i.test(story.category ?? "") ? "/rabdo/tattica.webp" : "/rabdo/hero.webp";
  const image = supplied || fallback;
  const date = new Date(story.date);
  const fresh = referenceTime === undefined ? undefined : contentFreshness(story.date, referenceTime, "news");
  return <article className={[styles.premiumNewsCard, featured && styles.newsFeatured, fresh?.hot && styles.freshCard].filter(Boolean).join(" ")}>
    <Link href={story.href} className={styles.newsCardLink}>
      <div className={styles.newsPhoto}>
        <img src={image} alt="" loading="lazy" decoding="async" width={featured ? (supplied ? story.imageWidth : 1672) : undefined} height={featured ? (supplied ? story.imageHeight : 941) : undefined} onLoad={event => { if(featured && supplied && (event.currentTarget.naturalWidth<1280 || event.currentTarget.naturalHeight<720))setFailed(image); }} onError={() => setFailed(image)}/>
        {fresh && <span className={`${styles.freshBadge} ${fresh.hot ? styles.hotBadge : styles.recentBadge}`}>{fresh.label}</span>}
        {!supplied && <span className={styles.newsIllustration}>Immagine illustrativa</span>}
      </div>
      <div className={styles.newsCopy}>
        <div className={styles.newsMeta}><span>{story.category || "Notizie"}</span><time dateTime={story.date}>{formatDate.format(date)}{/T\d{2}:\d{2}/.test(story.date) ? " · " + formatTime.format(date) : ""}</time></div>
        <h3>{story.title}</h3>
        <span className={styles.newsRead}>Leggi la notizia <span aria-hidden="true">→</span></span>
      </div>
    </Link>
  </article>;
}
