import { X } from "lucide-react";
import { cn } from "@/shared/lib/cn";

type NoticeTone = "danger" | "success" | "warning" | "info";

const toneClass: Record<NoticeTone, string> = {
  danger: "border-danger/25 bg-danger/5 text-danger",
  success: "border-success/25 bg-success/5 text-success",
  warning: "border-warning/30 bg-warning/5 text-foreground",
  info: "border-accent/25 bg-accent-soft text-foreground",
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  onDismiss?: () => void;
}

/** Inline banner for errors, confirmations and warnings. */
export function Notice({ tone = "danger", title, children, className, onDismiss }: NoticeProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-md border px-3.5 py-2.5 text-sm", toneClass[tone], className)}
    >
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={cn(title ? "mt-0.5 text-muted-foreground" : "")}>{children}</div> : null}
      </div>
      {onDismiss ? (
        <button type="button" className="focus-ring -mr-1 rounded p-0.5 opacity-70 hover:opacity-100" onClick={onDismiss} aria-label="Ẩn thông báo">
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
