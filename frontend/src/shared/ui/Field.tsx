import { cn } from "@/shared/lib/cn";

interface FieldProps {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}

export function Field({ label, children, hint, className }: FieldProps) {
  return (
    <label className={cn("grid gap-1.5 text-sm font-medium text-foreground", className)}>
      <span>{label}</span>
      {children}
      {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

/** Compact label used in filter bars above dense lists. */
export function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function inputClass(className?: string) {
  return cn(
    "focus-ring h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-foreground/25 disabled:bg-muted disabled:text-muted-foreground",
    className,
  );
}

export function filterInputClass(className?: string) {
  return cn(
    "focus-ring h-9 rounded-md border border-border bg-card px-2.5 text-sm text-foreground hover:border-foreground/25 invalid:border-danger",
    className,
  );
}
