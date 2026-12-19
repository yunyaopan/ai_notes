-- Create recipes table
create table recipes (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create ingredients table
create table ingredients (
  id bigserial primary key,
  recipe_id bigint not null references recipes(id) on delete cascade,
  ingredient_name text not null,
  quantity_original numeric not null,
  unit_original text not null,
  quantity_converted numeric,
  unit_converted text,
  notes text,
  order_index integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create procedures table
create table procedures (
  id bigserial primary key,
  recipe_id bigint not null references recipes(id) on delete cascade,
  step_number integer not null,
  instruction text not null,
  order_index integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes for performance
create index idx_recipes_user_id on recipes(user_id);
create index idx_ingredients_recipe_id on ingredients(recipe_id);
create index idx_procedures_recipe_id on procedures(recipe_id);

-- Enable Row Level Security
alter table recipes enable row level security;
alter table ingredients enable row level security;
alter table procedures enable row level security;

-- RLS Policies for recipes
create policy "Users can view their own recipes"
  on recipes for select
  using (auth.uid() = user_id);

create policy "Users can insert their own recipes"
  on recipes for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own recipes"
  on recipes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own recipes"
  on recipes for delete
  using (auth.uid() = user_id);

-- RLS Policies for ingredients
create policy "Users can view ingredients of their own recipes"
  on ingredients for select
  using (
    exists (
      select 1 from recipes
      where recipes.id = ingredients.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can insert ingredients to their own recipes"
  on ingredients for insert
  with check (
    exists (
      select 1 from recipes
      where recipes.id = ingredients.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can update ingredients of their own recipes"
  on ingredients for update
  using (
    exists (
      select 1 from recipes
      where recipes.id = ingredients.recipe_id
      and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from recipes
      where recipes.id = ingredients.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can delete ingredients of their own recipes"
  on ingredients for delete
  using (
    exists (
      select 1 from recipes
      where recipes.id = ingredients.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

-- RLS Policies for procedures
create policy "Users can view procedures of their own recipes"
  on procedures for select
  using (
    exists (
      select 1 from recipes
      where recipes.id = procedures.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can insert procedures to their own recipes"
  on procedures for insert
  with check (
    exists (
      select 1 from recipes
      where recipes.id = procedures.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can update procedures of their own recipes"
  on procedures for update
  using (
    exists (
      select 1 from recipes
      where recipes.id = procedures.recipe_id
      and recipes.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from recipes
      where recipes.id = procedures.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

create policy "Users can delete procedures of their own recipes"
  on procedures for delete
  using (
    exists (
      select 1 from recipes
      where recipes.id = procedures.recipe_id
      and recipes.user_id = auth.uid()
    )
  );

-- Function to update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Trigger to automatically update updated_at
create trigger update_recipes_updated_at
  before update on recipes
  for each row
  execute function update_updated_at_column();

