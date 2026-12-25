export type ExperienceLevel =
  | "just_starting"
  | "beginner"
  | "returning"
  | "consistent";

export type ActivityType = "gym" | "walking" | "home" | "stretch";

export type PreferredActivity = "gym" | "walking" | "home";

export type SessionMode = "short" | "regular";

export type Feeling = "energized" | "good" | "calm" | "tired";

export type ReactionKey = "clap" | "fire" | "flex" | "sparkle";

export type EnergyState = "tired" | "busy" | "unmotivated" | "sore";

export type AppDataMode = "demo" | "live";

export interface Profile {
  id: string;
  display_name: string;
  avatar_initials: string;
  avatar_color: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface FitnessPreferences {
  user_id: string;
  experience_level: ExperienceLevel;
  preferred_activity: PreferredActivity;
  available_minutes: number;
  weekly_goal_sessions: number;
  created_at: string;
  updated_at: string;
}

export interface WeeklyGoal {
  id: string;
  user_id: string;
  week_start: string;
  target_sessions: number;
  target_minutes: number;
}

export interface Squad {
  id: string;
  name: string;
  invite_code: string;
  weekly_goal_sessions: number;
  created_by: string;
  created_at: string;
}

export interface SquadMemberView {
  user_id: string;
  display_name: string;
  avatar_initials: string;
  avatar_color: string;
  role: "creator" | "member";
  joined_at: string;
  is_current_user: boolean;
  activities_this_week: number;
  checked_in_today: boolean;
  last_activity_title: string | null;
  last_activity_at: string | null;
}

export interface ActivityReaction {
  id: string;
  activity_log_id: string;
  user_id: string;
  emoji_key: ReactionKey;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  squad_id: string | null;
  activity_type: ActivityType;
  title: string;
  duration_minutes: number;
  session_mode: SessionMode;
  feeling: Feeling | null;
  note: string | null;
  shared_with_squad: boolean;
  completed_at: string;
  week_start: string;
  created_at: string;
  author_name?: string;
  author_initials?: string;
  author_color?: string;
  reactions?: ActivityReaction[];
}

export interface ComebackRecommendation {
  title: string;
  activity_type: ActivityType;
  duration_minutes: number;
  session_mode: SessionMode;
  encouragement: string;
  why_it_fits: string;
  steps: string[];
  alternative_option: string;
}

export interface ComebackResponse {
  source: "gemini" | "fallback";
  model?: string;
  notice?: string;
  recommendation: ComebackRecommendation;
}

export interface OnboardingPayload {
  display_name: string;
  experience_level: ExperienceLevel;
  preferred_activity: PreferredActivity;
  available_minutes: number;
  weekly_goal_sessions: number;
}

export interface LogActivityPayload {
  activity_type: ActivityType;
  title: string;
  duration_minutes: number;
  session_mode: SessionMode;
  feeling: Feeling | null;
  note: string | null;
  shared_with_squad: boolean;
  completed_at?: string;
}

export interface ActiveTimerDraft {
  activity_type: ActivityType;
  title: string;
  session_mode: SessionMode;
  target_minutes: number;
  elapsed_seconds: number;
  is_running: boolean;
  started_at_ms: number | null;
}
