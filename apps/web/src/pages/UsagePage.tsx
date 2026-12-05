import React, { Suspense, lazy, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import type { DailyUsagePoint, SpendChartMetric } from "../components/SpendChart";
import {
  MAX_DAILY_CHART_MS,
  USAGE_RANGE_OPTIONS,
  UsageRangeKey,
  UsageRangeSelection,
  parseUsageRangeFromSearchParams,
  resolveUsageDateRange,
  validateCustomDateRange,
} from "../lib/usageDateRange";
import {
  DollarSign,
  IndianRupee,
  Send,
  Calendar,
  RefreshCw,
  AlertCircle,
  Loader2,
  TrendingUp,
  ShieldAlert,
  Info,
} from "lucide-react";

export interface CategorySpend {
  category: string;
  totalSpend: number | string;
  messageCount: number;
}

export interface UsageCosts {
  totalSpend: string | number;
  messageCount: number;
  currency: string;
  periodStart: string;
  periodEnd?: string;
  byCategory?: CategorySpend[];
}

export interface UsageDailyResponse {
  days: DailyUsagePoint[];
  currency: string;
  periodStart: string;
  periodEnd: string;
  tz: string;
}

const SpendChart = lazy(() => import("../components/SpendChart"));

function formatCurrency(amount: number, currency = "INR"): string {
  // If fractional subunit exists (e.g. ₹0.115 or $0.0325), display up to 4 decimal places
  const hasSubCentFraction = (amount * 100) % 1 !== 0;
  const symbol = currency === "INR" ? "₹" : "$";
  const formattedNumber = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: hasSubCentFraction ? 4 : 2,
  }).format(amount);
  return `${symbol}${formattedNumber}`;
}

