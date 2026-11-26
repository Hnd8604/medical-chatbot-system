import { formatNumber, formatUsd, numericValue } from "@/shared/lib/format";
import type { DailyCost } from "../types";

function shortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function barHeight(value: number, max: number): string {
  if (max <= 0 || value <= 0) {
    return "0%";
  }
  // At least 4% so that small values stay visible.
  return `${Math.max(4, (value / max) * 100)}%`;
}

export function SevenDayUsageChart({ days }: { days: DailyCost[] }) {
  const chartDays = [...days].sort((left, right) => left.date.localeCompare(right.date)).slice(-7);
  const maxTokens = Math.max(0, ...chartDays.map((day) => numericValue(day.totalTokens)));
  const maxRequests = Math.max(0, ...chartDays.map((day) => numericValue(day.requestCount)));
  const rangeLabel =
    chartDays.length > 0 ? `${shortDate(chartDays[0].date)} đến ${shortDate(chartDays[chartDays.length - 1].date)}` : null;

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">7 ngày gần nhất</h2>
          {rangeLabel ? <p className="mt-0.5 text-sm text-muted-foreground">Từ {rangeLabel}</p> : null}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-accent" aria-hidden />
            Token
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-accent-secondary" aria-hidden />
            Câu hỏi
          </span>
        </div>
      </div>

      {chartDays.length === 0 ? (
        <div className="mt-5 grid flex-1 place-items-center rounded-md border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
          Chưa có dữ liệu thống kê theo ngày.
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-1 items-end justify-between gap-2">
            {chartDays.map((day) => {
              const tokens = numericValue(day.totalTokens);
              const requests = numericValue(day.requestCount);
              return (
                <div key={day.date} className="group relative flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-40 w-full items-end justify-center gap-1 border-b border-border">
                    <div
                      className="w-3 rounded-t-sm bg-accent transition-opacity group-hover:opacity-80"
                      style={{ height: barHeight(tokens, maxTokens) }}
                      aria-hidden
                    />
                    <div
                      className="w-3 rounded-t-sm bg-accent-secondary transition-opacity group-hover:opacity-80"
                      style={{ height: barHeight(requests, maxRequests) }}
                      aria-hidden
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-foreground">{shortDate(day.date)}</p>
                    <p className="text-[10px] tabular-nums text-muted-foreground">{formatUsd(day.costUsd)}</p>
                  </div>

                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max -translate-x-1/2 rounded-md bg-ink px-3 py-2 text-xs text-white shadow-lift group-hover:block">
                    <p className="font-medium">{shortDate(day.date)}</p>
                    <p className="mt-1 text-white/80">Token: {formatNumber(tokens)}</p>
                    <p className="text-white/80">Câu hỏi: {formatNumber(requests)}</p>
                    <p className="text-white/80">Chi phí: {formatUsd(day.costUsd)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
