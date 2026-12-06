import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface DailyUsagePoint {
  date: string;
  spend: number;
  messageCount: number;
}

export type SpendChartMetric = "spend" | "messages";

interface SpendChartProps {
  days: DailyUsagePoint[];
  currency: string;
  metric: SpendChartMetric;
  height?: number;
}

// Mirrors crm-* tokens in apps/web/tailwind.config.js for Recharts SVG/DOM props
const CHART_COLORS = {
  accent: "#1E3A5F",
  grid: "#E5E5E3",
  axisText: "#5C5C60",
  cursorTint: "#F0F4F8",
} as const;

function parseYmdUtc(ymd: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return null;
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function formatShortDate(ymd: string): string {
  const d = parseYmdUtc(ymd);
  if (!d) return ymd;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

function formatFullDate(ymd: string): string {
  const d = parseYmdUtc(ymd);
  if (!d) return ymd;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

function formatCurrencyValue(amount: number, currency = "INR"): string {
  const hasSubCentFraction = (amount * 100) % 1 !== 0;
  const symbol = currency === "INR" ? "₹" : "$";
  const formattedNumber = new Intl.NumberFormat(
    currency === "INR" ? "en-IN" : "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: hasSubCentFraction ? 4 : 2,
    }
  ).format(amount);
  return `${symbol}${formattedNumber}`;
}

function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  currency: string;
  metric: SpendChartMetric;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  currency,
  metric,
}) => {
  if (!active || !payload || payload.length === 0 || !label) {
    return null;
  }

  const rawValue = Number(payload[0]?.value ?? 0);
  const formattedValue =
    metric === "spend"
      ? formatCurrencyValue(rawValue, currency)
      : rawValue.toLocaleString();

  return (
    <div className="rounded-lg border border-crm-borderStrong bg-crm-surface px-3 py-2 shadow-sm text-xs">
      <div className="text-crm-textSecondary">{formatFullDate(label)}</div>
      <div className="mt-0.5 font-semibold text-crm-text">{formattedValue}</div>
    </div>
  );
};

const SpendChart: React.FC<SpendChartProps> = ({
  days,
  currency,
  metric,
  height = 280,
}) => {
  const hasNonZeroValue = days.some((d) =>
    metric === "spend" ? d.spend > 0 : d.messageCount > 0
  );

  if (days.length === 0 || !hasNonZeroValue) {
    return (
      <div
        style={{ height: `${height}px` }}
        className="flex items-center justify-center text-xs text-crm-textSecondary"
      >
        No messages billed in this period.
      </div>
    );
  }

  const totalValue = days.reduce(
    (sum, d) => sum + (metric === "spend" ? d.spend : d.messageCount),
    0
  );
  const startLabel = formatFullDate(days[0].date);
  const endLabel = formatFullDate(days[days.length - 1].date);
  const summaryLabel =
    metric === "spend"
      ? `Daily spend chart from ${startLabel} to ${endLabel}, total ${formatCurrencyValue(totalValue, currency)}`
      : `Daily messages billed chart from ${startLabel} to ${endLabel}, total ${totalValue.toLocaleString()} messages`;

  return (
    <div
      role="img"
      aria-label={summaryLabel}
      style={{ height: `${height}px` }}
      className="w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={days} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid
            vertical={false}
            stroke={CHART_COLORS.grid}
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            interval="preserveStartEnd"
            minTickGap={28}
            tick={{ fill: CHART_COLORS.axisText, fontSize: 12 }}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatCompactNumber}
            tick={{ fill: CHART_COLORS.axisText, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ fill: CHART_COLORS.cursorTint }}
            content={<ChartTooltip currency={currency} metric={metric} />}
          />
          <Bar
            dataKey={metric === "spend" ? "spend" : "messageCount"}
            fill={CHART_COLORS.accent}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SpendChart;
