"use client";

import type { Ingredient } from "@/lib/types/recipe";
import { Badge } from "@/components/ui/badge";

interface IngredientsEditorProps {
  initialIngredients: Ingredient[];
}

export function IngredientsEditor({ initialIngredients }: IngredientsEditorProps) {
  // Group ingredients by section for display
  const groupedIngredients = initialIngredients.reduce((acc, ingredient) => {
    const section = ingredient.section || "Other";
    if (!acc[section]) {
      acc[section] = [];
    }
    acc[section].push(ingredient);
    return acc;
  }, {} as Record<string, Ingredient[]>);

  // Sort sections: null/empty sections go last
  const sectionKeys = Object.keys(groupedIngredients).sort((a, b) => {
    if (a === "Other") return 1;
    if (b === "Other") return -1;
    return a.localeCompare(b);
  });

  return (
    <div className="space-y-4">
      {initialIngredients.length === 0 ? (
        <p className="text-muted-foreground">No ingredients listed</p>
      ) : (
        <div className="space-y-4">
          {sectionKeys.map((section) => (
            <div key={section} className="space-y-2">
              {section !== "Other" && (
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {section}
                </h4>
              )}
              <ul className="space-y-2">
                {groupedIngredients[section].map((ingredient) => (
                  <li key={ingredient.id} className="flex items-start gap-2">
                    <span className="font-medium">
                      {ingredient.quantity_original} {ingredient.unit_original}
                    </span>
                    <span>{ingredient.ingredient_name}</span>
                    {ingredient.notes && (
                      <Badge variant="secondary" className="ml-auto">
                        {ingredient.notes}
                      </Badge>
                    )}
                    {ingredient.quantity_converted && ingredient.unit_converted && (
                      <span className="text-xs text-muted-foreground ml-2">
                        ({ingredient.quantity_converted} {ingredient.unit_converted})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
