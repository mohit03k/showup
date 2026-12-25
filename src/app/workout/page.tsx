"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Check,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useShowUp } from "@/components/ShowUpProvider";
import { ACTIVE_TIMER_STORAGE_KEY } from "@/lib/demo-data";
import { logActivitySchema } from "@/lib/schemas";
import type {
  ActiveTimerDraft,
  ActivityLog,
  ActivityType,
  Feeling,
  SessionMode,
} from "@/lib/types";
import {
  ACTIVITY_META,
  cn,
  FEELING_META,
  formatClock,
} from "@/lib/utils";

const ACTIVITY_OPTIONS: Array<{
  type: ActivityType;
  label: string;
}> = [
  { type: "walking", label: "Walk" },
  { type: "home", label: "Home" },
  { type: "gym", label: "Gym" },
  { type: "stretch", label: "Stretch" },
];

const QUICK_MINUTES = [5, 10, 15, 20, 30];

function WorkoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { squad, logActivity, preferences } = useShowUp();

  const initialType =
    (searchParams.get("type") as ActivityType) ||
    preferences?.preferred_activity ||
    "walking";
  const validInitialType: ActivityType = [
    "walking",
    "home",
    "gym",
    "stretch",
  ].includes(initialType)
    ? initialType
    : "walking";
  const initialMode: SessionMode =
    searchParams.get("mode") === "regular" ? "regular" : "short";
  const parsedDuration = Number(searchParams.get("duration"));
  const initialDuration =
    Number.isFinite(parsedDuration) && parsedDuration >= 1 && parsedDuration <= 120
      ? Math.round(parsedDuration)
      : initialMode === "short"
        ? ACTIVITY_META[validInitialType].shortMinutes
        : ACTIVITY_META[validInitialType].regularMinutes;
  const initialTitle =
    searchParams.get("title")?.trim() ||
    (initialMode === "short"
      ? ACTIVITY_META[validInitialType].shortTitle
      : ACTIVITY_META[validInitialType].regularTitle);

  const [tab, setTab] = useState<"timer" | "manual">("timer");
  const [activityType, setActivityType] = useState<ActivityType>(validInitialType);
  const [sessionMode, setSessionMode] = useState<SessionMode>(initialMode);
  const [title, setTitle] = useState(initialTitle);
  const [targetMinutes, setTargetMinutes] = useState(initialDuration);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const [step, setStep] = useState<"active" | "checkin" | "complete">("active");
  const [feeling, setFeeling] = useState<Feeling | null>("good");
  const [note, setNote] = useState("");
  const [shareWithSquad, setShareWithSquad] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [completedLog, setCompletedLog] = useState<ActivityLog | null>(null);

  useEffect(() => {
    if (searchParams.get("type") || searchParams.get("title")) return;
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(ACTIVE_TIMER_STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as ActiveTimerDraft;
      if (draft.elapsed_seconds > 0 || draft.is_running) {
        setActivityType(draft.activity_type);
        setTitle(draft.title);
        setSessionMode(draft.session_mode);
        setTargetMinutes(draft.target_minutes);
        let restoredElapsed = draft.elapsed_seconds;
        if (draft.is_running && draft.started_at_ms) {
          restoredElapsed += Math.floor((Date.now() - draft.started_at_ms) / 1000);
        }
        setElapsedSeconds(restoredElapsed);
        setIsRunning(draft.is_running);
      }
    } catch {
      // ignore invalid draft
    }
  }, [searchParams]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (step === "complete") {
      window.localStorage.removeItem(ACTIVE_TIMER_STORAGE_KEY);
      return;
    }
    const draft: ActiveTimerDraft = {
      activity_type: activityType,
      title,
      session_mode: sessionMode,
      target_minutes: targetMinutes,
      elapsed_seconds: elapsedSeconds,
      is_running: isRunning,
      started_at_ms: isRunning ? Date.now() : null,
    };
    window.localStorage.setItem(ACTIVE_TIMER_STORAGE_KEY, JSON.stringify(draft));
  }, [activityType, elapsedSeconds, isRunning, sessionMode, step, targetMinutes, title]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const progressRatio = useMemo(() => {
    const targetSec = Math.max(60, targetMinutes * 60);
    return Math.min(1, elapsedSeconds / targetSec);
  }, [elapsedSeconds, targetMinutes]);

  function handleSelectType(nextType: ActivityType) {
    setActivityType(nextType);
    const meta = ACTIVITY_META[nextType];
    if (sessionMode === "short") {
      setTitle(meta.shortTitle);
      setTargetMinutes(meta.shortMinutes);
    } else {
      setTitle(meta.regularTitle);
      setTargetMinutes(meta.regularMinutes);
    }
  }

  function handleProceedToCheckin() {
    setIsRunning(false);
    if (tab === "timer" && elapsedSeconds >= 60) {
      setTargetMinutes(Math.max(1, Math.round(elapsedSeconds / 60)));
    }
    setStep("checkin");
  }

  async function handleSaveWorkout(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsed = logActivitySchema.safeParse({
      activity_type: activityType,
      title: title.trim() || ACTIVITY_META[activityType].shortTitle,
      duration_minutes: targetMinutes,
      session_mode: targetMinutes <= 12 ? "short" : "regular",
      feeling,
      note: note.trim() || null,
      shared_with_squad: Boolean(squad) && shareWithSquad,
    });

    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Please check your workout details.";
      setFormError(msg);
      return;
    }

    setSaving(true);
    try {
      const saved = await logActivity({
        activity_type: parsed.data.activity_type,
        title: parsed.data.title,
        duration_minutes: parsed.data.duration_minutes,
        session_mode: parsed.data.session_mode,
        feeling: parsed.data.feeling ?? null,
        note: parsed.data.note ?? null,
        shared_with_squad: parsed.data.shared_with_squad,
      });
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(ACTIVE_TIMER_STORAGE_KEY);
      }
      setCompletedLog(saved);
      setStep("complete");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save your session."
      );
    } finally {
      setSaving(false);
    }
  }

  const circleRadius = 112;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference * (1 - progressRatio);

  if (step === "complete" && completedLog) {
    return (
      <AppShell showNav={false} hideHeader>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="flex min-h-[calc(100dvh-2rem)] flex-col justify-between py-12"
        >
          <div className="space-y-8 pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 22 }}
                className="inline-flex size-16 items-center justify-center rounded-full bg-[#B7FF00] text-[#101800]"
              >
                <Check className="size-8" strokeWidth={2.8} aria-hidden="true" />
              </motion.div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A4AEA5]">
                  Every rep moves you forward
                </p>
                <h1 className="text-[32px] font-bold tracking-[-0.035em] leading-tight text-[#F4F7F2]">
                  You showed up.
                </h1>
              </div>
            </div>

            {/* Crisp completion summary */}
            <div className="showup-surface divide-y divide-white/[0.07]">
              <div className="px-5 py-4">
                <p className="text-[16px] font-bold text-[#F4F7F2]">
                  {completedLog.title}
                </p>
                {completedLog.note ? (
                  <p className="mt-1 text-[13px] text-[#A4AEA5]">
                    {completedLog.note}
                  </p>
                ) : null}
              </div>
              <div className="grid grid-cols-3 divide-x divide-white/[0.07] px-2 py-3.5 text-center">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                    Duration
                  </p>
                  <p className="mt-0.5 text-[18px] font-bold text-[#F4F7F2] tabular-nums">
                    {completedLog.duration_minutes}m
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                    Type
                  </p>
                  <p className="mt-0.5 text-[15px] font-bold text-[#F4F7F2]">
                    {ACTIVITY_META[completedLog.activity_type].label.split(" ")[0]}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                    Mood
                  </p>
                  <p className="mt-0.5 text-[15px] font-bold text-[#F4F7F2]">
                    {completedLog.feeling
                      ? FEELING_META[completedLog.feeling].label.split(",")[0]
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-8">
            <Link
              href={completedLog.shared_with_squad && squad ? "/squad" : "/progress"}
              className="showup-btn-primary flex w-full items-center justify-center text-[15px]"
            >
              {completedLog.shared_with_squad && squad
                ? "View in squad"
                : "View progress"}
            </Link>
            <Link
              href="/"
              className="showup-btn-secondary flex w-full items-center justify-center text-sm"
            >
              Done
            </Link>
          </div>
        </motion.div>
      </AppShell>
    );
  }

  return (
    <AppShell showNav={false} hideHeader>
      <div className="flex min-h-[calc(100dvh-2rem)] flex-col pt-[calc(0.9rem+env(safe-area-inset-top))]">
        {/* Minimal top bar */}
        <div className="flex items-center justify-between gap-2 pb-4">
          <button
            type="button"
            onClick={() => {
              if (step === "checkin") {
                setStep("active");
              } else {
                router.push("/");
              }
            }}
            aria-label={step === "checkin" ? "Back to timer" : "Close workout"}
            className="inline-flex size-11 items-center justify-center rounded-full bg-white/[0.06] text-[#F4F7F2] transition-transform active:scale-95"
          >
            <X className="size-4" aria-hidden="true" />
          </button>

          {step === "active" ? (
            <div
              role="tablist"
              aria-label="Workout logging mode"
              className="showup-surface inline-flex rounded-full p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "timer"}
                onClick={() => setTab("timer")}
                className={cn(
                  "min-h-[34px] rounded-full px-4 text-xs font-semibold transition-colors",
                  tab === "timer"
                    ? "bg-white/[0.12] text-[#F4F7F2]"
                    : "text-[#676D68]"
                )}
              >
                Timer
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "manual"}
                onClick={() => {
                  setIsRunning(false);
                  setTab("manual");
                }}
                className={cn(
                  "min-h-[34px] rounded-full px-4 text-xs font-semibold transition-colors",
                  tab === "manual"
                    ? "bg-white/[0.12] text-[#F4F7F2]"
                    : "text-[#676D68]"
                )}
              >
                Manual
              </button>
            </div>
          ) : (
            <span className="text-[14px] font-semibold text-[#F4F7F2]">
              Check in
            </span>
          )}

          <div className="size-11" aria-hidden="true" />
        </div>

        {step === "active" ? (
          <div className="flex flex-1 flex-col justify-between pb-2">
            {/* Minimal underline activity selector */}
            <div className="flex items-center justify-center gap-6 border-b border-white/[0.07] pb-2">
              {ACTIVITY_OPTIONS.map((opt) => {
                const active = activityType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => handleSelectType(opt.type)}
                    className={cn(
                      "relative min-h-[38px] text-[13px] font-semibold transition-colors",
                      active ? "text-[#F4F7F2]" : "text-[#676D68] hover:text-[#A4AEA5]"
                    )}
                  >
                    {opt.label}
                    {active ? (
                      <motion.span
                        layoutId="workout-activity-indicator"
                        transition={{ type: "spring", stiffness: 500, damping: 38 }}
                        className="absolute -bottom-2 left-0 right-0 h-[2px] rounded-full bg-[#B7FF00]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {tab === "timer" ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 space-y-8">
                {/* Distraction-free giant tabular clock on bare near-black canvas */}
                <div className="relative flex size-[260px] items-center justify-center">
                  <svg className="size-[260px] -rotate-90" viewBox="0 0 260 260" aria-hidden="true">
                    <circle
                      cx="130"
                      cy="130"
                      r={circleRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="130"
                      cy="130"
                      r={circleRadius}
                      fill="none"
                      stroke="#B7FF00"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={circleCircumference}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center text-center">
                    <span className="text-[62px] font-bold leading-none tracking-[-0.04em] text-[#F4F7F2] tabular-nums">
                      {formatClock(elapsedSeconds)}
                    </span>
                    <span className="mt-2.5 text-[12px] font-medium text-[#A4AEA5] tabular-nums">
                      Target {targetMinutes} min
                    </span>
                  </div>
                </div>

                {/* Clean duration preset chips */}
                <div className="flex items-center justify-center gap-2">
                  {QUICK_MINUTES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setTargetMinutes(m);
                        setSessionMode(m <= 12 ? "short" : "regular");
                      }}
                      className={cn(
                        "min-h-[38px] min-w-[46px] rounded-full border px-3 text-xs font-semibold tabular-nums transition-colors",
                        targetMinutes === m
                          ? "border-white/30 bg-white/[0.1] text-[#F4F7F2]"
                          : "border-white/[0.06] text-[#676D68]"
                      )}
                    >
                      {m}m
                    </button>
                  ))}
                </div>

                {/* Circular media-style transport controls */}
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRunning(false);
                      setElapsedSeconds(0);
                    }}
                    disabled={elapsedSeconds === 0 && !isRunning}
                    aria-label="Reset timer"
                    className="inline-flex size-13 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#A4AEA5] disabled:opacity-35 transition-transform active:scale-95"
                  >
                    <RotateCcw className="size-4.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsRunning((r) => !r)}
                    aria-label={isRunning ? "Pause timer" : "Start timer"}
                    className="inline-flex size-[72px] items-center justify-center rounded-full bg-[#B7FF00] text-[#101800] transition-transform active:scale-95"
                  >
                    {isRunning ? (
                      <Pause className="size-6" fill="currentColor" aria-hidden="true" />
                    ) : (
                      <Play className="size-6 translate-x-0.5" fill="currentColor" aria-hidden="true" />
                    )}
                  </button>

                  <div className="size-13" aria-hidden="true" />
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center space-y-8 py-6">
                <div className="text-center space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#676D68]">
                    Duration
                  </p>
                  <div className="flex items-center justify-center gap-6">
                    <button
                      type="button"
                      aria-label="Decrease duration"
                      onClick={() => setTargetMinutes((m) => Math.max(1, m - 5))}
                      className="inline-flex size-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#F4F7F2] active:scale-95"
                    >
                      <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <div className="min-w-[120px]">
                      <span className="text-[64px] font-bold leading-none tracking-[-0.04em] text-[#F4F7F2] tabular-nums">
                        {targetMinutes}
                      </span>
                      <span className="ml-1 text-sm font-medium text-[#A4AEA5]">
                        min
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label="Increase duration"
                      onClick={() => setTargetMinutes((m) => Math.min(240, m + 5))}
                      className="inline-flex size-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#F4F7F2] active:scale-95"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex justify-center gap-2 pt-2">
                    {QUICK_MINUTES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTargetMinutes(m)}
                        className={cn(
                          "min-h-[38px] min-w-[46px] rounded-full border px-3 text-xs font-semibold tabular-nums",
                          targetMinutes === m
                            ? "border-white/30 bg-white/[0.1] text-[#F4F7F2]"
                            : "border-white/[0.06] text-[#676D68]"
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="workout-title"
                    className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
                  >
                    Session title
                  </label>
                  <input
                    id="workout-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={80}
                    placeholder="Quick walk around the block"
                    className="showup-input w-full px-4 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleProceedToCheckin}
              className="showup-btn-secondary w-full text-[15px]"
            >
              {tab === "timer" ? "Finish session" : "Continue"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveWorkout} className="flex flex-1 flex-col justify-between space-y-6 pb-2">
            <div className="space-y-5 pt-2">
              <div className="showup-surface divide-y divide-white/[0.07]">
                <div className="p-4">
                  <label
                    htmlFor="checkin-title"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
                  >
                    Session
                  </label>
                  <input
                    id="checkin-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={80}
                    className="w-full bg-transparent text-[18px] font-bold text-[#F4F7F2] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[12px] font-medium text-[#A4AEA5]">
                    Duration
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Subtract 1 minute"
                      onClick={() => setTargetMinutes((m) => Math.max(1, m - 1))}
                      className="inline-flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-[#F4F7F2]"
                    >
                      <Minus className="size-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-[54px] text-center text-[16px] font-bold text-[#F4F7F2] tabular-nums">
                      {targetMinutes} min
                    </span>
                    <button
                      type="button"
                      aria-label="Add 1 minute"
                      onClick={() => setTargetMinutes((m) => Math.min(240, m + 1))}
                      className="inline-flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-[#F4F7F2]"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                  How do you feel?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(FEELING_META) as Feeling[]).map((key) => {
                    const selected = feeling === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFeeling(selected ? null : key)}
                        className={cn(
                          "flex min-h-[46px] items-center gap-2 rounded-[14px] border px-3.5 text-left text-xs font-semibold transition-colors",
                          selected
                            ? "border-[#B7FF00] bg-[#B7FF00]/[0.08] text-[#F4F7F2]"
                            : "border-white/[0.09] bg-white/[0.03] text-[#A4AEA5]"
                        )}
                      >
                        <span aria-hidden="true">{FEELING_META[key].emoji}</span>
                        <span>{FEELING_META[key].label.split(",")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkin-note"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
                >
                  Note (optional)
                </label>
                <textarea
                  id="checkin-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={240}
                  placeholder="Almost skipped, glad I moved for 10 min."
                  className="showup-input w-full px-4 py-3 text-sm resize-none"
                />
              </div>

              {squad ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={shareWithSquad}
                  onClick={() => setShareWithSquad((v) => !v)}
                  className="flex min-h-[54px] w-full items-center justify-between gap-3 border-t border-b border-white/[0.08] py-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Users className="size-4 shrink-0 text-[#A4AEA5]" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#F4F7F2] truncate">
                      Share with {squad.name.replace(/\s*\(Demo\)\s*/i, "")}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors",
                      shareWithSquad ? "bg-[#B7FF00]" : "bg-white/15"
                    )}
                    aria-hidden="true"
                  >
                    <span
                      className={cn(
                        "inline-block size-5 transform rounded-full bg-[#050706] transition-transform mt-0.5",
                        shareWithSquad ? "translate-x-[22px]" : "translate-x-0.5"
                      )}
                    />
                  </span>
                </button>
              ) : null}

              {formError ? (
                <p role="alert" className="text-xs text-rose-300">
                  {formError}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="showup-btn-primary w-full text-[15px] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save check-in"}
            </button>
          </form>
        )}
      </div>
    </AppShell>
  );
}

export default function WorkoutPage() {
  return (
    <Suspense
      fallback={
        <AppShell showNav={false} hideHeader>
          <div className="py-12 text-center text-sm text-[#A4AEA5]">
            Loading session...
          </div>
        </AppShell>
      }
    >
      <WorkoutContent />
    </Suspense>
  );
}
