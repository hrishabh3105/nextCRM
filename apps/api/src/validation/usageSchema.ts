import { z } from "zod";

export const MAX_USAGE_RANGE_MS = 366 * 24 * 60 * 60 * 1000;

const isoDateTimeSchema = z
  .string({ message: "must be a valid ISO 8601 datetime string" })
  .datetime({
    offset: true,
    message: "must be a valid ISO 8601 datetime string",
  });

/**
 * Validation schema for GET /api/v1/usage/costs query parameters.
 * Both `from` and `to` are optional, but if one is supplied, both must be present.
 */
export const usageCostsQuerySchema = z
  .object({
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const hasFrom = data.from !== undefined;
    const hasTo = data.to !== undefined;

    if (hasFrom !== hasTo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both 'from' and 'to' query parameters must be provided together",
        path: [hasFrom ? "to" : "from"],
      });
      return;
    }

    if (hasFrom && hasTo) {
      const fromDate = new Date(data.from!);
      const toDate = new Date(data.to!);

      if (fromDate.getTime() >= toDate.getTime()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "'from' must be strictly before 'to'",
          path: ["from"],
        });
        return;
      }

      if (toDate.getTime() - fromDate.getTime() > MAX_USAGE_RANGE_MS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Date range may not exceed 366 days",
          path: ["to"],
        });
      }
    }
  });

export type UsageCostsQueryInput = z.infer<typeof usageCostsQuerySchema>;
