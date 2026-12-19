"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipeWithDetails, Procedure } from "@/lib/types/recipe";
import { updateRecipe } from "@/lib/api/recipes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, X, Plus, Trash2, GripVertical } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  IngredientsSectionsEditor,
  convertIngredientsToSections,
  convertSectionsToIngredients,
  type IngredientSection,
} from "@/components/ingredients/ingredients-sections-editor";

interface ProcedureWithId extends Procedure {
  tempId: string;
}

interface RecipeEditModeProps {
  recipeId: number;
  initialRecipe: RecipeWithDetails;
  onCancel: () => void;
  onSave: (recipe: RecipeWithDetails) => void;
}

function SortableProcedureItem({
  procedure,
  onUpdate,
  onDelete,
}: {
  procedure: ProcedureWithId;
  onUpdate: (updates: Partial<Procedure>) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: procedure.tempId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-start gap-2 p-2 rounded-md border border-border bg-background hover:bg-accent/50 transition-colors"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground"
        type="button"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="flex-1 grid grid-cols-[60px_1fr] gap-2 items-start">
        <Input
          type="number"
          value={procedure.step_number}
          onChange={(e) =>
            onUpdate({
              step_number: parseInt(e.target.value) || 1,
            })
          }
          className="h-8 text-sm"
        />
        <Textarea
          value={procedure.instruction}
          onChange={(e) =>
            onUpdate({
              instruction: e.target.value,
            })
          }
          className="min-h-16 text-sm"
          placeholder="Enter instruction..."
        />
      </div>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={onDelete}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function RecipeEditMode({
  recipeId,
  initialRecipe,
  onCancel,
  onSave,
}: RecipeEditModeProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialRecipe.title);
  const [source, setSource] = useState(initialRecipe.source || "");
  const [description, setDescription] = useState(initialRecipe.description || "");
  const [ingredientSections, setIngredientSections] = useState<IngredientSection[]>(() =>
    convertIngredientsToSections(initialRecipe.ingredients)
  );
  const [procedures, setProcedures] = useState<ProcedureWithId[]>(() =>
    initialRecipe.procedures.map((proc) => ({
      ...proc,
      tempId: `proc-${proc.id}`,
    }))
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    const activeIndex = procedures.findIndex((proc) => proc.tempId === active.id);
    const overIndex = procedures.findIndex((proc) => proc.tempId === over.id);

    if (activeIndex !== -1 && overIndex !== -1) {
      setProcedures((items) => arrayMove(items, activeIndex, overIndex));
    }
    setActiveId(null);
  };

  const handleUpdateProcedure = (tempId: string, updates: Partial<Procedure>) => {
    setProcedures((prev) =>
      prev.map((proc) => (proc.tempId === tempId ? { ...proc, ...updates } : proc))
    );
  };

  const handleDeleteProcedure = (tempId: string) => {
    setProcedures((prev) => prev.filter((proc) => proc.tempId !== tempId));
  };

  const handleAddProcedure = () => {
    const nextStepNumber =
      procedures.length > 0
        ? Math.max(...procedures.map((p) => p.step_number)) + 1
        : 1;
    setProcedures((prev) => [
      ...prev,
      {
        id: 0, // Temporary, will be set by server
        recipe_id: recipeId,
        step_number: nextStepNumber,
        instruction: "",
        order_index: prev.length,
        created_at: new Date().toISOString(),
        tempId: `proc-new-${Date.now()}`,
      },
    ]);
  };

  const handleAddIngredientSection = () => {
    setIngredientSections((prev) => [
      ...prev,
      {
        id: `section-${Date.now()}`,
        title: "",
        ingredients: [],
      },
    ]);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      // Convert ingredient sections to ingredients format
      const allIngredients = ingredientSections.flatMap((section) => section.ingredients);
      
      // Validate ingredients
      const validIngredients = allIngredients.filter(
        (ing) =>
          ing.ingredient_name.trim() &&
          ing.quantity_original > 0 &&
          ing.unit_original.trim()
      );

      if (validIngredients.length === 0) {
        setError("At least one valid ingredient is required");
        setIsSaving(false);
        return;
      }

      const ingredientsToSave = convertSectionsToIngredients(ingredientSections);
      
      // Preserve converted values and order_index from original ingredients
      const originalIngredientMap = new Map(
        initialRecipe.ingredients.map((ing) => [
          `${ing.ingredient_name}-${ing.quantity_original}-${ing.unit_original}-${ing.section || ""}`,
          ing,
        ])
      );
      
      const ingredientsWithMetadata = ingredientsToSave.map((ing, index) => {
        const key = `${ing.ingredient_name}-${ing.quantity_original}-${ing.unit_original}-${ing.section || ""}`;
        const originalIng = originalIngredientMap.get(key);
        
        return {
          ...ing,
          quantity_converted: originalIng?.quantity_converted || null,
          unit_converted: originalIng?.unit_converted || null,
          order_index: originalIng?.order_index ?? index,
        };
      });

      const updatedRecipe = await updateRecipe(recipeId, {
        title: title.trim(),
        source: source.trim() || undefined,
        description: description.trim() || undefined,
        ingredients: ingredientsWithMetadata,
        procedures: procedures.map((proc, index) => ({
          step_number: proc.step_number,
          instruction: proc.instruction.trim(),
          order_index: index,
        })),
      });

      router.refresh();
      onSave(updatedRecipe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save recipe");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="edit-title">Title *</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Recipe title"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Recipe description (optional)"
              rows={3}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="edit-source">Source URL</Label>
            <Input
              id="edit-source"
              type="url"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="https://example.com/recipe (optional)"
              className="mt-1"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ingredients</CardTitle>
        </CardHeader>
        <CardContent>
          <IngredientsSectionsEditor
            sections={ingredientSections}
            onSectionsChange={setIngredientSections}
            onAddSection={handleAddIngredientSection}
            showAddSection={true}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Instructions</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddProcedure}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Step
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {procedures.length === 0 ? (
            <p className="text-muted-foreground">No instructions listed</p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={procedures.map((proc) => proc.tempId)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {procedures.map((proc) => (
                    <SortableProcedureItem
                      key={proc.tempId}
                      procedure={proc}
                      onUpdate={(updates) =>
                        handleUpdateProcedure(proc.tempId, updates)
                      }
                      onDelete={() => handleDeleteProcedure(proc.tempId)}
                    />
                  ))}
                </div>
              </SortableContext>
              <DragOverlay>
                {activeId && procedures.find((p) => p.tempId === activeId) ? (
                  <div className="flex items-start gap-2 p-2 rounded-md border border-border bg-background shadow-lg opacity-90">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 grid grid-cols-[60px_1fr] gap-2 items-start">
                      <span className="text-sm font-medium">
                        {procedures.find((p) => p.tempId === activeId)?.step_number}.
                      </span>
                      <span className="text-sm">
                        {procedures.find((p) => p.tempId === activeId)?.instruction}
                      </span>
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSaving}
        >
          <X className="mr-2 h-4 w-4" />
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving || !title.trim()}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save All Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

