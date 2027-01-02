import "server-only";

/**
 * Blocks slurs, strong swearing, crude sexual words and "kill yourself" in
 * reviews, including the usual ways around a filter: n1gga, f*ck, s h i t,
 * fuuuck.
 *
 * Patterns match whole words with known endings, never loose substrings.
 * Names like Ishita, Harshit and Scunthorpe, and words like Nigeria, snigger
 * and retardant, have to pass. Mild words ("sucks", "crap", "damn", "hell",
 * "ass") are allowed on purpose: a blunt review is still a useful one. So are
 * the words courses themselves use ("sexuality", "pornography", "penis").
 */

/** Each letter may repeat ("shiiit"), and an optional one stays optional. */
const stretch = (w: string) =>
  w.replace(/([a-z])(\?)?/g, (_, c, optional) =>
    optional ? `(?:${c}+)?` : `${c}+`,
  );

const BLOCKED: RegExp[] = [
  // Slurs
  "nigg(?:a|ah|uh|er|az)s?",
  "nigas?",
  "fag(?:s|got|gots|goty)?",
  "(?<!\\ben )retard(?:s|ed)?",
  "kikes?",
  "spics?",
  "chinks?(?! in\\b)",
  "pakis?",
  "gooks?",
  "wetbacks?",
  "beaners?",
  "ragheads?",
  "towelheads?",
  "trann(?:y|ies)",
  // Strong swearing
  "[a-z]*fuck[a-z]*",
  "(?:fuk|fukin|fuking|fck|fcks|fcked|fcking|fcuk|fkn|fking|phuck)",
  "(?:bull|dip|horse|bat|ape|chicken)?shit(?:s|e|ty|tier|tiest|ting|show|hole|head|load|ton|bag)?",
  "bitch(?:es|y|ing|ed|ass)?",
  "cunts?",
  "assholes?",
  "(?:dickhead|dicks|cocksucker|blowjob|twat|whore|slut|slutty|puss(?:y|ies))s?",
  "(?:is|was|being|such) a dick",
  // Crude sexual words
  "porn(?:o|os|hub|star|stars|s)?",
  "pr0n",
  "(?:xvideos|xhamster|onlyfans|hentai|milfs?|dildos?|boobs?|boobies|titt(?:y|ies)|tits|horny|jizz|cumshots?|gooning)",
  "(?:blow|hand|rim) ?jobs?",
  "(?:jerk|jack|wank)(?:s|ed|ing)? off",
  "(?:send|show) (?:me )?(?:your |ur )?nudes",
  "(?:my|your|ur|his|big|small|tiny) (?:dick|cock|penis)",
  "(?:suck|lick|eat|kiss) (?:my|these|deez) (?:balls|nuts|ass)",
  "deez nut[sz]",
  // Telling someone to harm themselves
  "kys",
  "kill (?:your|ur) ?self",
].map((p) => {
  // Stretch plain letters only, leaving regex syntax (\b, [a-z]) untouched.
  const body = p.replace(/\\b|\[a-z\]\*|[a-z]+\??/g, (m) =>
    /^[a-z]/.test(m) ? stretch(m) : m,
  );
  return new RegExp(`(?<![a-z])(?:${body})(?![a-z])`);
});

/** Words people half-hide with asterisks: each * stands for one letter. */
const OFTEN_MASKED =
  "fuck fucks fucked fucker fucking shit shitty bitch bitches cunt nigga niggas nigger niggers faggot retard retarded asshole porn".split(
    " ",
  );

const LOOKALIKES: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t",
  "@": "a", "$": "s", "!": "i", "|": "i",
  // Cyrillic letters that look like Latin ones
  "а": "a", "е": "e", "і": "i", "о": "o", "с": "c", "к": "k", "и": "u",
};

function simplify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\p{M}\p{Cf}]/gu, "") // accents and invisible characters
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ");
}

function hasMaskedWord(text: string): boolean {
  return (text.match(/[a-z][a-z*]*\*[a-z*]*/g) ?? []).some((token) => {
    const re = new RegExp(`^${token.replace(/\*/g, "[a-z]")}$`);
    // Star counts are often off ("f*****g"). A single star has to fit exactly,
    // so maths like "s*t" is left alone.
    const loose = /[a-z]\*{2,}[a-z]+$/.test(token)
      ? new RegExp(`^${token.replace(/\*+/g, "[a-z]{1,4}")}$`)
      : null;
    return OFTEN_MASKED.some((w) => re.test(w) || loose?.test(w));
  });
}

export function hasBlockedLanguage(text: string): boolean {
  const plain = simplify(text);
  // Drop punctuation that ends a word first, so "great!" isn't read as "greati".
  const decoded = plain
    .replace(/[!|]+(?=\s|$|[.,?)"'])/g, " ")
    .replace(/[013457@$!|авеіоски]/g, (c) => LOOKALIKES[c] ?? c);
  // "f u c k" and "f.u.c.k" -> "fuck"
  const joined = decoded.replace(
    /(?<![a-z])[a-z](?:[\s.,_*-]+[a-z](?![a-z])){2,}/g,
    (run) => run.replace(/[^a-z]/g, ""),
  );
  return (
    [plain, decoded, joined].some((t) => BLOCKED.some((re) => re.test(t))) ||
    hasMaskedWord(plain)
  );
}
