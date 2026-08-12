-- Move username / phone_number / avatar_path out of auth.users.raw_user_meta_data
-- and into public.profiles, so this data lives in one queryable table instead
-- of being split between the profiles table and the auth schema. This also
-- makes it possible to build views on top of it later (e.g. "all avatars").

alter table "public"."profiles"
    add column if not exists "phone_number" text,
    add column if not exists "avatar_path" text;

-- Carry over any avatar already stored under the old column name, then drop it.
do $$
begin
    if exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'profiles' and column_name = 'avatar_filename'
    ) then
        update "public"."profiles"
        set "avatar_path" = "avatar_filename"
        where "avatar_path" is null and "avatar_filename" is not null;

        alter table "public"."profiles" drop column "avatar_filename";
    end if;
end $$;

-- Backfill from auth metadata for any profile row that predates this migration
-- or is otherwise missing a value.
update "public"."profiles" p
set "username" = coalesce(p."username", u.raw_user_meta_data ->> 'username')
from "auth"."users" u
where u.id = p.id and p."username" is null;

update "public"."profiles" p
set "phone_number" = coalesce(p."phone_number", u.raw_user_meta_data ->> 'phone_number')
from "auth"."users" u
where u.id = p.id and p."phone_number" is null;

update "public"."profiles" p
set "avatar_path" = coalesce(p."avatar_path", u.raw_user_meta_data ->> 'avatar_path')
from "auth"."users" u
where u.id = p.id and p."avatar_path" is null;
