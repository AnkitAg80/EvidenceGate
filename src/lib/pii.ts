import type { AnalyzeResponse, InterviewExcerpt } from "./types";

type RedactionSummary = AnalyzeResponse["piiRedactionSummary"];

const patterns = [
  ["URL", /\b(?:https?:\/\/|www\.)[^\s<>"`]+/giu],
  ["EMAIL", /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63})+/giu],
  ["IBAN", /\b[A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]){11,30}\b/gi],
  ["CARD", /(?<![\w\d])\d(?:[ \t-]?\d){12,18}(?!\d)/g],
  ["PHONE", /(?<![\p{L}\p{N}])(?:\+?\d{1,3}[ .-]?)?(?:\(\d{2,5}\)|\d{2,5})(?:[ .-]?\d){5,12}(?:[ \t]*(?:ext\.?|x|#)[ \t]*\d{1,6})?(?![\p{L}\p{N}])/giu],
] as const;

function looksLikeCard(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  let sum = 0;
  for (let index = digits.length - 1; index >= 0; index--) {
    const digit = Number(digits[index]);
    const doubled = (digits.length - 1 - index) % 2 ? digit * 2 : digit;
    sum += doubled > 9 ? doubled - 9 : doubled;
  }
  return new Set(digits).size > 1 && sum % 10 === 0;
}

function ibanPrefix(value: string): string | undefined {
  // Require the IBAN checksum so ordinary words after a spaced IBAN stay intact.
  for (let end = 15; end <= value.length; end++) {
    if (/[\s]/.test(value[end - 1]) || /[a-z\d]/i.test(value[end] ?? "")) continue;
    const prefix = value.slice(0, end);
    const code = prefix.replace(/[ \t]/g, "").toUpperCase();
    if (code.length < 15) continue;
    let remainder = 0;
    for (const char of code.slice(4) + code.slice(0, 4)) {
      remainder = char >= "A"
        ? (remainder * 100 + char.charCodeAt(0) - 55) % 97
        : (remainder * 10 + Number(char)) % 97;
    }
    if (remainder === 1) return prefix;
  }
}

export function redactTextPII(text: string, summary?: RedactionSummary): string {
  for (const [category, pattern] of patterns) {
    text = text.replace(pattern, (match: string) => {
      let sensitive = match;
      if (category === "URL") sensitive = match.replace(/[),.;!?\]}]+$/, "");
      if (category === "IBAN") sensitive = ibanPrefix(match) ?? "";
      if (category === "CARD" && !looksLikeCard(match)) return match;
      if (category === "PHONE") {
        const main = match.replace(/[ \t]*(?:ext\.?|x|#)[ \t]*\d{1,6}$/i, "");
        const digits = main.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15 || /^\d{4}-\d{2}-\d{2}$/.test(main)) return match;
      }
      if (!sensitive) return match;
      if (summary) {
        summary.redactedCount++;
        if (!summary.categories.includes(category)) summary.categories.push(category);
      }
      return `[${category}]${match.slice(sensitive.length)}`;
    });
  }
  return text;
}

export function redactExcerptsPII(excerpts: InterviewExcerpt[]) {
  const summary: RedactionSummary = { redactedCount: 0, categories: [] };
  const redacted = excerpts.map((excerpt) => ({
    ...excerpt,
    participantLabel: redactTextPII(excerpt.participantLabel, summary),
    role: redactTextPII(excerpt.role, summary),
    ...(excerpt.companySize === undefined ? {} : { companySize: redactTextPII(excerpt.companySize, summary) }),
    text: redactTextPII(excerpt.text, summary),
  }));
  return { excerpts: redacted, summary };
}
