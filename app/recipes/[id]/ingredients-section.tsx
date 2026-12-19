"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipeWithDetails } from "@/lib/types/recipe";
import { convertCupsToGrams, scaleIngredients } from "@/lib/api/recipes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, ChevronDown, ChevronUp, Calculator } from "lucide-react";
import { IngredientsEditor } from "./ingredients-editor";

interface IngredientsSectionProps {
  recipeId: number;
  initialRecipe: RecipeWithDetails;
}

export function IngredientsSection({
  recipeId,
  initialRecipe,
}: IngredientsSectionProps) {
  const router = useRouter();
  const [recipe, setRecipe] = useState<RecipeWithDetails>(initialRecipe);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionError, setConversionError] = useState<string | null>(null);
  
  // Scaling state
  const [isScalingOpen, setIsScalingOpen] = useState(false);
  const [selectedIngredientIndex, setSelectedIngredientIndex] = useState<number | null>(null);
  const [newQuantity, setNewQuantity] = useState<string>("");
  const [isScaling, setIsScaling] = useState(false);
  const [scalingError, setScalingError] = useState<string | null>(null);
  const [scaleFactor, setScaleFactor] = useState<number | null>(null);

  const hasCupIngredients = recipe.ingredients.some((ing) =>
    ing.unit_original && ing.unit_original.toLowerCase().includes("cup")
  );

  // Show scaling section if there are any ingredients
  const hasIngredients = recipe.ingredients.length > 0;

  const handleConvert = async () => {
    setIsConverting(true);
    setConversionError(null);

    try {
      const updatedRecipe = await convertCupsToGrams(recipeId);
      setRecipe(updatedRecipe);
      // Refresh to sync with server
      router.refresh();
    } catch (err) {
      setConversionError(
        err instanceof Error ? err.message : "Failed to convert cups to grams"
      );
    } finally {
      setIsConverting(false);
    }
  };

  const handleScale = async () => {
    if (selectedIngredientIndex === null || !newQuantity || parseFloat(newQuantity) <= 0) {
      setScalingError("Please select an ingredient and enter a valid quantity");
      return;
    }

    setIsScaling(true);
    setScalingError(null);
    setScaleFactor(null);

    try {
      const selectedIngredient = recipe.ingredients[selectedIngredientIndex];
      if (!selectedIngredient) {
        throw new Error("Selected ingredient not found");
      }

      const newQuantityValue = parseFloat(newQuantity);
      
      // Determine which quantity field to use for scale factor calculation
      const useConverted = selectedIngredient.quantity_converted && selectedIngredient.quantity_converted > 0;
      const referenceQuantity = useConverted 
        ? selectedIngredient.quantity_converted! 
        : selectedIngredient.quantity_original;
      
      const calculatedScaleFactor = newQuantityValue / referenceQuantity;

      const updatedRecipe = await scaleIngredients(
        recipeId,
        selectedIngredientIndex,
        newQuantityValue
      );

      setRecipe(updatedRecipe);
      setScaleFactor(calculatedScaleFactor);
      
      // Reset form
      setSelectedIngredientIndex(null);
      setNewQuantity("");
      
      // Auto-close after showing success
      setTimeout(() => {
        setIsScalingOpen(false);
        setScaleFactor(null);
      }, 2000);
      
      // Refresh to sync with server
      router.refresh();
    } catch (err) {
      setScalingError(
        err instanceof Error ? err.message : "Failed to scale ingredients"
      );
    } finally {
      setIsScaling(false);
    }
  };

  const handleToggleScaling = () => {
    setIsScalingOpen(!isScalingOpen);
    if (!isScalingOpen) {
      // Reset form when opening
      setSelectedIngredientIndex(null);
      setNewQuantity("");
      setScalingError(null);
      setScaleFactor(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Ingredients</CardTitle>
          {hasCupIngredients && (
            <Button
              onClick={handleConvert}
              disabled={isConverting}
              variant="outline"
              size="sm"
            >
              {isConverting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Converting...
                </>
              ) : (
                "Convert Cups to Grams"
              )}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {conversionError && (
          <div className="mb-4 p-3 text-sm text-destructive bg-destructive/10 rounded-md">
            {conversionError}
          </div>
        )}

        {/* Collapsible Scaling Section */}
        {hasIngredients && (
          <div className="mb-6 border rounded-md">
            <button
              onClick={handleToggleScaling}
              className="w-full flex items-center justify-between p-3 hover:bg-accent/50 transition-colors"
              disabled={isScaling}
            >
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Scale Recipe</span>
              </div>
              {isScalingOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {isScalingOpen && (
              <div className="p-4 pt-0 space-y-4 border-t bg-muted/30">
                <div>
                  <Label className="text-sm font-medium">
                    Scale all ingredients proportionally
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Select an ingredient and enter a new quantity. Ingredients with converted values will scale their converted quantities; others will scale their original quantities.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="ingredient-select" className="text-xs text-muted-foreground">
                      Select Ingredient
                    </Label>
                    <select
                      id="ingredient-select"
                      value={selectedIngredientIndex ?? ""}
                      onChange={(e) => {
                        const index = e.target.value ? parseInt(e.target.value, 10) : null;
                        setSelectedIngredientIndex(index);
                        if (index !== null) {
                          const ingredient = recipe.ingredients[index];
                          // Pre-fill with converted quantity if available, otherwise original
                          const quantity = ingredient.quantity_converted && ingredient.quantity_converted > 0
                            ? ingredient.quantity_converted
                            : ingredient.quantity_original;
                          setNewQuantity(quantity.toString());
                        }
                        setScalingError(null);
                      }}
                      className="w-full mt-1 px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                      disabled={isScaling}
                    >
                      <option value="">Choose an ingredient...</option>
                      {recipe.ingredients.map((ing, index) => {
                        const displayQuantity = ing.quantity_converted && ing.quantity_converted > 0
                          ? `${ing.quantity_converted} ${ing.unit_converted}`
                          : `${ing.quantity_original} ${ing.unit_original}`;
                        return (
                          <option key={ing.id} value={index}>
                            {ing.ingredient_name} ({displayQuantity})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {selectedIngredientIndex !== null && (() => {
                    const selectedIngredient = recipe.ingredients[selectedIngredientIndex];
                    const useConverted = selectedIngredient.quantity_converted && selectedIngredient.quantity_converted > 0;
                    const displayUnit = useConverted 
                      ? selectedIngredient.unit_converted || "g"
                      : selectedIngredient.unit_original;
                    
                    return (
                      <div>
                        <Label htmlFor="new-quantity" className="text-xs text-muted-foreground">
                          New Quantity {useConverted ? "(Converted)" : "(Original)"}
                        </Label>
                        <div className="flex items-center gap-2 mt-1">
                          <Input
                            id="new-quantity"
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={newQuantity}
                            onChange={(e) => {
                              setNewQuantity(e.target.value);
                              setScalingError(null);
                            }}
                            placeholder="Enter new quantity"
                            disabled={isScaling}
                            className="flex-1"
                          />
                          <span className="text-sm text-muted-foreground whitespace-nowrap">
                            {displayUnit}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {scalingError && (
                    <div className="p-2 text-xs text-destructive bg-destructive/10 rounded-md">
                      {scalingError}
                    </div>
                  )}

                  {scaleFactor !== null && (
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        Scaled by {scaleFactor.toFixed(2)}x
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Changes saved successfully
                      </span>
                    </div>
                  )}

                  <Button
                    onClick={handleScale}
                    disabled={isScaling || selectedIngredientIndex === null || !newQuantity}
                    className="w-full"
                    size="sm"
                  >
                    {isScaling ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Scaling...
                      </>
                    ) : (
                      "Apply Scaling"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <IngredientsEditor
          initialIngredients={recipe.ingredients}
        />
      </CardContent>
    </Card>
  );
}

