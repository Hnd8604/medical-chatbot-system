import { cn } from "@/shared/lib/cn";
import { ProgressBar, type ProgressTone } from "./ProgressBar";

interface MetricCardProps {
  label: string;
  value: string;
  description?: string;
  progress?: number;
  progressTone?: ProgressTone;
  className?: string;
}

export function MetricCard({ label, value, description, progress, progressTone = "blue", className }: MetricCardProps) {
  return (
    <article className={cn("rounded-lg border border-border bg-card p-4 shadow-card", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-1.5 text-2xl font-semibold tabular-nums text-foreground">{value}</div>
      {description ? <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p> : null}
      {progress !== undefined ? <ProgressBar value={progress} tone={progressTone} className="mt-3" /> : null}
    </article>
  );
}
