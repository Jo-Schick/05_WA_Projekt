-- The app also reads/writes full_name, birthday and updated_at on profiles,
-- but none of them were ever captured in a migration (they must have been
-- added directly via the dashboard on some environment). Using
-- IF NOT EXISTS makes this safe to run everywhere: it's a no-op wherever
-- the column already exists, and fills the gap wherever it doesn't
-- (e.g. a fresh local `supabase start`).

alter table "public"."profiles"
    add column if not exists "full_name" text,
    add column if not exists "birthday" date,
    add column if not exists "updated_at" timestamp with time zone default now();
