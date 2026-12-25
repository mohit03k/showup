"use client";

import React, { useEffect, useState } from "react";
import { Check, Radio, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { Sheet } from "./Sheet";
import type { ActivityType, SquadMemberView } from "@/lib/types";
import { ACTIVITY_META, cn } from "@/lib/utils";

export interface SquadPing {
  id: string;
  author_id: string;
  author_name: string;
  activity_type: ActivityType;
  duration_minutes: number;
  time_label: string;
  participant_ids: string[];
  created_at: string;
}

const STORAGE_PREFIX = "showup_squad_ping_v1_";

const TIME_SLOTS = [
  "In 15 min",
  "In 30 min",
  "6:30 PM",
  "7:00 PM",
  "8:00 PM",
  "Tomorrow 8 AM",
];

const DURATIONS = [5, 10, 15, 20];

const ACTIVITIES: ActivityType[] = ["walking", "home", "gym", "stretch"];

function getPingKey(squadId: string): string {
  return `${STORAGE_PREFIX}${squadId}`;
}

function createSampleDemoPing(members: SquadMemberView[]): SquadPing | null {
  const maya = members.find((m) => m.user_id === "demo-maya");
  if (!maya) return null;
  const arjun = members.find((m) => m.user_id === "demo-arjun");
  return {
    id: "demo-ping-maya",
    author_id: maya.user_id,
    author_name: maya.display_name,
    activity_type: "walking",
    duration_minutes: 10,
    time_label: "7:00 PM",
    participant_ids: arjun ? [maya.user_id, arjun.user_id] : [maya.user_id],
    created_at: new Date().toISOString(),
  };
}

function loadSquadPing(
  squadId: string,
  isDemo: boolean,
  members: SquadMemberView[]
): SquadPing | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getPingKey(squadId));
    if (raw === "null") return null;
    if (raw) {
      return JSON.parse(raw) as SquadPing;
    }
    if (isDemo) {
      return createSampleDemoPing(members);
    }
    return null;
  } catch {
    return null;
  }
}

function saveSquadPing(squadId: string, ping: SquadPing | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getPingKey(squadId),
      ping ? JSON.stringify(ping) : "null"
    );
  } catch {
    // ignore storage errors
  }
}

interface SquadPingSectionProps {
  squadId: string;
  isDemo: boolean;
  currentUserId: string;
  currentUserName: string;
  members: SquadMemberView[];
}

