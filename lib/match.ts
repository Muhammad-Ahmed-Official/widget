import type { QA } from "../sites/types.ts";

// Words that do not change what is being asked. Question words and negations are kept on purpose.
const FILLER = new Set(
  "a an the is are am do does you your i me my we us please can could would hi hey hello thanks".split(" "),
);

export function normalise(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\p{M}'’]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const keywords = (text: string) => [
  ...new Set(normalise(text).split(" ").filter((word) => word && !FILLER.has(word))),
];

/** True when the words differ by at most one added, missing or changed letter. */
function sameWord(a: string, b: string) {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 5 || long.length - short.length > 1 || a[0] !== b[0] || /\p{N}/u.test(a + b)) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  return short.slice(short.length === long.length ? i + 1 : i) === long.slice(i + 1);
}

function sameKeywords(a: string[], b: string[]) {
  return (
    a.length > 0 &&
    a.length === b.length &&
    a.every((x) => b.some((y) => sameWord(x, y))) &&
    b.every((y) => a.some((x) => sameWord(x, y)))
  );
}

function onPage(entry: QA, page: string) {
  return (
    !entry.pages ||
    entry.pages.some((pattern) =>
      pattern.endsWith("/*")
        ? page === pattern.slice(0, -2) || page.startsWith(pattern.slice(0, -1))
        : (page.replace(/\/+$/, "") || "/") === pattern,
    )
  );
}

/** Finds the fixed answer for a question. Anything with extra meaning returns undefined and goes to the AI. */
export function findAnswer(qa: QA[], question: string, page: string): QA | undefined {
  const entries = qa
    .filter((entry) => onPage(entry, page))
    .sort((a, b) => Number(Boolean(b.pages)) - Number(Boolean(a.pages)));
  const phrasings = (entry: QA) => [entry.question, ...(entry.aliases ?? [])];
  const text = normalise(question);
  const words = keywords(question);
  return (
    entries.find((entry) => phrasings(entry).some((p) => normalise(p) === text)) ??
    entries.find((entry) => phrasings(entry).some((p) => sameKeywords(keywords(p), words)))
  );
}
