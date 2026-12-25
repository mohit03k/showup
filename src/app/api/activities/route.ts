import { NextRequest, NextResponse } from "next/server";
import { logActivitySchema } from "@/lib/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getWeekStartISO } from "@/lib/utils";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Demo sessions are saved locally in your browser." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json(
      { error: "Authentication token required." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = logActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check your workout details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServerClient(token);
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 500 });
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData.user) {
    return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  }

  const completedAt = parsed.data.completed_at ?? new Date().toISOString();
  const weekStart = getWeekStartISO(new Date(completedAt));

  const { data, error } = await supabase
    .from("activity_logs")
    .insert({
      user_id: userData.user.id,
      squad_id: parsed.data.squad_id ?? null,
      activity_type: parsed.data.activity_type,
      title: parsed.data.title,
      duration_minutes: parsed.data.duration_minutes,
      session_mode: parsed.data.session_mode,
      feeling: parsed.data.feeling ?? null,
      note: parsed.data.note ?? null,
      shared_with_squad: parsed.data.shared_with_squad,
      completed_at: completedAt,
      week_start: weekStart,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message || "Could not save activity." },
      { status: 400 }
    );
  }

  return NextResponse.json({ activity: data }, { status: 201 });
}