export function SquadPingSection({
  squadId,
  isDemo,
  currentUserId,
  currentUserName,
  members,
}: SquadPingSectionProps) {
  const [ping, setPing] = useState<SquadPing | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [activity, setActivity] = useState<ActivityType>("walking");
  const [duration, setDuration] = useState<number>(10);
  const [timeSlot, setTimeSlot] = useState<string>("7:00 PM");

  useEffect(() => {
    setPing(loadSquadPing(squadId, isDemo, members));
    setHydrated(true);
    // Load initial ping per squad/mode change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [squadId, isDemo]);

  function handleCreatePing(e: React.FormEvent) {
    e.preventDefault();
    const created: SquadPing = {
      id: `ping-${Date.now()}`,
      author_id: currentUserId,
      author_name: currentUserName || "You",
      activity_type: activity,
      duration_minutes: duration,
      time_label: timeSlot,
      participant_ids: [currentUserId],
      created_at: new Date().toISOString(),
    };
    setPing(created);
    saveSquadPing(squadId, created);
    setSheetOpen(false);
  }

  function handleToggleJoin() {
    if (!ping) return;
    const isJoined = ping.participant_ids.includes(currentUserId);
    const nextIds = isJoined
      ? ping.participant_ids.filter((id) => id !== currentUserId)
      : [...ping.participant_ids, currentUserId];
    const updated: SquadPing = {
      ...ping,
      participant_ids: nextIds,
    };
    setPing(updated);
    saveSquadPing(squadId, updated);
  }

  function handleClearPing() {
    setPing(null);
    saveSquadPing(squadId, null);
  }

  if (!hydrated) return null;

  const isJoined = ping ? ping.participant_ids.includes(currentUserId) : false;
  const isHost = ping ? ping.author_id === currentUserId : false;

  const joinedMembers = ping
    ? ping.participant_ids
        .map((id) => members.find((m) => m.user_id === id))
        .filter((m): m is SquadMemberView => Boolean(m))
    : [];

  const joinedNames =
    joinedMembers.length > 0
      ? joinedMembers
          .slice(0, 3)
          .map((m) => (m.is_current_user ? "You" : m.display_name))
          .join(", ") +
        (joinedMembers.length > 3 ? ` +${joinedMembers.length - 3}` : "")
      : "No one yet";

  return (
    <>
      {ping ? (
        <section
          aria-label="Live squad join me invite"
          className="showup-surface px-4 py-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A4AEA5]">
                <Radio className="size-3 text-[#B7FF00]" aria-hidden="true" />
                <span>Join me · {ping.time_label}</span>
              </div>
              <p className="mt-1 text-[15px] font-bold text-[#F4F7F2] truncate">
                {isHost ? "You" : ping.author_name} · {ping.duration_minutes}-min{" "}
                {ACTIVITY_META[ping.activity_type].label.toLowerCase()}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearPing}
              aria-label="Dismiss join me ping"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#A4AEA5] hover:text-[#F4F7F2]"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {joinedMembers.length > 0 ? (
                <div className="flex -space-x-2 shrink-0">
                  {joinedMembers.slice(0, 3).map((m) => (
                    <Avatar
                      key={m.user_id}
                      initials={m.avatar_initials}
                      color={m.avatar_color}
                      size="xs"
                      className="ring-2 ring-[#0E1410]"
                    />
                  ))}
                </div>
              ) : null}
              <p className="truncate text-[12px] text-[#A4AEA5]">
                {joinedNames} {joinedMembers.length === 1 ? "is in" : "are in"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleJoin}
              aria-pressed={isJoined}
              className={cn(
                "inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-bold transition-transform active:scale-95",
                isJoined
                  ? "border border-white/15 bg-white/[0.06] text-[#F4F7F2]"
                  : "bg-[#B7FF00] text-[#101800]"
              )}
            >
              {isJoined ? (
                <>
                  <Check className="size-3.5 text-[#B7FF00]" aria-hidden="true" />
                  <span>Going</span>
                </>
              ) : (
                <span>I&rsquo;m in</span>
              )}
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="showup-surface flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[16px] px-4 py-2.5 text-left transition-colors active:bg-white/[0.06]"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Radio className="size-4 shrink-0 text-[#B7FF00]" aria-hidden="true" />
            <span className="text-[13px] font-semibold text-[#F4F7F2] truncate">
              Moving later? Send a Join Me ping
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-[#B7FF00] px-3 py-1 text-[11px] font-bold text-[#101800]">
            Ping
          </span>
        </button>
      )}

      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Send a Join Me ping"
        description="Invite friends to move at the same time from wherever they are."
      >
        <form onSubmit={handleCreatePing} className="space-y-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              Activity
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ACTIVITIES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setActivity(type)}
                  className={cn(
                    "min-h-[44px] rounded-[12px] border text-xs font-semibold transition-colors",
                    activity === type
                      ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                      : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                  )}
                >
                  {ACTIVITY_META[type].label.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              Duration
            </p>
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  className={cn(
                    "min-h-[44px] rounded-[12px] border text-xs font-semibold tabular-nums",
                    duration === mins
                      ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                      : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                  )}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
              When
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={cn(
                    "min-h-[44px] rounded-[12px] border text-xs font-semibold transition-colors",
                    timeSlot === slot
                      ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                      : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="showup-btn-primary w-full text-sm">
            Post Join Me ping
          </button>

          <p className="text-center text-[11px] text-[#A4AEA5]">
            Saved locally on this device in this preview.
          </p>
        </form>
      </Sheet>
    </>
  );
}
