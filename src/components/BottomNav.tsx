"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Home, Users, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: Home },
  { href: "/squad", label: "Squad", icon: Users },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <div className="pointer-events-none fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 px-6 pb-[calc(0.85rem+env(safe-area-inset-bottom))]">
      <nav
        aria-label="Primary navigation"
        className="showup-glass-nav pointer-events-auto flex items-center justify-between rounded-full p-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold tracking-tight transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B7FF00]",
                isActive ? "text-[#B7FF00]" : "text-[#A4AEA5] hover:text-[#F4F7F2]"
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId="bottom-nav-active-pill"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  className="absolute inset-0 rounded-full bg-white/[0.08]"
                  aria-hidden="true"
                />
              ) : null}
              <Icon
                className="relative z-10 size-[19px]"
                strokeWidth={isActive ? 2.25 : 1.75}
                aria-hidden="true"
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
