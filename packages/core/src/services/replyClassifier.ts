import { normalizeKeywordText } from "./consentService";

export const CONFIRM_KEYWORDS = [
  "yes",
  "confirm",
  "confirmed",
  "haan",
  "ok",
  "okay",
] as const;

export const DECLINE_KEYWORDS = [
  "no",
  "cancel",
  "nahi",
  "decline",
  "stop",
] as const;

export type ReplyClassification = "confirm" | "decline" | "unclear";

const CONFIRM_SET = new Set<string>(CONFIRM_KEYWORDS);
const DECLINE_SET = new Set<string>(DECLINE_KEYWORDS);
const NEGATION_TOKENS = new Set<string>(["not", "dont", "never"]);

/**
 * Checks whether the token at `index` is directly negated by a negation word
 * ("not", "dont", "never") or the phrase "do not" within the two tokens before it.
 */
function hasPrecedingNegation(tokens: string[], index: number): boolean {
  const prev1 = index - 1 >= 0 ? tokens[index - 1] : undefined;
  const prev2 = index - 2 >= 0 ? tokens[index - 2] : undefined;
  const prev3 = index - 3 >= 0 ? tokens[index - 3] : undefined;

  if (
    (prev1 && NEGATION_TOKENS.has(prev1)) ||
    (prev2 && NEGATION_TOKENS.has(prev2))
  ) {
    return true;
  }

  // Explicitly cover "do not" ending at index - 1 or index - 2
  if (
    (prev2 === "do" && prev1 === "not") ||
    (prev3 === "do" && prev2 === "not")
  ) {
    return true;
  }

  return false;
}

/**
 * Classifies a customer's reply intent as "confirm", "decline", or "unclear"
 * using whole-word token matching after normalization and local negation checks.
 */
export function classifyReply(text: string): ReplyClassification {
  const normalized = normalizeKeywordText(text);
  if (!normalized) {
    return "unclear";
  }

  const tokens = normalized.split(" ").filter(Boolean);
  let hasConfirm = false;
  let hasDecline = false;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (CONFIRM_SET.has(token)) {
      if (hasPrecedingNegation(tokens, i)) {
        hasDecline = true;
      } else {
        hasConfirm = true;
      }
    } else if (DECLINE_SET.has(token)) {
      if (hasPrecedingNegation(tokens, i)) {
        hasConfirm = true;
      } else {
        hasDecline = true;
      }
    }
  }

  if (hasConfirm && hasDecline) {
    return "unclear";
  }
  if (hasConfirm) {
    return "confirm";
  }
  if (hasDecline) {
    return "decline";
  }
  return "unclear";
}
