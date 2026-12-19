import { getRecipesByIds } from "@/lib/db/recipe";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Invalid request: ids must be a non-empty array" },
        { status: 400 }
      );
    }

    // Validate all IDs are numbers
    const recipeIds = ids.map((id: unknown) => {
      const numId = typeof id === "number" ? id : parseInt(String(id), 10);
      if (isNaN(numId)) {
        throw new Error(`Invalid recipe ID: ${id}`);
      }
      return numId;
    });

    const recipes = await getRecipesByIds(recipeIds);
    
    return NextResponse.json(recipes);
  } catch (error) {
    console.error("Error fetching recipes:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch recipes" },
      { status: 500 }
    );
  }
}

