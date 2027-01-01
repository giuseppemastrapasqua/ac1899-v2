const romeDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" });
export type Freshness = { label: string; hot: boolean };
export function contentFreshness(publishedAt: string | number | undefined, now: number, kind: "news" | "video"): Freshness | undefined {
  if (publishedAt === undefined) return;
  if (typeof publishedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) {
    const parts = romeDay.formatToParts(new Date(now));
    const day = ["year", "month", "day"].map(type => parts.find(part => part.type === type)?.value).join("-");
    return day === publishedAt ? { label: kind === "video" ? "NUOVO VIDEO" : "OGGI", hot: kind === "video" } : undefined;
  }
  const timestamp = typeof publishedAt === "number" ? publishedAt : Date.parse(publishedAt);
  const age = now - timestamp;
  if (!Number.isFinite(age) || age < 0) return;
  if (kind === "video") return age < 24 * 3600000 ? { label: "NUOVO VIDEO", hot: true } : undefined;
  if (age < 10 * 60000) return { label: "APPENA USCITA", hot: true };
  if (age < 3600000) return { label: `${Math.floor(age / 60000)} MIN FA`, hot: true };
  if (age < 6 * 3600000) return { label: "NUOVA · " + Math.floor(age / 3600000) + (age < 2 * 3600000 ? " ORA FA" : " ORE FA"), hot: false };
}
