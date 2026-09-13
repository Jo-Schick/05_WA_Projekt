import { inject, Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

import { BooksService } from './books.service';
import { SupabaseClientService } from './supabase-client.service';

export interface SignUpProfileData {
    username: string;
    firstName: string;
    lastName: string;
    phoneNumber: string | null;
    dateOfBirth: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private supabase = inject(SupabaseClientService).client;
    private readonly booksService = inject(BooksService);

    async getUser() {
        const { data } = await this.supabase.auth.getUser();
        return data.user;
    }

    async signIn(email: string, password: string) {
        const result = await this.supabase.auth.signInWithPassword({ email, password });

        if (!result.error) {
            await this.booksService.initializeSync();
        }
        return result;
    }

    async signOut() {
        await this.booksService.teardownSync();
        return this.supabase.auth.signOut();
    }

    async signUp(email: string, password: string, profile: SignUpProfileData) {
        const redirectUrl = Capacitor.isNativePlatform()
            ? 'capacitor://localhost'
            : window.location.origin;

        const { data, error } = await this.supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: redirectUrl },
        });

        if (error || !data.user) return { data, error };

        const { error: profileError } = await this.supabase.from('profiles').insert({
            id: data.user.id,
            username: profile.username,
            first_name: profile.firstName,
            last_name: profile.lastName,
            phone_number: profile.phoneNumber,
            date_of_birth: profile.dateOfBirth,
        });

        if (!profileError) {
            await this.booksService.initializeSync();
        }

        return { data, error: profileError };
    }

    async resetPasswordForEmail(email: string) {
        return this.supabase.auth.resetPasswordForEmail(email);
    }

    async updatePassword(password: string) {
        return this.supabase.auth.updateUser({ password });
    }

    async isAuthenticated(): Promise<boolean> {
        return !!(await this.getSession());
    }

    private async getSession() {
        const { data } = await this.supabase.auth.getSession();
        return data.session;
    }
}
