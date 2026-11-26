import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatDateTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import type { Notification } from "../types";

interface NotificationPopoverProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationPopover({ notifications, unreadCount, onMarkRead, onMarkAllRead }: NotificationPopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
        title="Thông báo"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </Button>

      {open ? (
        <section className="absolute right-0 top-11 z-40 w-[min(360px,calc(100vw-1.5rem))] rounded-lg border border-border bg-card shadow-lift">
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h3 className="text-sm font-semibold">Thông báo</h3>
            {unreadCount > 0 ? (
              <button type="button" className="focus-ring rounded text-xs font-medium text-accent hover:underline" onClick={onMarkAllRead}>
                Đánh dấu tất cả đã đọc
              </button>
            ) : null}
          </header>
          <div className="max-h-96 overflow-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">Bạn chưa có thông báo nào.</p>
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={cn("focus-ring flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60", !item.isRead && "bg-accent-soft/50")}
                      onClick={() => onMarkRead(item.id)}
                    >
                      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", item.isRead ? "bg-transparent" : "bg-accent")} aria-hidden />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-foreground">{item.title}</span>
                        <span className="mt-0.5 block text-sm leading-6 text-muted-foreground">{item.content}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
