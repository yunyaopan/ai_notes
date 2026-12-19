import { createClient } from "@/lib/supabase/server";
import { parseProcedures } from "@/lib/parsers/procedure-parser";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { text } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    const parsed = await parseProcedures(text);
    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Error parsing procedures:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to parse procedures" },
      { status: 500 }
    );
  }
}

