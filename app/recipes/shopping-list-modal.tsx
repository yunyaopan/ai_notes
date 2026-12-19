"use client";

import { useState, useMemo, useEffect } from "react";
import type { RecipeWithDetails, Ingredient } from "@/lib/types/recipe";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Check } from "lucide-react";

interface ShoppingListModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipes: RecipeWithDetails[];
}

interface IngredientWithRecipe extends Ingredient {
  recipeTitle: string;
  recipeId: number;
}

// Common pantry items that are typically always at home - auto-deselected by default
const COMMON_PANTRY_ITEMS = [
  "salt",
  "oil",
  "water",
  "bay leave",
  "bay leaf",
  "pepper",
  "black pepper",
  "sugar",
  "flour",
  "butter",
];

// Check if an ingredient name contains any of the common pantry items (case-insensitive)
const isCommonPantryItem = (ingredientName: string): boolean => {
  const lowerName = ingredientName.toLowerCase();
  return COMMON_PANTRY_ITEMS.some((item) => lowerName.includes(item.toLowerCase()));
};

export function ShoppingListModal({
  open,
  onOpenChange,
  recipes,
}: ShoppingListModalProps) {
  // Initialize with all ingredients selected (need to buy)
  const [selectedIngredients, setSelectedIngredients] = useState<Set<string>>(
    new Set()
  );
  const [copied, setCopied] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Flatten ingredients with recipe info, grouped by recipe
  const ingredientsByRecipe = useMemo(() => {
    const grouped: Record<number, IngredientWithRecipe[]> = {};
    
    recipes.forEach((recipe) => {
      grouped[recipe.id] = recipe.ingredients.map((ing) => ({
        ...ing,
        recipeTitle: recipe.title,
        recipeId: recipe.id,
      }));
    });

    return grouped;
  }, [recipes]);

  // Initialize all ingredients as selected when modal opens, except common pantry items
  useEffect(() => {
    if (open && !isInitialized && recipes.length > 0) {
      const selectedKeys = new Set<string>();
      Object.values(ingredientsByRecipe).forEach((ingredients) => {
        ingredients.forEach((ing) => {
          const key = `${ing.recipeId}-${ing.id}`;
          // Only select if it's not a common pantry item
          if (!isCommonPantryItem(ing.ingredient_name)) {
            selectedKeys.add(key);
          }
        });
      });
      setSelectedIngredients(selectedKeys);
      setIsInitialized(true);
    } else if (!open) {
      setIsInitialized(false);
      setSelectedIngredients(new Set());
    }
  }, [open, isInitialized, recipes, ingredientsByRecipe]);

  // Create a unique key for each ingredient
  const getIngredientKey = (ing: IngredientWithRecipe): string => {
    return `${ing.recipeId}-${ing.id}`;
  };

  const toggleIngredient = (ing: IngredientWithRecipe) => {
    const key = getIngredientKey(ing);
    setSelectedIngredients((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const formatIngredient = (ing: Ingredient): string => {
    const quantity = ing.quantity_converted && ing.quantity_converted > 0
      ? ing.quantity_converted
      : ing.quantity_original;
    const unit = ing.quantity_converted && ing.quantity_converted > 0
      ? ing.unit_converted || ""
      : ing.unit_original;
    
    const parts = [quantity.toString()];
    if (unit) {
      parts.push(unit);
    }
    parts.push(ing.ingredient_name);
    
    return parts.join(" ");
  };

  const copyShoppingList = () => {
    const selectedItems: string[] = [];
    const recipeGroups: Array<{ title: string; ingredients: string[] }> = [];
    
    // Group by recipe
    Object.values(ingredientsByRecipe).forEach((ingredients) => {
      const recipeIngredients = ingredients
        .filter((ing) => selectedIngredients.has(getIngredientKey(ing)))
        .map((ing) => formatIngredient(ing));
      
      if (recipeIngredients.length > 0) {
        const recipeTitle = ingredients[0]?.recipeTitle || "";
        recipeGroups.push({
          title: recipeTitle,
          ingredients: recipeIngredients,
        });
      }
    });

    // Build the final text with proper spacing
    recipeGroups.forEach((group, index) => {
      selectedItems.push(group.title);
      selectedItems.push(...group.ingredients);
      // Add empty line between recipes, but not after the last one
      if (index < recipeGroups.length - 1) {
        selectedItems.push("");
      }
    });

    const text = selectedItems.join("\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasSelectedIngredients = selectedIngredients.size > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Shopping List</DialogTitle>
          <DialogDescription>
            Select the ingredients you need to buy. Unchecked items are already at home.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {Object.entries(ingredientsByRecipe).map(([recipeId, ingredients]) => {
            if (ingredients.length === 0) return null;
            
            const recipeTitle = ingredients[0]?.recipeTitle || "";
            
            return (
              <div key={recipeId} className="space-y-2">
                <h3 className="font-semibold text-base border-b pb-2">
                  {recipeTitle}
                </h3>
                <div className="space-y-2 pl-4">
                  {ingredients.map((ing) => {
                    const key = getIngredientKey(ing);
                    const isSelected = selectedIngredients.has(key);
                    
                    return (
                      <div
                        key={key}
                        className="flex items-center space-x-2 py-1"
                      >
                        <Checkbox
                          id={key}
                          checked={isSelected}
                          onCheckedChange={() => toggleIngredient(ing)}
                        />
                        <label
                          htmlFor={key}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {formatIngredient(ing)}
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button
            onClick={copyShoppingList}
            disabled={!hasSelectedIngredients}
            className="w-full sm:w-auto"
          >
            {copied ? (
              <>
                <Check className="mr-2 h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="mr-2 h-4 w-4" />
                Copy Shopping List
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

