import { z } from "zod";

export const MAX_USAGE_RANGE_MS = 366 * 24 * 60 * 60 * 1000;
export const MAX_DAILY_RANGE_DAYS = 93;
export const MAX_DAILY_RANGE_MS = MAX_DAILY_RANGE_DAYS * 24 * 60 * 60 * 1000;

const isoDateTimeSchema = z
  .string({ message: "must be a valid ISO 8601 datetime string" })
  .datetime({
    offset: true,
    message: "must be a valid ISO 8601 datetime string",
  });

/**
 * Validates an IANA timezone identifier via Intl.DateTimeFormat.
 */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone });
    return true;
  } catch (err) {
    if (err instanceof RangeError) {
      return false;
    }
    throw err;
  }
}

/**
 * Creates an en-CA formatter (YYYY-MM-DD) bound to a validated IANA timezone.
 */
export function createDayFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/**
 * Returns ordered YYYY-MM-DD calendar day keys covering [from, to) in the given timezone.
 */
export function getCalendarDaysInRange(
  from: Date,
  to: Date,
  timeZone: string
): string[] {
  const formatter = createDayFormatter(timeZone);
  const startKey = formatter.format(from);
  const lastIncludedInstant = new Date(Math.max(from.getTime(), to.getTime() - 1));
  const endKey = formatter.format(lastIncludedInstant);

  const [startYear, startMonth, startDay] = startKey.split("-").map(Number);
  const [endYear, endMonth, endDay] = endKey.split("-").map(Number);

  const cursor = new Date(Date.UTC(startYear, startMonth - 1, startDay));
  const endUtc = Date.UTC(endYear, endMonth - 1, endDay);

  const days: string[] = [];
  while (cursor.getTime() <= endUtc) {
    const y = cursor.getUTCFullYear();
    const m = String(cursor.getUTCMonth() + 1).padStart(2, "0");
    const d = String(cursor.getUTCDate()).padStart(2, "0");
    days.push(`${y}-${m}-${d}`);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
}

export interface DailyCostRow {
  createdAt: Date;
  billedAmount: unknown;
  currency?: string;
}

export interface DailyUsageBucket {
  date: string;
  spend: number;
  messageCount: number;
}

/**
 * Buckets messageCost rows by local calendar day in `timeZone` with zero-filled days.
 */
export function bucketDailyCosts(
  rows: DailyCostRow[],
  from: Date,
  to: Date,
  timeZone: string
): DailyUsageBucket[] {
  const formatter = createDayFormatter(timeZone);
  const dayKeys = getCalendarDaysInRange(from, to, timeZone);

  const buckets = new Map<string, DailyUsageBucket>();
  for (const date of dayKeys) {
    buckets.set(date, { date, spend: 0, messageCount: 0 });
  }

  for (const row of rows) {
    const key = formatter.format(row.createdAt);
    const bucket = buckets.get(key);
    if (!bucket) continue;

    const amount = Number(row.billedAmount);
    bucket.messageCount += 1;
    if (Number.isFinite(amount)) {
      bucket.spend += amount;
    }
  }

  return Array.from(buckets.values()).map((bucket) => ({
    date: bucket.date,
    spend: Math.round(bucket.spend * 1_000_000) / 1_000_000,
    messageCount: bucket.messageCount,
  }));
}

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

/**
 * Validation schema for GET /api/v1/usage/daily query parameters.
 * Both `from` and `to` are required, max 93 days; `tz` defaults to "UTC".
 */
export const usageDailyQuerySchema = z
  .object({
    from: isoDateTimeSchema,
    to: isoDateTimeSchema,
    tz: z.string().trim().min(1, "must be a valid IANA timezone name").default("UTC"),
  })
  .superRefine((data, ctx) => {
    if (!isValidTimeZone(data.tz)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "must be a valid IANA timezone name",
        path: ["tz"],
      });
    }

    const fromDate = new Date(data.from);
    const toDate = new Date(data.to);

    if (fromDate.getTime() >= toDate.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "'from' must be strictly before 'to'",
        path: ["from"],
      });
      return;
    }

    if (toDate.getTime() - fromDate.getTime() > MAX_DAILY_RANGE_MS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Date range may not exceed ${MAX_DAILY_RANGE_DAYS} days`,
        path: ["to"],
      });
    }
  });

export type UsageDailyQueryInput = z.infer<typeof usageDailyQuerySchema>;
