import { createContext, useContext, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, NavLink, useLocation } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { alertApi, alertKeys } from "@/features/admin/alerts/api";
import { useAuth, useSignedInUser } from "@/features/auth/AuthProvider";
import { roleLabel } from "@/features/auth/labels";
import { ConversationList } from "@/features/chat/components/ConversationList";
import { cn } from "@/shared/lib/cn";
import { BrandMark } from "@/shared/ui/BrandMark";
import { ADMIN_NAV, USAGE_NAV, type NavItem } from "./navigation";

const OPEN_ALERT_COUNT = { status: "OPEN" as const, page: 0, size: 1 };

interface ShellContextValue {
  /** Opens the navigation drawer below the `lg` breakpoint. */
  openNavigation: () => void;
}

const ShellContext = createContext<ShellContextValue>({ openNavigation: () => undefined });

export function useShell(): ShellContextValue {
  return useContext(ShellContext);
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(-2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  );
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    "focus-ring flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
    isActive ? "bg-ink-raised font-medium text-white" : "text-ink-foreground/80 hover:bg-ink-raised/60 hover:text-white",
  );
}

function SidebarLink({ item, count }: { item: NavItem; count?: number }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} end={item.end} className={navLinkClass}>
      <Icon className="h-4 w-4 shrink-0 opacity-80" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {count ? (
        <span className="rounded bg-warning/90 px-1.5 text-[11px] font-semibold leading-5 text-white tabular-nums">{count}</span>
      ) : null}
    </NavLink>
  );
}

function AdminNavigation() {
  const openAlerts = useQuery({
    queryKey: alertKeys.list(OPEN_ALERT_COUNT),
    queryFn: () => alertApi.list(OPEN_ALERT_COUNT),
    refetchInterval: 60_000,
  });
  const alertCount = openAlerts.data?.totalElements ?? 0;

  return (
    <nav className="ink-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Quản trị">
      {ADMIN_NAV.map((group) => (
        <div key={group.label}>
          <p className="px-2.5 pb-1.5 text-xs text-ink-muted">{group.label}</p>
          <div className="grid gap-0.5">
            {group.items.map((item) => (
              <SidebarLink key={item.to} item={item} count={item.alertCount ? alertCount : undefined} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function AccountFooter() {
  const { logout } = useAuth();
  const user = useSignedInUser();
  const displayName = user.displayName || user.username;

  return (
    <div className="flex items-center gap-1 border-t border-white/10 p-3">
      <NavLink
        to="/profile"
        className={({ isActive }) =>
          cn(
            "focus-ring flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors",
            isActive ? "bg-ink-raised" : "hover:bg-ink-raised/60",
          )
        }
        title="Tài khoản của tôi"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-secondary/25 text-xs font-semibold text-white">
          {initials(displayName)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-white">{displayName}</span>
          <span className="block truncate text-xs text-ink-muted">{roleLabel(user.role)}</span>
        </span>
      </NavLink>
      <button
        type="button"
        onClick={() => void logout()}
        className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-ink-raised hover:text-white"
        aria-label="Đăng xuất"
        title="Đăng xuất"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function Sidebar({ onClose }: { onClose?: () => void }) {
  const user = useSignedInUser();
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="ink-surface flex h-full min-h-0 flex-col bg-ink text-ink-foreground">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <Link to={isAdmin ? "/admin" : "/chat"} className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 rounded-md">
          <BrandMark className="h-7 w-7" />
          <span className="truncate text-[15px] font-semibold text-white">Medical Chatbot</span>
        </Link>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="focus-ring grid h-9 w-9 place-items-center rounded-md text-ink-muted hover:bg-ink-raised hover:text-white"
            aria-label="Đóng menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {isAdmin ? (
        <AdminNavigation />
      ) : (
        <>
          <ConversationList />
          <nav className="border-t border-white/10 px-3 py-2" aria-label="Tài khoản">
            <SidebarLink item={USAGE_NAV} />
          </nav>
        </>
      )}

      <AccountFooter />
    </div>
  );
}

interface AppShellProps {
  children: React.ReactNode;
  /** The page fills the viewport and draws its own top bar (the chat screen). */
  bare?: boolean;
}

/** Navigation frame for every signed-in page: dark sidebar on desktop, drawer on small screens. */
export function AppShell({ children, bare = false }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  // Any navigation from inside the drawer closes it.
  useEffect(() => setDrawerOpen(false), [location.pathname, location.search]);

  return (
    <ShellContext.Provider value={{ openNavigation: () => setDrawerOpen(true) }}>
      <div className="min-h-screen bg-background text-foreground lg:flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
          <Sidebar />
        </aside>

        {drawerOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Điều hướng">
            <button type="button" className="absolute inset-0 bg-ink/50" aria-label="Đóng menu" onClick={() => setDrawerOpen(false)} />
            <aside className="relative h-full w-72 max-w-[85vw] shadow-lift">
              <Sidebar onClose={() => setDrawerOpen(false)} />
            </aside>
          </div>
        ) : null}

        <div className="min-w-0 flex-1">
          {bare ? null : (
            <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-card px-3 lg:hidden">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="focus-ring grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Mở menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <BrandMark className="h-6 w-6" />
              <span className="text-sm font-semibold">Medical Chatbot</span>
            </header>
          )}
          {children}
        </div>
      </div>
    </ShellContext.Provider>
  );
}
