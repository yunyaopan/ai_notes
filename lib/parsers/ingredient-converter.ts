import type { Ingredient } from "@/lib/types/recipe";
import { getCompletionContent, isRecord } from "@/lib/parsers/openai-response";

export async function convertCupsToGrams(ingredients: Ingredient[]): Promise<Ingredient[]> {
  if (!ingredients || ingredients.length === 0) return ingredients;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  // Filter ingredients with "cup" or "cups" in unit_original (case-insensitive)
  const cupIngredients = ingredients.filter(
    (ing) => ing.unit_original.toLowerCase().includes("cup")
  );

  if (cupIngredients.length === 0) {
    return ingredients; // No ingredients to convert
  }

  // Prepare the prompt with ingredient information
  const ingredientsList = cupIngredients.map((ing) => ({
    ingredient_name: ing.ingredient_name,
    quantity_original: ing.quantity_original,
    unit_original: ing.unit_original,
    notes: ing.notes || undefined,
  }));

  const prompt = `Convert the following recipe ingredients from cups to grams using accurate, standard culinary conversion values. Account for ingredient density - different ingredients have different weights per cup.

IMPORTANT: 
1. Use accurate conversion values. For reference:
- Fresh herbs (parsley, cilantro, basil leaves): 1 cup = ~25g
- Leafy greens (spinach, lettuce): 1 cup = ~30-40g
- Flour (all-purpose): 1 cup = ~120g
- Sugar (granulated): 1 cup = ~200g
- Water: 1 cup = ~240g
- Butter: 1 cup = ~227g
- Nuts (chopped): 1 cup = ~120-150g depending on type

2. Retain the original language of the input text. Do not translate or change the language of ingredient names.

For each ingredient, convert the cup measurement to grams based on the specific ingredient's density and form (chopped, whole, packed, etc.). Return a JSON object with a "conversions" array where each item has:
- ingredient_name: string (must match exactly with the input, in the same language)
- quantity_converted: number (the converted quantity in grams, rounded to nearest whole number)
- unit_converted: string (should be "g" or "grams")

Ingredients to convert:
${JSON.stringify(ingredientsList, null, 2)}

Return only valid JSON object with a "conversions" array, no markdown, no code blocks. Example format:
{"conversions": [{"ingredient_name": "flour", "quantity_converted": 120, "unit_converted": "g"}, {"ingredient_name": "water", "quantity_converted": 240, "unit_converted": "g"}]}
`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a culinary measurement conversion expert. Convert recipe ingredients from cups to grams. Always account for ingredient density and form. Always return valid JSON objects. Always retain the original language of the input text - do not translate or change the language of ingredient names.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    const data: unknown = await response.json();
    const content = getCompletionContent(data);

    // Parse the JSON response
    const parsed: unknown = JSON.parse(content);
    const conversions =
      isRecord(parsed) && Array.isArray(parsed.conversions)
        ? parsed.conversions
        : [];
    
    // Create a map of conversions by ingredient name for quick lookup
    const conversionMap = new Map<string, { quantity_converted: number; unit_converted: string }>();
    conversions.forEach((value) => {
      if (!isRecord(value)) return;

      const ingredientName = value.ingredient_name;
      const quantityConverted = Number(value.quantity_converted);
      const unitConverted = value.unit_converted;
      if (
        typeof ingredientName === "string" &&
        quantityConverted &&
        typeof unitConverted === "string"
      ) {
        conversionMap.set(ingredientName.toLowerCase(), {
          quantity_converted: quantityConverted,
          unit_converted: unitConverted,
        });
      }
    });

    // Update ingredients with conversions
    return ingredients.map((ing) => {
      const unitLower = ing.unit_original.toLowerCase();
      
      // Only convert if unit contains "cup" and we have a conversion
      if (unitLower.includes("cup")) {
        const conversion = conversionMap.get(ing.ingredient_name.toLowerCase());
        if (conversion) {
          return {
            ...ing,
            quantity_converted: conversion.quantity_converted,
            unit_converted: conversion.unit_converted,
          };
        }
      }
      
      // Return unchanged if no conversion needed or found
      return ing;
    });
  } catch (error) {
    console.error("Error converting cups to grams:", error);
    throw new Error(`Failed to convert cups to grams: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

