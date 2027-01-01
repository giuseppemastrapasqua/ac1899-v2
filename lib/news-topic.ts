export type NewsTopic = { title: string; category?: string | null };
export function isMarketStory(story: NewsTopic) {
  return /mercato/i.test(story.category ?? "") || /\bmercato\b|calciomercato|prestito|cessione|riscatto|rinnovo|trattativa|trasferimento|obiettivo di mercato|offerta per|interesse per/i.test(story.title);
}
export function matchesNewsCategory(story: NewsTopic, category: string) {
  return !category || story.category === category || (category === "Mercato" && isMarketStory(story));
}