export const UsagePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchParamsString = searchParams.toString();

  const appliedRange = useMemo(
    () => parseUsageRangeFromSearchParams(new URLSearchParams(searchParamsString)),
    [searchParamsString]
  );

  const resolvedRange = useMemo(
    () => resolveUsageDateRange(appliedRange),
    [appliedRange]
  );

  const [showCustomPicker, setShowCustomPicker] = useState<boolean>(
    appliedRange.preset === "custom"
  );
  const [customFrom, setCustomFrom] = useState<string>(() =>
    appliedRange.preset === "custom" ? appliedRange.from : resolvedRange.fromLocalDate
  );
  const [customTo, setCustomTo] = useState<string>(() =>
    appliedRange.preset === "custom" ? appliedRange.to : resolvedRange.toLocalDate
  );

  const [data, setData] = useState<UsageCosts | null>(null);
  const [dailyData, setDailyData] = useState<UsageDailyResponse | null>(null);
  const [dailyError, setDailyError] = useState<string | null>(null);
  const [dailyTooLong, setDailyTooLong] = useState<boolean>(false);
  const [chartMetric, setChartMetric] = useState<SpendChartMetric>("spend");
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (appliedRange.preset === "custom") {
      setShowCustomPicker(true);
      setCustomFrom(appliedRange.from);
      setCustomTo(appliedRange.to);
    } else {
      setShowCustomPicker(false);
    }
  }, [appliedRange]);

  const customValidationError = useMemo(
    () => (showCustomPicker ? validateCustomDateRange(customFrom, customTo) : null),
    [showCustomPicker, customFrom, customTo]
  );

  const fetchUsageCosts = useCallback(
    async (selection: UsageRangeSelection, isManualRefresh = false) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const requestId = ++requestIdRef.current;

      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setDailyError(null);

      try {
        const range = resolveUsageDateRange(selection);
        const isRangeTooLong =
          range.to.getTime() - range.from.getTime() > MAX_DAILY_CHART_MS;
        setDailyTooLong(isRangeTooLong);
        if (isRangeTooLong) {
          setDailyData(null);
        }

        const query = new URLSearchParams({
          from: range.from.toISOString(),
          to: range.to.toISOString(),
        });

        const costsPromise = api.get<UsageCosts>(
          `/api/v1/usage/costs?${query.toString()}`,
          { signal: controller.signal }
        );

        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const dailyQuery = new URLSearchParams({
          from: range.from.toISOString(),
          to: range.to.toISOString(),
          tz,
        });
        const dailyPromise = isRangeTooLong
          ? null
          : api.get<UsageDailyResponse>(
              `/api/v1/usage/daily?${dailyQuery.toString()}`,
              { signal: controller.signal }
            );

        const [costsResult, dailyResult] = await Promise.all([
          costsPromise.then(
            (value) => ({ ok: true as const, value }),
            (reason) => ({ ok: false as const, reason })
          ),
          dailyPromise
            ? dailyPromise.then(
                (value) => ({ ok: true as const, value }),
                (reason) => ({ ok: false as const, reason })
              )
            : Promise.resolve(null),
        ]);

        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }

        if (!costsResult.ok) {
          throw costsResult.reason;
        }

        setData(costsResult.value);

        if (dailyResult) {
          if (dailyResult.ok) {
            setDailyData(dailyResult.value);
            setDailyError(null);
          } else {
            const err = dailyResult.reason;
            if (err instanceof ApiError || err instanceof Error) {
              setDailyError(err.message);
            } else {
              setDailyError("Failed to load daily chart data.");
            }
            setDailyData(null);
          }
        }
      } catch (err) {
        if (
          requestId !== requestIdRef.current ||
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return;
        }

        if (err instanceof ApiError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Failed to load usage costs.");
        }
        setData(null);
        setDailyData(null);
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    fetchUsageCosts(appliedRange);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [appliedRange, fetchUsageCosts]);

  const handleSelectRange = (key: UsageRangeKey) => {
    if (key === "custom") {
      setShowCustomPicker(true);
      if (appliedRange.preset !== "custom") {
        setCustomFrom(resolvedRange.fromLocalDate);
        setCustomTo(resolvedRange.toLocalDate);
      }
      return;
    }

    setShowCustomPicker(false);
    setSearchParams({ range: key });
  };

  const handleApplyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateCustomDateRange(customFrom, customTo);
    if (validationError) {
      return;
    }

    if (
      appliedRange.preset === "custom" &&
      appliedRange.from === customFrom &&
      appliedRange.to === customTo
    ) {
      fetchUsageCosts(appliedRange);
      return;
    }

    setSearchParams({
      range: "custom",
      from: customFrom,
      to: customTo,
    });
  };

  const activeChipKey: UsageRangeKey = showCustomPicker ? "custom" : appliedRange.preset;
  const isFetchingWithPreviousData = (loading || refreshing) && data !== null;

  // Ensure totalSpend is safely parsed as float (handles string from Decimal serialization)
  const numericSpend = data
    ? typeof data.totalSpend === "number"
      ? data.totalSpend
      : parseFloat(String(data.totalSpend || "0")) || 0
    : 0;

  const messageCount = data?.messageCount ?? 0;
  const currency = data?.currency || "INR";

  const avgCostPerMessage = messageCount > 0 ? numericSpend / messageCount : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="p-5 rounded-xl bg-crm-surface border border-crm-border shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-heading font-semibold text-crm-text tracking-tight">
                Usage & Costs
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-caption text-crm-textSecondary bg-crm-elevated border border-crm-border font-medium">
                <Calendar className="w-3 h-3 text-crm-accent" />
                <span>{resolvedRange.label}</span>
                {isFetchingWithPreviousData && (
                  <Loader2 className="w-3 h-3 text-crm-accent animate-spin" />
                )}
              </span>
            </div>
            <p className="text-xs text-crm-textSecondary mt-1">
              {appliedRange.preset === "this-month"
                ? "Month-to-date Meta Cloud API messaging spend and delivery volume."
                : "Meta Cloud API messaging spend and delivery volume."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchUsageCosts(appliedRange, true)}
              disabled={loading || refreshing}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-crm-surface hover:bg-crm-elevated border border-crm-border text-xs font-medium text-crm-text transition-colors disabled:opacity-50 shadow-sm"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-crm-accent ${refreshing ? "animate-spin" : ""}`}
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        {/* Date Range Selector */}
        <div className="pt-3 border-t border-crm-border space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {USAGE_RANGE_OPTIONS.map((option) => {
              const isActive = activeChipKey === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleSelectRange(option.key)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                    isActive
                      ? "bg-crm-accentSubtle border-crm-accentBorder text-crm-accent"
                      : "bg-crm-elevated/40 border-crm-border text-crm-textSecondary hover:bg-crm-elevated hover:text-crm-text"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {showCustomPicker && (
            <form
              onSubmit={handleApplyCustomRange}
              className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1"
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="usage-range-from"
                  className="text-xs font-medium text-crm-textSecondary"
                >
                  From
                </label>
                <input
                  id="usage-range-from"
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-crm-surface border border-crm-border text-xs text-crm-text focus:outline-none focus:border-crm-accent"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="usage-range-to"
                  className="text-xs font-medium text-crm-textSecondary"
                >
                  To
                </label>
                <input
                  id="usage-range-to"
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-crm-surface border border-crm-border text-xs text-crm-text focus:outline-none focus:border-crm-accent"
                />
              </div>

              <button
                type="submit"
                className="px-3 py-1.5 rounded-md bg-crm-accent hover:bg-crm-accentHover text-xs font-medium text-white transition-colors shadow-sm"
              >
                Apply
              </button>

              {customValidationError && (
                <p className="text-xs text-red-600 sm:pb-1.5" role="alert">
                  {customValidationError}
                </p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Initial Loading State */}
      {(loading || refreshing) && !data ? (
        <div className="py-20 flex flex-col items-center justify-center text-center bg-crm-surface border border-crm-border rounded-xl shadow-sm">
          <Loader2 className="w-6 h-6 text-crm-accent animate-spin mb-2" />
          <p className="text-xs font-medium text-crm-textSecondary">
            Loading usage data...
          </p>
        </div>
      ) : error && !data ? null : (
        <div className={`space-y-6 transition-opacity ${isFetchingWithPreviousData ? "opacity-60" : "opacity-100"}`}>
          {/* Stat Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Total Spend Card */}
            <div className="p-5 rounded-xl bg-crm-surface border border-crm-border space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-crm-textSecondary">
                <span className="text-xs font-medium">
                  Total spend
                </span>
                <div className="w-7 h-7 rounded-md bg-crm-accentSubtle border border-crm-accentBorder flex items-center justify-center text-crm-accent">
                  {currency === "INR" ? (
                    <IndianRupee className="w-4 h-4" />
                  ) : (
                    <DollarSign className="w-4 h-4" />
                  )}
                </div>
              </div>

              <div>
                <div className="text-2xl font-heading font-bold text-crm-text tracking-tight">
                  {formatCurrency(numericSpend, currency)}
                </div>
                <div className="text-caption text-crm-textSecondary mt-0.5">
                  {resolvedRange.label}
                </div>
              </div>

              <div className="pt-2 border-t border-crm-border flex items-center justify-between text-caption">
                <span className="text-crm-textSecondary">Currency</span>
                <span className="text-crm-text font-medium">
                  {(currency || "INR").toUpperCase()}
                </span>
              </div>
            </div>

            {/* Total Messages Sent Card */}
            <div className="p-5 rounded-xl bg-crm-surface border border-crm-border space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-crm-textSecondary">
                <span className="text-xs font-medium">
                  Messages billed
                </span>
                <div className="w-7 h-7 rounded-md bg-crm-accentSubtle border border-crm-accentBorder flex items-center justify-center text-crm-accent">
                  <Send className="w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="text-2xl font-heading font-bold text-crm-text tracking-tight">
                  {messageCount.toLocaleString()}
                </div>
                <div className="text-caption text-crm-textSecondary mt-0.5">
                  Outbound WhatsApp messages
                </div>
              </div>

              <div className="pt-2 border-t border-crm-border flex items-center justify-between text-caption">
                <span className="text-crm-textSecondary">Status</span>
                <span className="text-crm-success font-medium">
                  {messageCount > 0 ? "Active" : "No Activity"}
                </span>
              </div>
            </div>

            {/* Average Cost per Message Card */}
            <div className="p-5 rounded-xl bg-crm-surface border border-crm-border space-y-3 shadow-sm">
              <div className="flex items-center justify-between text-crm-textSecondary">
                <span className="text-xs font-medium">
                  Avg. cost / message
                </span>
                <div className="w-7 h-7 rounded-md bg-crm-accentSubtle border border-crm-accentBorder flex items-center justify-center text-crm-accent">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="text-2xl font-heading font-bold text-crm-text tracking-tight">
                  {messageCount > 0 ? formatCurrency(avgCostPerMessage, currency) : "—"}
                </div>
                <div className="text-caption text-crm-textSecondary mt-0.5">
                  Blended conversation rate
                </div>
              </div>

              <div className="pt-2 border-t border-crm-border flex items-center justify-between text-caption">
                <span className="text-crm-textSecondary">Rate Model</span>
                <span className="text-crm-text font-medium">Meta Cloud API</span>
              </div>
            </div>
          </div>

          {/* Daily Spend / Volume Chart */}
          <div className="rounded-xl bg-crm-surface border border-crm-border shadow-sm overflow-hidden">
            <div className="p-5 border-b border-crm-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-heading font-semibold text-crm-text tracking-tight">
                  Spend over time
                </h2>
                <p className="text-xs text-crm-textSecondary mt-0.5">
                  Daily {chartMetric === "spend" ? "messaging spend" : "messages billed"} for the selected range.
                </p>
              </div>

              <div
                role="group"
                aria-label="Chart metric"
                className="inline-flex p-0.5 rounded-lg bg-crm-elevated border border-crm-border self-start sm:self-auto"
              >
                <button
                  type="button"
                  onClick={() => setChartMetric("spend")}
                  aria-pressed={chartMetric === "spend"}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent ${
                    chartMetric === "spend"
                      ? "bg-crm-surface text-crm-text shadow-sm"
                      : "text-crm-textSecondary hover:text-crm-text"
                  }`}
                >
                  Spend
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("messages")}
                  aria-pressed={chartMetric === "messages"}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent ${
                    chartMetric === "messages"
                      ? "bg-crm-surface text-crm-text shadow-sm"
                      : "text-crm-textSecondary hover:text-crm-text"
                  }`}
                >
                  Messages
                </button>
              </div>
            </div>

            <div className="p-5">
              {dailyTooLong ? (
                <div className="h-[280px] flex items-center justify-center text-xs text-crm-textSecondary text-center px-4">
                  Choose a range of 93 days or fewer to see the daily chart.
                </div>
              ) : dailyError ? (
                <div className="h-[280px] flex items-center justify-center text-xs text-red-700 text-center px-4">
                  {dailyError}
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="h-[280px] w-full rounded-lg bg-crm-elevated/60 animate-pulse" />
                  }
                >
                  <SpendChart
                    days={dailyData?.days ?? []}
                    currency={dailyData?.currency || currency}
                    metric={chartMetric}
                  />
                </Suspense>
              )}
            </div>
          </div>

          {/* Category Cost Breakdown */}
          <div className="rounded-xl bg-crm-surface border border-crm-border shadow-sm overflow-hidden">
            <div className="p-5 border-b border-crm-border flex items-center justify-between">
              <div>
                <h2 className="text-sm font-heading font-semibold text-crm-text tracking-tight">
                  Cost Breakdown by Category
                </h2>
                <p className="text-xs text-crm-textSecondary mt-0.5">
                  Messages billed and spend categorized by Meta conversation type.
                </p>
              </div>
            </div>

            {data?.byCategory && data.byCategory.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-crm-border bg-crm-elevated/40 text-xs text-crm-textSecondary">
                      <th className="py-2.5 px-5 font-medium">Category</th>
                      <th className="py-2.5 px-5 font-medium text-right">Messages billed</th>
                      <th className="py-2.5 px-5 font-medium text-right">Total spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-crm-border text-xs text-crm-text">
                    {data.byCategory.map((item) => {
                      const itemSpend =
                        typeof item.totalSpend === "number"
                          ? item.totalSpend
                          : parseFloat(String(item.totalSpend || "0")) || 0;

                      const categoryLabel =
                        item.category.charAt(0).toUpperCase() +
                        item.category.slice(1).toLowerCase();

                      return (
                        <tr
                          key={item.category}
                          className="hover:bg-crm-elevated/30 transition-colors"
                        >
                          <td className="py-3 px-5 font-medium text-crm-text">
                            <span className="capitalize">{categoryLabel}</span>
                          </td>
                          <td className="py-3 px-5 text-right text-crm-textSecondary">
                            {item.messageCount.toLocaleString()}
                          </td>
                          <td className="py-3 px-5 font-medium text-right text-crm-text">
                            {formatCurrency(itemSpend, currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-10 px-5 text-center text-xs text-crm-textSecondary">
                No messages billed in this period.
              </div>
            )}
          </div>

          {/* Pricing Info & Guidance Card */}
          <div className="p-5 rounded-xl bg-crm-surface border border-crm-border shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-xs text-crm-textSecondary font-medium">
              <Info className="w-4 h-4 text-crm-accent" />
              <span>WhatsApp Cloud API billing overview</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="p-3 bg-crm-elevated/40 rounded-lg border border-crm-border/70 space-y-1">
                <div className="text-xs font-semibold text-crm-text">Marketing</div>
                <p className="text-caption text-crm-textSecondary leading-relaxed">
                  Promotions, offers, and brand announcements initiated by your business.
                </p>
              </div>

              <div className="p-3 bg-crm-elevated/40 rounded-lg border border-crm-border/70 space-y-1">
                <div className="text-xs font-semibold text-crm-text">Utility</div>
                <p className="text-caption text-crm-textSecondary leading-relaxed">
                  Order updates, transaction confirmations, and post-purchase notifications.
                </p>
              </div>

              <div className="p-3 bg-crm-elevated/40 rounded-lg border border-crm-border/70 space-y-1">
                <div className="text-xs font-semibold text-crm-text">Authentication</div>
                <p className="text-caption text-crm-textSecondary leading-relaxed">
                  One-time passcodes (OTP) and account verification codes.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2 text-caption text-crm-textMuted">
              <ShieldAlert className="w-3.5 h-3.5 text-crm-accent flex-shrink-0" />
              <span>
                Costs are billed monthly directly by Meta based on recipient country and conversation category.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
