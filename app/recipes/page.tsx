import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRecipes } from "@/lib/db/recipe";
import type { Recipe } from "@/lib/types/recipe";
import { RecipesPageClient } from "./recipes-page-client";

export default async function RecipesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  let recipes: Recipe[] = [];
  try {
    recipes = await getRecipes();
  } catch (error) {
    console.error("Error fetching recipes:", error);
  }

  return <RecipesPageClient initialRecipes={recipes} />;
}

