import { isStopKeyword, normalizeKeywordText } from "@nextcrm/core/src/services/consentService";

export type InboundTextSource = "text" | "button" | "interactive" | "other";

export interface InboundTextResult {
  text: string | null;
  source: InboundTextSource;
}

/**
 * Extracts normalized display text and source type from an inbound Meta WhatsApp message.
 * - type "text": message.text?.body
 * - type "button": message.button?.text, falling back to message.button?.payload
 * - type "interactive": interactive.button_reply?.title, falling back to interactive.list_reply?.title
 * - anything else: { text: null, source: "other" }
 * Trims whitespace and converts empty strings to null. Never throws on malformed input.
 */
export function extractInboundText(message: any): InboundTextResult {
  if (!message || typeof message !== "object") {
    return { text: null, source: "other" };
  }

  const rawType = typeof message.type === "string" ? message.type : undefined;

  // Backward-compatible fallback: if type is omitted (e.g. legacy test fixtures) and text.body exists, treat as text
  if (rawType === "text" || (!rawType && typeof message.text?.body === "string")) {
    const raw = typeof message.text?.body === "string" ? message.text.body.trim() : "";
    return {
      text: raw.length > 0 ? raw : null,
      source: "text",
    };
  }

  if (rawType === "button") {
    const buttonText =
      typeof message.button?.text === "string" ? message.button.text.trim() : "";
    const buttonPayload =
      typeof message.button?.payload === "string" ? message.button.payload.trim() : "";
    const resolved = buttonText || buttonPayload;
    return {
      text: resolved.length > 0 ? resolved : null,
      source: "button",
    };
  }

  if (rawType === "interactive") {
    const buttonReplyTitle =
      typeof message.interactive?.button_reply?.title === "string"
        ? message.interactive.button_reply.title.trim()
        : "";
    const listReplyTitle =
      typeof message.interactive?.list_reply?.title === "string"
        ? message.interactive.list_reply.title.trim()
        : "";
    const resolved = buttonReplyTitle || listReplyTitle;
    return {
      text: resolved.length > 0 ? resolved : null,
      source: "interactive",
    };
  }

  return { text: null, source: "other" };
}

/**
 * Determines whether an inbound message text should be treated as an opt-out (STOP).
 * For button/interactive taps, exact "cancel" and "end" are excluded because template
 * quick-reply buttons like "Cancel" usually refer to cancelling an order rather than unsubscribing.
 */
export function shouldTreatAsStop(text: string, source: InboundTextSource): boolean {
  if (!text || typeof text !== "string") {
    return false;
  }

  if (source === "text") {
    return isStopKeyword(text);
  }

  if (source === "button" || source === "interactive") {
    const normalized = normalizeKeywordText(text);
    if (normalized === "cancel" || normalized === "end") {
      return false;
    }
    return isStopKeyword(text);
  }

  return false;
}
