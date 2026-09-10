export interface Profile {
    id: string;
    username: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
    dateOfBirth: string | null; // ISO date string (yyyy-MM-dd), aus Postgres `date`
    avatarExtension: string | null;
    avatarUpdatedAt: string | null; // ISO timestamp, nur für Cache-Busting der Avatar-URL
    createdAt: string;
    email: string | null;
}

export interface ProfileUpdate {
    username?: string;
    firstName?: string | null;
    lastName?: string | null;
    phoneNumber?: string | null;
    dateOfBirth?: string | null;
    avatarExtension?: string | null;
    avatarUpdatedAt?: string | null;
}
