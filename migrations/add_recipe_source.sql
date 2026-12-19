-- Add source field to recipes table
alter table recipes add column source text;

-- Add a comment to describe the column
comment on column recipes.source is 'URL or reference to the original recipe source';

