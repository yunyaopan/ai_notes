import type { Ingredient } from "@/lib/types/recipe";

/**
 * Scales all ingredients proportionally based on a selected ingredient's new quantity.
 * - If the selected ingredient has a converted quantity, scales all converted quantities
 * - If the selected ingredient has no converted quantity, scales all original quantities
 * - For each ingredient: if it has a converted quantity, scale that; otherwise scale the original quantity
 * 
 * @param ingredients - Array of ingredients to scale
 * @param selectedIngredientIndex - Index of the ingredient to use as the scaling reference
 * @param newQuantity - New quantity for the selected ingredient (converted if available, otherwise original)
 * @returns Updated ingredients array with scaled quantities
 */
export function scaleIngredients(
  ingredients: Ingredient[],
  selectedIngredientIndex: number,
  newQuantity: number
): Ingredient[] {
  if (ingredients.length === 0) {
    return ingredients;
  }

  const selectedIngredient = ingredients[selectedIngredientIndex];
  
  if (!selectedIngredient) {
    throw new Error("Selected ingredient index is out of bounds");
  }

  // Determine if we're scaling based on converted or original values
  const useConverted = selectedIngredient.quantity_converted && selectedIngredient.quantity_converted > 0;
  
  if (!useConverted) {
    // If no converted quantity, validate original quantity
    if (!selectedIngredient.quantity_original || selectedIngredient.quantity_original <= 0) {
      throw new Error("Selected ingredient must have a valid quantity");
    }
  }

  if (newQuantity <= 0) {
    throw new Error("New quantity must be greater than 0");
  }

  // Calculate scale factor based on the selected field
  const referenceQuantity = useConverted 
    ? selectedIngredient.quantity_converted! 
    : selectedIngredient.quantity_original;
  const scaleFactor = newQuantity / referenceQuantity;

  // Apply scaling to all ingredients
  return ingredients.map((ingredient) => {
    // If ingredient has converted quantity, scale that
    if (ingredient.quantity_converted && ingredient.quantity_converted > 0) {
      return {
        ...ingredient,
        quantity_converted: Math.round(ingredient.quantity_converted * scaleFactor * 100) / 100, // Round to 2 decimal places
      };
    }
    
    // Otherwise, scale the original quantity
    return {
      ...ingredient,
      quantity_original: Math.round(ingredient.quantity_original * scaleFactor * 100) / 100, // Round to 2 decimal places
    };
  });
}

