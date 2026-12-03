"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconClipboard,
  IconDashboard,
  IconData,
  IconRank,
  IconReport,
  IconTree,
} from "./icons";

const items = [
  { href: "/", label: "Dashboard", icon: IconDashboard },
  { href: "/data", label: "Data Keluarga", icon: IconData },
  { href: "/klasifikasi", label: "Klasifikasi C4.5", icon: IconTree },
  { href: "/prioritas", label: "Prioritas SAW", icon: IconRank },
  { href: "/pendampingan", label: "Pendampingan", icon: IconClipboard },
  { href: "/laporan", label: "Laporan", icon: IconReport },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
              active
                ? "bg-emerald-500/15 text-emerald-50 ring-1 ring-emerald-400/30"
                : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
            }`}
          >
            <Icon
              className={`h-[18px] w-[18px] ${
                active
                  ? "text-emerald-400"
                  : "text-slate-500 group-hover:text-slate-300"
              }`}
            />
            <span className="font-medium">{label}</span>
            {active && (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="table-scroll flex gap-1 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2 lg:hidden">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              active
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
