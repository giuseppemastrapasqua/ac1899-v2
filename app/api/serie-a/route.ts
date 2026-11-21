import { getSerieAFeed } from "../../../lib/serie-a-feed";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await getSerieAFeed(), { headers: { "Cache-Control": "no-store" } });
}
