import type {
  ActivityType,
  ComebackRecommendation,
  EnergyState,
  PreferredActivity,
} from "./types";

export interface ComebackInput {
  energy_level: EnergyState;
  available_minutes: number;
  preferred_activity: PreferredActivity;
  weekly_goal_sessions: number;
  completed_this_week: number;
  days_since_last_activity: number | null;
  recent_activity_types: ActivityType[];
  user_note?: string;
  display_name?: string;
}

const BANNED_SAFETY_PATTERNS = [
  /\b(diagnos|cure|treat|disease|prescrib|medical|injury rehab|painkiller)\w*/i,
  /\b(fasting|starv|deficit|calorie burn|fat burn|detox|skip meal|diet pill|keto)\w*/i,
  /\b(no excuses|lazy|shame|pathetic|failure|weak)\b/i,
  /\b(push through pain|ignore pain|until you drop)\b/i,
];

export function isRecommendationSafe(rec: ComebackRecommendation): boolean {
  const combined = [
    rec.title,
    rec.encouragement,
    rec.why_it_fits,
    rec.alternative_option,
    ...rec.steps,
  ].join(" ");
  return !BANNED_SAFETY_PATTERNS.some((pattern) => pattern.test(combined));
}

export function buildRuleBasedComeback(
  input: ComebackInput
): ComebackRecommendation {
  const minutes = Math.min(20, Math.max(5, Math.min(input.available_minutes, input.energy_level === "tired" || input.energy_level === "sore" ? 10 : 15)));
  const namePrefix =
    input.display_name && input.display_name !== "You"
      ? `${input.display_name}, `
      : "";
  const rawGapCopy =
    input.days_since_last_activity !== null && input.days_since_last_activity >= 2
      ? `Coming back after ${input.days_since_last_activity} days is completely normal — nothing is reset.`
      : "Showing up small still builds the habit.";
  const gapCopy = namePrefix
    ? rawGapCopy.charAt(0).toLowerCase() + rawGapCopy.slice(1)
    : rawGapCopy;

  if (input.energy_level === "sore") {
    return {
      title: `${minutes}-min gentle mobility reset`,
      activity_type: "stretch",
      duration_minutes: minutes,
      session_mode: "short",
      encouragement: `${namePrefix}${gapCopy} Easy movement helps you stay connected without pushing.`,
      why_it_fits: `Chosen for sore days and your ${input.available_minutes}-minute window — zero impact, calm pace.`,
      steps: [
        "Slow shoulder rolls and neck tilts for 2 minutes.",
        "Gentle seated forward fold and hip opener stretches.",
        "Finish with 5 slow breaths and check in.",
      ],
      alternative_option: "Prefer fresh air? Swap for a slow 5-minute stroll down the block.",
    };
  }

  if (input.energy_level === "busy") {
    const shortMin = Math.min(10, Math.max(5, input.available_minutes));
    const activityType: ActivityType =
      input.preferred_activity === "home" ? "home" : "walking";
    return {
      title:
        activityType === "home"
          ? `${shortMin}-min quick floor reset`
          : `${shortMin}-min brisk breather walk`,
      activity_type: activityType,
      duration_minutes: shortMin,
      session_mode: "short",
      encouragement: `${namePrefix ? `${namePrefix}busy` : "Busy"} days happen to everyone. A tiny ${shortMin}-minute rep keeps the door open.`,
      why_it_fits: `Fits inside a packed schedule (${shortMin} min) and moves you closer to your ${input.weekly_goal_sessions}/week goal.`,
      steps:
        activityType === "home"
          ? [
              "Set a timer — no equipment or outfit change required.",
              "Do 2 easy rounds: wall pushups, slow squats, and arm circles.",
              "Stop the moment the timer ends and log it.",
            ]
          : [
              "Put on shoes and pick one podcast track or song.",
              "Walk out for half the timer, then turn right back.",
              "Tap complete as soon as you step inside.",
            ],
      alternative_option: "Even tighter on time? Do 5 minutes of standing stretches between tasks.",
    };
  }

  if (input.energy_level === "tired") {
    const shortMin = Math.min(8, Math.max(5, input.available_minutes));
    return {
      title: `${shortMin}-min low-effort stroll`,
      activity_type: "walking",
      duration_minutes: shortMin,
      session_mode: "short",
      encouragement: `${namePrefix}${gapCopy} Low energy does not mean zero progress — keep the pace ridiculously easy.`,
      why_it_fits: `Matched to low energy: a short, relaxed ${shortMin}-minute movement instead of a full workout.`,
      steps: [
        "Drink a glass of water and step into comfortable shoes.",
        "Walk at a conversational, unhurried pace around your block or hallway.",
        "Log the session and let your squad celebrate the check-in.",
      ],
      alternative_option: "Stay indoors with a 5-minute seated or floor stretch instead.",
    };
  }

  // unmotivated
  const chosen: ActivityType = input.preferred_activity;
  const pickMinutes = Math.min(12, Math.max(5, input.available_minutes));

  if (chosen === "gym") {
    return {
      title: `${pickMinutes}-min gym cameo`,
      activity_type: "gym",
      duration_minutes: pickMinutes,
      session_mode: "short",
      encouragement: `${namePrefix}${gapCopy} Make today's only rule walking through the door for ${pickMinutes} minutes.`,
      why_it_fits: `Built for low motivation around your preferred gym routine, with zero pressure to stay longer.`,
      steps: [
        "Warm up on a treadmill or bike for 4 easy minutes.",
        "Pick just 1 or 2 comfortable machines for 2 relaxed sets.",
        "Head home anytime after the timer ends — it counts in full.",
      ],
      alternative_option: "Skip the commute today and take a 5-minute walk outside instead.",
    };
  }

  if (chosen === "home") {
    return {
      title: `${pickMinutes}-min one-song movement`,
      activity_type: "home",
      duration_minutes: pickMinutes,
      session_mode: "short",
      encouragement: `${namePrefix}${gapCopy} Don't wait for motivation — start tiny and let the first minute do the work.`,
      why_it_fits: `Matches your home workout preference with a bite-sized ${pickMinutes}-minute restart.`,
      steps: [
        "Queue 2 songs you genuinely enjoy.",
        "Move at an easy pace: march in place, light squats, and shoulder openers.",
        "Wrap up as soon as the music finishes.",
      ],
      alternative_option: "Not feeling bodyweight moves? Swap to a 5-minute stretch on the floor.",
    };
  }

  return {
    title: `${pickMinutes}-min reset walk`,
    activity_type: "walking",
    duration_minutes: pickMinutes,
    session_mode: "short",
    encouragement: `${namePrefix}${gapCopy} No big workout needed — just trade scrolling for one short loop.`,
    why_it_fits: `Honors your walking preference and keeps the barrier super low (${pickMinutes} min).`,
    steps: [
      "Leave the pressure at home and bring headphones if you want.",
      "Walk out for half your timer, notice something new, and loop back.",
      "Share it with your squad so showing up doesn't feel solo.",
    ],
    alternative_option: "Rainy or late? Do 5 minutes of gentle indoor stretching instead.",
  };
}

