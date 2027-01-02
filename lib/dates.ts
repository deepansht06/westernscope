/**
 * "January 1, 2027", in Western's time zone. Naming the zone keeps an evening
 * review from showing the next day's date, since the server runs on UTC.
 */
const REVIEW_DATE = new Intl.DateTimeFormat("en-CA", {
  dateStyle: "long",
  timeZone: "America/Toronto",
});

export function formatReviewDate(iso: string): string {
  return REVIEW_DATE.format(new Date(iso));
}
