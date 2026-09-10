import { Profile, ProfileUpdate } from '../profile.model';

/** Rohzeile aus public.profiles, wie sie von Supabase zurückkommt. */
interface ProfileRow {
    id: string;
    username: string;
    first_name: string | null;
    last_name: string | null;
    phone_number: string | null;
    date_of_birth: string | null;
    avatar_extension: string | null;
    avatar_updated_at: string | null;
    created_at: string;
}

export function toProfile(row: ProfileRow, email: string | null): Profile {
    return {
        id: row.id,
        username: row.username,
        firstName: row.first_name,
        lastName: row.last_name,
        phoneNumber: row.phone_number,
        dateOfBirth: row.date_of_birth,
        avatarExtension: row.avatar_extension,
        avatarUpdatedAt: row.avatar_updated_at,
        createdAt: row.created_at,
        email,
    };
}

/** Nur die Felder mappen, die im Patch tatsächlich gesetzt wurden - kein Feld ungewollt auf null/undefined zurücksetzen. */
export function toProfileUpdateRow(patch: ProfileUpdate): Record<string, unknown> {
    const row: Record<string, unknown> = {};

    if (patch.username !== undefined) row['username'] = patch.username;
    if (patch.firstName !== undefined) row['first_name'] = patch.firstName;
    if (patch.lastName !== undefined) row['last_name'] = patch.lastName;
    if (patch.phoneNumber !== undefined) row['phone_number'] = patch.phoneNumber;
    if (patch.dateOfBirth !== undefined) row['date_of_birth'] = patch.dateOfBirth;
    if (patch.avatarExtension !== undefined) row['avatar_extension'] = patch.avatarExtension;
    if (patch.avatarUpdatedAt !== undefined) row['avatar_updated_at'] = patch.avatarUpdatedAt;

    return row;
}
