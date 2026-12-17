import { NextResponse } from "next/server";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { mapDriveFromDB } from "@/lib/supabase/service";
import { MOCK_PLACEMENT_DRIVES } from "@/lib/mock-data";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

export async function GET() {
  if (isServerSupabaseConfigured) {
    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase
        .from("placement_drives")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const drives = (data || []).map(mapDriveFromDB);
      return NextResponse.json({ drives });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to fetch drives from Supabase";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  try {
    const res = await fetch(`${BACKEND_URL}/api/drives`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      return NextResponse.json({ drives: data.drives ?? [] });
    }
  } catch {
    // Fall back to mock drives when backend is offline
  }

  return NextResponse.json({ drives: MOCK_PLACEMENT_DRIVES });
}
