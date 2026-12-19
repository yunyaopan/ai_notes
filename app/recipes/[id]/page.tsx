import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRecipeById } from "@/lib/db/recipe";
import { RecipePageClient } from "./recipe-page-client";

interface RecipePageProps {
  params: Promise<{ id: string }>;
}

export default async function RecipePage({ params }: RecipePageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { id } = await params;
  const recipeId = parseInt(id, 10);

  if (isNaN(recipeId)) {
    return (
      <div className="container mx-auto py-8 px-4">
        <p className="text-destructive">Invalid recipe ID</p>
      </div>
    );
  }

  let recipe;
  try {
    recipe = await getRecipeById(recipeId);
    if (!recipe) {
      return (
        <div className="container mx-auto py-8 px-4">
          <p className="text-destructive">Recipe not found</p>
        </div>
      );
    }
  } catch (error) {
    console.error("Error fetching recipe:", error);
    return (
      <div className="container mx-auto py-8 px-4">
        <p className="text-destructive">Recipe not found</p>
      </div>
    );
  }

  return <RecipePageClient recipeId={recipeId} initialRecipe={recipe} />;
}

