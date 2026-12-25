"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { PageSkeleton } from "@/components/PageSkeleton";
import { useShowUp } from "@/components/ShowUpProvider";
import type { SessionMode } from "@/lib/types";
import {
  ACTIVITY_META,
  cn,
  formatDateEyebrow,
  formatRelativeTime,
  getDayKey,
  getGreeting,
  getWeekDays,
  getWeekStartISO,
  isToday,
} from "@/lib/utils";

export default function TodayPage() {
  const router = useRouter();
  const {
    ready,
    profile,
    preferences,
    squad,
    squadFeed,
    myActivities,
    setComebackOpen,
    pendingJoinCode,
  } = useShowUp();

  const [sessionMode, setSessionMode] = useState<SessionMode>("short");

  const preferredType = preferences?.preferred_activity ?? "walking";
  const activityMeta = ACTIVITY_META[preferredType];

  const suggestedMinutes =
    sessionMode === "short"
      ? activityMeta.shortMinutes
      : Math.max(
          activityMeta.regularMinutes,
          Math.min(30, preferences?.available_minutes ?? 20)
        );

  const suggestedTitle =
    sessionMode === "short"
      ? activityMeta.shortTitle
      : activityMeta.regularTitle;

  const weekData = useMemo(() => {
    const weekStart = getWeekStartISO();
    const weekDays = getWeekDays();
    const thisWeekActs = myActivities.filter(
      (a) => getWeekStartISO(new Date(a.completed_at)) === weekStart
    );
    const activeDayKeys = new Set(
      thisWeekActs.map((a) => getDayKey(a.completed_at))
    );
    const totalMinutes = thisWeekActs.reduce(
      (sum, a) => sum + a.duration_minutes,
      0
    );
    const completedToday = myActivities.some((a) => isToday(a.completed_at));
    const target = preferences?.weekly_goal_sessions ?? 3;
    const pct = Math.min(100, Math.round((thisWeekActs.length / target) * 100));

    return {
      weekDays,
      activeDayKeys,
      activeDaysCount: activeDayKeys.size,
      totalMinutes,
      sessionsDone: thisWeekActs.length,
      target,
      pct,
      completedToday,
    };
  }, [myActivities, preferences?.weekly_goal_sessions]);

  const recentFriendCheckins = useMemo(
    () =>
      squadFeed
        .filter((a) => a.user_id !== profile?.id)
        .slice(0, 3),
    [profile?.id, squadFeed]
  );

  function handleStartSession() {
    const params = new URLSearchParams({
      type: preferredType,
      mode: sessionMode,
      duration: String(suggestedMinutes),
      title: suggestedTitle,
    });
    router.push(`/workout?${params.toString()}`);
  }

  const greetingName =
    profile?.display_name && profile.display_name !== "You"
      ? ` · ${profile.display_name}`
      : "";

  const ringRadius = 31;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - weekData.pct / 100);

  return (
    <AppShell
      eyebrow={`${formatDateEyebrow()}${greetingName}`}
      title="Today"
    >
      {!ready ? (
        <PageSkeleton />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="space-y-6"
        >
          {/* Pending invite banner */}
          {pendingJoinCode ? (
            <Link
              href={`/squad?join=${encodeURIComponent(pendingJoinCode)}`}
              className="showup-surface flex items-center justify-between gap-3 rounded-[16px] px-4 py-3 text-sm"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[#F4F7F2]">
                  Squad invite ready
                </p>
                <p className="text-xs text-[#A4AEA5]">
                  Code <span className="font-mono font-semibold text-[#F4F7F2]">{pendingJoinCode}</span>
                </p>
              </div>
              <span className="showup-pill-action inline-flex items-center px-3.5 text-xs">
                Join
              </span>
            </Link>
          ) : null}

          {/* Editorial hero session card */}
          <section className="space-y-3">
            <div className="relative overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0E1410]">
              <div className="relative h-[230px] w-full">
                <Image
                  src="/images/hero-movement.jpg"
                  alt="Calm home movement session at dusk"
                  fill
                  priority
                  sizes="(max-width: 430px) 100vw, 430px"
                  className="object-cover object-center opacity-80"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0C0C] via-[#0B0C0C]/50 to-black/15"
                  aria-hidden="true"
                />

                {/* Top quiet metadata */}
                <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#F4F7F2]/80">
                    {getGreeting()}
                  </span>
                  {weekData.completedToday ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-[#F4F7F2]">
                      <Check className="size-3 text-[#B7FF00]" strokeWidth={2.8} aria-hidden="true" />
                      Checked in
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/45 backdrop-blur-md border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#F4F7F2]/75">
                      {activityMeta.label}
                    </span>
                  )}
                </div>

                {/* Bottom editorial headline & giant clean duration */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-[24px] font-bold tracking-[-0.03em] leading-[1.12] text-[#F4F7F2] text-balance">
                      {weekData.completedToday
                        ? "You showed up."
                        : "One small step."}
                    </h2>
                    <p className="mt-1 text-[13px] text-[#F4F7F2]/75 truncate">
                      {suggestedTitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="block text-[40px] font-extrabold leading-none tracking-[-0.04em] text-[#F4F7F2] tabular-nums">
                      {suggestedMinutes}
                    </span>
                    <span className="text-[11px] font-medium text-[#F4F7F2]/65">
                      min goal
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean integrated duration toggle strip */}
              <div
                role="tablist"
                aria-label="Session length"
                className="grid grid-cols-2 border-t border-white/[0.07] bg-[#0D0E0E]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={sessionMode === "short"}
                  onClick={() => setSessionMode("short")}
                  className={cn(
                    "relative min-h-[46px] text-xs font-semibold transition-colors",
                    sessionMode === "short"
                      ? "text-[#F4F7F2]"
                      : "text-[#676D68] hover:text-[#A4AEA5]"
                  )}
                >
                  Short · {activityMeta.shortMinutes} min
                  {sessionMode === "short" ? (
                    <motion.span
                      layoutId="today-mode-underline"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute bottom-0 left-6 right-6 h-[2px] rounded-full bg-[#B7FF00]"
                    />
                  ) : null}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sessionMode === "regular"}
                  onClick={() => setSessionMode("regular")}
                  className={cn(
                    "relative min-h-[46px] border-l border-white/[0.07] text-xs font-semibold transition-colors",
                    sessionMode === "regular"
                      ? "text-[#F4F7F2]"
                      : "text-[#676D68] hover:text-[#A4AEA5]"
                  )}
                >
                  Regular ·{" "}
                  {Math.max(
                    activityMeta.regularMinutes,
                    Math.min(30, preferences?.available_minutes ?? 20)
                  )}{" "}
                  min
                  {sessionMode === "regular" ? (
                    <motion.span
                      layoutId="today-mode-underline"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute bottom-0 left-6 right-6 h-[2px] rounded-full bg-[#B7FF00]"
                    />
                  ) : null}
                </button>
              </div>
            </div>

            {/* Single clear primary lime CTA */}
            <button
              type="button"
              onClick={handleStartSession}
              className="showup-btn-primary flex w-full items-center justify-center gap-2 px-5 text-[15px]"
            >
              <span>
                {weekData.completedToday ? "Start another session" : "Start session"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>

            {/* Quiet unboxed companion row instead of stacked card clutter */}
            <button
              type="button"
              onClick={() => setComebackOpen(true)}
              className="flex min-h-[44px] w-full items-center justify-between px-1 text-[13px] font-medium text-[#A4AEA5] transition-colors hover:text-[#F4F7F2]"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="size-3.5 text-[#A4AEA5]" aria-hidden="true" />
                Low energy today? Get a gentle swap
              </span>
              <ChevronRight className="size-4 text-[#676D68]" aria-hidden="true" />
            </button>
          </section>

          {/* Compact weekly progress summary */}
          <section className="showup-surface overflow-hidden">
            <Link
              href="/progress"
              className="flex items-center gap-5 px-5 py-4 transition-colors active:bg-white/[0.02]"
            >
              <div className="relative flex size-[76px] shrink-0 items-center justify-center">
                <svg className="size-[76px] -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.09)"
                    strokeWidth="6.5"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="#B7FF00"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="text-[15px] font-extrabold text-[#F4F7F2] tabular-nums">
                  {weekData.pct}%
                </span>
              </div>

              <div className="grid flex-1 grid-cols-3 gap-2">
                <div>
                  <p className="text-[11px] font-medium text-[#A4AEA5]">Goal</p>
                  <p className="mt-0.5 text-[18px] font-bold tracking-tight text-[#F4F7F2] tabular-nums">
                    {weekData.sessionsDone}
                    <span className="text-[13px] font-medium text-[#676D68]">
                      /{weekData.target}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#A4AEA5]">Time</p>
                  <p className="mt-0.5 text-[18px] font-bold tracking-tight text-[#F4F7F2] tabular-nums">
                    {weekData.totalMinutes}
                    <span className="text-[12px] font-medium text-[#676D68]">m</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#A4AEA5]">Days</p>
                  <p className="mt-0.5 text-[18px] font-bold tracking-tight text-[#F4F7F2] tabular-nums">
                    {weekData.activeDaysCount}
                    <span className="text-[12px] font-medium text-[#676D68]">/7</span>
                  </p>
                </div>
              </div>
            </Link>

            {/* Hairline 7-day minimal dot strip */}
            <div className="grid grid-cols-7 border-t border-white/[0.07] px-3 py-3">
              {weekData.weekDays.map((day) => {
                const active = weekData.activeDayKeys.has(day.key);
                return (
                  <div
                    key={day.key}
                    className="flex flex-col items-center gap-1.5"
                    aria-label={`${day.label} ${day.dayNum}${active ? ", active" : ""}`}
                  >
                    <span
                      className={cn(
                        "size-2.5 rounded-full transition-colors",
                        active
                          ? "bg-[#B7FF00]"
                          : day.isToday
                            ? "ring-[1.5px] ring-[#F4F7F2] bg-transparent"
                            : "bg-white/[0.12]"
                      )}
                    />
                    <span
                      className={cn(
                        "text-[10px] font-semibold",
                        day.isToday ? "text-[#F4F7F2]" : "text-[#676D68]"
                      )}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Compact unboxed friends activity list */}
          <section className="space-y-1">
            <div className="flex items-center justify-between px-0.5 pb-1">
              <h2 className="text-[13px] font-semibold text-[#F4F7F2]">
                {squad ? "Friends moving" : "Squad"}
              </h2>
              <Link
                href="/squad"
                className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#A4AEA5] hover:text-[#F4F7F2]"
              >
                <span>{squad ? "Open feed" : "Set up"}</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {squad && recentFriendCheckins.length > 0 ? (
              <ul className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
                {recentFriendCheckins.map((item) => (
                  <li key={item.id}>
                    <Link
                      href="/squad"
                      className="flex min-h-[60px] items-center justify-between gap-3 py-3 transition-opacity active:opacity-75"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          initials={item.author_initials ?? "FR"}
                          color={item.author_color ?? "#CBD6CE"}
                          size="sm"
                          ringActive={isToday(item.completed_at)}
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#F4F7F2] truncate">
                            {item.author_name ?? "Friend"}
                          </p>
                          <p className="text-[12px] text-[#A4AEA5] truncate">
                            {item.title}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[14px] font-bold text-[#F4F7F2] tabular-nums">
                          {item.duration_minutes}m
                        </p>
                        <p className="text-[11px] text-[#676D68]">
                          {formatRelativeTime(item.completed_at)}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Link
                href="/squad"
                className="flex items-center justify-between border-t border-b border-white/[0.07] py-4 text-sm text-[#A4AEA5] hover:text-[#F4F7F2]"
              >
                <span>
                  {squad
                    ? "Be the first to share a session today."
                    : "Invite a few friends with a simple code."}
                </span>
                <ChevronRight className="size-4 shrink-0 text-[#676D68]" aria-hidden="true" />
              </Link>
            )}
          </section>
        </motion.div>
      )}
    </AppShell>
  );
}
