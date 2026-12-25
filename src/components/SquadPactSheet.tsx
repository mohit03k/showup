"use client";

import React, { useMemo } from "react";
import { Coffee, ShieldCheck } from "lucide-react";
import { Avatar } from "./Avatar";
import { Sheet } from "./Sheet";
import type { ActivityLog, Squad, SquadMemberView } from "@/lib/types";
import { cn, getDayKey, getWeekDays, getWeekStartISO } from "@/lib/utils";

export interface SquadPactConfig {
  enabled: boolean;
  label: "Coffee Fund" | "Tea Fund" | "Snack Pot";
  committed_days_per_week: number;
  amount_per_missed_day: number;
  monthly_cap_per_person: number;
}

export const DEFAULT_PACT_CONFIG: SquadPactConfig = {
  enabled: false,
  label: "Coffee Fund",
  committed_days_per_week: 3,
  amount_per_missed_day: 20,
  monthly_cap_per_person: 100,
};

export function getPactStorageKey(squadId: string): string {
  return `showup_squad_pact_v1_${squadId}`;
}

export function loadSquadPact(squadId: string): SquadPactConfig {
  if (typeof window === "undefined") return DEFAULT_PACT_CONFIG;
  try {
    const raw = window.localStorage.getItem(getPactStorageKey(squadId));
    if (!raw) return DEFAULT_PACT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SquadPactConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      label:
        parsed.label === "Tea Fund" || parsed.label === "Snack Pot"
          ? parsed.label
          : "Coffee Fund",
      committed_days_per_week:
        typeof parsed.committed_days_per_week === "number"
          ? Math.min(6, Math.max(2, parsed.committed_days_per_week))
          : 3,
      amount_per_missed_day:
        typeof parsed.amount_per_missed_day === "number"
          ? Math.min(100, Math.max(10, parsed.amount_per_missed_day))
          : 20,
      monthly_cap_per_person:
        typeof parsed.monthly_cap_per_person === "number"
          ? Math.min(500, Math.max(50, parsed.monthly_cap_per_person))
          : 100,
    };
  } catch {
    return DEFAULT_PACT_CONFIG;
  }
}

export function saveSquadPact(squadId: string, config: SquadPactConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getPactStorageKey(squadId), JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export interface PactMemberRow {
  member: SquadMemberView;
  activeDaysThisWeek: number;
  missedCommittedDays: number;
  owedAmount: number;
  onTrack: boolean;
}

export function computePactLedger(
  config: SquadPactConfig,
  members: SquadMemberView[],
  squadFeed: ActivityLog[]
): {
  rows: PactMemberRow[];
  totalPot: number;
  remainingPossibleDays: number;
} {
  const weekStart = getWeekStartISO();
  const weekDays = getWeekDays();
  const futureDaysCount = weekDays.filter((d) => d.isFuture).length;

  const rows: PactMemberRow[] = members.map((member) => {
    const memberWeekLogs = squadFeed.filter(
      (a) =>
        a.user_id === member.user_id &&
        getWeekStartISO(new Date(a.completed_at)) === weekStart
    );
    const activeDaySet = new Set(
      memberWeekLogs.map((a) => getDayKey(a.completed_at))
    );
    const activeDaysThisWeek = activeDaySet.size;
    // Today still counts as a saveable day if the member hasn't checked in yet
    const remainingSlots = futureDaysCount + (member.checked_in_today ? 0 : 1);
    const maxAchievable = activeDaysThisWeek + remainingSlots;
    const missedCommittedDays = Math.max(
      0,
      config.committed_days_per_week - maxAchievable
    );
    const rawOwed = missedCommittedDays * config.amount_per_missed_day;
    const owedAmount = Math.min(config.monthly_cap_per_person, rawOwed);

    return {
      member,
      activeDaysThisWeek,
      missedCommittedDays,
      owedAmount,
      onTrack: missedCommittedDays === 0,
    };
  });

  const totalPot = rows.reduce((sum, r) => sum + r.owedAmount, 0);
  return {
    rows,
    totalPot,
    remainingPossibleDays: futureDaysCount + 1,
  };
}

interface SquadPactSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  squad: Squad;
  members: SquadMemberView[];
  squadFeed: ActivityLog[];
  config: SquadPactConfig;
  onChangeConfig: (next: SquadPactConfig) => void;
}

const LABELS: Array<SquadPactConfig["label"]> = [
  "Coffee Fund",
  "Tea Fund",
  "Snack Pot",
];
const COMMITTED_DAYS = [2, 3, 4, 5];
const PER_DAY_AMOUNTS = [10, 20, 30, 50];
const CAP_AMOUNTS = [100, 150, 200];

