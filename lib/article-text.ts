// Extract only a publisher's article body, never the surrounding link lists.
export function extractArticleText(html: string): string {
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const collect = (value: unknown): string[] => {
        if (!value || typeof value !== "object") return [];
        if (Array.isArray(value)) return value.flatMap(collect);
        const record = value as Record<string, unknown>;
        return [typeof record.articleBody === "string" ? record.articleBody : "", ...Object.values(record).filter(v => typeof v === "object").flatMap(collect)];
      };
      const body = collect(JSON.parse(match[1])).sort((a,b) => b.length-a.length)[0];
      if (body?.length > 350) return cleanArticleText(body).slice(0,9000);
    } catch { /* Try the visible article body next. */ }
  }
  const safe = html.replace(/<(script|style|nav|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  // Record nests related <article> cards inside its page. Its actual story
  // paragraphs must be selected before the generic first-article fallback.
  const recordBody = [...safe.matchAll(/<p\b[^>]*class=["'][^"']*\bnews-content__paragraph\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi)]
    .map(([,p])=>cleanArticleText(p)).filter(p=>p.length>45).join(" ");
  if (recordBody) return recordBody.slice(0,9000);
  let body = safe.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  if (!body) {
    const opening = /<div\b[^>]*(?:class=["'][^"']*\btext\s+(?:mbottom|lh-lg)\b[^"']*["']|itemprop=["']articleBody["'])[^>]*>/i.exec(safe);
    if (opening) {
      const start = opening.index + opening[0].length;
      const tail = safe.slice(start); let depth=1, end=tail.length;
      for (const tag of tail.matchAll(/<\/?div\b[^>]*>/gi)) {
        depth += /^<\//.test(tag[0]) ? -1 : 1;
        if (depth===0) { end=tag.index!; break; }
      }
      body=tail.slice(0,end);
    }
  }
  body ??= safe.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (!body) return "";
  return [...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(([,p])=>cleanArticleText(p)).filter(p=>p.length>45).join(" ").slice(0,9000);
}
export function cleanArticleText(value: string) {
  const entities: Record<string,string> = {amp:"&",quot:'"',apos:"'",nbsp:" ",lt:"<",gt:">",egrave:"è",eacute:"é",agrave:"à",igrave:"ì",ograve:"ò",ugrave:"ù",ouml:"ö",auml:"ä",uuml:"ü",rsquo:"’",ldquo:"“",rdquo:"”"};
  return value.replace(/<[^>]*>/g," ").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(full,key:string)=>{
    if(key.startsWith("#")){const n=key[1].toLowerCase()==="x"?parseInt(key.slice(2),16):parseInt(key.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):" ";}
    return entities[key]??full;
  }).replace(/\s+/g," ").trim();
}
