import { cn } from "@/shared/lib/cn";

/** Speech bubble carrying a medical cross: the product mark. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8 shrink-0", className)} aria-hidden="true">
      <path d="M6 4h20a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H14l-6 5v-5H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Z" fill="rgb(var(--accent))" />
      <path d="M14 9h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="#ffffff" />
    </svg>
  );
}
