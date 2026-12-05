import { Router, Request, Response } from "express";
import { ApiError, forWorkspace } from "@nextcrm/core";
import { asyncHandler } from "../middleware/asyncHandler";
import { usageCostsQuerySchema } from "../validation/usageSchema";

export const usageRouter = Router();

/**
 * GET /costs
 * Returns messaging spend and volume for the authenticated workspace.
 * Defaults to month-to-date (UTC) when `from` and `to` are omitted.
 */
usageRouter.get(
  "/costs",
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = usageCostsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const fieldPrefix =
        firstIssue?.path && firstIssue.path.length > 0 && !firstIssue.message.includes("Both") && !firstIssue.message.includes("'") && !firstIssue.message.includes("Date range")
          ? `${String(firstIssue.path[0])} `
          : "";
      throw new ApiError(
        400,
        firstIssue ? `${fieldPrefix}${firstIssue.message}` : "Invalid date range query parameters",
        parsed.error.flatten()
      );
    }

    const now = new Date();
    let periodStart: Date;
    let periodEnd: Date;

    if (parsed.data.from && parsed.data.to) {
      periodStart = new Date(parsed.data.from);
      periodEnd = new Date(parsed.data.to);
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
