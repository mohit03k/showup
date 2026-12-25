"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MotionConfig } from "motion/react";
import {
  buildMemberViews,
  createInitialDemoState,
  DEMO_USER_ID,
  loadDemoState,
  MODE_PREF_STORAGE_KEY,
  resetDemoState,
  saveDemoState,
  type DemoState,
} from "@/lib/demo-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  ActivityLog,
  ActivityReaction,
  AppDataMode,
  FitnessPreferences,
  LogActivityPayload,
  OnboardingPayload,
  Profile,
  ReactionKey,
  Squad,
  SquadMemberView,
} from "@/lib/types";
import {
  generateInviteCode,
  getInitials,
  getWeekStartISO,
  pickAvatarColor,
} from "@/lib/utils";

interface ShowUpContextValue {
  ready: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  supabaseAvailable: boolean;
  mode: AppDataMode;
  switchMode: (nextMode: AppDataMode) => Promise<void>;
  profile: Profile | null;
  preferences: FitnessPreferences | null;
  squad: Squad | null;
  members: SquadMemberView[];
  activities: ActivityLog[];
  reactions: ActivityReaction[];
  myActivities: ActivityLog[];
  squadFeed: ActivityLog[];
  completeOnboarding: (payload: OnboardingPayload) => Promise<void>;
  skipOnboarding: () => Promise<void>;
  updatePreferences: (payload: OnboardingPayload) => Promise<void>;
  logActivity: (payload: LogActivityPayload) => Promise<ActivityLog>;
  deleteActivity: (activityId: string) => Promise<void>;
  createSquad: (name: string, weeklyGoalSessions: number) => Promise<Squad>;
  joinSquadByCode: (code: string) => Promise<Squad>;
  leaveSquad: () => Promise<void>;
  toggleReaction: (activityLogId: string, emojiKey: ReactionKey) => Promise<void>;
  resetDemo: () => void;
  refreshData: () => Promise<void>;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  profileOpen: boolean;
  setProfileOpen: (open: boolean) => void;
  comebackOpen: boolean;
  setComebackOpen: (open: boolean) => void;
  pendingJoinCode: string | null;
  clearPendingJoinCode: () => void;
}

const ShowUpContext = createContext<ShowUpContextValue | null>(null);

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return fallback;
}

