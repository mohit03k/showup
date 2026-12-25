"use client";

import React, { useState } from "react";
import { ArrowRight, Footprints, Dumbbell, Home } from "lucide-react";
import { Sheet } from "./Sheet";
import { useShowUp } from "./ShowUpProvider";
import { onboardingSchema } from "@/lib/schemas";
import type { ExperienceLevel, PreferredActivity } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXPERIENCE_OPTIONS: Array<{
  value: ExperienceLevel;
  label: string;
  sub: string;
}> = [
  { value: "just_starting", label: "Just starting", sub: "Brand new to moving" },
  { value: "beginner", label: "Beginner", sub: "Building a rhythm" },
  { value: "returning", label: "Coming back", sub: "After a break" },
  { value: "consistent", label: "Steady", sub: "Moving with friends" },
];

const ACTIVITY_OPTIONS: Array<{
  value: PreferredActivity;
  label: string;
  icon: typeof Footprints;
}> = [
  { value: "walking", label: "Walking", icon: Footprints },
  { value: "home", label: "Home", icon: Home },
  { value: "gym", label: "Gym", icon: Dumbbell },
];

const TIME_OPTIONS = [5, 10, 15, 20, 30];
const GOAL_OPTIONS = [2, 3, 4, 5];

export function OnboardingSheet() {
  const {
    onboardingOpen,
    setOnboardingOpen,
    completeOnboarding,
    skipOnboarding,
    mode,
  } = useShowUp();

  const [displayName, setDisplayName] = useState("");
  const [experience, setExperience] = useState<ExperienceLevel>("beginner");
  const [activity, setActivity] = useState<PreferredActivity>("walking");
  const [availableMinutes, setAvailableMinutes] = useState(15);
  const [weeklyGoal, setWeeklyGoal] = useState(3);
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);

    const parsed = onboardingSchema.safeParse({
      display_name: displayName.trim() || "You",
      experience_level: experience,
      preferred_activity: activity,
      available_minutes: availableMinutes,
      weekly_goal_sessions: weeklyGoal,
    });

    if (!parsed.success) {
      const first =
        parsed.error.flatten().fieldErrors.display_name?.[0] ??
        "Please check your selections.";
      setFieldError(first);
      return;
    }

    setSaving(true);
    try {
      await completeOnboarding(parsed.data);
    } catch (err) {
      setFieldError(
        err instanceof Error ? err.message : "Could not save your setup."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={onboardingOpen}
      onOpenChange={(next) => {
        if (!next) {
          void skipOnboarding();
        } else {
          setOnboardingOpen(true);
        }
      }}
      title="Set up your pace"
      description="Takes 20 seconds. No email, no pressure — skip anytime."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {mode === "demo" ? (
          <p className="text-xs text-[#676D68]">
            Demo mode uses isolated sample squad data stored only on this device.
          </p>
        ) : null}

        <div>
          <label
            htmlFor="onboard-name"
            className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
          >
            Display name
          </label>
          <input
            id="onboard-name"
            type="text"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            placeholder="First name or nickname"
            maxLength={40}
            className="showup-input w-full px-4 text-sm"
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? "onboard-error" : undefined}
          />
          {fieldError ? (
            <p id="onboard-error" role="alert" className="mt-1.5 text-xs text-rose-300">
              {fieldError}
            </p>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Experience
          </p>
          <div className="grid grid-cols-2 gap-2">
            {EXPERIENCE_OPTIONS.map((opt) => {
              const selected = experience === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setExperience(opt.value)}
                  className={cn(
                    "flex min-h-[56px] flex-col items-start justify-center rounded-[14px] border px-3.5 py-2 text-left transition-colors",
                    selected
                      ? "border-[#B7FF00] bg-white/[0.06]"
                      : "border-white/[0.09] bg-white/[0.02]"
                  )}
                >
                  <span className="text-[13px] font-semibold text-[#F4F7F2]">
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-[#676D68]">{opt.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Preferred movement
          </p>
          <div className="grid grid-cols-3 gap-2">
            {ACTIVITY_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = activity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setActivity(opt.value)}
                  className={cn(
                    "flex min-h-[62px] flex-col items-center justify-center gap-1.5 rounded-[14px] border px-2 py-2.5 text-xs font-semibold transition-colors",
                    selected
                      ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                      : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                  )}
                >
                  <Icon
                    className={cn("size-4", selected ? "text-[#B7FF00]" : "text-[#A4AEA5]")}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Free time
          </p>
          <div className="flex gap-2">
            {TIME_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setAvailableMinutes(mins)}
                className={cn(
                  "flex min-h-[44px] flex-1 items-center justify-center rounded-[12px] border text-sm font-semibold tabular-nums transition-colors",
                  availableMinutes === mins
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
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Weekly goal
          </p>
          <div className="flex gap-2">
            {GOAL_OPTIONS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setWeeklyGoal(goal)}
                className={cn(
                  "flex min-h-[44px] flex-1 items-center justify-center rounded-[12px] border text-sm font-semibold tabular-nums transition-colors",
                  weeklyGoal === goal
                    ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                    : "border-white/[0.08] bg-white/[0.02] text-[#A4AEA5]"
                )}
              >
                {goal}x
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="showup-btn-primary flex w-full items-center justify-center gap-2 px-5 text-sm disabled:opacity-60"
          >
            <span>{saving ? "Saving..." : "Start moving"}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => void skipOnboarding()}
            className="min-h-[44px] w-full text-xs font-semibold text-[#A4AEA5] hover:text-[#F4F7F2]"
          >
            Skip for now
          </button>
        </div>
      </form>
    </Sheet>
  );
}