export function SquadPactSheet({
  open,
  onOpenChange,
  squad,
  members,
  squadFeed,
  config,
  onChangeConfig,
}: SquadPactSheetProps) {
  const ledger = useMemo(
    () => computePactLedger(config, members, squadFeed),
    [config, members, squadFeed]
  );

  const cleanName = squad.name.replace(/\s*\(Demo\)\s*/i, "");

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`${config.label} (Opt-in Pact)`}
      description="Optional accountability for committed squads. Off by default."
    >
      <div className="space-y-5">
        {/* Enable/disable toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={config.enabled}
          onClick={() =>
            onChangeConfig({ ...config, enabled: !config.enabled })
          }
          className="showup-surface-elevated flex min-h-[58px] w-full items-center justify-between gap-3 rounded-[16px] px-4 py-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#B7FF00]">
              <Coffee className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#F4F7F2]">
                {config.enabled ? "Pact Mode is ON" : "Chill Mode (no stakes)"}
              </p>
              <p className="text-xs text-[#A4AEA5] truncate">
                {config.enabled
                  ? `Shared ${config.label} for ${cleanName}`
                  : "Turn on for friendly group accountability"}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors",
              config.enabled ? "bg-[#B7FF00]" : "bg-white/15"
            )}
            aria-hidden="true"
          >
            <span
              className={cn(
                "inline-block size-5 transform rounded-full bg-[#050706] transition-transform mt-0.5",
                config.enabled ? "translate-x-[22px]" : "translate-x-0.5"
              )}
            />
          </span>
        </button>

        {config.enabled ? (
          <>
            {/* Pot Summary */}
            <div className="showup-surface-elevated rounded-[18px] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                  This week&rsquo;s {config.label}
                </p>
                <p className="mt-1 text-[34px] font-extrabold leading-none tracking-[-0.03em] text-[#B7FF00] tabular-nums">
                  ₹{ledger.totalPot}
                </p>
              </div>
              <div className="text-right text-xs text-[#A4AEA5] space-y-0.5">
                <p className="font-semibold text-[#F4F7F2]">
                  {config.committed_days_per_week} days/wk goal
                </p>
                <p>
                  {7 - config.committed_days_per_week} guilt-free rest days
                </p>
              </div>
            </div>

            {/* 5-min save rule reassurance */}
            <div className="flex items-start gap-2.5 rounded-[12px] border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-[#A4AEA5]">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#B7FF00]" aria-hidden="true" />
              <p className="leading-relaxed">
                <span className="font-semibold text-[#F4F7F2]">5-min save rule:</span>{" "}
                any 5-minute walk or stretch counts in full. Missed-day pledges go into the shared group treat pot — nobody profits from a friend skipping.
              </p>
            </div>

            {/* Live per-member ledger */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                  Weekly ledger
                </p>
                <span className="text-[11px] text-[#A4AEA5]">
                  Cap ₹{config.monthly_cap_per_person}/person
                </span>
              </div>

              <ul className="divide-y divide-white/[0.08] border-t border-b border-white/[0.08]">
                {ledger.rows.map((row) => (
                  <li
                    key={row.member.user_id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        initials={row.member.avatar_initials}
                        color={row.member.avatar_color}
                        size="sm"
                        ringActive={row.member.checked_in_today}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F4F7F2] truncate">
                          {row.member.is_current_user
                            ? "You"
                            : row.member.display_name}
                        </p>
                        <p className="text-[11px] text-[#A4AEA5] tabular-nums">
                          {row.activeDaysThisWeek}/{config.committed_days_per_week} days
                          {row.onTrack
                            ? " · on track"
                            : ` · ${row.missedCommittedDays} missed`}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-sm font-bold tabular-nums",
                        row.owedAmount > 0 ? "text-[#B7FF00]" : "text-[#A4AEA5]"
                      )}
                    >
                      ₹{row.owedAmount}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Editable rules */}
            <div className="space-y-4 pt-1">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                  Treat goal
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {LABELS.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, label })}
                      className={cn(
                        "min-h-[42px] rounded-[12px] border text-xs font-semibold transition-colors",
                        config.label === label
                          ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                          : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                  Committed days per week
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {COMMITTED_DAYS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          committed_days_per_week: days,
                        })
                      }
                      className={cn(
                        "min-h-[42px] rounded-[12px] border text-xs font-semibold tabular-nums",
                        config.committed_days_per_week === days
                          ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                          : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                      )}
                    >
                      {days}d
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                    Per missed day
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PER_DAY_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            amount_per_missed_day: amt,
                          })
                        }
                        className={cn(
                          "min-h-[40px] rounded-[10px] border text-xs font-semibold tabular-nums",
                          config.amount_per_missed_day === amt
                            ? "border-[#B7FF00] bg-[#B7FF00] text-[#101800]"
                            : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                        )}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A4AEA5]">
                    Monthly cap
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CAP_AMOUNTS.map((cap) => (
                      <button
                        key={cap}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            monthly_cap_per_person: cap,
                          })
                        }
                        className={cn(
                          "min-h-[40px] rounded-[10px] border text-xs font-semibold tabular-nums",
                          config.monthly_cap_per_person === cap
                            ? "border-[#B7FF00] bg-white/[0.06] text-[#F4F7F2]"
                            : "border-white/[0.09] bg-white/[0.02] text-[#A4AEA5]"
                        )}
                      >
                        ₹{cap}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-3 text-[13px] leading-relaxed text-[#A4AEA5]">
            <p>
              Built for intermediate or committed friends who want extra fun skin-in-the-game — without hurting beginners.
            </p>
            <ul className="space-y-1.5 text-xs">
              <li>• Everyone agrees on a small monthly cap (e.g. ₹100).</li>
              <li>• Missing a committed day adds ₹20 to your shared {config.label}.</li>
              <li>• At month-end, the whole squad uses it together for coffee or tea.</li>
              <li>• Any 5-minute walk or stretch saves your day in full.</li>
            </ul>
          </div>
        )}

        <p className="border-t border-white/[0.08] pt-3 text-center text-[11px] leading-relaxed text-[#A4AEA5]">
          Honor-system ledger stored on this device only. ShowUp does not collect, hold, or transfer real money.
        </p>
      </div>
    </Sheet>
  );
}
