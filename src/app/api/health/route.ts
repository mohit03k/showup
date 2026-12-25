import { NextResponse } from "next/server";
import { isGeminiConfiguredServer, isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfiguredServer(),
    mode: isSupabaseConfigured() ? "live_available" : "demo_only",
  });
}
