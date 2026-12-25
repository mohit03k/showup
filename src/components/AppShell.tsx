"use client";

import React from "react";
import { AlertCircle, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { BottomNav } from "./BottomNav";
import { ComebackSheet } from "./ComebackSheet";
import { OnboardingSheet } from "./OnboardingSheet";
import { ProfileSheet } from "./ProfileSheet";
import { useShowUp } from "./ShowUpProvider";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  eyebrow?: string;
  title?: string;
  headerAction?: React.ReactNode;
  showNav?: boolean;
  hideHeader?: boolean;
  className?: string;
}

export function AppShell({
  children,
  eyebrow,
  title,
  headerAction,
  showNav = true,
  hideHeader = false,
  className,
}: AppShellProps) {
  const { profile, mode, setProfileOpen, error, clearError } = useShowUp();

  return (
    <div className="min-h-dvh w-full bg-[#020302] flex justify-center overflow-x-hidden">
      <div
        className={cn(
          "showup-canvas relative flex min-h-dvh w-full max-w-[430px] flex-col md:border-x md:border-white/[0.06]",
          className
        )}
      >
        {!hideHeader ? (
          <header className="flex items-end justify-between gap-3 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {eyebrow ? (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A4AEA5] truncate">
                    {eyebrow}
                  </p>
                ) : null}
                {mode === "demo" ? (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-[#676D68]"
                    title="Running with isolated sample data stored locally"
                  >
                    <span className="size-1 rounded-full bg-[#676D68]" aria-hidden="true" />
                    Demo
                  </span>
                ) : null}
              </div>
              {title ? (
                <h1 className="mt-0.5 text-[30px] font-bold tracking-[-0.035em] leading-[1.08] text-[#F4F7F2] truncate">
                  {title}
                </h1>
              ) : (
                <span className="text-[20px] font-bold tracking-[-0.03em] text-[#F4F7F2]">
                  ShowUp
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
              {headerAction}
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label="Open profile and preferences"
                className="inline-flex size-11 items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B7FF00]"
              >
                <Avatar
                  initials={profile?.avatar_initials ?? "YO"}
                  color={profile?.avatar_color ?? "#D9E2DA"}
                  size="sm"
                />
              </button>
            </div>
          </header>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mx-5 mb-3 flex items-start gap-2.5 rounded-[14px] border border-amber-400/20 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs text-amber-100"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden="true" />
            <p className="flex-1 leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss message"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-amber-200/80 hover:text-amber-100"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <main
          className={cn(
            "flex-1 px-5",
            showNav
              ? "pb-[calc(6.75rem+env(safe-area-inset-bottom))]"
              : "pb-[calc(2rem+env(safe-area-inset-bottom))]"
          )}
        >
          {children}
        </main>

        {showNav ? <BottomNav /> : null}

        <OnboardingSheet />
        <ProfileSheet />
        <ComebackSheet />
      </div>
    </div>
  );
}
