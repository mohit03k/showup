import { NextRequest, NextResponse } from "next/server";
import { joinSquadSchema } from "@/lib/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to join live squads.",
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json(
      { error: "Authentication token required to join a live squad." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = joinSquadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Enter a valid invite code.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServerClient(token);
  if (!supabase) {
    return NextResponse.json(
      { error: "Unable to initialize Supabase client." },
      { status: 500 }
    );
  }

  const { data, error } = await supabase.rpc("join_squad_by_code", {
    raw_code: parsed.data.code,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Could not join squad with that code." },
      { status: 400 }
    );
  }

  return NextResponse.json({ squad: data }, { status: 200 });
}
