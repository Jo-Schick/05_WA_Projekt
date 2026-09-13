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

    readonly profile = this._profile.asReadonly();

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
