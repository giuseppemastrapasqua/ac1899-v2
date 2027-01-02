"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import homeStyles from "../app/rabdo-home.module.css";
import BrandMark from "./BrandMark";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function Navbar() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  const links = [
    { label: "Home", href: "/" },
    { label: "Milan", href: "/milan" },
    { label: "Femminile", href: "/milan-femminile" },
    { label: "News", href: "/news" },
    { label: "Editoriali di Rabdo", href: "/editoriali" },
    { label: "Il Milan sui social", href: "/milan-sui-social" },
    { label: "Campionato", href: "/campionato" },
    { label: "Match Analyst AI", href: "/campionato/analisi" },
    { label: "MVP", href: "/mvp-del-mese" },
    { label: "Europa League", href: "/europa-league" },
    { label: "Wonderkids", href: "/wonderkids" },
    { label: "Creator", href: "/creator-video" },
    { label: "Community", href: "/community" },
  ];

  if (pathname === "/" || pathname === "/match-center" || pathname.startsWith("/community") || pathname === "/news" || pathname.startsWith("/news/") || pathname.startsWith("/rabdo-lab/")) {
    const homeLinks = [{ label: "Home", href: "/" }, { label: "Match Center", href: "/match-center" }, { label: "Mercato", href: "/#calciomercato" }, { label: "RABDO Lab", href: "/#rabdo-lab" }, { label: "Scouting", href: "/#scouting" }, { label: "Documentari", href: "/#documentari" }, { label: "Notizie", href: "/#notizie" }, { label: "Community", href: "/community" }];
    return <header className={homeStyles.nav}><nav className={homeStyles.navInner} aria-label="Navigazione principale RABDO"><Link href="/" className={homeStyles.brand} aria-label="AC1899.IT · RABDO Home"><b>AC1899<em>.IT</em></b><small>RABDO</small></Link><div className={homeStyles.navLinks}>{homeLinks.map(link => <Link key={link.href} href={link.href} style={link.href === "/community" ? {color:"#f8d887",fontWeight:800} : undefined} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</Link>)}</div><a className={homeStyles.navButton} href="https://www.youtube.com/@rabdoac1899" target="_blank" rel="noopener noreferrer">▶ Guarda RABDO</a><details className={homeStyles.navMobile}><summary>Menu</summary><div>{homeLinks.map(link => <Link key={link.href} href={link.href} style={link.href === "/community" ? {color:"#f8d887",fontWeight:800} : undefined} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</Link>)}<Link href="/admin">Admin</Link><Link href="/iscriviti">{signedIn ? "Il mio account" : "Iscriviti"}</Link></div></details></nav></header>;
  }
  return (
    <header
      className="site-navbar"
      style={{
        background: "#111827",
        borderBottom: "2px solid #991b1b",
        position: "sticky",
        top: 0,
        zIndex: 1000,
      }}
    >
      <nav
        aria-label="Navigazione principale"
        className="site-nav-inner"
        style={{
          maxWidth: 1400,
          margin: "0 auto",
          padding: "12px 24px",
          display: "flex",
          alignItems: "center",
          gap: "12px 24px",
          flexWrap: "wrap",
        }}
      >
        <Link href="/" aria-label="AC1899 · Home" className="ac1899-brand-link">
          <BrandMark />
        </Link>

        <div className="site-nav-links">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            style={{
              color: "#f9fafb",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: 15,
              transition: "0.2s",
            }}
          >
            {link.label}
          </Link>
        ))}
        </div>

        <div className="site-nav-account">
        <Link href="/admin" className="site-nav-admin">Admin</Link>
        <Link href="/iscriviti" className="site-nav-signup">{signedIn ? "Il mio account" : "Iscriviti"}</Link>
        </div>

      </nav>
    </header>
  );
}
