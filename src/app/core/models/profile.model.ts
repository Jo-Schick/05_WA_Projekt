export interface Profile {
    id: string;
    username: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
    dateOfBirth: string | null;
    avatarExtension: string | null;
    avatarUpdatedAt: string | null;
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
