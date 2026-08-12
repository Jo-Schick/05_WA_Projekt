/** Mirrors a row of public.profiles - the single source of truth for a user's profile data. */
export interface Profile {
    username?: string;
    phone_number?: string | null;
    avatar_path?: string | null;
    full_name?: string;
    birthday?: string;
    updated_at?: string;
}
