-- Create tasks table
create table tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  is_completed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  due_date date default current_date
);

-- Enable RLS
alter table tasks enable row level security;

-- Policy to select own tasks
create policy "Users can view their own tasks"
on tasks for select
using (auth.uid() = user_id);

-- Policy to insert own tasks
create policy "Users can insert their own tasks"
on tasks for insert
with check (auth.uid() = user_id);

-- Policy to update own tasks
create policy "Users can update their own tasks"
on tasks for update
using (auth.uid() = user_id);

-- Policy to delete own tasks
create policy "Users can delete their own tasks"
on tasks for delete
using (auth.uid() = user_id);
