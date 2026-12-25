"use client";

import React, { useEffect, useState } from "react";
import { Check, Database, RotateCcw } from "lucide-react";
import { Sheet } from "./Sheet";
import { useShowUp } from "./ShowUpProvider";
import { onboardingSchema } from "@/lib/schemas";
import type { ExperienceLevel, PreferredActivity } from "@/lib/types";
import { cn, EXPERIENCE_LABELS } from "@/lib/utils";

const TIME_OPTIONS = [5, 10, 15, 20, 30, 45];
const GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

export function ProfileSheet() {
  const {
    profileOpen,
    setProfileOpen,
    profile,
    preferences,
    updatePreferences,
    mode,
    supabaseAvailable,
    switchMode,
    resetDemo,
  } = useShowUp();

  const [displayName, setDisplayName] = useState("");
  const [experience, setExperience] = useState<ExperienceLevel>("beginner");
  const [activity, setActivity] = useState<PreferredActivity>("walking");
  const [availableMinutes, setAvailableMinutes] = useState(15);
  const [weeklyGoal, setWeeklyGoal] = useState(3);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (profileOpen && profile && preferences) {
      setDisplayName(profile.display_name);
      setExperience(preferences.experience_level);
      setActivity(preferences.preferred_activity);
      setAvailableMinutes(preferences.available_minutes);
      setWeeklyGoal(preferences.weekly_goal_sessions);
      setSavedNotice(false);
      setFieldError(null);
      setConfirmReset(false);
    }
  }, [preferences, profile, profileOpen]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);
    setSavedNotice(false);

    const parsed = onboardingSchema.safeParse({
      display_name: displayName,
      experience_level: experience,
      preferred_activity: activity,
      available_minutes: availableMinutes,
      weekly_goal_sessions: weeklyGoal,
    });

    if (!parsed.success) {
      const msg =
        parsed.error.flatten().fieldErrors.display_name?.[0] ??
        "Please check your profile settings.";
      setFieldError(msg);
      return;
    }

    setSaving(true);
    try {
      await updatePreferences(parsed.data);
      setSavedNotice(true);
    } catch (err) {
      setFieldError(
        err instanceof Error ? err.message : "Could not save changes."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={profileOpen}
      onOpenChange={setProfileOpen}
      title="Profile"
      description="Tune your preferences anytime. No streak resets."
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <label
            htmlFor="profile-name"
            className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
          >
            Display name
          </label>
          <input
            id="profile-name"
            type="text"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setSavedNotice(false);
            }}
            maxLength={40}
            className="showup-input w-full px-4 text-sm"
            aria-invalid={Boolean(fieldError)}
          />
          {fieldError ? (
            <p role="alert" className="mt-1.5 text-xs text-rose-300">
              {fieldError}
            </p>
          ) : null}
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Experience
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(EXPERIENCE_LABELS) as ExperienceLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setExperience(lvl);
                  setSavedNotice(false);
                }}
                className={cn(
                  "min-h-[44px] rounded-[12px] border px-3 text-xs font-semibold transition-colors",
                  experience === lvl
                    ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                    : "border-white/[0.08] bg-white/[0.02] text-[#A4AEA5]"
                )}
              >
                {EXPERIENCE_LABELS[lvl]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Preferred activity
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "walking", label: "Walking" },
                { value: "home", label: "Home" },
                { value: "gym", label: "Gym" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setActivity(item.value);
                  setSavedNotice(false);
                }}
                className={cn(
                  "min-h-[44px] rounded-[12px] border text-sm font-semibold transition-colors",
                  activity === item.value
                    ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                    : "border-white/[0.08] bg-white/[0.02] text-[#A4AEA5]"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
            Available time
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {TIME_OPTIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setAvailableMinutes(mins);
                  setSavedNotice(false);
                }}
                className={cn(
                  "min-h-[42px] rounded-[11px] border text-xs font-semibold tabular-nums",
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
          <div className="grid grid-cols-7 gap-1.5">
            {GOAL_OPTIONS.map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => {
                  setWeeklyGoal(goal);
                  setSavedNotice(false);
                }}
                className={cn(
                  "min-h-[42px] rounded-[11px] border text-xs font-semibold tabular-nums",
                  weeklyGoal === goal
                    ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                    : "border-white/[0.08] bg-white/[0.02] text-[#A4AEA5]"
                )}
              >
                {goal}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="showup-btn-primary flex w-full items-center justify-center gap-2 text-sm disabled:opacity-60"
        >
          {savedNotice ? (
            <>
              <Check className="size-4" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <span>{saving ? "Saving..." : "Save changes"}</span>
          )}
        </button>

        <div className="border-t border-white/[0.08] pt-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-semibold text-[#F4F7F2]">
              <Database className="size-3.5 text-[#A4AEA5]" aria-hidden="true" />
              Data source
            </span>
            <span className="text-[#676D68]">
              {mode === "demo" ? "Demo (local)" : "Live (Supabase)"}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#676D68]">
            {mode === "demo"
              ? "Exploring isolated sample squad data stored only on this browser."
              : "Connected to your anonymous Supabase session with real-time squad sync."}
          </p>

          {supabaseAvailable ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void switchMode("live")}
                className={cn(
                  "min-h-[42px] rounded-[12px] border text-xs font-semibold",
                  mode === "live"
                    ? "border-white/30 bg-white/[0.08] text-[#F4F7F2]"
                    : "border-white/[0.08] text-[#676D68]"
                )}
              >
                Live
              </button>
              <button
                type="button"
                onClick={() => void switchMode("demo")}
                className={cn(
                  "min-h-[42px] rounded-[12px] border text-xs font-semibold",
                  mode === "demo"
                    ? "border-white/30 bg-white/[0.08] text-[#F4F7F2]"
                    : "border-white/[0.08] text-[#676D68]"
                )}
              >
                Demo
              </button>
            </div>
          ) : null}

          {mode === "demo" ? (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemo();
                    setConfirmReset(false);
                    setProfileOpen(false);
                  }}
                  className="min-h-[42px] flex-1 rounded-[12px] border border-rose-400/35 bg-rose-500/15 text-xs font-semibold text-rose-100"
                >
                  Reset data
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[42px] flex-1 rounded-[12px] border border-white/10 text-xs font-semibold text-[#F4F7F2]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[12px] border border-white/[0.08] text-xs font-medium text-[#A4AEA5] hover:text-[#F4F7F2]"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset sample demo data</span>
              </button>
            )
          ) : null}
        </div>
      </form>
    </Sheet>
  );
}
