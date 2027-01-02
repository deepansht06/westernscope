/**
 * Length rules for a written review, shared by the form and the server.
 *
 * Words are what people see. The character cap is a backstop that matches the
 * database's own check (migration 0007); ordinary writing reaches the word
 * limit first.
 */
export const MAX_REVIEW_WORDS = 250;
export const MAX_REVIEW_CHARS = 2000;

/** The form stays quiet about length until this many words are left. */
const WARN_WORDS_LEFT = 40;
const WARN_CHARS_LEFT = 150;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function isReviewTooLong(text: string): boolean {
  return (
    countWords(text) > MAX_REVIEW_WORDS || text.trim().length > MAX_REVIEW_CHARS
  );
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** What to tell the writer about length, or null while there's plenty left. */
export function reviewLengthNote(text: string): string | null {
  const words = MAX_REVIEW_WORDS - countWords(text);
  const chars = MAX_REVIEW_CHARS - text.trim().length;
  if (words < 0) return `${plural(-words, "word")} over the limit`;
  if (chars < 0) return `${plural(-chars, "character")} over the limit`;
  if (words <= WARN_WORDS_LEFT) return `${plural(words, "word")} left`;
  if (chars <= WARN_CHARS_LEFT) return `${plural(chars, "character")} left`;
  return null;
}
