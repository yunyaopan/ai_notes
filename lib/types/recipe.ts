export interface Recipe {
  id: number;
  user_id: string;
  title: string;
  description: string | null;
  source: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ingredient {
  id: number;
  recipe_id: number;
  ingredient_name: string;
  quantity_original: number;
  unit_original: string;
  quantity_converted: number | null;
  unit_converted: string | null;
  notes: string | null;
  section: string | null;
  order_index: number;
  created_at: string;
}

export interface Procedure {
  id: number;
  recipe_id: number;
  step_number: number;
  instruction: string;
  order_index: number;
  created_at: string;
}

export interface RecipeWithDetails extends Recipe {
  ingredients: Ingredient[];
  procedures: Procedure[];
}

export interface CreateRecipeInput {
  title: string;
  description?: string;
  source?: string;
  ingredients: Omit<Ingredient, 'id' | 'recipe_id' | 'created_at'>[];
  procedures: Omit<Procedure, 'id' | 'recipe_id' | 'created_at'>[];
}

export interface UpdateRecipeInput {
  title?: string;
  description?: string;
  source?: string;
  ingredients?: Omit<Ingredient, 'id' | 'recipe_id' | 'created_at'>[];
  procedures?: Omit<Procedure, 'id' | 'recipe_id' | 'created_at'>[];
}

export interface ParsedIngredient {
  ingredient_name: string;
  quantity_original: number;
  unit_original: string;
  notes?: string;
  section?: string;
}

export interface ParsedProcedure {
  step_number: number;
  instruction: string;
}

