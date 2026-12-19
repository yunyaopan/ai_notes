import { createClient } from "@/lib/supabase/server";
import type {
  Recipe,
  Ingredient,
  RecipeWithDetails,
  CreateRecipeInput,
  UpdateRecipeInput,
} from "@/lib/types/recipe";

export async function getRecipes(): Promise<Recipe[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getRecipeById(id: number): Promise<RecipeWithDetails | null> {
  const supabase = await createClient();
  
  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .single();

  if (recipeError) throw recipeError;
  if (!recipe) return null;

  const { data: ingredients, error: ingredientsError } = await supabase
    .from("ingredients")
    .select("*")
    .eq("recipe_id", id)
    .order("order_index", { ascending: true });

  if (ingredientsError) throw ingredientsError;

  const { data: procedures, error: proceduresError } = await supabase
    .from("procedures")
    .select("*")
    .eq("recipe_id", id)
    .order("order_index", { ascending: true });

  if (proceduresError) throw proceduresError;

  return {
    ...recipe,
    ingredients: ingredients || [],
    procedures: procedures || [],
  };
}

export async function getRecipesByIds(ids: number[]): Promise<RecipeWithDetails[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error("User not authenticated");
  }

  if (ids.length === 0) {
    return [];
  }

  // Fetch recipes
  const { data: recipes, error: recipesError } = await supabase
    .from("recipes")
    .select("*")
    .eq("user_id", user.id)
    .in("id", ids);

  if (recipesError) throw recipesError;
  if (!recipes || recipes.length === 0) {
    return [];
  }

  const recipeIds = recipes.map((r) => r.id);

  // Fetch all ingredients for these recipes
  const { data: ingredients, error: ingredientsError } = await supabase
    .from("ingredients")
    .select("*")
    .in("recipe_id", recipeIds)
    .order("order_index", { ascending: true });

  if (ingredientsError) throw ingredientsError;

  // Group ingredients by recipe_id
  const ingredientsByRecipe = (ingredients || []).reduce(
    (acc, ing) => {
      if (!acc[ing.recipe_id]) {
        acc[ing.recipe_id] = [];
      }
      acc[ing.recipe_id].push(ing);
      return acc;
    },
    {} as Record<number, Ingredient[]>
  );

  // Combine recipes with their ingredients
  return recipes.map((recipe) => ({
    ...recipe,
    ingredients: ingredientsByRecipe[recipe.id] || [],
    procedures: [], // We don't need procedures for shopping list
  }));
}

export async function createRecipe(input: CreateRecipeInput): Promise<RecipeWithDetails> {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("User not authenticated");

  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      title: input.title,
      description: input.description || null,
      source: input.source || null,
    })
    .select()
    .single();

  if (recipeError) throw recipeError;
  if (!recipe) throw new Error("Failed to create recipe");

  const recipeId = recipe.id;

  if (input.ingredients.length > 0) {
    const ingredientsToInsert = input.ingredients.map((ing, index) => ({
      recipe_id: recipeId,
      ingredient_name: ing.ingredient_name,
      quantity_original: ing.quantity_original,
      unit_original: ing.unit_original,
      quantity_converted: ing.quantity_converted || null,
      unit_converted: ing.unit_converted || null,
      notes: ing.notes || null,
      section: ing.section || null,
      order_index: ing.order_index ?? index,
    }));

    const { error: ingredientsError } = await supabase
      .from("ingredients")
      .insert(ingredientsToInsert);

    if (ingredientsError) throw ingredientsError;
  }

  if (input.procedures.length > 0) {
    const proceduresToInsert = input.procedures.map((proc, index) => ({
      recipe_id: recipeId,
      step_number: proc.step_number,
      instruction: proc.instruction,
      order_index: proc.order_index ?? index,
    }));

    const { error: proceduresError } = await supabase
      .from("procedures")
      .insert(proceduresToInsert);

    if (proceduresError) throw proceduresError;
  }

  const result = await getRecipeById(recipeId);
  if (!result) throw new Error("Failed to fetch created recipe");
  return result;
}

export async function updateRecipe(
  id: number,
  input: UpdateRecipeInput
): Promise<RecipeWithDetails> {
  const supabase = await createClient();

  if (input.title || input.description !== undefined || input.source !== undefined) {
    const updateData: { title?: string; description?: string | null; source?: string | null } = {};
    if (input.title) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description || null;
    if (input.source !== undefined) updateData.source = input.source || null;

    const { error } = await supabase
      .from("recipes")
      .update(updateData)
      .eq("id", id);

    if (error) throw error;
  }

  if (input.ingredients) {
    const { error: deleteError } = await supabase
      .from("ingredients")
      .delete()
      .eq("recipe_id", id);

    if (deleteError) throw deleteError;

    if (input.ingredients.length > 0) {
      const ingredientsToInsert = input.ingredients.map((ing, index) => ({
        recipe_id: id,
        ingredient_name: ing.ingredient_name,
        quantity_original: ing.quantity_original,
        unit_original: ing.unit_original,
        quantity_converted: ing.quantity_converted || null,
        unit_converted: ing.unit_converted || null,
        notes: ing.notes || null,
        section: ing.section || null,
        order_index: ing.order_index ?? index,
      }));

      const { error: ingredientsError } = await supabase
        .from("ingredients")
        .insert(ingredientsToInsert);

      if (ingredientsError) throw ingredientsError;
    }
  }

  if (input.procedures) {
    const { error: deleteError } = await supabase
      .from("procedures")
      .delete()
      .eq("recipe_id", id);

    if (deleteError) throw deleteError;

    if (input.procedures.length > 0) {
      const proceduresToInsert = input.procedures.map((proc, index) => ({
        recipe_id: id,
        step_number: proc.step_number,
        instruction: proc.instruction,
        order_index: proc.order_index ?? index,
      }));

      const { error: proceduresError } = await supabase
        .from("procedures")
        .insert(proceduresToInsert);

      if (proceduresError) throw proceduresError;
    }
  }

  const result = await getRecipeById(id);
  if (!result) throw new Error("Failed to fetch updated recipe");
  return result;
}

export async function deleteRecipe(id: number): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) throw error;
}
