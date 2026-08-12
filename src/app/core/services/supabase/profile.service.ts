import {inject, Injectable} from "@angular/core";
import {SupabaseClientService} from "./supabase-client.service";
import {AuthService} from "./auth.service";
import {Profile} from "../../models/profile.model";
import {CompleteUser} from "../../models/user.model";

@Injectable({providedIn: 'root'})
export class ProfileService {

    private supabase = inject(SupabaseClientService).client;
    private authService = inject(AuthService);

    /** Fetches the profiles row for a given user, or null if it doesn't exist / isn't readable. */
    async getProfile(userId: string): Promise<Profile | null> {
        const {data, error} = await this.supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) return null;
        return data;
    }

    /**
     * Upserts the given fields into the current user's profiles row.
     * Only the passed fields are written - everything else already stored
     * (username, avatar_path, ...) is left untouched.
     */
    async updateProfile(patch: Partial<Profile>): Promise<void> {
        const user = await this.authService.getUser();
        if (!user) throw new Error('No authenticated user');

        const {error} = await this.supabase
            .from('profiles')
            .upsert({
                id: user.id,
                ...patch,
                updated_at: new Date().toISOString(),
            });

        if (error) throw error;
    }

    async getCompleteUser(): Promise<CompleteUser> {
        const user = await this.authService.getUser();
        if (!user) throw new Error('No authenticated user');

        const profile = await this.getProfile(user.id);
        if (!profile) throw new Error('Profil konnte nicht geladen werden');

        return {
            id: user.id,
            email: user.email ?? null,
            profile,
        };
    }
}
