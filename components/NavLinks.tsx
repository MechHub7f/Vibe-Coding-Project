"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/fuel", label: "Fuel" },
  { href: "/weather", label: "Weather" },
  { href: "/stocks", label: "Stocks" },
];

/** Top navigation with an active pill driven by the current path. */
export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex gap-1 text-sm">
      {NAV.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "rounded-full bg-slate-100 px-3 py-1.5 font-medium text-slate-900"
                : "rounded-full px-3 py-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
