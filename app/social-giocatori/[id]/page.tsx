import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {cache} from "react";
import {getPlayerSocialPost} from "../../../lib/player-social";
import PlayerSocialEmbed from "../../../components/PlayerSocialEmbed";
import ArticleDiscussion from "../../../components/ArticleDiscussion";
import ArticleShare from "../../../components/ArticleShare";
import {siteUrl} from "../../../lib/site-seo";
import styles from "../social.module.css";
export const dynamic="force-dynamic";
const read=cache(getPlayerSocialPost);
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const post=await read(id);return post?{title:post.title+" · "+post.player,description:post.context.slice(0,160),alternates:{canonical:"/social-giocatori/"+id},openGraph:{title:post.title,description:post.context.slice(0,160),url:"/social-giocatori/"+id}}:{robots:{index:false}};}
export default async function SocialDetail({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;const post=await read(id);if(!post)notFound();
 return <main className="ac1899-home min-h-screen"><div className={styles.page}><div className={styles.detail}><Link href="/social-giocatori">Tutti i post dei calciatori</Link><article className="ac1899-box mt-5 rounded-xl p-5 sm:p-7"><header className={styles.hero}><p className={styles.eyebrow}>IL MILAN SUI SOCIAL · {post.platform}</p><h1>{post.title}</h1><p><strong>{post.player}</strong>{post.handle?" · "+post.handle:""}</p>{post.post_date&&<p className={styles.meta}>Post del <time dateTime={post.post_date}>{new Date(post.post_date+"T12:00:00Z").toLocaleDateString("it-IT",{dateStyle:"long",timeZone:"Europe/Rome"})}</time></p>}</header><p className={styles.eyebrow}>IL CONTESTO DELLA REDAZIONE</p><p className={styles.context}>{post.context}</p><PlayerSocialEmbed url={post.url} player={post.player}/><p><a className={styles.more} href={post.url} target="_blank" rel="noopener noreferrer">Apri il post originale su {post.platform}</a></p><ArticleShare title={post.title} url={siteUrl+"/social-giocatori/"+post.id}/></article><ArticleDiscussion articleId={"social-"+post.id}/></div></div></main>;
}
