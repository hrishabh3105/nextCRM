import { Router, Request, Response } from "express";
import { z } from "zod";
import { ApiError, forWorkspace } from "@nextcrm/core";
import { asyncHandler } from "../middleware/asyncHandler";
import {
  bucketDailyCosts,
  usageCostsQuerySchema,
  usageDailyQuerySchema,
} from "../validation/usageSchema";

export const usageRouter = Router();

const MAX_DAILY_ROWS = 100000;

function parseUsageQuery<T extends z.ZodTypeAny>(
  schema: T,
  query: unknown
): z.infer<T> {
  const parsed = schema.safeParse(query);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const fieldPrefix =
      firstIssue?.path &&
      firstIssue.path.length > 0 &&
      !firstIssue.message.includes("Both") &&
      !firstIssue.message.includes("'") &&
      !firstIssue.message.includes("Date range")
        ? `${String(firstIssue.path[0])} `
        : "";
    throw new ApiError(
      400,
      firstIssue
        ? `${fieldPrefix}${firstIssue.message}`
        : "Invalid date range query parameters",
      parsed.error.flatten()
    );
  }
  return parsed.data;
}

/**
 * GET /costs
 * Returns messaging spend and volume for the authenticated workspace.
 * Defaults to month-to-date (UTC) when `from` and `to` are omitted.
 */
usageRouter.get(
  "/costs",
  asyncHandler(async (req: Request, res: Response) => {
    const queryData = parseUsageQuery(usageCostsQuerySchema, req.query);

    const now = new Date();
    let periodStart: Date;
    let periodEnd: Date;

    if (queryData.from && queryData.to) {
      periodStart = new Date(queryData.from);
      periodEnd = new Date(queryData.to);
    } else {
      // First day of current month at 00:00:00.000 UTC
      periodStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
      );
      periodEnd = now;
    }

    const createdAtFilter = {
      gte: periodStart,
      lt: periodEnd,
    };

    const db = forWorkspace(req.workspaceId!);

    const [aggregateResult, firstCostRow, categoryBreakdown] =
      await Promise.all([
        db.messageCost.aggregate({
          where: {
            createdAt: createdAtFilter,
          },
          _sum: {
            billedAmount: true,
          },
          _count: true,
        }),
        db.messageCost.findFirst({
          where: {
            createdAt: createdAtFilter,
          },
          select: {
            currency: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        db.messageCost.groupBy({
          by: ["category"],
          where: {
            createdAt: createdAtFilter,
          },
          _sum: {
            billedAmount: true,
          },
          _count: true,
        }),
      ]);

    const currency = firstCostRow?.currency || "INR";

    const byCategory = categoryBreakdown.map((item) => ({
      category: item.category,
      totalSpend: item._sum.billedAmount ?? 0,
      messageCount: item._count,
    }));

    res.status(200).json({
      totalSpend: aggregateResult._sum.billedAmount ?? 0,
      messageCount: aggregateResult._count,
      currency,
      periodStart,
      periodEnd: periodEnd.toISOString(),
      byCategory,
    });
  })
);

/**
 * GET /daily
 * Returns zero-filled daily messaging spend and volume bucketed in `tz`.
 */
usageRouter.get(
  "/daily",
  asyncHandler(async (req: Request, res: Response) => {
    const queryData = parseUsageQuery(usageDailyQuerySchema, req.query);

    const periodStart = new Date(queryData.from);
    const periodEnd = new Date(queryData.to);
    const tz = queryData.tz;

    const db = forWorkspace(req.workspaceId!);

    const rows = await db.messageCost.findMany({
      where: {
        createdAt: {
          gte: periodStart,
          lt: periodEnd,
        },
      },
      select: {
        createdAt: true,
        billedAmount: true,
        currency: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: MAX_DAILY_ROWS + 1,
    });

    if (rows.length > MAX_DAILY_ROWS) {
      throw new ApiError(
        400,
        "Too many records in the selected date range. Please request a shorter range."
      );
    }

    const currency = rows[0]?.currency || "INR";
    const days = bucketDailyCosts(rows, periodStart, periodEnd, tz);

    res.status(200).json({
      days,
      currency,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
      tz,
    });
  })
);
