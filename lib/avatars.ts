import data from "./avatars.json";

/**
 * Profile pictures: real photos of frogs, salamanders and reptiles from
 * Wikimedia Commons, cropped to squares in public/avatars/<key>.webp.
 *
 * Every user gets one of these plus a username built from its `word`
 * ("Sneaky" + word + number). The database picks them from the
 * `avatar_animals` table (migration 0009), which holds the same keys/words as
 * avatars.json: add or remove animals in both places together.
 *
 * Credits are shown on /credits. For CC BY-SA photos, our crops are shared
 * under the same licence.
 */
export type Avatar = {
  key: string;
  /** The animal word used in usernames, e.g. "Axolotl". */
  word: string;
  species: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  source: string;
};

export const AVATARS: Avatar[] = data;

const BY_KEY = new Map(AVATARS.map((a) => [a.key, a]));

export function avatarFor(key: string | null | undefined): Avatar | null {
  return (key && BY_KEY.get(key)) || null;
}

export function avatarSrc(key: string): string {
  return `/avatars/${key}.webp`;
}
