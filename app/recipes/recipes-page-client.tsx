"use client";

import { useState } from "react";
import Link from "next/link";
import type { Recipe } from "@/lib/types/recipe";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, ExternalLink, ShoppingCart, X } from "lucide-react";
import { fetchRecipesByIds } from "@/lib/api/recipes";
import { ShoppingListModal } from "./shopping-list-modal";
import type { RecipeWithDetails } from "@/lib/types/recipe";

interface RecipesPageClientProps {
  initialRecipes: Recipe[];
}

export function RecipesPageClient({ initialRecipes }: RecipesPageClientProps) {
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<Set<number>>(
    new Set()
  );
  const [isLoading, setIsLoading] = useState(false);
  const [shoppingListRecipes, setShoppingListRecipes] = useState<
    RecipeWithDetails[]
  >([]);
  const [isShoppingListOpen, setIsShoppingListOpen] = useState(false);

  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    if (isSelectionMode) {
      // Exiting selection mode, clear selections
      setSelectedRecipeIds(new Set());
    }
  };

  const toggleRecipeSelection = (recipeId: number) => {
    setSelectedRecipeIds((prev) => {
      const next = new Set(prev);
      if (next.has(recipeId)) {
        next.delete(recipeId);
      } else {
        next.add(recipeId);
      }
      return next;
    });
  };

  const handleGenerateShoppingList = async () => {
    if (selectedRecipeIds.size === 0) return;

    setIsLoading(true);
    try {
      const ids = Array.from(selectedRecipeIds);
      const recipes = await fetchRecipesByIds(ids);
      setShoppingListRecipes(recipes);
      setIsShoppingListOpen(true);
      // Exit selection mode after generating list
      setIsSelectionMode(false);
      setSelectedRecipeIds(new Set());
    } catch (error) {
      console.error("Error fetching recipes:", error);
      alert("Failed to generate shopping list. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="container mx-auto py-8 px-4">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Recipes</h1>
          <div className="flex gap-2">
            {isSelectionMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={toggleSelectionMode}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
                <Button
                  onClick={handleGenerateShoppingList}
                  disabled={selectedRecipeIds.size === 0 || isLoading}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  {isLoading ? "Loading..." : "Generate Shopping List"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={toggleSelectionMode}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Shop
                </Button>
                <Link href="/recipes/new">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    New Recipe
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {initialRecipes.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                No recipes yet. Create your first recipe to get started!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {initialRecipes.map((recipe) => {
              const isSelected = selectedRecipeIds.has(recipe.id);
              const isClickable = !isSelectionMode;

              return (
                <Card
                  key={recipe.id}
                  className={`hover:shadow-lg transition-shadow flex flex-col relative ${
                    isSelected ? "ring-2 ring-primary" : ""
                  } ${isSelectionMode ? "cursor-pointer" : ""}`}
                  onClick={isSelectionMode ? () => toggleRecipeSelection(recipe.id) : undefined}
                >
                  {isSelectionMode && (
                    <div className="absolute top-2 right-2 z-10">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleRecipeSelection(recipe.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  )}
                  {isClickable ? (
                    <Link href={`/recipes/${recipe.id}`} className="flex-1">
                      <CardHeader>
                        <CardTitle>{recipe.title}</CardTitle>
                        {recipe.description && (
                          <CardDescription className="line-clamp-2">
                            {recipe.description}
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-muted-foreground">
                          Created {new Date(recipe.created_at).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </Link>
                  ) : (
                    <div className="flex-1">
                      <CardHeader>
                        <CardTitle>{recipe.title}</CardTitle>
                        {recipe.description && (
                          <CardDescription className="line-clamp-2">
                            {recipe.description}
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-muted-foreground">
                          Created {new Date(recipe.created_at).toLocaleDateString()}
                        </p>
                      </CardContent>
                    </div>
                  )}
                  {recipe.source && (
                    <CardContent className="pt-0 pb-4">
                      <a
                        href={recipe.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isSelectionMode) {
                            e.preventDefault();
                          }
                        }}
                      >
                        <ExternalLink className="h-3 w-3" />
                        Source
                      </a>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ShoppingListModal
        open={isShoppingListOpen}
        onOpenChange={setIsShoppingListOpen}
        recipes={shoppingListRecipes}
      />
    </>
  );
}

