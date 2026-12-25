import { z } from "zod";

export const experienceLevelSchema = z.enum([
  "just_starting",
  "beginner",
  "returning",
  "consistent",
]);

export const preferredActivitySchema = z.enum(["gym", "walking", "home"]);

export const activityTypeSchema = z.enum(["gym", "walking", "home", "stretch"]);

export const sessionModeSchema = z.enum(["short", "regular"]);

export const feelingSchema = z.enum(["energized", "good", "calm", "tired"]);

export const reactionKeySchema = z.enum(["clap", "fire", "flex", "sparkle"]);

export const energyStateSchema = z.enum([
  "tired",
  "busy",
  "unmotivated",
  "sore",
]);

export const onboardingSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Pick a name your friends will recognize.")
    .max(40, "Keep your name under 40 characters."),
  experience_level: experienceLevelSchema,
  preferred_activity: preferredActivitySchema,
  available_minutes: z.coerce.number().int().min(5).max(90),
  weekly_goal_sessions: z.coerce.number().int().min(1).max(7),
});

export const logActivitySchema = z.object({
  activity_type: activityTypeSchema,
  title: z
    .string()
    .trim()
    .min(1, "Give your session a short name.")
    .max(80, "Keep the title under 80 characters."),
  duration_minutes: z.coerce
    .number()
    .int()
    .min(1, "At least 1 minute counts.")
    .max(240, "Log up to 240 minutes per session."),
  session_mode: sessionModeSchema,
  feeling: feelingSchema.nullable().optional(),
  note: z.string().trim().max(240, "Keep notes brief (under 240 chars).").nullable().optional(),
  shared_with_squad: z.boolean().default(true),
  completed_at: z.string().datetime().optional(),
  squad_id: z.string().uuid().nullable().optional(),
});

export const createSquadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Squad name needs at least 2 characters.")
    .max(48, "Keep squad name under 48 characters."),
  weekly_goal_sessions: z.coerce.number().int().min(2).max(70).default(12),
});

export const joinSquadSchema = z.object({
  code: z
    .string()
    .trim()
    .min(4, "Enter a valid invite code.")
    .max(12, "Invite code is too long.")
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "")),
});

export const reactionRequestSchema = z.object({
  activity_log_id: z.string().min(1),
  emoji_key: reactionKeySchema,
});

export const comebackRequestSchema = z.object({
  energy_level: energyStateSchema,
  available_minutes: z.coerce.number().int().min(5).max(45),
  preferred_activity: preferredActivitySchema,
  weekly_goal_sessions: z.coerce.number().int().min(1).max(7),
  completed_this_week: z.coerce.number().int().min(0).max(20).default(0),
  days_since_last_activity: z.coerce
    .number()
    .int()
    .min(0)
    .max(60)
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  recent_activity_types: z.array(activityTypeSchema).max(10).default([]),
  user_note: z.string().trim().max(200).optional(),
  display_name: z.string().trim().max(40).optional(),
});

export const comebackRecommendationSchema = z.object({
  title: z.string().trim().min(3).max(60),
  activity_type: activityTypeSchema,
  duration_minutes: z.number().int().min(5).max(25),
  session_mode: sessionModeSchema,
  encouragement: z.string().trim().min(8).max(220),
  why_it_fits: z.string().trim().min(8).max(180),
  steps: z.array(z.string().trim().min(3).max(120)).min(2).max(4),
  alternative_option: z.string().trim().min(5).max(140),
});
