-- MindfulByte application data. Authentication remains owned by Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  first_name varchar(25) not null default '',
  last_name varchar(25) not null default '',
  phone varchar(15),
  profile_picture text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bytes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) > 0),
  summary text not null check (char_length(summary) between 100 and 200),
  example text not null check (char_length(example) between 100 and 200),
  category text not null check (length(btrim(category)) > 0),
  date_published timestamptz not null default now(),
  quiz_question text not null check (length(btrim(quiz_question)) > 0),
  quiz_options text[] not null check (cardinality(quiz_options) between 2 and 4),
  quiz_correct_answer text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bytes_correct_answer_is_an_option
    check (quiz_correct_answer = any (quiz_options))
);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  byte_id uuid not null references public.bytes (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint bookmarks_user_byte_unique unique (user_id, byte_id)
);

create table public.streaks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  current_streak integer not null default 0 check (current_streak >= 0),
  max_streak integer not null default 0 check (max_streak >= current_streak),
  last_solved_date date,
  badges jsonb not null default '[]'::jsonb check (jsonb_typeof(badges) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.byte_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  byte_id uuid not null references public.bytes (id) on delete cascade,
  selected_answer text not null,
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  constraint byte_progress_user_byte_unique unique (user_id, byte_id)
);

create index bytes_date_published_idx on public.bytes (date_published desc);
create index bytes_category_idx on public.bytes (category);
create index bytes_tags_idx on public.bytes using gin (tags);
create index bookmarks_user_created_idx on public.bookmarks (user_id, created_at desc);
create index byte_progress_user_answered_idx on public.byte_progress (user_id, answered_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger bytes_set_updated_at
  before update on public.bytes
  for each row execute function public.set_updated_at();
create trigger streaks_set_updated_at
  before update on public.streaks
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  full_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
begin
  insert into public.profiles (id, email, first_name, last_name, profile_picture)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'first_name', split_part(full_name, ' ', 1), ''), 25),
    left(coalesce(new.raw_user_meta_data ->> 'last_name', ''), 25),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.bytes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.streaks enable row level security;
alter table public.byte_progress enable row level security;

grant select on public.bytes to anon, authenticated;
grant select on public.profiles, public.bookmarks, public.streaks, public.byte_progress to authenticated;
grant insert, delete on public.bookmarks to authenticated;
grant insert, update on public.streaks, public.byte_progress to authenticated;
grant update (first_name, last_name, phone, profile_picture) on public.profiles to authenticated;
grant insert, update, delete on public.bytes to authenticated;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Bytes are available to everyone"
  on public.bytes for select to anon, authenticated
  using (true);
create policy "Admins can create bytes"
  on public.bytes for insert to authenticated
  with check (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ));
create policy "Admins can update bytes"
  on public.bytes for update to authenticated
  using (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ));
create policy "Admins can delete bytes"
  on public.bytes for delete to authenticated
  using (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  ));

create policy "Users can read their own bookmarks"
  on public.bookmarks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own bookmarks"
  on public.bookmarks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can remove their own bookmarks"
  on public.bookmarks for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own streak"
  on public.streaks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own streak"
  on public.streaks for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own streak"
  on public.streaks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can read their own byte progress"
  on public.byte_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can record their own byte progress"
  on public.byte_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own byte progress"
  on public.byte_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
