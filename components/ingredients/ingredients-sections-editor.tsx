"use client";

import { useState } from "react";
import type React from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDroppable,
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
import { Trash2, Plus, GripVertical } from "lucide-react";
import type { ParsedIngredient, Ingredient } from "@/lib/types/recipe";

export interface IngredientWithId extends ParsedIngredient {
  id: string;
}

export interface IngredientSection {
  id: string;
  title: string;
  ingredients: IngredientWithId[];
}

export interface SortableIngredientItemProps {
  ingredient: IngredientWithId;
  onUpdate: (updates: Partial<ParsedIngredient>) => void;
  onDelete: () => void;
}

export function SortableIngredientItem({
  ingredient,
  onUpdate,
  onDelete,
}: SortableIngredientItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: ingredient.id });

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
      <div className="flex-1 grid grid-cols-[60px_50px_minmax(100px,1fr)_100px] gap-2 items-center">
        <Input
          type="number"
          step="0.01"
          value={ingredient.quantity_original || ""}
          onChange={(e) =>
            onUpdate({
              quantity_original: parseFloat(e.target.value) || 0,
            })
          }
          className="h-8 text-sm"
          placeholder="Qty"
        />
        <Input
          value={ingredient.unit_original || ""}
          onChange={(e) =>
            onUpdate({
              unit_original: e.target.value,
            })
          }
          className="h-8 text-sm"
          placeholder="Unit"
        />
        <Input
          value={String(ingredient.ingredient_name || "")}
          onChange={(e) =>
            onUpdate({
              ingredient_name: e.target.value,
            })
          }
          className="h-8 text-sm"
          placeholder="Ingredient name"
        />
        <Input
          value={ingredient.notes || ""}
          onChange={(e) =>
            onUpdate({
              notes: e.target.value,
            })
          }
          className="h-8 text-sm"
          placeholder="Notes"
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

function DroppableSection({
  sectionId,
  children,
}: {
  sectionId: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: sectionId,
  });

  return (
    <div
      ref={setNodeRef}
      className={isOver ? "bg-accent/20 rounded-md p-2" : ""}
    >
      {children}
    </div>
  );
}

export interface IngredientSectionComponentProps {
  section: IngredientSection;
  onUpdateTitle: (title: string) => void;
  onDeleteSection: () => void;
  onUpdateIngredient: (ingredientId: string, updates: Partial<ParsedIngredient>) => void;
  onDeleteIngredient: (ingredientId: string) => void;
  onAddIngredient: () => void;
}

