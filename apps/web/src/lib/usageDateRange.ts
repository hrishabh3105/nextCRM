export type UsagePresetKey =
  | "today"
  | "last-7d"
  | "last-30d"
  | "this-month"
  | "last-month";

export type UsageRangeKey = UsagePresetKey | "custom";

export type UsageRangeSelection =
  | { preset: UsagePresetKey }
  | { preset: "custom"; from: string; to: string };

export interface ResolvedUsageDateRange {
  from: Date;
  to: Date;
  fromLocalDate: string;
  toLocalDate: string;
  label: string;
}

export const USAGE_RANGE_OPTIONS: ReadonlyArray<{
  key: UsageRangeKey;
  label: string;
}> = [
  { key: "today", label: "Today" },
  { key: "last-7d", label: "Last 7 days" },
  { key: "last-30d", label: "Last 30 days" },
  { key: "this-month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "custom", label: "Custom" },
];

export const MAX_USAGE_RANGE_DAYS = 366;
export const MAX_DAILY_CHART_DAYS = 93;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_USAGE_RANGE_MS = MAX_USAGE_RANGE_DAYS * MS_PER_DAY;
export const MAX_DAILY_CHART_MS = MAX_DAILY_CHART_DAYS * MS_PER_DAY;

const PRESET_KEYS = new Set<string>([
  "today",
  "last-7d",
  "last-30d",
  "this-month",
  "last-month",
]);

/**
 * Formats a local Date into a YYYY-MM-DD string for <input type="date"> and URL params.
 */
export function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string strictly as local midnight. Returns null if invalid.
 */
export function parseLocalDateInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Validates inclusive local YYYY-MM-DD custom dates. Returns an inline error message or null.
 */
export function validateCustomDateRange(
  fromStr: string,
  toStr: string
): string | null {
  if (!fromStr.trim() || !toStr.trim()) {
    return "Both From and To dates are required.";
  }

  const fromDate = parseLocalDateInput(fromStr);
  const toDate = parseLocalDateInput(toStr);

  if (!fromDate || !toDate) {
    return "Please enter valid From and To dates.";
  }

  if (fromDate.getTime() > toDate.getTime()) {
    return "From date must not be after To date.";
  }

  const inclusiveDays =
    Math.round(
      (Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate()) -
        Date.UTC(
          fromDate.getFullYear(),
          fromDate.getMonth(),
          fromDate.getDate()
        )) /
        MS_PER_DAY
    ) + 1;

  const toExclusive = new Date(
    toDate.getFullYear(),
    toDate.getMonth(),
    toDate.getDate() + 1,
    0,
    0,
    0,
    0
  );

  if (
    inclusiveDays > MAX_USAGE_RANGE_DAYS ||
    toExclusive.getTime() - fromDate.getTime() > MAX_USAGE_RANGE_MS
  ) {
    return "Date range may not exceed 366 days.";
  }

  return null;
}

/**
 * Formats an inclusive local date range for display, e.g. "1 Dec – 5 Dec 2026".
 */
export function formatDateRangeLabel(
  startInclusive: Date,
  endInclusive: Date
): string {
  const sameYear = startInclusive.getFullYear() === endInclusive.getFullYear();
  const sameMonth = sameYear && startInclusive.getMonth() === endInclusive.getMonth();
  const sameDay = sameMonth && startInclusive.getDate() === endInclusive.getDate();

  const fullFormatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (sameDay) {
    return fullFormatter.format(startInclusive);
  }

  if (sameYear) {
    const startFormatter = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
    });
    return `${startFormatter.format(startInclusive)} – ${fullFormatter.format(endInclusive)}`;
  }

  return `${fullFormatter.format(startInclusive)} – ${fullFormatter.format(endInclusive)}`;
}

/**
 * Parses URL search parameters into a valid UsageRangeSelection,
 * falling back to "this-month" if missing or invalid.
 */
export function parseUsageRangeFromSearchParams(
  searchParams: URLSearchParams
): UsageRangeSelection {
  const rangeParam = searchParams.get("range");
  if (!rangeParam) {
    return { preset: "this-month" };
  }

  if (PRESET_KEYS.has(rangeParam)) {
    return { preset: rangeParam as UsagePresetKey };
  }

  if (rangeParam === "custom") {
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    if (validateCustomDateRange(from, to) === null) {
      return { preset: "custom", from, to };
    }
  }

  return { preset: "this-month" };
}

/**
 * Resolves a UsageRangeSelection into exact local-midnight [from, to) instants,
 * inclusive YYYY-MM-DD local dates, and a human-readable range label.
 */
export function resolveUsageDateRange(
  selection: UsageRangeSelection,
  now: Date = new Date()
): ResolvedUsageDateRange {
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );
  const tomorrowStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );

  if (selection.preset === "custom") {
    const fromDate = parseLocalDateInput(selection.from);
    const toInclusiveDate = parseLocalDateInput(selection.to);
    if (fromDate && toInclusiveDate && validateCustomDateRange(selection.from, selection.to) === null) {
      const toExclusive = new Date(
        toInclusiveDate.getFullYear(),
        toInclusiveDate.getMonth(),
        toInclusiveDate.getDate() + 1,
        0,
        0,
        0,
        0
      );
      return {
        from: fromDate,
        to: toExclusive,
        fromLocalDate: selection.from,
        toLocalDate: selection.to,
        label: formatDateRangeLabel(fromDate, toInclusiveDate),
      };
    }
  }

  let from: Date;
  let to: Date;
  let endInclusive: Date;

  switch (selection.preset) {
    case "today": {
      from = todayStart;
      to = tomorrowStart;
      endInclusive = todayStart;
      break;
    }
    case "last-7d": {
      from = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 6,
        0,
        0,
        0,
        0
      );
      to = tomorrowStart;
      endInclusive = todayStart;
      break;
    }
    case "last-30d": {
      from = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 29,
        0,
        0,
        0,
        0
      );
      to = tomorrowStart;
      endInclusive = todayStart;
      break;
    }
    case "last-month": {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      to = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endInclusive = new Date(now.getFullYear(), now.getMonth(), 0, 0, 0, 0, 0);
      break;
    }
    case "this-month":
    default: {
      from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      to = tomorrowStart;
      endInclusive = todayStart;
      break;
    }
  }

  return {
    from,
    to,
    fromLocalDate: toLocalDateInputValue(from),
    toLocalDate: toLocalDateInputValue(endInclusive),
    label: formatDateRangeLabel(from, endInclusive),
  };
}
