import { cn } from "@/shared/lib/cn";

interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({ title, description, className }: EmptyStateProps) {
  return (
    <div className={cn("rounded-lg border border-dashed border-border px-5 py-8 text-center text-sm", className)}>
      <p className="font-medium text-foreground">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-md text-muted-foreground">{description}</p> : null}
    </div>
  );
}
