-- Add section column to ingredients table
alter table ingredients
add column section text;

-- Create index for section lookups
create index idx_ingredients_section on ingredients(recipe_id, section);

