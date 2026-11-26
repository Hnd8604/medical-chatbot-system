import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { alertApi, alertKeys } from "@/features/admin/alerts/api";
import { AlertSummary } from "@/features/admin/alerts/components/AlertSummary";
import { analyticsApi, analyticsKeys } from "@/features/admin/analytics/api";
import { adminUserApi, adminUserKeys } from "@/features/admin/users/api";
import { lastDays } from "@/shared/lib/dates";
import { formatNumber, formatPercent, formatUsd } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { buttonVariants } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { LoadingPanel } from "@/shared/ui/LoadingPanel";
import { MetricCard } from "@/shared/ui/MetricCard";
import { Notice } from "@/shared/ui/Notice";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RefreshButton } from "@/shared/ui/RefreshButton";

const OPEN_ALERT_PREVIEW = 3;
const USER_COUNT_PARAMS = { page: 0, size: 1 };
const OPEN_ALERTS = { status: "OPEN" as const, page: 0, size: OPEN_ALERT_PREVIEW };

export function AdminDashboardPage() {
  const [today] = useState(() => lastDays(1));
  const users = useQuery({ queryKey: adminUserKeys.list(USER_COUNT_PARAMS), queryFn: () => adminUserApi.list(USER_COUNT_PARAMS) });
  const requests = useQuery({ queryKey: analyticsKeys.requests(today), queryFn: () => analyticsApi.requests(today) });
  const cache = useQuery({ queryKey: analyticsKeys.cache(), queryFn: analyticsApi.cache });
  const alerts = useQuery({ queryKey: alertKeys.list(OPEN_ALERTS), queryFn: () => alertApi.list(OPEN_ALERTS) });

  const queries = [users, requests, cache, alerts];
  const loading = queries.some((query) => query.isFetching);
  const failures = [
    users.error ? "Không thể tải số tài khoản." : null,
    cache.error ? "Không thể tải số liệu cache." : null,
    alerts.error ? "Không thể tải cảnh báo." : null,
  ].filter(Boolean);
  const openAlerts = alerts.data?.items ?? [];
  const openAlertsTotal = alerts.data?.totalElements ?? 0;
  const cacheMetrics = cache.data;

  return (
    <>
      <PageHeader
        title="Tổng quan"
        description="Tài khoản, lưu lượng hôm nay, hiệu quả cache và các cảnh báo cần xử lý."
        actions={<RefreshButton loading={loading} onClick={() => queries.forEach((query) => void query.refetch())} />}
      />
      {failures.length > 0 ? (
        <Notice tone="warning" className="mb-6" title="Một số dữ liệu chưa tải được">
          {failures.join(" ")}
        </Notice>
      ) : null}

      {users.isPending && cache.isPending ? (
        <LoadingPanel label="Đang tải dashboard..." />
      ) : (
        <div className="grid gap-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard label="Tài khoản" value={formatNumber(users.data?.totalElements)} description="Tổng số tài khoản đã tạo." />
            <MetricCard
              label="Câu hỏi hôm nay"
              value={requests.data ? formatNumber(requests.data.requestCount) : "-"}
              description="Câu hỏi gửi tới trợ lý từ 0:00."
            />
            <MetricCard
              label="Cảnh báo đang mở"
              value={formatNumber(openAlertsTotal)}
              description="Chưa được đánh dấu đã xử lý."
            />
            <MetricCard
              label="Tỉ lệ trúng cache"
              value={formatPercent(cacheMetrics?.hitRatePercentage)}
              description={`${formatNumber(cacheMetrics?.totalCacheHits)} trên ${formatNumber(cacheMetrics?.totalRequests)} lượt tra cache.`}
              progress={cacheMetrics?.hitRatePercentage ?? 0}
              progressTone="blue"
            />
            <MetricCard
              label="Tiết kiệm ước tính"
              value={formatUsd(cacheMetrics?.totalSavedCostUsd)}
              description={`${formatNumber(cacheMetrics?.totalSavedTokens)} token không phải gọi lại model.`}
            />
          </section>

          <section className="rounded-lg border border-border bg-card shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-foreground">Cảnh báo đang mở</h2>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={openAlertsTotal > 0 ? "amber" : "slate"}>{formatNumber(openAlertsTotal)} đang mở</Badge>
                <Link to="/admin/alerts" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                  Xem tất cả
                </Link>
              </div>
            </div>
            {openAlerts.length === 0 ? (
              <div className="p-5">
                <EmptyState title="Không có cảnh báo nào đang mở." />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {openAlerts.map((alert) => (
                  <article key={alert.id} className="px-5 py-4">
                    <AlertSummary alert={alert} />
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
