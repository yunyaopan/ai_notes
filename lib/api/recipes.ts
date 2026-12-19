import type {
  Recipe,
  RecipeWithDetails,
  CreateRecipeInput,
  UpdateRecipeInput,
  ParsedIngredient,
  ParsedProcedure,
} from "@/lib/types/recipe";

function getApiBase(): string {
  // In server components, we need to construct the full URL
  if (typeof window === "undefined") {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL 
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
    return `${baseUrl}/api/recipes`;
  }
  return "/api/recipes";
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const apiBase = getApiBase();
  const response = await fetch(apiBase, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch recipes");
  }
  return response.json();
}

export async function fetchRecipeById(id: number): Promise<RecipeWithDetails> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/${id}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Recipe not found");
    }
    throw new Error("Failed to fetch recipe");
  }
  return response.json();
}

export async function createRecipe(input: CreateRecipeInput): Promise<RecipeWithDetails> {
  const apiBase = getApiBase();
  const response = await fetch(apiBase, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to create recipe");
  }

  return response.json();
}

export async function updateRecipe(
  id: number,
  input: UpdateRecipeInput
): Promise<RecipeWithDetails> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update recipe");
  }

  return response.json();
}

export async function deleteRecipe(id: number): Promise<void> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error("Failed to delete recipe");
  }
}

export async function parseIngredients(text: string): Promise<ParsedIngredient[]> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/parse-ingredients`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to parse ingredients");
  }

  return response.json();
}

export async function parseProcedures(text: string): Promise<ParsedProcedure[]> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/parse-procedures`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to parse procedures");
  }

  return response.json();
}

export async function convertCupsToGrams(recipeId: number): Promise<RecipeWithDetails> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/${recipeId}/convert-cups`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to convert cups to grams");
  }

  return response.json();
}

export async function scaleIngredients(
  recipeId: number,
  selectedIngredientIndex: number,
  newQuantity: number
): Promise<RecipeWithDetails> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/${recipeId}/scale-ingredients`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      selectedIngredientIndex,
      newQuantity,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to scale ingredients");
  }

  return response.json();
}

export async function fetchRecipesByIds(ids: number[]): Promise<RecipeWithDetails[]> {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}/batch`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids }),
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to fetch recipes");
  }

  return response.json();
}