export function IngredientSectionComponent({
  section,
  onUpdateTitle,
  onDeleteSection,
  onUpdateIngredient,
  onDeleteIngredient,
  onAddIngredient,
}: IngredientSectionComponentProps) {
  return (
    <DroppableSection sectionId={section.id}>
      <div className="space-y-2">
        <div className="flex items-center gap-2 border-b border-border pb-2">
          <Input
            value={section.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
            className="h-8 font-semibold text-sm border-none shadow-none px-0 focus-visible:ring-0"
            placeholder="Section title"
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onDeleteSection}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        <SortableContext
          items={section.ingredients.map((ing) => ing.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2 pl-4">
            {section.ingredients.map((ingredient) => (
              <SortableIngredientItem
                key={ingredient.id}
                ingredient={ingredient}
                onUpdate={(updates) => onUpdateIngredient(ingredient.id, updates)}
                onDelete={() => onDeleteIngredient(ingredient.id)}
              />
            ))}
          </div>
        </SortableContext>
        <div className="pl-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onAddIngredient}
            className="text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Ingredient
          </Button>
        </div>
      </div>
    </DroppableSection>
  );
}

export interface IngredientsSectionsEditorProps {
  sections: IngredientSection[];
  onSectionsChange: (sections: IngredientSection[]) => void;
  onAddSection?: () => void;
  showAddSection?: boolean;
}

export function IngredientsSectionsEditor({
  sections,
  onSectionsChange,
  onAddSection,
  showAddSection = true,
}: IngredientsSectionsEditorProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function findIngredientSection(
    ingredientId: string,
    sectionsList: IngredientSection[]
  ): {
    sectionIndex: number;
    ingredientIndex: number;
  } | null {
    for (let sectionIndex = 0; sectionIndex < sectionsList.length; sectionIndex++) {
      const ingredientIndex = sectionsList[sectionIndex].ingredients.findIndex(
        (ing) => ing.id === ingredientId
      );
      if (ingredientIndex !== -1) {
        return { sectionIndex, ingredientIndex };
      }
    }
    return null;
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      setActiveId(null);
      return;
    }

    const activeLocation = findIngredientSection(active.id as string, sections);
    if (!activeLocation) {
      setActiveId(null);
      return;
    }

    const overLocation = findIngredientSection(over.id as string, sections);

    if (overLocation) {
      // Dragging ingredient over another ingredient
      const {
        sectionIndex: activeSectionIndex,
        ingredientIndex: activeIngredientIndex,
      } = activeLocation;
      const {
        sectionIndex: overSectionIndex,
        ingredientIndex: overIngredientIndex,
      } = overLocation;

      if (activeSectionIndex === overSectionIndex) {
        // Moving within the same section
        const newSections = [...sections];
        const section = { ...newSections[activeSectionIndex] };
        section.ingredients = arrayMove(
          section.ingredients,
          activeIngredientIndex,
          overIngredientIndex
        );
        newSections[activeSectionIndex] = section;
        onSectionsChange(newSections);
      } else {
        // Moving to a different section
        const newSections = [...sections];
        const activeSection = { ...newSections[activeSectionIndex] };
        const overSection = { ...newSections[overSectionIndex] };

        const [movedIngredient] = activeSection.ingredients.splice(
          activeIngredientIndex,
          1
        );
        // Update ingredient's section field
        movedIngredient.section = overSection.title || undefined;
        overSection.ingredients.splice(overIngredientIndex, 0, movedIngredient);

        newSections[activeSectionIndex] = activeSection;
        newSections[overSectionIndex] = overSection;
        onSectionsChange(newSections);
      }
    } else {
      // Check if dragging over a section (droppable zone)
      const overSectionIndex = sections.findIndex((s) => s.id === over.id);
      if (overSectionIndex !== -1) {
        // Dragging to a section (append to end)
        const {
          sectionIndex: activeSectionIndex,
          ingredientIndex: activeIngredientIndex,
        } = activeLocation;

        if (activeSectionIndex !== overSectionIndex) {
          const newSections = [...sections];
          const activeSection = { ...newSections[activeSectionIndex] };
          const overSection = { ...newSections[overSectionIndex] };

          const [movedIngredient] = activeSection.ingredients.splice(
            activeIngredientIndex,
            1
          );
          // Update ingredient's section field
          movedIngredient.section = overSection.title || undefined;
          overSection.ingredients.push(movedIngredient);

          newSections[activeSectionIndex] = activeSection;
          newSections[overSectionIndex] = overSection;
          onSectionsChange(newSections);
        }
      }
    }

    setActiveId(null);
  }

  function handleUpdateSectionTitle(sectionId: string, title: string) {
    const newSections = sections.map((section) =>
      section.id === sectionId
        ? {
            ...section,
            title,
            ingredients: section.ingredients.map((ing) => ({
              ...ing,
              section: title || undefined,
            })),
          }
        : section
    );
    onSectionsChange(newSections);
  }

  function handleDeleteSection(sectionId: string) {
    const newSections = sections.filter((section) => section.id !== sectionId);
    onSectionsChange(newSections);
  }

  function handleUpdateIngredient(
    ingredientId: string,
    updates: Partial<ParsedIngredient>
  ) {
    const newSections = sections.map((section) => ({
      ...section,
      ingredients: section.ingredients.map((ing) =>
        ing.id === ingredientId ? { ...ing, ...updates } : ing
      ),
    }));
    onSectionsChange(newSections);
  }

  function handleDeleteIngredient(ingredientId: string) {
    const newSections = sections.map((section) => ({
      ...section,
      ingredients: section.ingredients.filter((ing) => ing.id !== ingredientId),
    }));
    onSectionsChange(newSections);
  }

  function handleAddIngredientToSection(sectionId: string) {
    const newSections = sections.map((section) =>
      section.id === sectionId
        ? {
            ...section,
            ingredients: [
              ...section.ingredients,
              {
                id: `ing-new-${Date.now()}`,
                ingredient_name: "",
                quantity_original: 1,
                unit_original: "",
                notes: "",
                section: section.title,
              },
            ],
          }
        : section
    );
    onSectionsChange(newSections);
  }

  const activeIngredient = activeId
    ? sections
        .flatMap((s) => s.ingredients)
        .find((ing) => ing.id === activeId)
    : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="space-y-6">
        {sections.map((section) => (
          <SortableContext
            key={section.id}
            items={section.ingredients.map((ing) => ing.id)}
            strategy={verticalListSortingStrategy}
          >
            <IngredientSectionComponent
              section={section}
              onUpdateTitle={(title) =>
                handleUpdateSectionTitle(section.id, title)
              }
              onDeleteSection={() => handleDeleteSection(section.id)}
              onUpdateIngredient={handleUpdateIngredient}
              onDeleteIngredient={handleDeleteIngredient}
              onAddIngredient={() =>
                handleAddIngredientToSection(section.id)
              }
            />
          </SortableContext>
        ))}
        {showAddSection && onAddSection && (
          <div className="pl-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onAddSection}
              className="text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Section
            </Button>
          </div>
        )}
      </div>
      <DragOverlay>
        {activeIngredient ? (
          <div className="flex items-start gap-2 p-2 rounded-md border border-border bg-background shadow-lg opacity-90">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
            <div className="flex-1 grid grid-cols-[30px_30px_minmax(120px,1fr)_100px] gap-2 items-center">
              <span className="text-sm font-medium">
                {activeIngredient.quantity_original}
              </span>
              <span className="text-sm">{activeIngredient.unit_original}</span>
              <span className="text-sm">{activeIngredient.ingredient_name}</span>
              {activeIngredient.notes && (
                <span className="text-sm text-muted-foreground">
                  {activeIngredient.notes}
                </span>
              )}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// Helper functions to convert between Ingredient and IngredientWithId
export function convertIngredientToWithId(
  ingredient: Ingredient,
  index: number
): IngredientWithId {
  return {
    id: `ing-${ingredient.id}-${index}`,
    ingredient_name: ingredient.ingredient_name,
    quantity_original: ingredient.quantity_original,
    unit_original: ingredient.unit_original,
    notes: ingredient.notes || undefined,
    section: ingredient.section || undefined,
  };
}

export function convertSectionsToIngredients(
  sections: IngredientSection[]
): Omit<Ingredient, "id" | "recipe_id" | "created_at">[] {
  return sections.flatMap((section, sectionIndex) =>
    section.ingredients.map((ing, index) => ({
      ingredient_name: ing.ingredient_name,
      quantity_original: ing.quantity_original,
      unit_original: ing.unit_original,
      notes: ing.notes || null,
      section: ing.section || null,
      quantity_converted: null,
      unit_converted: null,
      order_index: sectionIndex * 1000 + index,
    }))
  );
}

export function convertIngredientsToSections(
  ingredients: Ingredient[]
): IngredientSection[] {
  const grouped = ingredients.reduce((acc, ing, index) => {
    const sectionTitle = ing.section || "";
    if (!acc[sectionTitle]) {
      acc[sectionTitle] = [];
    }
    acc[sectionTitle].push({
      id: `ing-${ing.id}-${index}`,
      ingredient_name: ing.ingredient_name || "",
      quantity_original: ing.quantity_original,
      unit_original: ing.unit_original || "",
      notes: ing.notes || undefined,
      section: ing.section || undefined,
    });
    return acc;
  }, {} as Record<string, IngredientWithId[]>);

  const sections: IngredientSection[] = Object.entries(grouped).map(
    ([title, ingredients], index) => ({
      id: `section-${index}-${Date.now()}`,
      title,
      ingredients,
    })
  );

  // If no sections, create a default one
  if (sections.length === 0) {
    sections.push({
      id: `section-0-${Date.now()}`,
      title: "",
      ingredients: [],
    });
  }

  return sections;
}