export function buildGeminiPrompt(input: ComebackInput): string {
  const safeNote = input.user_note?.trim()
    ? `User's own note: "${input.user_note.trim()}"`
    : "No extra note provided.";

  return `You are ShowUp's warm, supportive AI comeback companion for fitness beginners and Gen Z.
Philosophy: "No pressure, just progress." Theme: "Every rep moves you forward."

User context:
- Energy/state right now: ${input.energy_level}
- Available time: ${input.available_minutes} minutes
- Preferred activity: ${input.preferred_activity} (valid options: gym, walking, home, stretch)
- Personal weekly goal: ${input.weekly_goal_sessions} sessions/week
- Completed so far this week: ${input.completed_this_week}
- Days since last activity: ${input.days_since_last_activity ?? "unknown (maybe first session)"}
- Recent activity types: ${input.recent_activity_types.length > 0 ? input.recent_activity_types.join(", ") : "none yet"}
- ${safeNote}

Task: Recommend ONE achievable, beginner-friendly next step right now.
Strict rules:
- duration_minutes MUST be an integer between 5 and 25, and MUST NOT exceed ${Math.min(25, input.available_minutes)}.
- session_mode MUST be "short" (5-12 min) or "regular" (13-25 min).
- activity_type MUST be one of: "gym", "walking", "home", "stretch".
- NO medical claims, NO injury diagnosis/rehab advice, NO calorie/weight/diet talk.
- NO guilt, NO shaming, NO streak-pressure, NO "no excuses" hustle tone.
- Keep language friendly, grounded, natural, and concise (Gen Z approachable, not cringey).
- Return ONLY valid JSON matching this exact schema:
{
  "title": string (3-60 chars),
  "activity_type": "gym" | "walking" | "home" | "stretch",
  "duration_minutes": number (5-25),
  "session_mode": "short" | "regular",
  "encouragement": string (warm 1-2 sentences, max 200 chars),
  "why_it_fits": string (1 short sentence linking to their time/energy/goal, max 160 chars),
  "steps": string[] (exactly 3 short concrete beginner steps, each under 110 chars),
  "alternative_option": string (1 gentler backup swap, max 120 chars)
}`;
}
