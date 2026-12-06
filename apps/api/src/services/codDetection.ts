const COD_GATEWAY_PATTERNS: readonly RegExp[] = [
  /\bcash\s*on\s*delivery\b/,
  /\bpay(?:ment)?\s*on\s*delivery\b/,
  /\bcod\b/,
];

/**
 * Determines whether a Shopify order payload uses Cash on Delivery (COD)
 * by matching whole-word COD patterns in `payload.payment_gateway_names`.
 * Never throws on malformed or missing inputs.
 */
export function isCodOrder(payload: any): boolean {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  const gatewayNames = payload.payment_gateway_names;
  if (!Array.isArray(gatewayNames)) {
    return false;
  }

  for (const entry of gatewayNames) {
    if (typeof entry !== "string") {
      continue;
    }
    const normalized = entry.trim().toLowerCase();
    if (!normalized) {
      continue;
    }
    if (COD_GATEWAY_PATTERNS.some((pattern) => pattern.test(normalized))) {
      return true;
    }
  }

  return false;
}
