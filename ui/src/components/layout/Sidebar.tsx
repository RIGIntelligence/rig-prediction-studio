"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  GitBranch,
  Users,
  Target,
  Settings,
  Zap,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/forecasts", label: "Forecasts", icon: TrendingUp },
  { href: "/scenarios", label: "Scenarios", icon: GitBranch },
  { href: "/predictions", label: "Predictions", icon: Users },
  { href: "/calibration", label: "Calibration", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[var(--surface)] border-r border-[var(--border)] flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center">
            <Zap className="w-4 h-4 text-[var(--bg)]" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--fg)]">Prediction Studio</div>
            <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">RIG OS</div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive ? "active" : ""}`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[var(--border)]">
        <div className="text-[10px] text-[var(--muted)] text-center">
          RIG Prediction Studio v1.0
        </div>
      </div>
    </aside>
  );
}
