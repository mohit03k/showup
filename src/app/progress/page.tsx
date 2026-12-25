"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Dumbbell,
  Footprints,
  Home,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { useShowUp } from "@/components/ShowUpProvider";
import {
  ACTIVITY_META,
  cn,
  FEELING_META,
  formatMinutesLabel,
  formatRelativeTime,
  getDayKey,
  getWeekDays,
  getWeekStartISO,
} from "@/lib/utils";

const ACTIVITY_ICONS = {
  walking: Footprints,
  home: Home,
  gym: Dumbbell,
  stretch: Sparkles,
};

export default function ProgressPage() {
  const { ready, preferences, myActivities, deleteActivity } = useShowUp();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const weekStart = getWeekStartISO();
    const weekDays = getWeekDays();
    const thisWeek = myActivities.filter(
      (a) => getWeekStartISO(new Date(a.completed_at)) === weekStart
    );
    const activeDaySet = new Set(thisWeek.map((a) => getDayKey(a.completed_at)));
    const totalMinutesWeek = thisWeek.reduce(
      (sum, a) => sum + a.duration_minutes,
      0
    );
    const targetSessions = preferences?.weekly_goal_sessions ?? 3;
    const goalPct = Math.min(
      100,
      Math.round((thisWeek.length / targetSessions) * 100)
    );

    const dayBars = weekDays.map((day) => {
      const mins = thisWeek
        .filter((a) => getDayKey(a.completed_at) === day.key)
        .reduce((sum, a) => sum + a.duration_minutes, 0);
      return { ...day, minutes: mins };
    });
    const maxDayMins = Math.max(20, ...dayBars.map((d) => d.minutes));

    const totalSessionsAllTime = myActivities.length;
    const totalMinutesAllTime = myActivities.reduce(
      (sum, a) => sum + a.duration_minutes,
      0
    );

    return {
      sessionsThisWeek: thisWeek.length,
      activeDays: activeDaySet.size,
      totalMinutesWeek,
      targetSessions,
      goalPct,
      dayBars,
      maxDayMins,
      totalSessionsAllTime,
      totalMinutesAllTime,
    };
  }, [myActivities, preferences?.weekly_goal_sessions]);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashoffset = ringCircumference * (1 - stats.goalPct / 100);

  return (
    <AppShell eyebrow="This week" title="Progress">
      {!ready ? (
        <PageSkeleton />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="space-y-5"
        >
          {/* Weekly summary hero card */}
          <section className="showup-surface p-5 flex items-center gap-6">
            <div className="relative flex size-[116px] shrink-0 items-center justify-center">
              <svg className="size-[116px] -rotate-90" viewBox="0 0 116 116" aria-hidden="true">
                <circle
                  cx="58"
                  cy="58"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="10"
                />
                <circle
                  cx="58"
                  cy="58"
                  r={ringRadius}
                  fill="none"
                  stroke="#B7FF00"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashoffset}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-[22px] font-extrabold text-[#F4F7F2] tabular-nums leading-none">
                  {stats.goalPct}%
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div>
                <p className="text-[11px] font-medium text-[#A4AEA5]">Sessions</p>
                <p className="text-[20px] font-bold text-[#B7FF00] tabular-nums leading-tight">
                  {stats.sessionsThisWeek}
                  <span className="text-[#676D68] font-medium">
                    /{stats.targetSessions}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#A4AEA5]">Active days</p>
                <p className="text-[18px] font-bold text-[#F4F7F2] tabular-nums leading-tight">
                  {stats.activeDays}
                  <span className="text-[#676D68] text-[14px] font-medium">/7</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#A4AEA5]">Minutes</p>
                <p className="text-[18px] font-bold text-[#F4F7F2] tabular-nums leading-tight">
                  {stats.totalMinutesWeek}
                  <span className="ml-0.5 text-[12px] font-medium text-[#676D68]">
                    min
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* 2-column cumulative metric tiles */}
          <section className="grid grid-cols-2 gap-3">
            <div className="showup-surface p-4 space-y-1">
              <p className="text-[12px] font-semibold text-[#F4F7F2]">
                All-time check-ins
              </p>
              <p className="text-[32px] font-bold tracking-[-0.03em] text-[#F4F7F2] tabular-nums leading-tight">
                {stats.totalSessionsAllTime}
              </p>
              <p className="text-[11px] text-[#676D68]">
                Never resets
              </p>
            </div>

            <div className="showup-surface p-4 space-y-1">
              <p className="text-[12px] font-semibold text-[#F4F7F2]">
                Total time
              </p>
              <p className="text-[32px] font-bold tracking-[-0.03em] text-[#F4F7F2] tabular-nums leading-tight">
                {stats.totalMinutesAllTime}
                <span className="ml-0.5 text-[14px] font-semibold text-[#676D68]">
                  m
                </span>
              </p>
              <p className="text-[11px] text-[#676D68]">
                Cumulative total
              </p>
            </div>
          </section>

          {/* Clean vertical daily bar chart */}
          <section className="showup-surface p-4 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[14px] font-semibold text-[#F4F7F2]">
                Daily movement
              </h2>
              <span className="text-[12px] font-medium text-[#A4AEA5] tabular-nums">
                {formatMinutesLabel(stats.totalMinutesWeek)}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-[112px]">
              {stats.dayBars.map((day) => {
                const heightPct =
                  day.minutes > 0
                    ? Math.max(16, Math.round((day.minutes / stats.maxDayMins) * 100))
                    : 0;
                return (
                  <div
                    key={day.key}
                    className="flex h-full flex-col items-center gap-2"
                  >
                    <div className="relative flex w-full flex-1 items-end justify-center">
                      {/* Subtle track behind every bar */}
                      <div
                        className="absolute inset-y-0 w-[6px] rounded-full bg-white/[0.06]"
                        aria-hidden="true"
                      />
                      {day.minutes > 0 ? (
                        <div
                          className="relative z-10 w-[6px] rounded-full bg-[#B7FF00]"
                          style={{ height: `${heightPct}%` }}
                          title={`${day.minutes} min`}
                          aria-label={`${day.label}: ${day.minutes} minutes`}
                        />
                      ) : null}
                    </div>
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

          {/* Compact hairline-separated activity history */}
          <section className="space-y-1 pt-1">
            <h2 className="px-0.5 pb-1 text-[13px] font-semibold text-[#F4F7F2]">
              History
            </h2>

            {myActivities.length === 0 ? (
              <div className="border-t border-b border-white/[0.07] py-8 text-center space-y-4">
                <p className="text-sm text-[#A4AEA5]">
                  Your completed sessions will appear here.
                </p>
                <Link
                  href="/workout"
                  className="showup-btn-primary inline-flex w-full items-center justify-center gap-2 text-sm"
                >
                  <span>Log first session</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <ul className="-mx-5 divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
                {myActivities.map((act) => {
                  const Icon = ACTIVITY_ICONS[act.activity_type];
                  return (
                    <li key={act.id} className="px-5 py-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-[#A4AEA5]">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-[#F4F7F2] truncate">
                              {act.title}
                            </p>
                            <p className="text-[11px] text-[#676D68] truncate">
                              {formatRelativeTime(act.completed_at)}
                              {act.feeling
                                ? ` · ${FEELING_META[act.feeling].label.split(",")[0]}`
                                : ` · ${ACTIVITY_META[act.activity_type].label}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <span className="text-[15px] font-bold text-[#F4F7F2] tabular-nums">
                            {act.duration_minutes}m
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${act.title}`}
                            onClick={() =>
                              setConfirmDeleteId(
                                confirmDeleteId === act.id ? null : act.id
                              )
                            }
                            className="inline-flex size-9 items-center justify-center rounded-full text-[#676D68] hover:text-rose-300"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {confirmDeleteId === act.id ? (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              void deleteActivity(act.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] flex-1 rounded-[10px] border border-rose-400/35 bg-rose-500/15 text-xs font-semibold text-rose-100"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] flex-1 rounded-[10px] border border-white/10 text-xs font-semibold text-[#F4F7F2]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </motion.div>
      )}
    </AppShell>
  );
}
