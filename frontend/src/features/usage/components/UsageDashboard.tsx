import { AlertTriangle } from "lucide-react";
import { formatNumber, formatUsd, numericValue, usagePercent } from "@/shared/lib/format";
import { LoadingPanel } from "@/shared/ui/LoadingPanel";
import { MetricCard } from "@/shared/ui/MetricCard";
import { usageTone } from "@/shared/ui/ProgressBar";
import type { CostSummary, QuotaStatus } from "../types";
import { SevenDayUsageChart } from "./SevenDayUsageChart";

const LOW_QUOTA_PERCENT = 20;

function remainingPercent(remaining: number | string, limit: number | string): number {
  const limitValue = numericValue(limit);
  return limitValue <= 0 ? 100 : Math.max(0, (numericValue(remaining) / limitValue) * 100);
}

function isLowQuota(quota: QuotaStatus): boolean {
  const lowest = Math.min(
    remainingPercent(quota.remainingRequests, quota.dailyRequestLimit),
    remainingPercent(quota.remainingTokens, quota.dailyTokenLimit),
    remainingPercent(quota.remainingCostUsd, quota.dailyCostLimitUsd),
  );
  return !quota.allowed || lowest <= LOW_QUOTA_PERCENT;
}

interface UsageDashboardProps {
  quota: QuotaStatus | null;
  cost: CostSummary | null;
  loading: boolean;
}

export function UsageDashboard({ quota, cost, loading }: UsageDashboardProps) {
  if (loading && !quota) {
    return <LoadingPanel label="Đang tải mức sử dụng..." />;
  }

  const requestPercent = usagePercent(quota?.usedRequests, quota?.dailyRequestLimit);
  const tokenPercent = usagePercent(quota?.usedTokens, quota?.dailyTokenLimit);
  const costPercent = usagePercent(quota?.usedCostUsd, quota?.dailyCostLimitUsd);

  return (
    <div className="grid gap-6">
      {quota && isLowQuota(quota) ? (
        <section className="rounded-lg border border-warning/30 bg-warning/5 px-4 py-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">{quota.allowed ? "Sắp hết hạn mức hôm nay" : "Đã hết hạn mức hôm nay"}</h2>
              <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
                {quota.allowed
                  ? "Còn dưới 20% hạn mức của một trong các chỉ số bên dưới. Hạn mức được làm mới vào đầu ngày."
                  : quota.blockedReason || "Tài khoản đã vượt giới hạn sử dụng trong ngày."}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          label="Câu hỏi đã gửi"
          value={`${formatNumber(quota?.usedRequests)}/${formatNumber(quota?.dailyRequestLimit)}`}
          description={`Còn ${formatNumber(quota?.remainingRequests)} câu hỏi trong hôm nay.`}
          progress={requestPercent}
          progressTone={usageTone(requestPercent)}
        />
        <MetricCard
          label="Token đã dùng"
          value={`${formatNumber(quota?.usedTokens)}/${formatNumber(quota?.dailyTokenLimit)}`}
          description={`${formatNumber(quota?.usedInputTokens)} đầu vào, ${formatNumber(quota?.usedOutputTokens)} đầu ra.`}
          progress={tokenPercent}
          progressTone={usageTone(tokenPercent)}
        />
        <MetricCard
          label="Chi phí ước tính"
          value={formatUsd(quota?.usedCostUsd)}
          description={`Hạn mức ngày ${formatUsd(quota?.dailyCostLimitUsd)}.`}
          progress={costPercent}
          progressTone={usageTone(costPercent)}
        />
      </section>

      <SevenDayUsageChart days={cost?.days ?? []} />
    </div>
  );
}
