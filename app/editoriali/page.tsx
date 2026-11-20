import Link from "next/link";
import NewsCover from "../../components/NewsCover";
import { getRabdoEditorials } from "../../lib/rabdo-editorials";
import { sectionMetadata } from "../../lib/site-seo";
export const dynamic = "force-dynamic";
export const metadata = sectionMetadata("/editoriali");
export default async function EditorialiPage() {
  const editorials = await getRabdoEditorials();
  return <main className="ac1899-home min-h-screen px-4 py-8"><div className="mx-auto max-w-6xl">
    <header className="mb-8"><p className="font-bold text-red-700">IL PUNTO DI RABDO</p><h1 className="my-3 text-3xl sm:text-4xl">Gli editoriali di Rabdo</h1><p>Il Milan, il milanismo e la mia opinione. Tutti gli editoriali, dal più recente.</p></header>
    {!editorials.length ? <p className="ac1899-box p-6">Il primo editoriale sarà disponibile qui.</p> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{editorials.map(item => <article key={item.id} className="ac1899-box overflow-hidden rounded-xl">
      <Link href={"/news/" + item.id} className="block"><NewsCover image={item.image_url || undefined} title={item.title} category="Editoriale" /></Link>
      <div className="space-y-3 p-5"><p className="text-sm text-gray-600">Rabdo · <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString("it-IT", {dateStyle:"long",timeZone:"Europe/Rome"})}</time></p><h2 className="text-2xl"><Link href={"/news/" + item.id}>{item.title}</Link></h2><p>{item.subtitle}</p><Link className="inline-block font-bold text-red-700" href={"/news/" + item.id}>Leggi l’editoriale</Link></div>
    </article>)}</div>}
  </div></main>;
}
