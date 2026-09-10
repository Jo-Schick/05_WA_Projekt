// user_books.reading_status is a plain `text` column with a CHECK constraint
// in Postgres (see supabase/migrations), not a real Postgres enum type - so it
// can't be derived from the generated Database types. This union is the app's
// own source of truth for the allowed values instead.
//
// Note: the DB's CHECK constraint currently only allows
// 'want_to_read' | 'reading' | 'finished' - 'sub' is used throughout the UI
// but not yet permitted by the constraint. Pre-existing gap, not introduced
// here; the constraint likely needs a migration to catch up.
export type ReadingStatus = 'want_to_read' | 'sub' | 'reading' | 'finished';
