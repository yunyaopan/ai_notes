"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Trash2, Plus, GripVertical } from "lucide-react";
import type { ParsedProcedure } from "@/lib/types/recipe";
import {
  parseIngredients,
  parseProcedures,
  createRecipe,
} from "@/lib/api/recipes";
import {
  IngredientsSectionsEditor,
  convertSectionsToIngredients,
  type IngredientSection,
  type IngredientWithId,
} from "@/components/ingredients/ingredients-sections-editor";

interface ProcedureWithId extends ParsedProcedure {
  id: string;
}

function SortableProcedureItem({
  procedure,
  onUpdate,
  onDelete,
}: {
  procedure: ProcedureWithId;
  onUpdate: (updates: Partial<ParsedProcedure>) => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: procedure.id });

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

export default function NewRecipePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [ingredientText, setIngredientText] = useState("");
  const [procedureText, setProcedureText] = useState("");
  const [sections, setSections] = useState<IngredientSection[]>([]);
  const [procedures, setProcedures] = useState<ProcedureWithId[]>([]);
  const [isParsingIngredients, setIsParsingIngredients] = useState(false);
  const [isParsingProcedures, setIsParsingProcedures] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  async function handleParseIngredients() {
    if (!ingredientText.trim()) {
      setError("Please enter ingredient text");
      return;
    }

    setIsParsingIngredients(true);
    setError(null);
    try {
      const parsed = await parseIngredients(ingredientText);
      
      // Group parsed ingredients by section
      const grouped = parsed.reduce((acc, ing, index) => {
        const sectionTitle = ing.section || "Other";
        if (!acc[sectionTitle]) {
          acc[sectionTitle] = [];
        }
        acc[sectionTitle].push({
          ...ing,
          id: `ing-${index}-${Date.now()}`,
        });
        return acc;
      }, {} as Record<string, IngredientWithId[]>);

      // Convert to sections array
      const newSections: IngredientSection[] = Object.entries(grouped).map(
        ([title, ingredients], index) => ({
          id: `section-${index}-${Date.now()}`,
          title: title === "Other" ? "" : title,
          ingredients,
        })
      );

      // If no sections, create a default one
      if (newSections.length === 0) {
        newSections.push({
          id: `section-0-${Date.now()}`,
          title: "",
          ingredients: [],
        });
      }

      setSections(newSections);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse ingredients");
    } finally {
      setIsParsingIngredients(false);
    }
  }

  async function handleParseProcedures() {
    if (!procedureText.trim()) {
      setError("Please enter procedure text");
      return;
    }

    setIsParsingProcedures(true);
    setError(null);
    try {
      const parsed = await parseProcedures(procedureText);
      setProcedures(
        parsed.map((proc, index) => ({
          ...proc,
          id: `proc-${index}-${Date.now()}`,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse procedures");
    } finally {
      setIsParsingProcedures(false);
    }
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleAddSection() {
    setSections((prev) => [
      ...prev,
      {
        id: `section-${Date.now()}`,
        title: "",
        ingredients: [],
      },
    ]);
  }

  function handleUpdateProcedure(id: string, updates: Partial<ParsedProcedure>) {
    setProcedures((prev) =>
      prev.map((proc) => (proc.id === id ? { ...proc, ...updates } : proc))
    );
  }

  function handleDeleteProcedure(id: string) {
    setProcedures((prev) => prev.filter((proc) => proc.id !== id));
  }

  function handleAddProcedure() {
    const nextStepNumber =
      procedures.length > 0
        ? Math.max(...procedures.map((p) => p.step_number)) + 1
        : 1;
    setProcedures((prev) => [
      ...prev,
      {
        id: `proc-new-${Date.now()}`,
        step_number: nextStepNumber,
        instruction: "",
      },
    ]);
  }

  async function handleSave() {
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    const allIngredients = sections.flatMap((section) => section.ingredients);
    if (allIngredients.length === 0 && procedures.length === 0) {
      setError("Please parse at least ingredients or procedures");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const recipe = await createRecipe({
        title,
        description: description || undefined,
        source: source || undefined,
        ingredients: convertSectionsToIngredients(sections),
        procedures: procedures.map((proc, index) => ({
          step_number: proc.step_number,
          instruction: proc.instruction,
          order_index: index,
        })),
      });

      router.push(`/recipes/${recipe.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create recipe");
    } finally {
      setIsSaving(false);
    }
  }

  function handleDragEndProcedures(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    const activeIndex = procedures.findIndex((proc) => proc.id === active.id);
    const overIndex = procedures.findIndex((proc) => proc.id === over.id);

    if (activeIndex !== -1 && overIndex !== -1) {
      setProcedures((items) => arrayMove(items, activeIndex, overIndex));
    }

    setActiveId(null);
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <Link href="/recipes">
        <Button variant="ghost" className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Recipes
        </Button>
      </Link>

      <h1 className="text-3xl font-bold mb-6">Create New Recipe</h1>

      {error && (
        <Card className="mb-6 border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label htmlFor="title" className="text-sm font-medium mb-2 block">
                Title *
              </label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Recipe title"
              />
            </div>
            <div>
              <label htmlFor="description" className="text-sm font-medium mb-2 block">
                Description
              </label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Recipe description (optional)"
                rows={3}
              />
            </div>
            <div>
              <label htmlFor="source" className="text-sm font-medium mb-2 block">
                Source URL
              </label>
              <Input
                id="source"
                type="url"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="https://example.com/recipe (optional)"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ingredients</CardTitle>
            <CardDescription>
              Paste your ingredient list here and click Parse to extract structured data. Drag and drop to reorder and group into sections.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={ingredientText}
              onChange={(e) => setIngredientText(e.target.value)}
              placeholder="Paste ingredient list here, e.g.&#10;Main ingredients:&#10;1 cup flour, sifted&#10;2 cups water&#10;&#10;Sauce:&#10;1 tablespoon salt&#10;2 tablespoons olive oil"
              rows={6}
            />
            <Button
              onClick={handleParseIngredients}
              disabled={isParsingIngredients || !ingredientText.trim()}
            >
              {isParsingIngredients ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Parsing...
                </>
              ) : (
                "Parse Ingredients"
              )}
            </Button>

            {sections.length > 0 && (
              <div className="mt-4">
                <IngredientsSectionsEditor
                  sections={sections}
                  onSectionsChange={setSections}
                  onAddSection={handleAddSection}
                  showAddSection={true}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Procedures</CardTitle>
            <CardDescription>
              Paste your cooking instructions here and click Parse to extract steps. Drag and drop to reorder.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              value={procedureText}
              onChange={(e) => setProcedureText(e.target.value)}
              placeholder="Paste procedure text here, e.g.&#10;1. Mix flour and water&#10;2. Knead the dough&#10;3. Let it rest for 30 minutes"
              rows={6}
            />
            <Button
              onClick={handleParseProcedures}
              disabled={isParsingProcedures || !procedureText.trim()}
            >
              {isParsingProcedures ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Parsing...
                </>
              ) : (
                "Parse Procedures"
              )}
            </Button>

            {procedures.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-medium">Procedures:</h3>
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
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEndProcedures}
                >
                  <SortableContext
                    items={procedures.map((proc) => proc.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {procedures.map((proc) => (
                        <SortableProcedureItem
                          key={proc.id}
                          procedure={proc}
                          onUpdate={(updates) =>
                            handleUpdateProcedure(proc.id, updates)
                          }
                          onDelete={() => handleDeleteProcedure(proc.id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                  <DragOverlay>
                    {activeId && procedures.find((p) => p.id === activeId) ? (
                      <div className="flex items-start gap-2 p-2 rounded-md border border-border bg-background shadow-lg opacity-90">
                        <GripVertical className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1 grid grid-cols-[60px_1fr] gap-2 items-start">
                          <span className="text-sm font-medium">
                            {procedures.find((p) => p.id === activeId)?.step_number}.
                          </span>
                          <span className="text-sm">
                            {procedures.find((p) => p.id === activeId)?.instruction}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </DragOverlay>
                </DndContext>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Link href="/recipes">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button onClick={handleSave} disabled={isSaving || !title.trim()}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Recipe"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
