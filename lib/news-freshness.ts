export const newsWindowMs = 5 * 60 * 1000;
const romeDay = (value:number) => new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome"}).format(value);
// Source timestamp must be known, within the current search window and today's Rome date.
export function isCurrentNewsWindow(publishedAt:number|string,checkedAt:number):boolean {
 if(typeof publishedAt==="string" && !/T\d{2}:\d{2}/.test(publishedAt)) return false;
 const timestamp=typeof publishedAt==="number"?publishedAt:Date.parse(publishedAt);
 return Number.isFinite(timestamp) && Number.isFinite(checkedAt) && timestamp<=checkedAt && timestamp>=checkedAt-newsWindowMs && romeDay(timestamp)===romeDay(checkedAt);
}