export function ShowUpProvider({ children }: { children: React.ReactNode }) {
  const supabaseAvailable = useMemo(() => isSupabaseConfigured(), []);
  const [ready, setReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<AppDataMode>("demo");

  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<FitnessPreferences | null>(null);
  const [squad, setSquad] = useState<Squad | null>(null);
  const [memberRows, setMemberRows] = useState<DemoState["members"]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [reactions, setReactions] = useState<ActivityReaction[]>([]);

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [comebackOpen, setComebackOpen] = useState(false);
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(null);

  const applyDemoState = useCallback((state: DemoState) => {
    setProfile(state.profile);
    setPreferences(state.preferences);
    setSquad(state.squad);
    setMemberRows(state.members);
    setActivities(state.activities);
    setReactions(state.reactions);
  }, []);

  const hydrateLiveData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data: sessionData } = await supabase.auth.getSession();
    let userId = sessionData.session?.user?.id;

    if (!userId) {
      const { data: anonData, error: anonError } =
        await supabase.auth.signInAnonymously();
      if (anonError || !anonData.user) {
        throw new Error(
          anonError?.message ||
            "Could not start anonymous session. Make sure Anonymous Sign-Ins are enabled in Supabase Auth."
        );
      }
      userId = anonData.user.id;
    }

    // Ensure profile exists
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    let activeProfile = existingProfile as Profile | null;
    if (!activeProfile) {
      const { data: createdProfile, error: createErr } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            display_name: "Friend",
            avatar_initials: "FR",
            avatar_color: pickAvatarColor(userId),
            onboarding_completed: false,
          },
          { onConflict: "id" }
        )
        .select("*")
        .single();
      if (createErr) throw createErr;
      activeProfile = createdProfile as Profile;
    }

    // Ensure fitness preferences exist
    const { data: existingPrefs } = await supabase
      .from("fitness_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    let activePrefs = existingPrefs as FitnessPreferences | null;
    if (!activePrefs) {
      const { data: createdPrefs, error: prefsErr } = await supabase
        .from("fitness_preferences")
        .upsert(
          {
            user_id: userId,
            experience_level: "beginner",
            preferred_activity: "walking",
            available_minutes: 15,
            weekly_goal_sessions: 3,
          },
          { onConflict: "user_id" }
        )
        .select("*")
        .single();
      if (prefsErr) throw prefsErr;
      activePrefs = createdPrefs as FitnessPreferences;
    }

    // Load user's primary squad (most recently joined)
    const { data: myMemberships } = await supabase
      .from("squad_memberships")
      .select("squad_id, role, joined_at")
      .eq("user_id", userId)
      .order("joined_at", { ascending: false })
      .limit(1);

    let activeSquad: Squad | null = null;
    let squadMembers: DemoState["members"] = [];
    const profileMap = new Map<string, Profile>();
    profileMap.set(activeProfile.id, activeProfile);

    const activeMembership = myMemberships?.[0];
    if (activeMembership?.squad_id) {
      const { data: squadRow } = await supabase
        .from("squads")
        .select("*")
        .eq("id", activeMembership.squad_id)
        .maybeSingle();

      if (squadRow) {
        activeSquad = squadRow as Squad;
        const { data: rawMemberships } = await supabase
          .from("squad_memberships")
          .select("user_id, role, joined_at")
          .eq("squad_id", activeSquad.id);

        const memberIds = (rawMemberships ?? []).map((m) => m.user_id as string);
        if (memberIds.length > 0) {
          const { data: memberProfiles } = await supabase
            .from("profiles")
            .select("*")
            .in("id", memberIds);

          for (const p of (memberProfiles ?? []) as Profile[]) {
            profileMap.set(p.id, p);
          }

          squadMembers = (rawMemberships ?? []).map((m) => {
            const p = profileMap.get(m.user_id as string);
            return {
              user_id: m.user_id as string,
              display_name: p?.display_name ?? "Friend",
              avatar_initials: p?.avatar_initials ?? "FR",
              avatar_color: p?.avatar_color ?? "#E3E6E2",
              role: (m.role as "creator" | "member") ?? "member",
              joined_at: m.joined_at as string,
            };
          });
        }
      }
    }

    // Fetch own + shared squad activity logs
    const activitiesQuery = activeSquad
      ? supabase
          .from("activity_logs")
          .select("*")
          .or(
            `user_id.eq.${userId},and(squad_id.eq.${activeSquad.id},shared_with_squad.eq.true)`
          )
      : supabase.from("activity_logs").select("*").eq("user_id", userId);

    const { data: rawActivities, error: actErr } = await activitiesQuery
      .order("completed_at", { ascending: false })
      .limit(100);

    if (actErr) throw actErr;

    const hydratedActivities = ((rawActivities ?? []) as ActivityLog[]).map(
      (act) => {
        const author = profileMap.get(act.user_id);
        return {
          ...act,
          author_name: author?.display_name ?? "Friend",
          author_initials: author?.avatar_initials ?? "FR",
          author_color: author?.avatar_color ?? "#E3E6E2",
        };
      }
    );

    const activityIds = hydratedActivities.map((a) => a.id);
    let hydratedReactions: ActivityReaction[] = [];
    if (activityIds.length > 0) {
      const { data: rawReactions } = await supabase
        .from("activity_reactions")
        .select("*")
        .in("activity_log_id", activityIds);
      hydratedReactions = (rawReactions ?? []) as ActivityReaction[];
    }

    setProfile(activeProfile);
    setPreferences(activePrefs);
    setSquad(activeSquad);
    setMemberRows(squadMembers);
    setActivities(hydratedActivities);
    setReactions(hydratedReactions);
    return activeProfile;
  }, []);

  // Capture ?join=CODE invite links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get("join");
    if (joinCode && joinCode.trim().length >= 4) {
      setPendingJoinCode(joinCode.trim().toUpperCase());
    }
  }, []);

  // Initial bootstrap
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setIsLoading(true);
      setError(null);
      try {
        const savedPref =
          typeof window !== "undefined"
            ? window.localStorage.getItem(MODE_PREF_STORAGE_KEY)
            : null;
        const shouldUseLive =
          supabaseAvailable && savedPref !== "demo";

        if (shouldUseLive) {
          setMode("live");
          const liveProfile = await hydrateLiveData();
          if (!cancelled && liveProfile && !liveProfile.onboarding_completed) {
            setOnboardingOpen(true);
          }
        } else {
          setMode("demo");
          const demo = loadDemoState();
          if (!cancelled) {
            applyDemoState(demo);
            if (!demo.profile.onboarding_completed) {
              setOnboardingOpen(true);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            extractErrorMessage(
              err,
              "Could not connect to live backend. Using isolated Demo Mode."
            )
          );
          setMode("demo");
          const demo = loadDemoState();
          applyDemoState(demo);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setReady(true);
        }
      }
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [applyDemoState, hydrateLiveData, supabaseAvailable]);

  // Realtime updates when in live mode with a squad
  useEffect(() => {
    if (mode !== "live" || !squad?.id) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`showup-squad-${squad.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "activity_logs",
          filter: `squad_id=eq.${squad.id}`,
        },
        () => {
          void hydrateLiveData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "activity_reactions",
        },
        () => {
          void hydrateLiveData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "squad_memberships",
          filter: `squad_id=eq.${squad.id}`,
        },
        () => {
          void hydrateLiveData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [hydrateLiveData, mode, squad?.id]);

  const switchMode = useCallback(
    async (nextMode: AppDataMode) => {
      if (nextMode === "live" && !supabaseAvailable) {
        setError("Supabase environment variables are not configured yet.");
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(MODE_PREF_STORAGE_KEY, nextMode);
        }
        if (nextMode === "live") {
          setMode("live");
          await hydrateLiveData();
        } else {
          setMode("demo");
          applyDemoState(loadDemoState());
        }
      } catch (err) {
        setError(extractErrorMessage(err, "Failed to switch mode."));
      } finally {
        setIsLoading(false);
      }
    },
    [applyDemoState, hydrateLiveData, supabaseAvailable]
  );

  const persistDemoPatch = useCallback(
    (updater: (current: DemoState) => DemoState) => {
      const current = loadDemoState();
      const updated = updater(current);
      saveDemoState(updated);
      applyDemoState(updated);
      return updated;
    },
    [applyDemoState]
  );

  const updatePreferences = useCallback(
    async (payload: OnboardingPayload) => {
      setError(null);
      const now = new Date().toISOString();
      const initials = getInitials(payload.display_name);

      if (mode === "demo") {
        persistDemoPatch((current) => {
          const nextProfile: Profile = {
            ...current.profile,
            display_name: payload.display_name.trim(),
            avatar_initials: initials,
            onboarding_completed: true,
            updated_at: now,
          };
          const nextPrefs: FitnessPreferences = {
            ...current.preferences,
            experience_level: payload.experience_level,
            preferred_activity: payload.preferred_activity,
            available_minutes: payload.available_minutes,
            weekly_goal_sessions: payload.weekly_goal_sessions,
            updated_at: now,
          };
          const nextMembers = current.members.map((m) =>
            m.user_id === DEMO_USER_ID
              ? {
                  ...m,
                  display_name: nextProfile.display_name,
                  avatar_initials: initials,
                }
              : m
          );
          const nextActivities = current.activities.map((a) =>
            a.user_id === DEMO_USER_ID
              ? {
                  ...a,
                  author_name: nextProfile.display_name,
                  author_initials: initials,
                }
              : a
          );
          return {
            ...current,
            profile: nextProfile,
            preferences: nextPrefs,
            members: nextMembers,
            activities: nextActivities,
          };
        });
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !profile) throw new Error("Not connected to Supabase.");

      const { error: profErr } = await supabase
        .from("profiles")
        .update({
          display_name: payload.display_name.trim(),
          avatar_initials: initials,
          onboarding_completed: true,
        })
        .eq("id", profile.id);
      if (profErr) throw profErr;

      const { error: prefsErr } = await supabase
        .from("fitness_preferences")
        .upsert({
          user_id: profile.id,
          experience_level: payload.experience_level,
          preferred_activity: payload.preferred_activity,
          available_minutes: payload.available_minutes,
          weekly_goal_sessions: payload.weekly_goal_sessions,
        });
      if (prefsErr) throw prefsErr;

      const weekStart = getWeekStartISO();
      await supabase.from("weekly_goals").upsert(
        {
          user_id: profile.id,
          week_start: weekStart,
          target_sessions: payload.weekly_goal_sessions,
          target_minutes: payload.weekly_goal_sessions * payload.available_minutes,
        },
        { onConflict: "user_id,week_start" }
      );

      await hydrateLiveData();
    },
    [hydrateLiveData, mode, persistDemoPatch, profile]
  );

  const completeOnboarding = useCallback(
    async (payload: OnboardingPayload) => {
      await updatePreferences(payload);
      setOnboardingOpen(false);
    },
    [updatePreferences]
  );

  const skipOnboarding = useCallback(async () => {
    setOnboardingOpen(false);
    if (mode === "demo") {
      persistDemoPatch((current) => ({
        ...current,
        profile: {
          ...current.profile,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        },
      }));
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (supabase && profile) {
      await supabase
        .from("profiles")
        .update({ onboarding_completed: true })
        .eq("id", profile.id);
      await hydrateLiveData();
    }
  }, [hydrateLiveData, mode, persistDemoPatch, profile]);

  const logActivity = useCallback(
    async (payload: LogActivityPayload): Promise<ActivityLog> => {
      setError(null);
      const completedAt = payload.completed_at ?? new Date().toISOString();
      const weekStart = getWeekStartISO(new Date(completedAt));

      if (mode === "demo") {
        const id = `demo-act-${Date.now()}`;
        const activeUser = profile ?? loadDemoState().profile;
        const entry: ActivityLog = {
          id,
          user_id: activeUser.id,
          squad_id: squad?.id ?? null,
          activity_type: payload.activity_type,
          title: payload.title,
          duration_minutes: payload.duration_minutes,
          session_mode: payload.session_mode,
          feeling: payload.feeling,
          note: payload.note,
          shared_with_squad: payload.shared_with_squad && Boolean(squad),
          completed_at: completedAt,
          week_start: weekStart,
          created_at: new Date().toISOString(),
          author_name: activeUser.display_name,
          author_initials: activeUser.avatar_initials,
          author_color: activeUser.avatar_color,
        };
        persistDemoPatch((current) => ({
          ...current,
          activities: [entry, ...current.activities],
        }));
        return entry;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !profile) throw new Error("Not connected to Supabase.");

      const { data, error: insertErr } = await supabase
        .from("activity_logs")
        .insert({
          user_id: profile.id,
          squad_id: squad?.id ?? null,
          activity_type: payload.activity_type,
          title: payload.title,
          duration_minutes: payload.duration_minutes,
          session_mode: payload.session_mode,
          feeling: payload.feeling,
          note: payload.note,
          shared_with_squad: payload.shared_with_squad && Boolean(squad),
          completed_at: completedAt,
          week_start: weekStart,
        })
        .select("*")
        .single();

      if (insertErr) throw insertErr;
      await hydrateLiveData();
      return {
        ...(data as ActivityLog),
        author_name: profile.display_name,
        author_initials: profile.avatar_initials,
        author_color: profile.avatar_color,
      };
    },
    [hydrateLiveData, mode, persistDemoPatch, profile, squad]
  );

  const deleteActivity = useCallback(
    async (activityId: string) => {
      setError(null);
      if (mode === "demo") {
        persistDemoPatch((current) => ({
          ...current,
          activities: current.activities.filter((a) => a.id !== activityId),
          reactions: current.reactions.filter(
            (r) => r.activity_log_id !== activityId
          ),
        }));
        return;
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Not connected to Supabase.");
      const { error: delErr } = await supabase
        .from("activity_logs")
        .delete()
        .eq("id", activityId);
      if (delErr) throw delErr;
      await hydrateLiveData();
    },
    [hydrateLiveData, mode, persistDemoPatch]
  );

  const createSquad = useCallback(
    async (name: string, weeklyGoalSessions: number): Promise<Squad> => {
      setError(null);
      if (mode === "demo") {
        const newSquad: Squad = {
          id: `demo-squad-${Date.now()}`,
          name: name.trim(),
          invite_code: generateInviteCode(),
          weekly_goal_sessions: weeklyGoalSessions,
          created_by: profile?.id ?? DEMO_USER_ID,
          created_at: new Date().toISOString(),
        };
        persistDemoPatch((current) => ({
          ...current,
          squad: newSquad,
          members: [
            {
              user_id: current.profile.id,
              display_name: current.profile.display_name,
              avatar_initials: current.profile.avatar_initials,
              avatar_color: current.profile.avatar_color,
              role: "creator",
              joined_at: new Date().toISOString(),
            },
          ],
          activities: current.activities.map((a) =>
            a.user_id === current.profile.id
              ? { ...a, squad_id: newSquad.id }
              : a
          ),
        }));
        return newSquad;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Not connected to Supabase.");
      const { data, error: rpcErr } = await supabase.rpc(
        "create_squad_with_member",
        {
          squad_name: name.trim(),
          squad_weekly_goal: weeklyGoalSessions,
        }
      );
      if (rpcErr) throw rpcErr;
      await hydrateLiveData();
      return data as Squad;
    },
    [hydrateLiveData, mode, persistDemoPatch, profile?.id]
  );

  const joinSquadByCode = useCallback(
    async (rawCode: string): Promise<Squad> => {
      setError(null);
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length < 4) {
        throw new Error("Enter a valid invite code.");
      }

      if (mode === "demo") {
        if (code === "SHOWUP") {
          const restored = persistDemoPatch((current) => {
            const sample = createInitialDemoState();
            const mergedMembers = [
              {
                user_id: current.profile.id,
                display_name: current.profile.display_name,
                avatar_initials: current.profile.avatar_initials,
                avatar_color: current.profile.avatar_color,
                role: "member" as const,
                joined_at: new Date().toISOString(),
              },
              ...sample.members.filter((m) => m.user_id !== DEMO_USER_ID),
            ];
            return {
              ...current,
              squad: sample.squad,
              members: mergedMembers,
            };
          });
          if (restored.squad) return restored.squad;
        }
        // Create an isolated demo preview squad matching the entered code so users can see the flow
        const joinedSquad: Squad = {
          id: `demo-joined-${code}`,
          name: `Crew ${code} (Demo)`,
          invite_code: code,
          weekly_goal_sessions: 12,
          created_by: "demo-host",
          created_at: new Date().toISOString(),
        };
        persistDemoPatch((current) => ({
          ...current,
          squad: joinedSquad,
          members: [
            {
              user_id: current.profile.id,
              display_name: current.profile.display_name,
              avatar_initials: current.profile.avatar_initials,
              avatar_color: current.profile.avatar_color,
              role: "member",
              joined_at: new Date().toISOString(),
            },
            {
              user_id: "demo-host",
              display_name: "Sam (Sample)",
              avatar_initials: "SM",
              avatar_color: "#5CE1A8",
              role: "creator",
              joined_at: new Date().toISOString(),
            },
          ],
        }));
        return joinedSquad;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Not connected to Supabase.");
      const { data, error: rpcErr } = await supabase.rpc("join_squad_by_code", {
        raw_code: code,
      });
      if (rpcErr) throw rpcErr;
      await hydrateLiveData();
      return data as Squad;
    },
    [hydrateLiveData, mode, persistDemoPatch]
  );

  const leaveSquad = useCallback(async () => {
    setError(null);
    if (mode === "demo") {
      persistDemoPatch((current) => ({
        ...current,
        squad: null,
        members: [],
      }));
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !profile || !squad) return;
    const { error: delErr } = await supabase
      .from("squad_memberships")
      .delete()
      .eq("squad_id", squad.id)
      .eq("user_id", profile.id);
    if (delErr) throw delErr;
    await hydrateLiveData();
  }, [hydrateLiveData, mode, persistDemoPatch, profile, squad]);

  const toggleReaction = useCallback(
    async (activityLogId: string, emojiKey: ReactionKey) => {
      if (!profile) return;
      const existing = reactions.find(
        (r) =>
          r.activity_log_id === activityLogId &&
          r.user_id === profile.id &&
          r.emoji_key === emojiKey
      );

      if (mode === "demo") {
        persistDemoPatch((current) => {
          if (existing) {
            return {
              ...current,
              reactions: current.reactions.filter((r) => r.id !== existing.id),
            };
          }
          const created: ActivityReaction = {
            id: `demo-rx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            activity_log_id: activityLogId,
            user_id: profile.id,
            emoji_key: emojiKey,
            created_at: new Date().toISOString(),
          };
          return {
            ...current,
            reactions: [...current.reactions, created],
          };
        });
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      // Optimistic update
      if (existing) {
        setReactions((prev) => prev.filter((r) => r.id !== existing.id));
        const { error: delErr } = await supabase
          .from("activity_reactions")
          .delete()
          .eq("id", existing.id);
        if (delErr) {
          setError(delErr.message);
          await hydrateLiveData();
        }
      } else {
        const tempId = `temp-${Date.now()}`;
        setReactions((prev) => [
          ...prev,
          {
            id: tempId,
            activity_log_id: activityLogId,
            user_id: profile.id,
            emoji_key: emojiKey,
            created_at: new Date().toISOString(),
          },
        ]);
        const { error: insErr } = await supabase
          .from("activity_reactions")
          .insert({
            activity_log_id: activityLogId,
            user_id: profile.id,
            emoji_key: emojiKey,
          });
        if (insErr) {
          setError(insErr.message);
        }
        await hydrateLiveData();
      }
    },
    [hydrateLiveData, mode, persistDemoPatch, profile, reactions]
  );

  const resetDemo = useCallback(() => {
    const fresh = resetDemoState();
    applyDemoState(fresh);
    setOnboardingOpen(false);
  }, [applyDemoState]);

  const refreshData = useCallback(async () => {
    if (mode === "live") {
      await hydrateLiveData();
    } else {
      applyDemoState(loadDemoState());
    }
  }, [applyDemoState, hydrateLiveData, mode]);

  const members = useMemo(
    () =>
      buildMemberViews(
        memberRows,
        activities,
        profile?.id ?? DEMO_USER_ID
      ),
    [activities, memberRows, profile?.id]
  );

  const myActivities = useMemo(() => {
    if (!profile) return [];
    return activities
      .filter((a) => a.user_id === profile.id)
      .sort(
        (a, b) =>
          new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
      );
  }, [activities, profile]);

  const squadFeed = useMemo(() => {
    if (!squad) return [];
    return activities
      .filter((a) => a.shared_with_squad && a.squad_id === squad.id)
      .sort(
        (a, b) =>
          new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
      )
      .map((a) => ({
        ...a,
        reactions: reactions.filter((r) => r.activity_log_id === a.id),
      }));
  }, [activities, reactions, squad]);

  const value: ShowUpContextValue = {
    ready,
    isLoading,
    error,
    clearError: () => setError(null),
    supabaseAvailable,
    mode,
    switchMode,
    profile,
    preferences,
    squad,
    members,
    activities,
    reactions,
    myActivities,
    squadFeed,
    completeOnboarding,
    skipOnboarding,
    updatePreferences,
    logActivity,
    deleteActivity,
    createSquad,
    joinSquadByCode,
    leaveSquad,
    toggleReaction,
    resetDemo,
    refreshData,
    onboardingOpen,
    setOnboardingOpen,
    profileOpen,
    setProfileOpen,
    comebackOpen,
    setComebackOpen,
    pendingJoinCode,
    clearPendingJoinCode: () => setPendingJoinCode(null),
  };

  return (
    <ShowUpContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ShowUpContext.Provider>
  );
}

export function useShowUp(): ShowUpContextValue {
  const ctx = useContext(ShowUpContext);
  if (!ctx) {
    throw new Error("useShowUp must be used inside ShowUpProvider.");
  }
  return ctx;
}
