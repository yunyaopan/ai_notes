import { createClient } from "@/lib/supabase/server";
import { parseIngredients } from "@/lib/parsers/ingredient-parser";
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

    const parsed = await parseIngredients(text);
    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Error parsing ingredients:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to parse ingredients" },
      { status: 500 }
    );
  }
}

