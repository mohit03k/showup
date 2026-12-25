"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Cpu,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Sheet } from "./Sheet";
import { useShowUp } from "./ShowUpProvider";
import type { ComebackResponse, EnergyState } from "@/lib/types";
import { cn, getWeekStartISO } from "@/lib/utils";

const ENERGY_OPTIONS: Array<{
  value: EnergyState;
  label: string;
  sub: string;
}> = [
  { value: "tired", label: "Tired", sub: "Low battery" },
  { value: "busy", label: "Busy", sub: "Short window" },
  { value: "unmotivated", label: "Unmotivated", sub: "Hard to start" },
  { value: "sore", label: "Sore", sub: "Need gentle" },
];

const TIME_CHIPS = [5, 10, 15, 20];

export function ComebackSheet() {
  const router = useRouter();
  const { comebackOpen, setComebackOpen, preferences, myActivities, profile } =
    useShowUp();

  const [energy, setEnergy] = useState<EnergyState>("tired");
  const [minutes, setMinutes] = useState<number>(10);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComebackResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const weekSummary = useMemo(() => {
    const weekStart = getWeekStartISO();
    const completedThisWeek = myActivities.filter(
      (a) => getWeekStartISO(new Date(a.completed_at)) === weekStart
    ).length;

    const latest = myActivities[0];
    const daysSinceLast = latest
      ? Math.max(
          0,
          Math.floor(
            (Date.now() - new Date(latest.completed_at).getTime()) /
              (24 * 3600 * 1000)
          )
        )
      : null;

    return {
      completedThisWeek,
      daysSinceLast,
      recentTypes: myActivities.slice(0, 5).map((a) => a.activity_type),
    };
  }, [myActivities]);

  async function requestComeback() {
    setLoading(true);
    setApiError(null);

    try {
      const response = await fetch("/api/comeback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          energy_level: energy,
          available_minutes: minutes,
          preferred_activity: preferences?.preferred_activity ?? "walking",
          weekly_goal_sessions: preferences?.weekly_goal_sessions ?? 3,
          completed_this_week: weekSummary.completedThisWeek,
          days_since_last_activity: weekSummary.daysSinceLast,
          recent_activity_types: weekSummary.recentTypes,
          user_note: note.trim() || undefined,
          display_name: profile?.display_name ?? undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not get a suggestion right now.");
      }

      setResult(data as ComebackResponse);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Network issue — please try again in a second."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleStartSuggested() {
    if (!result) return;
    const rec = result.recommendation;
    setComebackOpen(false);
    const params = new URLSearchParams({
      type: rec.activity_type,
      mode: rec.session_mode,
      duration: String(rec.duration_minutes),
      title: rec.title,
    });
    router.push(`/workout?${params.toString()}`);
  }

  return (
    <Sheet
      open={comebackOpen}
      onOpenChange={setComebackOpen}
      title="Adjust today"
      description="Get one calm, realistic next step for how you feel right now."
    >
      {!result ? (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              Energy
            </p>
            <div className="grid grid-cols-2 gap-2">
              {ENERGY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEnergy(opt.value)}
                  className={cn(
                    "flex min-h-[56px] flex-col items-start justify-center rounded-[14px] border px-3.5 py-2 text-left transition-colors",
                    energy === opt.value
                      ? "border-[#B7FF00] bg-white/[0.06]"
                      : "border-white/[0.08] bg-white/[0.02]"
                  )}
                >
                  <span className="text-[13px] font-semibold text-[#F4F7F2]">
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-[#676D68]">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              Available time
            </p>
            <div className="grid grid-cols-4 gap-2">
              {TIME_CHIPS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMinutes(mins)}
                  className={cn(
                    "min-h-[44px] rounded-[12px] border text-sm font-semibold tabular-nums transition-colors",
                    minutes === mins
                      ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                      : "border-white/[0.08] bg-white/[0.02] text-[#A4AEA5]"
                  )}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="comeback-note"
              className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
            >
              Context (optional)
            </label>
            <input
              id="comeback-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              placeholder="Long day, staying indoors"
              className="showup-input w-full px-4 text-sm"
            />
          </div>

          {apiError ? (
            <p role="alert" className="text-xs text-rose-300">
              {apiError}
            </p>
          ) : null}

          <button
            type="button"
            disabled={loading}
            onClick={() => void requestComeback()}
            className="showup-btn-primary flex w-full items-center justify-center gap-2 text-sm disabled:opacity-60"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            <span>{loading ? "Thinking..." : "Suggest next step"}</span>
          </button>

          <p className="text-center text-[11px] text-[#676D68]">
            Safe, beginner-friendly movement ideas only.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#A4AEA5]">
              {result.source === "gemini" ? (
                <>
                  <Cpu className="size-3.5 text-[#B7FF00]" aria-hidden="true" />
                  <span className="text-[#F4F7F2]">Live Gemini AI</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  <span>Rule-based Fallback</span>
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => setResult(null)}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#A4AEA5] hover:text-[#F4F7F2]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Adjust</span>
            </button>
          </div>

          {result.notice ? (
            <p className="text-[11px] leading-relaxed text-[#676D68]">
              {result.notice}
            </p>
          ) : null}

          <div className="showup-surface divide-y divide-white/[0.07]">
            <div className="p-4 space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#F4F7F2]">
                  {result.recommendation.title}
                </h3>
                <span className="shrink-0 text-[15px] font-bold text-[#B7FF00] tabular-nums">
                  {result.recommendation.duration_minutes}m
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#F4F7F2]/85 text-pretty">
                {result.recommendation.encouragement}
              </p>
            </div>

            <ol className="divide-y divide-white/[0.06] px-4 py-1">
              {result.recommendation.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 py-3 text-[13px] text-[#F4F7F2]"
                >
                  <span className="text-xs font-bold text-[#676D68] tabular-nums pt-0.5">
                    0{idx + 1}
                  </span>
                  <span className="leading-snug">{step}</span>
                </li>
              ))}
            </ol>

            <p className="px-4 py-3 text-[12px] text-[#A4AEA5]">
              <span className="font-semibold text-[#F4F7F2]">Lighter option: </span>
              {result.recommendation.alternative_option}
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartSuggested}
            className="showup-btn-primary flex w-full items-center justify-center gap-2 text-sm"
          >
            <span>Start {result.recommendation.duration_minutes}-min session</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </Sheet>
  );
}
