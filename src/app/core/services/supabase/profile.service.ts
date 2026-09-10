import { inject, Injectable, signal } from '@angular/core';

import { toProfile, toProfileUpdateRow } from '../../models/mappers/profile.mapper';
import { Profile, ProfileUpdate } from '../../models/profile.model';

import { AuthService } from './auth.service';
import { SupabaseClientService } from './supabase-client.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
    private readonly supabase = inject(SupabaseClientService).client;
    private readonly authService = inject(AuthService);

    private readonly _profile = signal<Profile | null>(null);

    /** The current user's profile (DB row merged with their auth email). */
    readonly profile = this._profile.asReadonly();

    /**
     * Loads the current user's profile row and stores it in the
     * `profile` signal. Call this once after login / on app init;
     * components read `profile()` reactively from then on.
     */
    async loadCurrentProfile(): Promise<void> {
        const user = await this.authService.getUser();
        if (!user) {
            this._profile.set(null);
            return;
        }

        const { data, error } = await this.supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        this._profile.set(error || !data ? null : toProfile(data, user.email ?? null));
    }

    /**
     * Fetches another user's profile, e.g. for a future "friends" view.
     * `email` is always null here — we only ever know our own session's
     * email, never another user's, and this must never change.
     */
    async getProfileById(userId: string): Promise<Profile | null> {
        const { data, error } = await this.supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error || !data) return null;
        return toProfile(data, null);
    }

    /**
     * Updates the current user's profile row with the given fields and
     * refreshes the `profile` signal from the actual saved result.
     *
     * Assumes a profiles row already exists for this user (created at
     * signup) — this uses `update`, not `upsert`. If your signup flow
     * doesn't create the row yet, tell me and I'll adjust this to
     * create-or-update instead.
     */
    async updateProfile(patch: ProfileUpdate): Promise<void> {
        const user = await this.authService.getUser();
        if (!user) throw new Error('No authenticated user');

        const { data, error } = await this.supabase
            .from('profiles')
            .update(toProfileUpdateRow(patch))
            .eq('id', user.id)
            .select()
            .single();

        if (error) throw error;

        this._profile.set(toProfile(data, user.email ?? null));
    }
}
