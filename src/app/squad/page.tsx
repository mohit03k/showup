"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  Check,
  ChevronRight,
  Coffee,
  Copy,
  Dumbbell,
  Footprints,
  Home,
  Info,
  LogOut,
  Plus,
  Share2,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Sheet } from "@/components/Sheet";
import {
  computePactLedger,
  DEFAULT_PACT_CONFIG,
  loadSquadPact,
  saveSquadPact,
  SquadPactSheet,
  type SquadPactConfig,
} from "@/components/SquadPactSheet";
import { SquadPingSection } from "@/components/SquadPingSection";
import { SquadRecapSheet } from "@/components/SquadRecapSheet";
import { useShowUp } from "@/components/ShowUpProvider";
import { createSquadSchema, joinSquadSchema } from "@/lib/schemas";
import type { ReactionKey } from "@/lib/types";
import {
  ACTIVITY_META,
  cn,
  FEELING_META,
  formatRelativeTime,
  getWeekStartISO,
  REACTION_META,
} from "@/lib/utils";

const REACTION_KEYS: ReactionKey[] = ["clap", "fire", "flex", "sparkle"];

const ACTIVITY_ICONS = {
  walking: Footprints,
  home: Home,
  gym: Dumbbell,
  stretch: Sparkles,
};

function SquadContent() {
  const searchParams = useSearchParams();
  const {
    ready,
    mode,
    profile,
    squad,
    members,
    squadFeed,
    createSquad,
    joinSquadByCode,
    leaveSquad,
    toggleReaction,
    pendingJoinCode,
    clearPendingJoinCode,
  } = useShowUp();

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [pactOpen, setPactOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [pactConfig, setPactConfig] = useState<SquadPactConfig>(DEFAULT_PACT_CONFIG);

  const [squadName, setSquadName] = useState("");
  const [squadGoal, setSquadGoal] = useState(12);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<"code" | "link" | null>(null);

  useEffect(() => {
    const paramCode = searchParams.get("join") ?? pendingJoinCode;
    if (paramCode && ready) {
      setInviteCodeInput(paramCode.toUpperCase());
      setJoinOpen(true);
      clearPendingJoinCode();
    }
  }, [clearPendingJoinCode, pendingJoinCode, ready, searchParams]);

  useEffect(() => {
    if (squad?.id) {
      setPactConfig(loadSquadPact(squad.id));
    }
  }, [squad?.id]);

  function handleUpdatePactConfig(next: SquadPactConfig) {
    setPactConfig(next);
    if (squad?.id) {
      saveSquadPact(squad.id, next);
    }
  }

  const pactLedger = useMemo(
    () => computePactLedger(pactConfig, members, squadFeed),
    [members, pactConfig, squadFeed]
  );

  const weeklySquadProgress = useMemo(() => {
    const weekStart = getWeekStartISO();
    const sharedThisWeek = squadFeed.filter(
      (a) => getWeekStartISO(new Date(a.completed_at)) === weekStart
    );
    const totalGoal = squad?.weekly_goal_sessions ?? 10;
    const pct = Math.min(100, Math.round((sharedThisWeek.length / totalGoal) * 100));
    const totalMinutes = sharedThisWeek.reduce(
      (sum, a) => sum + a.duration_minutes,
      0
    );
    return {
      count: sharedThisWeek.length,
      goal: totalGoal,
      pct,
      totalMinutes,
    };
  }, [squad?.weekly_goal_sessions, squadFeed]);

  async function handleCreateSquad(e: React.FormEvent) {
    e.preventDefault();
    setSheetError(null);
    const parsed = createSquadSchema.safeParse({
      name: squadName,
      weekly_goal_sessions: squadGoal,
    });
    if (!parsed.success) {
      setSheetError(
        parsed.error.flatten().fieldErrors.name?.[0] ?? "Enter a valid squad name."
      );
      return;
    }

    setSubmitting(true);
    try {
      await createSquad(parsed.data.name, parsed.data.weekly_goal_sessions);
      setCreateOpen(false);
      setSquadName("");
    } catch (err) {
      setSheetError(
        err instanceof Error ? err.message : "Could not create squad."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleJoinSquad(e: React.FormEvent) {
    e.preventDefault();
    setSheetError(null);
    const parsed = joinSquadSchema.safeParse({ code: inviteCodeInput });
    if (!parsed.success) {
      setSheetError(
        parsed.error.flatten().fieldErrors.code?.[0] ?? "Enter a valid code."
      );
      return;
    }

    setSubmitting(true);
    try {
      await joinSquadByCode(parsed.data.code);
      setJoinOpen(false);
      setInviteCodeInput("");
    } catch (err) {
      setSheetError(
        err instanceof Error ? err.message : "Could not join squad."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyInvite(type: "code" | "link") {
    if (!squad) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const shareUrl = `${origin}/squad?join=${encodeURIComponent(squad.invite_code)}`;
    const textToCopy = type === "code" ? squad.invite_code : shareUrl;

    try {
      if (type === "link" && typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `Join ${squad.name} on ShowUp`,
          text: `Let's show up together — no pressure, just progress. Code: ${squad.invite_code}`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(textToCopy);
      setCopiedState(type);
      window.setTimeout(() => setCopiedState(null), 2000);
    } catch {
      setCopiedState(type);
      window.setTimeout(() => setCopiedState(null), 2000);
    }
  }

  const displaySquadName = squad
    ? squad.name.replace(/\s*\(Demo\)\s*/i, "")
    : "Squad";

  return (
    <AppShell
      eyebrow={squad ? `${members.length} members · private circle` : "Private circle"}
      title={displaySquadName}
      headerAction={
        <div className="flex items-center gap-1.5">
          {squad ? (
            <>
              <button
                type="button"
                onClick={() => setRecapOpen(true)}
                className="showup-pill-action inline-flex items-center gap-1 px-3.5 text-xs"
              >
                <span>Recap</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInvite("link")}
                aria-label="Share squad invite link"
                className="inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#F4F7F2] transition-transform active:scale-95"
              >
                {copiedState === "link" ? (
                  <Check className="size-4 text-[#B7FF00]" aria-hidden="true" />
                ) : (
                  <Share2 className="size-4" aria-hidden="true" />
                )}
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            aria-label="How squads work"
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#A4AEA5] transition-transform active:scale-95 hover:text-[#F4F7F2]"
          >
            <Info className="size-4" aria-hidden="true" />
          </button>
        </div>
      }
    >
      {!ready ? (
        <PageSkeleton />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="space-y-5"
        >
          {!squad ? (
            <section className="space-y-5">
              <div className="relative h-56 w-full overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0E1410]">
                <Image
                  src="/images/squad-walk.jpg"
                  alt="Two friends walking together along a park path at dusk"
                  fill
                  sizes="(max-width: 430px) 100vw, 430px"
                  className="object-cover object-center opacity-85"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#050706] via-[#050706]/35 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-4 left-4 right-4">
                  <h2 className="text-[22px] font-bold tracking-[-0.03em] text-[#F4F7F2]">
                    No leaderboards. Just backup.
                  </h2>
                  <p className="mt-1 text-[13px] text-[#F4F7F2]/75 text-pretty">
                    Create a small private circle and celebrate showing up together.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSheetError(null);
                    setCreateOpen(true);
                  }}
                  className="showup-btn-primary flex w-full items-center justify-center gap-2 text-[15px]"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Create a squad</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetError(null);
                    setJoinOpen(true);
                  }}
                  className="showup-btn-secondary flex w-full items-center justify-center gap-2 text-sm"
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  <span>Join with invite code</span>
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Horizontal members row */}
              <section className="flex gap-4 overflow-x-auto pb-1 pt-0.5">
                {members.map((member) => (
                  <div
                    key={member.user_id}
                    className="flex w-14 shrink-0 flex-col items-center text-center gap-1.5"
                  >
                    <Avatar
                      initials={member.avatar_initials}
                      color={member.avatar_color}
                      size="md"
                      ringActive={member.checked_in_today}
                    />
                    <span className="w-full truncate text-[12px] font-semibold text-[#F4F7F2]">
                      {member.is_current_user ? "You" : member.display_name}
                    </span>
                  </div>
                ))}
              </section>

              {/* Quiet inline shared weekly goal strip */}
              <section className="showup-surface px-4 py-3.5 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[20px] font-extrabold tracking-tight text-[#F4F7F2] tabular-nums">
                      {weeklySquadProgress.count}
                      <span className="text-[14px] font-medium text-[#676D68]">
                        /{weeklySquadProgress.goal}
                      </span>
                    </span>
                    <span className="text-[12px] text-[#A4AEA5]">
                      shared check-ins
                    </span>
                  </div>
                  <span className="text-[12px] font-semibold text-[#A4AEA5] tabular-nums">
                    {weeklySquadProgress.totalMinutes}m this week
                  </span>
                </div>

                <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#B7FF00]"
                    style={{ width: `${weeklySquadProgress.pct}%` }}
                    role="progressbar"
                    aria-valuenow={weeklySquadProgress.count}
                    aria-valuemin={0}
                    aria-valuemax={weeklySquadProgress.goal}
                    aria-label="Squad weekly progress"
                  />
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-white/[0.06] text-[12px]">
                  <span className="text-[#676D68]">
                    Invite code{" "}
                    <span className="ml-1 font-mono font-semibold tracking-wider text-[#F4F7F2]">
                      {squad.invite_code}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyInvite("code")}
                    className="inline-flex min-h-[36px] items-center gap-1.5 px-1 font-semibold text-[#F4F7F2] hover:text-[#B7FF00] transition-colors"
                  >
                    {copiedState === "code" ? (
                      <>
                        <Check className="size-3.5 text-[#B7FF00]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5 text-[#A4AEA5]" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Opt-in Squad Pact / Coffee Fund row */}
                <button
                  type="button"
                  onClick={() => setPactOpen(true)}
                  className="flex min-h-[40px] w-full items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[12px] text-left transition-opacity active:opacity-75"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Coffee
                      className={cn(
                        "size-3.5 shrink-0",
                        pactConfig.enabled ? "text-[#B7FF00]" : "text-[#A4AEA5]"
                      )}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[#F4F7F2] truncate">
                      {pactConfig.label}
                    </span>
                    <span className="text-[#A4AEA5] truncate">
                      {pactConfig.enabled
                        ? `· ₹${pactLedger.totalPot} pot`
                        : "· Optional pact"}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#A4AEA5]">
                    {pactConfig.enabled ? "View" : "Off"}
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </span>
                </button>
              </section>

              {/* Virtual body-doubling: Join Me ping */}
              <SquadPingSection
                squadId={squad.id}
                isDemo={mode === "demo"}
                currentUserId={profile?.id ?? "demo-user-you"}
                currentUserName={profile?.display_name ?? "You"}
                members={members}
              />

              {/* Editorial edge-to-edge social feed (hairline dividers) */}
              <section className="space-y-1">
                <div className="flex items-center justify-between pb-1">
                  <h2 className="text-[13px] font-semibold text-[#F4F7F2]">
                    Activity feed
                  </h2>
                  {mode === "demo" ? (
                    <span className="text-[11px] text-[#676D68]">
                      Sample friends
                    </span>
                  ) : null}
                </div>

                {squadFeed.length === 0 ? (
                  <div className="border-t border-b border-white/[0.07] py-10 text-center space-y-1.5">
                    <p className="text-sm font-semibold text-[#F4F7F2]">
                      No shared check-ins yet
                    </p>
                    <p className="text-xs text-[#A4AEA5]">
                      Log a short session and share it to start the feed.
                    </p>
                  </div>
                ) : (
                  <ul className="-mx-5 divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
                    {squadFeed.map((item, idx) => {
                      const rxList = item.reactions ?? [];
                      const ActivityIcon = ACTIVITY_ICONS[item.activity_type];
                      const showFeaturedPhoto = idx === 0 && item.activity_type === "walking";

                      return (
                        <li key={item.id} className="px-5 py-4 space-y-3">
                          {/* Author header */}
                          <div className="flex items-center gap-3">
                            <Avatar
                              initials={item.author_initials ?? "FR"}
                              color={item.author_color ?? "#CBD6CE"}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-semibold text-[#F4F7F2] truncate leading-tight">
                                {item.user_id === profile?.id
                                  ? "You"
                                  : item.author_name ?? "Friend"}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#676D68]">
                                <ActivityIcon className="size-3" aria-hidden="true" />
                                <span>{ACTIVITY_META[item.activity_type].label}</span>
                                <span>·</span>
                                <span>{formatRelativeTime(item.completed_at)}</span>
                              </p>
                            </div>
                          </div>

                          {/* Title & inline stat strip */}
                          <div className="space-y-2.5">
                            <h3 className="text-[17px] font-bold tracking-[-0.02em] text-[#F4F7F2] leading-snug">
                              {item.title}
                            </h3>

                            <div className="grid grid-cols-3 gap-3 max-w-[300px]">
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                                  Time
                                </p>
                                <p className="mt-0.5 text-[15px] font-bold text-[#F4F7F2] tabular-nums">
                                  {item.duration_minutes} min
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                                  Pace
                                </p>
                                <p className="mt-0.5 text-[15px] font-bold text-[#F4F7F2] capitalize">
                                  {item.session_mode}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-medium uppercase tracking-wider text-[#676D68]">
                                  Mood
                                </p>
                                <p className="mt-0.5 text-[15px] font-bold text-[#F4F7F2] truncate">
                                  {item.feeling ? FEELING_META[item.feeling].label.split(",")[0] : "—"}
                                </p>
                              </div>
                            </div>

                            {item.note ? (
                              <p className="text-[13px] leading-relaxed text-[#A4AEA5] text-pretty">
                                {item.note}
                              </p>
                            ) : null}

                            {showFeaturedPhoto ? (
                              <div className="relative h-36 w-full overflow-hidden rounded-[14px] border border-white/[0.06] bg-[#0E1410]">
                                <Image
                                  src="/images/squad-walk.jpg"
                                  alt="Evening walk along a quiet park path"
                                  fill
                                  sizes="(max-width: 430px) 100vw, 430px"
                                  className="object-cover object-center opacity-85"
                                />
                              </div>
                            ) : null}
                          </div>

                          {/* Minimal reaction bar */}
                          <div className="flex items-center gap-1.5 pt-0.5">
                            {REACTION_KEYS.map((key) => {
                              const count = rxList.filter(
                                (r) => r.emoji_key === key
                              ).length;
                              const reacted = rxList.some(
                                (r) =>
                                  r.emoji_key === key &&
                                  r.user_id === profile?.id
                              );
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  aria-label={`${REACTION_META[key].label}${
                                    count > 0 ? `, ${count}` : ""
                                  }`}
                                  aria-pressed={reacted}
                                  onClick={() => void toggleReaction(item.id, key)}
                                  className={cn(
                                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold tabular-nums transition-transform active:scale-95",
                                    reacted
                                      ? "border-[#B7FF00]/50 bg-[#B7FF00]/[0.08] text-[#B7FF00]"
                                      : "border-white/[0.07] bg-white/[0.03] text-[#A4AEA5] hover:text-[#F4F7F2]"
                                  )}
                                >
                                  <span aria-hidden="true">
                                    {REACTION_META[key].emoji}
                                  </span>
                                  {count > 0 ? <span>{count}</span> : null}
                                </button>
                              );
                            })}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Quiet secondary management links */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSheetError(null);
                    setJoinOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-[#A4AEA5] hover:text-[#F4F7F2]"
                >
                  <UserPlus className="size-3.5" aria-hidden="true" />
                  <span>Join another squad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveConfirmOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-[#676D68] hover:text-rose-300"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  <span>Leave</span>
                </button>
              </div>
            </>
          )}
        </motion.div>
      )}

      {/* Create Squad Sheet */}
      <Sheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a squad"
        description="Share the 6-character code with a few friends."
      >
        <form onSubmit={handleCreateSquad} className="space-y-4">
          <div>
            <label
              htmlFor="squad-name-input"
              className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
            >
              Squad name
            </label>
            <input
              id="squad-name-input"
              type="text"
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
              placeholder="Sunday Walk Club"
              maxLength={48}
              className="showup-input w-full px-4 text-sm"
            />
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              Weekly check-in goal
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[8, 10, 12, 16].map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => setSquadGoal(goal)}
                  className={cn(
                    "min-h-[44px] rounded-[12px] border text-sm font-semibold tabular-nums",
                    squadGoal === goal
                      ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                      : "border-white/[0.1] bg-white/[0.03] text-[#A4AEA5]"
                  )}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>
          {sheetError ? (
            <p role="alert" className="text-xs text-rose-300">
              {sheetError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="showup-btn-primary w-full text-sm disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create squad"}
          </button>
        </form>
      </Sheet>

      {/* Join Squad Sheet */}
      <Sheet
        open={joinOpen}
        onOpenChange={setJoinOpen}
        title="Join a squad"
        description="Enter the invite code from a friend."
      >
        <form onSubmit={handleJoinSquad} className="space-y-4">
          <div>
            <label
              htmlFor="join-code-input"
              className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]"
            >
              Invite code
            </label>
            <input
              id="join-code-input"
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
              placeholder="SHOWUP"
              maxLength={12}
              className="showup-input w-full px-4 text-center font-mono text-lg font-bold tracking-[0.2em] uppercase"
            />
          </div>
          {sheetError ? (
            <p role="alert" className="text-xs text-rose-300">
              {sheetError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="showup-btn-primary w-full text-sm disabled:opacity-60"
          >
            {submitting ? "Joining..." : "Join squad"}
          </button>
        </form>
      </Sheet>

      {/* Leave confirmation */}
      <Sheet
        open={leaveConfirmOpen}
        onOpenChange={setLeaveConfirmOpen}
        title="Leave this squad?"
        description="Your personal activity history stays safe. You can rejoin anytime."
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              void leaveSquad();
              setLeaveConfirmOpen(false);
            }}
            className="min-h-[48px] w-full rounded-[14px] border border-rose-400/35 bg-rose-500/15 text-sm font-semibold text-rose-100"
          >
            Leave squad
          </button>
          <button
            type="button"
            onClick={() => setLeaveConfirmOpen(false)}
            className="showup-btn-secondary w-full text-sm"
          >
            Cancel
          </button>
        </div>
      </Sheet>

      {/* Quick guide info sheet */}
      <Sheet
        open={infoOpen}
        onOpenChange={setInfoOpen}
        title="How squads work"
        description="A small private circle to show up with friends."
      >
        <div className="space-y-4 text-[13px] leading-relaxed text-[#A4AEA5]">
          <div className="space-y-1">
            <p className="font-semibold text-[#F4F7F2]">What it is</p>
            <p>
              A low-pressure group for friends building consistency together — no rankings or leaderboards.
            </p>
          </div>

          <div className="space-y-1.5 border-t border-white/[0.08] pt-3.5">
            <p className="font-semibold text-[#F4F7F2]">What you can do</p>
            <ul className="space-y-1">
              <li>• Share quick check-ins and react to friends</li>
              <li>• Send a <span className="text-[#F4F7F2] font-medium">Join Me</span> ping to move at the same time</li>
              <li>• Turn on the optional <span className="text-[#F4F7F2] font-medium">Coffee / Tea Fund</span> pact</li>
              <li>• Export a weekly <span className="text-[#F4F7F2] font-medium">Recap</span> image to share</li>
            </ul>
          </div>

          <div className="space-y-1 border-t border-white/[0.08] pt-3.5">
            <p className="font-semibold text-[#F4F7F2]">Join &amp; leave</p>
            <p>
              Use a 6-character code or invite link to join. Tap <span className="text-[#F4F7F2] font-medium">Leave</span> at the bottom anytime — your personal progress always stays safe.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setInfoOpen(false)}
            className="showup-btn-secondary w-full text-sm mt-2"
          >
            Got it
          </button>
        </div>
      </Sheet>

      {squad ? (
        <>
          <SquadRecapSheet
            open={recapOpen}
            onOpenChange={setRecapOpen}
            squad={squad}
            members={members}
            squadFeed={squadFeed}
            weeklyCheckins={weeklySquadProgress.count}
            weeklyMinutes={weeklySquadProgress.totalMinutes}
          />
          <SquadPactSheet
            open={pactOpen}
            onOpenChange={setPactOpen}
            squad={squad}
            members={members}
            squadFeed={squadFeed}
            config={pactConfig}
            onChangeConfig={handleUpdatePactConfig}
          />
        </>
      ) : null}
    </AppShell>
  );
}

export default function SquadPage() {
  return (
    <Suspense
      fallback={
        <AppShell eyebrow="Private circle" title="Squad">
          <PageSkeleton />
        </AppShell>
      }
    >
      <SquadContent />
    </Suspense>
  );
}
