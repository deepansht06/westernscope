/**
 * What students call a subject -> the code the registrar uses for it.
 *
 * ABBREVIATIONS also work on their own ("cs" lists COMPSCI courses).
 * FULL_NAMES only apply when followed by a course number ("computer science
 * 1027"); on their own they are ordinary title searches. Keys have no spaces.
 */
const ABBREVIATIONS: Record<string, string> = {
  cs: "compsci",
  compsc: "compsci",
  compsci: "compsci",
  psych: "psychol",
  econ: "economic",
  bio: "biology",
  phil: "philosop",
  soc: "sociolog",
  kin: "kinesiol",
  hist: "history",
  engl: "english",
  poli: "polisci",
  polisci: "polisci",
  geog: "geogenv",
  stat: "stats",
  calc: "calculus",
  astro: "astronom",
  physio: "physiol",
  ling: "linguist",
  nurs: "nursing",
  span: "spanish",
  healthsci: "healtsci",
  actsci: "actursci",
  es: "engsci",
  ds: "datasci",
};

const FULL_NAMES: Record<string, string> = {
  computerscience: "compsci",
  softwareengineering: "se",
  engineeringscience: "engsci",
  datascience: "datasci",
  psychology: "psychol",
  economics: "economic",
  philosophy: "philosop",
  sociology: "sociolog",
  kinesiology: "kinesiol",
  politicalscience: "polisci",
  geography: "geogenv",
  statistics: "stats",
  mathematics: "math",
  appliedmath: "applmath",
  appliedmathematics: "applmath",
  chemistry: "chem",
  biochemistry: "biochem",
  astronomy: "astronom",
  physiology: "physiol",
  linguistics: "linguist",
  healthscience: "healtsci",
  healthsciences: "healtsci",
  earthscience: "earthsci",
  earthsciences: "earthsci",
  environmentalscience: "envirsci",
  actuarialscience: "actursci",
  medicalscience: "medscien",
  medicalsciences: "medscien",
};

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** "cs" -> "compsci"; null when it isn't an abbreviation we know. */
export function subjectForAbbreviation(word: string): string | null {
  return has(ABBREVIATIONS, word) ? ABBREVIATIONS[word] : null;
}

/** Subject typed in front of a course number; unknown ones pass through. */
export function subjectForCode(typed: string): string {
  const key = typed.replace(/\s+/g, "");
  if (has(ABBREVIATIONS, key)) return ABBREVIATIONS[key];
  if (has(FULL_NAMES, key)) return FULL_NAMES[key];
  return typed;
}
