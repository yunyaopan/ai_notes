"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { RecipeWithDetails } from "@/lib/types/recipe";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ExternalLink, Edit2 } from "lucide-react";
import { IngredientsSection } from "./ingredients-section";
import { RecipeEditMode } from "./recipe-edit-mode";

interface RecipePageClientProps {
  recipeId: number;
  initialRecipe: RecipeWithDetails;
}

export function RecipePageClient({
  recipeId,
  initialRecipe,
}: RecipePageClientProps) {
  const router = useRouter();
  const [isEditMode, setIsEditMode] = useState(false);
  const [recipe, setRecipe] = useState<RecipeWithDetails>(initialRecipe);

  // Sync recipe state with initialRecipe when it changes (e.g., after server refresh)
  useEffect(() => {
    if (!isEditMode) {
      setRecipe(initialRecipe);
    }
  }, [initialRecipe, isEditMode]);

  const handleSave = (updatedRecipe: RecipeWithDetails) => {
    setRecipe(updatedRecipe);
    setIsEditMode(false);
    router.refresh();
  };

  const handleCancel = () => {
    setIsEditMode(false);
    // Recipe state will sync with initialRecipe via useEffect
  };

  if (isEditMode) {
    return (
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <Link href="/recipes">
          <Button variant="ghost" className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Recipes
          </Button>
        </Link>

        <RecipeEditMode
          recipeId={recipeId}
          initialRecipe={recipe}
          onCancel={handleCancel}
          onSave={handleSave}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <Link href="/recipes">
          <Button variant="ghost">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Recipes
          </Button>
        </Link>
        <Button onClick={() => setIsEditMode(true)} variant="outline">
          <Edit2 className="mr-2 h-4 w-4" />
          Edit Recipe
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-3xl">{recipe.title}</CardTitle>
          {recipe.description && (
            <CardDescription className="text-base mt-2">
              {recipe.description}
            </CardDescription>
          )}
          {recipe.source && (
            <div className="mt-3 pt-3 border-t">
              <a 
                href={recipe.source}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                View Original Recipe
              </a>
            </div>
          )}
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <IngredientsSection recipeId={recipeId} initialRecipe={recipe} />

        <Card>
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            {recipe.procedures.length === 0 ? (
              <p className="text-muted-foreground">No instructions listed</p>
            ) : (
              <ol className="space-y-3 list-decimal list-inside">
                {recipe.procedures.map((procedure) => (
                  <li key={procedure.id} className="pl-2">
                    {procedure.instruction}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

