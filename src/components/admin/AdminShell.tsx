"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeCheck,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Settings,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react";
import type { AdminUser } from "@/types/database";
import { createClient } from "@/lib/supabase/client";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: number;
}

function AdminNavList({
  navItems,
  pathname,
  onNavigate,
}: {
  navItems: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-accent text-white font-medium"
                : "text-ink-secondary hover:bg-subtle hover:text-ink"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-4 w-4" />
              {item.label}
            </span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

interface AdminShellProps {
  storeName: string;
  logoUrl?: string | null;
  admin: AdminUser;
  adminEmail: string;
  pendingVerificationCount: number;
  openSupportCount: number;
  children: React.ReactNode;
}

export function AdminShell({
  storeName,
  logoUrl,
  admin,
  adminEmail,
  pendingVerificationCount,
  openSupportCount,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  const navItems: NavItem[] = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    {
      href: "/admin/verifications",
      label: "UPI Verifications",
      icon: BadgeCheck,
      badge: pendingVerificationCount,
    },
    {
      href: "/admin/support",
      label: "Help Queries",
      icon: MessageSquareText,
      badge: openSupportCount,
    },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/categories", label: "Categories", icon: FolderTree },
    { href: "/admin/settings", label: "Business Settings", icon: Settings },
  ];

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-hairline bg-surface">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-hairline">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={storeName}
              className="h-9 w-9 rounded-full object-cover border border-hairline shrink-0"
            />
          ) : null}
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-ink-muted">
              Admin Console
            </p>
            <p className="font-editorial text-xl text-ink leading-tight">
              {storeName}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <AdminNavList navItems={navItems} pathname={pathname} />
        </div>

        <div className="border-t border-hairline p-4 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between rounded-md border border-hairline px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
          >
            <span>Open Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-surface border-r border-hairline flex flex-col h-full">
            <div className="h-16 flex items-center justify-between px-5 border-b border-hairline">
              <span className="font-editorial text-xl text-ink">
                {storeName}
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 p-4">
              <AdminNavList
                navItems={navItems}
                pathname={pathname}
                onNavigate={() => setSidebarOpen(false)}
              />
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-hairline bg-surface/95 backdrop-blur-sm px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden -ml-1 p-2 text-ink hover:bg-subtle rounded-md cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted hidden sm:inline">
              Operations &amp; Verification
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-ink">
                {admin.full_name}
              </p>
              <p className="text-[11px] text-ink-muted">{adminEmail}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
