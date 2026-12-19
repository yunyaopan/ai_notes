import { createClient } from "@/lib/supabase/server";
import { getRecipeById, updateRecipe } from "@/lib/db/recipe";
import { scaleIngredients } from "@/lib/utils/ingredient-scaling";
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

    // Parse request body
    const body = await request.json();
    const { selectedIngredientIndex, newQuantity } = body;

    if (typeof selectedIngredientIndex !== "number" || selectedIngredientIndex < 0) {
      return NextResponse.json(
        { error: "Invalid selected ingredient index" },
        { status: 400 }
      );
    }

    if (typeof newQuantity !== "number" || newQuantity <= 0) {
      return NextResponse.json(
        { error: "Invalid new quantity" },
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

    // Scale ingredients
    const scaledIngredients = scaleIngredients(
      recipe.ingredients,
      selectedIngredientIndex,
      newQuantity
    );

    // Update recipe with scaled ingredients
    const updatedRecipe = await updateRecipe(recipeId, {
      ingredients: scaledIngredients.map((ing) => ({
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
    console.error("Error scaling ingredients:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to scale ingredients" },
      { status: 500 }
    );
  }
}

