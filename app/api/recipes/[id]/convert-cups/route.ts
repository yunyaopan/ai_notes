import { createClient } from "@/lib/supabase/server";
import { getRecipeById, updateRecipe } from "@/lib/db/recipe";
import { convertCupsToGrams } from "@/lib/parsers/ingredient-converter";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const recipeId = parseInt(id, 10);
    
    if (isNaN(recipeId)) {
      return NextResponse.json(
        { error: "Invalid recipe ID" },
        { status: 400 }
      );
    }

    // Fetch recipe and verify ownership
    const recipe = await getRecipeById(recipeId);
    
    if (!recipe) {
      return NextResponse.json(
        { error: "Recipe not found" },
        { status: 404 }
      );
    }

    // Verify user owns the recipe
    if (recipe.user_id !== user.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Convert cups to grams
    const convertedIngredients = await convertCupsToGrams(recipe.ingredients);

    // Update recipe with converted ingredients
    const updatedRecipe = await updateRecipe(recipeId, {
      ingredients: convertedIngredients.map((ing) => ({
        ingredient_name: ing.ingredient_name,
        quantity_original: ing.quantity_original,
        unit_original: ing.unit_original,
        quantity_converted: ing.quantity_converted,
        unit_converted: ing.unit_converted,
        notes: ing.notes ?? null,
        section: ing.section ?? null,
        order_index: ing.order_index,
      })),
    });

    return NextResponse.json(updatedRecipe);
  } catch (error) {
    console.error("Error converting cups to grams:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to convert cups to grams" },
      { status: 500 }
    );
  }
}

