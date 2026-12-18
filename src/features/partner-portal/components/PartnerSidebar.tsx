"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, Building2, ChevronLeft, ChevronRight, FileText, LayoutDashboard, LogOut, Megaphone, UserCog } from "lucide-react";
import { cn } from "@/lib/utils";

export const PARTNER_NAV = [
  { name: "Overview", path: "/partner-portal/dashboard", icon: LayoutDashboard },
  { name: "Opportunities", path: "/partner-portal/opportunities", icon: Megaphone },
  { name: "Applications", path: "/partner-portal/applications", icon: FileText },
  { name: "Awards & reports", path: "/partner-portal/awards", icon: Award },
  { name: "Account", path: "/partner-portal/account", icon: UserCog },
];

/** Left navigation of the partner portal, in the same style as the consultant portal's sidebar. */
export default function PartnerSidebar({
  collapsed,
  onToggle,
  orgName,
  email,
  onSignOut,
  className,
  onNavigate,
}: {
  collapsed: boolean;
  onToggle?: () => void;
  orgName: string;
  email: string;
  onSignOut: () => void;
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() || "";
  return (
    <aside className={cn("flex h-screen flex-col border-r border-gray-200 bg-white transition-all duration-300", collapsed ? "w-20" : "w-64", className)}>
      <div className="flex items-center justify-between border-b border-gray-200 p-4">
        {collapsed ? (
          <img src="/imgs/logo.png" alt="AHNi" className="mx-auto h-8" />
        ) : (
          <div className="flex items-center gap-2">
            <img src="/imgs/logo.png" alt="AHNi" className="h-8" />
            <div>
              <h2 className="text-sm font-bold text-gray-800">AHNi</h2>
              <p className="text-xs text-gray-500">Partner Portal</p>
            </div>
          </div>
        )}
        {onToggle && (
          <button onClick={onToggle} className="rounded-md p-1 hover:bg-gray-100" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronRight className="h-5 w-5 text-gray-600" /> : <ChevronLeft className="h-5 w-5 text-gray-600" />}
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="border-b border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100">
              <Building2 className="h-5 w-5 text-amber-700" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">{orgName || "Your organisation"}</p>
              <p className="truncate text-xs text-gray-500">{email}</p>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-2 overflow-y-auto p-4">
        {PARTNER_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path || pathname.startsWith(item.path + "/") || (item.path.endsWith("/awards") && pathname.startsWith("/partner-portal/sfrs"));
          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={onNavigate}
              title={collapsed ? item.name : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100",
                collapsed && "justify-center"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-200 p-4">
        <button
          onClick={onSignOut}
          title={collapsed ? "Sign out" : undefined}
          className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50", collapsed && "justify-center")}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
