import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { api } from "../lib/api";

interface ChannelSummary {
  id: string;
  status: string;
}

interface ContactSummary {
  id: string;
}

interface CampaignSummary {
  id: string;
  sentCount: number;
}

interface StoreSummary {
  id: string;
  status: string;
}

interface TemplateSummary {
  id: string;
  status: string;
}

interface GettingStartedChecklistProps {
  channels: ChannelSummary[];
  contacts: ContactSummary[];
  campaigns: CampaignSummary[];
}

interface ChecklistStep {
  id: string;
  title: string;
  description: string;
  done: boolean;
  to: string;
  ctaLabel: string;
  mutedHint?: string;
}

type FetchState = "loading" | "ready" | "error";

export const GettingStartedChecklist: React.FC<GettingStartedChecklistProps> = ({
  channels,
  contacts,
  campaigns,
}) => {
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [fetchState, setFetchState] = useState<FetchState>("loading");

  useEffect(() => {
    let cancelled = false;

    async function loadSetupResources() {
      setFetchState("loading");
      const [storesResult, templatesResult] = await Promise.allSettled([
        api.get<StoreSummary[]>("/api/v1/stores"),
        api.get<TemplateSummary[]>("/api/v1/templates"),
      ]);

      if (cancelled) return;

      if (
        storesResult.status !== "fulfilled" ||
        templatesResult.status !== "fulfilled"
      ) {
        setFetchState("error");
        return;
      }

      setStores(Array.isArray(storesResult.value) ? storesResult.value : []);
      setTemplates(Array.isArray(templatesResult.value) ? templatesResult.value : []);
      setFetchState("ready");
    }

    loadSetupResources();
    return () => {
      cancelled = true;
    };
  }, []);

  if (fetchState !== "ready") {
    return null;
  }

  const hasConnectedChannel = channels.some((c) => {
    const status = (c.status || "").toLowerCase();
    return status === "connected" || status === "active";
  });

  const hasConnectedStore = stores.some((s) => {
    const status = (s.status || "").toLowerCase();
    return status === "connected" || status === "active";
  });

  const hasApprovedTemplate = templates.some(
    (t) => (t.status || "").toLowerCase() === "approved"
  );

  const hasContacts = contacts.length > 0;

  const hasSentCampaign = campaigns.some(
    (c) => (Number(c.sentCount) || 0) > 0
  );

  const steps: ChecklistStep[] = [
    {
      id: "channel",
      title: "Connect your WhatsApp number",
      description: "Link a WhatsApp Business number so your workspace can send messages.",
      done: hasConnectedChannel,
      to: "/channels",
      ctaLabel: "Connect",
    },
    {
      id: "store",
      title: "Connect your Shopify store",
      description: "Sync your online store to track orders and abandoned checkouts.",
      done: hasConnectedStore,
      to: "/stores",
      ctaLabel: "Connect",
    },
    {
      id: "template",
      title: "Create a message template",
      description: "Templates need Meta approval before you can send them.",
      done: hasApprovedTemplate,
      to: "/templates",
      ctaLabel: "Create",
      mutedHint:
        !hasApprovedTemplate && templates.length > 0
          ? "Waiting for Meta approval"
          : undefined,
    },
    {
      id: "contacts",
      title: "Add your contacts",
      description: "Import a CSV or add opted-in customers to message.",
      done: hasContacts,
      to: "/contacts",
      ctaLabel: "Add",
    },
    {
      id: "campaign",
      title: "Send your first campaign",
      description: "Broadcast an approved template to your opted-in audience.",
      done: hasSentCampaign,
      to: "/campaigns",
      ctaLabel: "Send",
    },
  ];

  const completedCount = steps.filter((step) => step.done).length;
  if (completedCount === steps.length) {
    return null;
  }

  const firstIncompleteIndex = steps.findIndex((step) => !step.done);
  const progressPercent = Math.round((completedCount / steps.length) * 100);

  return (
    <section
      aria-label="Getting started checklist"
      className="p-5 rounded-xl bg-crm-surface border border-crm-border shadow-sm space-y-4"
    >
      {/* Card Header & Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-heading font-semibold text-crm-text tracking-tight">
            Get started with NextCRM
          </h2>
          <p className="text-xs text-crm-textSecondary mt-0.5">
            Complete these steps to send your first campaign.
          </p>
        </div>

        <div className="sm:text-right sm:min-w-40 space-y-1.5">
          <div className="text-xs font-medium text-crm-textSecondary">
            {completedCount} of {steps.length} complete
          </div>
          <div
            role="progressbar"
            aria-label="Setup progress"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={steps.length}
            className="h-1.5 w-full sm:w-40 rounded-full bg-crm-elevated overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-crm-accent transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checklist Steps */}
      <ol className="space-y-2">
        {steps.map((step, index) => {
          const isFirstIncomplete = index === firstIncompleteIndex;

          return (
            <li
              key={step.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border transition-colors ${
                step.done
                  ? "bg-crm-bg/60 border-crm-border/70 opacity-75"
                  : isFirstIncomplete
                  ? "bg-crm-accentSubtle border-crm-accentBorder"
                  : "bg-crm-surface border-crm-border"
              }`}
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                {step.done ? (
                  <CheckCircle2
                    className="w-5 h-5 text-crm-success fill-crm-successBg flex-shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full border flex items-center justify-center text-caption font-medium flex-shrink-0 mt-0.5 sm:mt-0 ${
                      isFirstIncomplete
                        ? "bg-crm-accent border-crm-accent text-white"
                        : "bg-crm-surface border-crm-borderStrong text-crm-textSecondary"
                    }`}
                  >
                    {index + 1}
                  </span>
                )}

                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium ${
                      step.done ? "text-crm-textSecondary" : "text-crm-text"
                    }`}
                  >
                    {step.title}
                  </div>
                  <p className="text-xs text-crm-textSecondary mt-0.5">
                    {step.description}
                  </p>
                </div>
              </div>

              {!step.done && (
                <div className="pl-8 sm:pl-0 sm:flex-shrink-0">
                  {step.mutedHint ? (
                    <Link
                      to={step.to}
                      className="inline-flex items-center text-caption font-medium text-crm-textMuted hover:text-crm-text rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent"
                    >
                      {step.mutedHint}
                    </Link>
                  ) : isFirstIncomplete ? (
                    <Link
                      to={step.to}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-9 rounded-md bg-crm-accent hover:bg-crm-accentHover text-xs font-medium text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent focus-visible:ring-offset-2"
                    >
                      <span>{step.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link
                      to={step.to}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 min-h-9 rounded-md bg-crm-surface hover:bg-crm-elevated border border-crm-border text-xs font-medium text-crm-text shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent focus-visible:ring-offset-2"
                    >
                      <span>{step.ctaLabel}</span>
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
