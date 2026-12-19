import type { ParsedIngredient } from "@/lib/types/recipe";
import { getCompletionContent, isRecord } from "@/lib/parsers/openai-response";

export async function parseIngredients(text: string): Promise<ParsedIngredient[]> {
  if (!text.trim()) return [];

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const prompt = `Parse the following ingredient list into structured data. Extract quantity, unit, ingredient name, optional notes/preparation instructions, and section/category.

IMPORTANT: Retain the original language of the input text. Do not translate or change the language of ingredient names, notes, or section names.

SECTION DETECTION RULES (CRITICAL):
1. First, look for explicit section headers or groupings in the ingredient list (e.g., "For the sauce:", "Main ingredients:", "Garnish:", "Marinade:", etc.). If found, use those section names.

2. If no explicit sections are found, you MUST intelligently infer sections based on ingredient types and culinary context:
   - Identify sauce ingredients: Look for ingredients commonly used in sauces, dressings, or marinades such as: oil, vinegar, soy sauce, fish sauce, oyster sauce, sesame oil, lemon juice, lime juice, Worcestershire sauce, hot sauce, ketchup, mayonnaise, mustard, honey, sugar (when used in small quantities for sauces), garlic (when used in small quantities for sauces), ginger (when used in small quantities for sauces), etc.
   - Assign sauce ingredients to "Sauce" section
   - Assign all other primary ingredients to "Main" section
   - If there are clearly garnish ingredients (e.g., chopped herbs, sesame seeds, green onions for topping), assign them to "Garnish" section

3. MINIMUM REQUIREMENT: At minimum, you MUST differentiate between "Main" and "Sauce" sections if sauce ingredients are present. If no sauce ingredients are detected, all ingredients should be in "Main" section.

4. Use standard section names: "Main", "Sauce", "Garnish", "Marinade", "Dressing", etc. (in the same language as the input if the input is not English, otherwise use English section names).

Return a JSON object with an "ingredients" array where each ingredient has:
- ingredient_name: string (the ingredient name, in the same language as the input)
- quantity_original: number (the quantity)
- unit_original: string (the unit like "cup", "tablespoon", "gram", etc., in the same language as the input)
- notes: string (optional, for preparation notes like "chopped", "sifted", "at room temperature", etc., in the same language as the input)
- section: string (REQUIRED - must be "Main" for primary ingredients, "Sauce" for sauce ingredients, or other appropriate section name. Never leave as null - always assign a section)

Ingredient list:
${text}

Return only valid JSON object with an "ingredients" array, no markdown, no code blocks. Example format:
{"ingredients": [{"ingredient_name": "chicken breast", "quantity_original": 500, "unit_original": "g", "section": "Main"}, {"ingredient_name": "soy sauce", "quantity_original": 2, "unit_original": "tablespoons", "section": "Sauce"}, {"ingredient_name": "sesame oil", "quantity_original": 1, "unit_original": "teaspoon", "section": "Sauce"}, {"ingredient_name": "green onions", "quantity_original": 2, "unit_original": "stalks", "notes": "chopped", "section": "Garnish"}]}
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
            content: "You are a culinary expert assistant that parses recipe ingredients into structured JSON format. You have deep knowledge of cooking and can intelligently categorize ingredients into sections (Main, Sauce, Garnish, etc.) based on their culinary use, even when sections are not explicitly labeled. Always return valid JSON arrays. Always retain the original language of the input text - do not translate or change the language of ingredient names, notes, or section names. Always assign a section to every ingredient - never leave section as null.",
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
    
    // Handle both {ingredients: [...]} and direct array formats
    const ingredients = Array.isArray(parsed)
      ? parsed
      : isRecord(parsed) && Array.isArray(parsed.ingredients)
        ? parsed.ingredients
        : [];
    
    return ingredients.map((value) => {
      const ingredient = isRecord(value) ? value : {};
      return {
        ingredient_name:
          typeof ingredient.ingredient_name === "string"
            ? ingredient.ingredient_name
            : "",
        quantity_original: Number(ingredient.quantity_original) || 0,
        unit_original:
          typeof ingredient.unit_original === "string"
            ? ingredient.unit_original
            : "",
        notes:
          typeof ingredient.notes === "string" ? ingredient.notes : undefined,
        section:
          typeof ingredient.section === "string"
            ? ingredient.section
            : "Main",
      };
    });
  } catch (error) {
    console.error("Error parsing ingredients:", error);
    throw new Error(`Failed to parse ingredients: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

