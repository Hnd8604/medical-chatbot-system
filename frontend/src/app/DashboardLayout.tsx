import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { LoadingPanel } from "@/shared/ui/LoadingPanel";
import { AppShell } from "./AppShell";

/** Shell for usage, account and every admin page; pages render inside the outlet. */
export function DashboardLayout() {
  return (
    <AppShell>
      <main className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <Suspense fallback={<LoadingPanel label="Đang tải trang..." />}>
          <Outlet />
        </Suspense>
      </main>
    </AppShell>
  );
}
