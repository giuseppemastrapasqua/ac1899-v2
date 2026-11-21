import Link from "next/link";
import {cache} from "react";
import {notFound} from "next/navigation";
import {getFanArticle,paragraphs} from "../../../lib/fan-articles";
import {articleMetadata} from "../../../lib/article-seo";
import {siteUrl} from "../../../lib/site-seo";
import NewsCover from "../../../components/NewsCover";
import ArticleShare from "../../../components/ArticleShare";
import ArticleDiscussion from "../../../components/ArticleDiscussion";
import styles from "../fans.module.css";
export const dynamic="force-dynamic";
const read=cache(getFanArticle);
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params;const a=await read(id);return a?articleMetadata({title:a.title,description:a.summary||a.body.slice(0,160),path:"/milan-sui-social/"+id,date:a.published_at,image:a.image_url,author:a.author_name}):{robots:{index:false}};}
export default async function FanDetail({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const article=await read(id);if(!article)notFound();
 const json=JSON.stringify({"@context":"https://schema.org","@type":"Article",headline:article.title,author:{"@type":"Person",name:article.author_name},publisher:{"@type":"Organization",name:"AC1899",url:siteUrl},datePublished:article.published_at,dateModified:article.updated_at,mainEntityOfPage:siteUrl+"/milan-sui-social/"+id,...(article.image_url?{image:article.image_url}:{})}).replace(/</g,"\\u003c");
 return <main className="ac1899-home min-h-screen"><div className={styles.page}><div className={styles.detail}><Link className={styles.more} href="/milan-sui-social">Tutti gli articoli dei tifosi</Link><article className={styles.panel}><header className={styles.hero}><p className={styles.eyebrow}>IL MILAN SUI SOCIAL · LA VOCE DEI TIFOSI</p><h1>{article.title}</h1><p className={styles.byline}>Di <strong>{article.author_name}</strong> · <time dateTime={article.published_at}>{new Date(article.published_at).toLocaleDateString("it-IT",{dateStyle:"long",timeZone:"Europe/Rome"})}</time></p>{article.summary&&<p className={styles.intro}>{article.summary}</p>}</header><NewsCover image={article.image_url||undefined} title={article.title} category="La voce dei tifosi"/><div className={styles.body}>{paragraphs(article.body).map((p,i)=><p key={i}>{p}</p>)}</div><p className={styles.small}>Un contributo firmato da un tifoso della community AC1899, approvato da Rabdo.</p><ArticleShare title={article.title} url={siteUrl+"/milan-sui-social/"+id}/></article><ArticleDiscussion articleId={"tifosi-"+id}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/></div></div></main>;
}
