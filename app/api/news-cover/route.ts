import { NextResponse } from "next/server";
import { findLocalNews } from "../../../lib/local-news";
import { getOfficialMilanCover } from "../../../lib/acmilan-news";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[\w-]{1,180}$/.test(id)) return NextResponse.json({ image:null }, {status:400});
  try {
    const story = await findLocalNews(id);
    if (!story?.coverSource) return NextResponse.json({image:null},{headers:{"Cache-Control":"public, max-age=300"}});
    const image = await getOfficialMilanCover(story.coverSource);
    return NextResponse.json({image:image ?? null},{headers:{"Cache-Control":image?"public, max-age=3600, stale-while-revalidate=86400":"public, max-age=120"}});
  } catch { return NextResponse.json({image:null},{status:503}); }
}
