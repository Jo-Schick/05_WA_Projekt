import { Profile } from './profile.model';

/** The authenticated user, combined with their profiles row. */
export interface CompleteUser {
    id: string;
    email: string | null;
    profile: Profile;
}
