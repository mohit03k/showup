import type {
  ActivityLog,
  ActivityReaction,
  FitnessPreferences,
  Profile,
  Squad,
  SquadMemberView,
} from "./types";
import { getWeekStartISO, isToday } from "./utils";

export const DEMO_STORAGE_KEY = "showup_demo_v1_state";
export const ACTIVE_TIMER_STORAGE_KEY = "showup_active_timer_v1";
export const MODE_PREF_STORAGE_KEY = "showup_data_mode_v1";

export const DEMO_USER_ID = "demo-user-you";
export const DEMO_SQUAD_ID = "demo-squad-01";
export const DEMO_INVITE_CODE = "SHOWUP";

export interface DemoState {
  profile: Profile;
  preferences: FitnessPreferences;
  squad: Squad | null;
  members: Array<{
    user_id: string;
    display_name: string;
    avatar_initials: string;
    avatar_color: string;
    role: "creator" | "member";
    joined_at: string;
  }>;
  activities: ActivityLog[];
  reactions: ActivityReaction[];
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoAt(days: number, hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export function createInitialDemoState(): DemoState {
  const now = new Date().toISOString();
  const weekStart = getWeekStartISO();

  const recentMaya = hoursAgo(2.2);
  const recentArjun = hoursAgo(5.4);
  const recentZoe = daysAgoAt(1, 18);
  const recentYou1 = daysAgoAt(1, 8);
  const recentYou2 = daysAgoAt(3, 19);

  const demoActivities: ActivityLog[] = [
    {
      id: "demo-act-maya-1",
      user_id: "demo-maya",
      squad_id: DEMO_SQUAD_ID,
      activity_type: "walking",
      title: "10-min coffee walk",
      duration_minutes: 10,
      session_mode: "short",
      feeling: "good",
      note: "Put on a playlist and went around the block before class.",
      shared_with_squad: true,
      completed_at: recentMaya,
      week_start: getWeekStartISO(new Date(recentMaya)),
      created_at: recentMaya,
      author_name: "Maya",
      author_initials: "MK",
      author_color: "#CBD6CE",
    },
    {
      id: "demo-act-arjun-1",
      user_id: "demo-arjun",
      squad_id: DEMO_SQUAD_ID,
      activity_type: "home",
      title: "7-min bodyweight flow",
      duration_minutes: 7,
      session_mode: "short",
      feeling: "energized",
      note: "Almost skipped, kept it super short instead.",
      shared_with_squad: true,
      completed_at: recentArjun,
      week_start: getWeekStartISO(new Date(recentArjun)),
      created_at: recentArjun,
      author_name: "Arjun",
      author_initials: "AR",
      author_color: "#C7D1DC",
    },
    {
      id: "demo-act-zoe-1",
      user_id: "demo-zoe",
      squad_id: DEMO_SQUAD_ID,
      activity_type: "stretch",
      title: "15-min unwind mobility",
      duration_minutes: 15,
      session_mode: "regular",
      feeling: "calm",
      note: "Shoulders feel so much better after studying.",
      shared_with_squad: true,
      completed_at: recentZoe,
      week_start: getWeekStartISO(new Date(recentZoe)),
      created_at: recentZoe,
      author_name: "Zoe",
      author_initials: "ZL",
      author_color: "#DFD5C0",
    },
    {
      id: "demo-act-you-1",
      user_id: DEMO_USER_ID,
      squad_id: DEMO_SQUAD_ID,
      activity_type: "walking",
      title: "12-min evening reset walk",
      duration_minutes: 12,
      session_mode: "short",
      feeling: "calm",
      note: "Easy pace, glad I stepped outside.",
      shared_with_squad: true,
      completed_at: recentYou1,
      week_start: getWeekStartISO(new Date(recentYou1)),
      created_at: recentYou1,
      author_name: "You",
      author_initials: "YO",
      author_color: "#E3E6E2",
    },
    {
      id: "demo-act-you-2",
      user_id: DEMO_USER_ID,
      squad_id: DEMO_SQUAD_ID,
      activity_type: "home",
      title: "20-min beginner circuit",
      duration_minutes: 20,
      session_mode: "regular",
      feeling: "good",
      note: "Focused on steady pace and breathing.",
      shared_with_squad: true,
      completed_at: recentYou2,
      week_start: getWeekStartISO(new Date(recentYou2)),
      created_at: recentYou2,
      author_name: "You",
      author_initials: "YO",
      author_color: "#E3E6E2",
    },
  ];

  // Ensure seeded user activities stay visible inside the current week count even on Mondays
  const normalizedActivities = demoActivities.map((act) => ({
    ...act,
    week_start: act.week_start > weekStart ? act.week_start : weekStart,
  }));

  const demoReactions: ActivityReaction[] = [
    {
      id: "demo-rx-1",
      activity_log_id: "demo-act-maya-1",
      user_id: "demo-arjun",
      emoji_key: "clap",
      created_at: hoursAgo(1.8),
    },
    {
      id: "demo-rx-2",
      activity_log_id: "demo-act-you-1",
      user_id: "demo-maya",
      emoji_key: "sparkle",
      created_at: daysAgoAt(1, 9),
    },
    {
      id: "demo-rx-3",
      activity_log_id: "demo-act-you-1",
      user_id: "demo-zoe",
      emoji_key: "clap",
      created_at: daysAgoAt(1, 10),
    },
  ];

  return {
    profile: {
      id: DEMO_USER_ID,
      display_name: "You",
      avatar_initials: "YO",
      avatar_color: "#E3E6E2",
      onboarding_completed: false,
      created_at: now,
      updated_at: now,
    },
    preferences: {
      user_id: DEMO_USER_ID,
      experience_level: "beginner",
      preferred_activity: "walking",
      available_minutes: 15,
      weekly_goal_sessions: 3,
      created_at: now,
      updated_at: now,
    },
    squad: {
      id: DEMO_SQUAD_ID,
      name: "Evening Movers (Demo)",
      invite_code: DEMO_INVITE_CODE,
      weekly_goal_sessions: 10,
      created_by: "demo-maya",
      created_at: daysAgoAt(12, 10),
    },
    members: [
      {
        user_id: DEMO_USER_ID,
        display_name: "You",
        avatar_initials: "YO",
        avatar_color: "#E3E6E2",
        role: "member",
        joined_at: daysAgoAt(10, 14),
      },
      {
        user_id: "demo-maya",
        display_name: "Maya",
        avatar_initials: "MK",
        avatar_color: "#CBD6CE",
        role: "creator",
        joined_at: daysAgoAt(12, 10),
      },
      {
        user_id: "demo-arjun",
        display_name: "Arjun",
        avatar_initials: "AR",
        avatar_color: "#C7D1DC",
        role: "member",
        joined_at: daysAgoAt(11, 19),
      },
      {
        user_id: "demo-zoe",
        display_name: "Zoe",
        avatar_initials: "ZL",
        avatar_color: "#DFD5C0",
        role: "member",
        joined_at: daysAgoAt(9, 12),
      },
    ],
    activities: normalizedActivities,
    reactions: demoReactions,
  };
}

export function loadDemoState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialDemoState();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    if (!parsed.profile || !parsed.preferences || !Array.isArray(parsed.activities)) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return {
      profile: parsed.profile,
      preferences: parsed.preferences,
      squad: parsed.squad ?? null,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      activities: parsed.activities,
      reactions: Array.isArray(parsed.reactions) ? parsed.reactions : [],
    };
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDemoState(): DemoState {
  const fresh = createInitialDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function buildMemberViews(
  members: DemoState["members"],
  activities: ActivityLog[],
  currentUserId: string
): SquadMemberView[] {
  const weekStart = getWeekStartISO();

  return members.map((member) => {
    const memberActs = activities
      .filter((a) => a.user_id === member.user_id && a.shared_with_squad)
      .sort(
        (a, b) =>
          new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
      );
    const weekCount = memberActs.filter(
      (a) => getWeekStartISO(new Date(a.completed_at)) === weekStart
    ).length;
    const checkedInToday = memberActs.some((a) => isToday(a.completed_at));
    const latest = memberActs[0];

    return {
      user_id: member.user_id,
      display_name: member.display_name,
      avatar_initials: member.avatar_initials,
      avatar_color: member.avatar_color,
      role: member.role,
      joined_at: member.joined_at,
      is_current_user: member.user_id === currentUserId,
      activities_this_week: weekCount,
      checked_in_today: checkedInToday,
      last_activity_title: latest?.title ?? null,
      last_activity_at: latest?.completed_at ?? null,
    };
  });
}
