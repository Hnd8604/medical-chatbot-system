import { cn } from "@/shared/lib/cn";

interface BadgeProps {
  children: React.ReactNode;
  tone?: "blue" | "green" | "amber" | "red" | "slate";
  /** Leading status dot, for live states such as an open alert. */
  dot?: boolean;
  className?: string;
}

const toneClass = {
  blue: "bg-accent-soft text-accent-strong",
  green: "bg-success/10 text-success",
  amber: "bg-warning/10 text-warning",
  red: "bg-danger/10 text-danger",
  slate: "bg-muted text-muted-foreground",
};

export function Badge({ children, tone = "slate", dot = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium leading-5",
        toneClass[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden /> : null}
      {children}
    </span>
  );
}
