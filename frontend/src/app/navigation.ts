import {
  Activity,
  BellRing,
  CircleDollarSign,
  ClipboardList,
  DatabaseBackup,
  Gauge,
  LayoutDashboard,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Only active on an exact match (the dashboard root). */
  end?: boolean;
  /** Shows the number of open alerts next to the label. */
  alertCount?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Admin pages, grouped by the job an administrator is doing. */
export const ADMIN_NAV: NavGroup[] = [
  {
    label: "Giám sát",
    items: [
      { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
      { to: "/admin/analytics", label: "Phân tích", icon: Gauge },
      { to: "/admin/alerts", label: "Cảnh báo", icon: BellRing, alertCount: true },
    ],
  },
  {
    label: "Quản lý",
    items: [
      { to: "/admin/users", label: "Người dùng", icon: Users },
      { to: "/admin/config", label: "Chính sách hạn mức", icon: SlidersHorizontal },
      { to: "/admin/usage-cost", label: "Sử dụng và chi phí", icon: CircleDollarSign },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { to: "/admin/audit-logs", label: "Nhật ký hoạt động", icon: ClipboardList },
      { to: "/admin/backup", label: "Sao lưu và khôi phục", icon: DatabaseBackup },
    ],
  },
];

export const USAGE_NAV: NavItem = { to: "/usage", label: "Mức sử dụng", icon: Activity };
