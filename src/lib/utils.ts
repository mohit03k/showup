import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ActivityType, ExperienceLevel, Feeling, ReactionKey } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getWeekStartISO(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  copy.setDate(copy.getDate() + diff);
  const year = copy.getFullYear();
  const month = String(copy.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(copy.getDate()).padStart(2, "0");
  return `${year}-${month}-${dayOfMonth}`;
}

export function getDayKey(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isToday(dateInput: string | Date): boolean {
  return getDayKey(dateInput) === getDayKey(new Date());
}

export function getWeekDays(date: Date = new Date()): Array<{
  key: string;
  label: string;
  dayNum: number;
  isToday: boolean;
  isFuture: boolean;
}> {
  const todayKey = getDayKey(date);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);

  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  return labels.map((label, idx) => {
    const current = new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
    const key = getDayKey(current);
    return {
      key,
      label,
      dayNum: current.getDate(),
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "F";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? "F";
    const second = parts[1]?.[0] ?? "";
    return `${first}${second}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatRelativeTime(dateInput: string): string {
  const date = new Date(dateInput);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24 && isToday(date)) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatMinutesLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  const randomValues = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(randomValues);
    for (let i = 0; i < 6; i++) {
      const value = randomValues[i] ?? 0;
      result += chars[value % chars.length] ?? "A";
    }
  } else {
    for (let i = 0; i < 6; i++) {
      result += chars[Math.floor(Math.random() * chars.length)] ?? "A";
    }
  }
  return result;
}

export const ACTIVITY_META: Record<
  ActivityType,
  {
    label: string;
    shortTitle: string;
    regularTitle: string;
    shortMinutes: number;
    regularMinutes: number;
    description: string;
  }
> = {
  walking: {
    label: "Walking",
    shortTitle: "5-min fresh air walk",
    regularTitle: "20-min neighborhood walk",
    shortMinutes: 5,
    regularMinutes: 20,
    description: "Easy pace, no gear needed.",
  },
  home: {
    label: "Home workout",
    shortTitle: "7-min bodyweight flow",
    regularTitle: "20-min home circuit",
    shortMinutes: 7,
    regularMinutes: 20,
    description: "Simple moves right in your room.",
  },
  gym: {
    label: "Gym",
    shortTitle: "10-min warmup & first lift",
    regularTitle: "30-min beginner gym session",
    shortMinutes: 10,
    regularMinutes: 30,
    description: "Show up, do two machines, feel good.",
  },
  stretch: {
    label: "Stretch",
    shortTitle: "5-min desk reset stretch",
    regularTitle: "15-min unwind mobility",
    shortMinutes: 5,
    regularMinutes: 15,
    description: "Gentle reset for tight shoulders and hips.",
  },
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  just_starting: "Just starting",
  beginner: "Beginner",
  returning: "Coming back after a break",
  consistent: "Building consistency",
};

export const FEELING_META: Record<Feeling, { label: string; emoji: string }> = {
  energized: { label: "Energized", emoji: "⚡" },
  good: { label: "Good", emoji: "😊" },
  calm: { label: "Calm", emoji: "😌" },
  tired: { label: "Tired, still showed up", emoji: "🤍" },
};

export const REACTION_META: Record<ReactionKey, { label: string; emoji: string }> = {
  clap: { label: "Nice work", emoji: "👏" },
  fire: { label: "Momentum", emoji: "🔥" },
  flex: { label: "Strong step", emoji: "💪" },
  sparkle: { label: "Showed up", emoji: "🙌" },
};

export function formatDateEyebrow(date: Date = new Date()): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export const AVATAR_PALETTE = [
  "#E3E6E2",
  "#CBD6CE",
  "#DFD5C0",
  "#C7D1DC",
  "#DECAC4",
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % AVATAR_PALETTE.length;
  }
  return AVATAR_PALETTE[Math.abs(hash)] ?? "#E3E6E2";
}
