import { inject, Injectable } from '@angular/core';

import { AuthService } from './auth.service';
import { ProfileService } from './profile.service';
import { SupabaseClientService } from './supabase-client.service';

@Injectable({ providedIn: 'root' })
export class AvatarService {
    private static readonly BUCKET = 'avatars';

    private supabase = inject(SupabaseClientService).client;
    private auth = inject(AuthService);
    private profileService = inject(ProfileService);

    /**
     * Uploads a new avatar for the current user, always overwriting the
     * previous one at a fixed path (`${userId}/avatar.<ext>`). Cache-busting
     * happens client-side via a `?v=<timestamp>` query param built from
     * `avatarUpdatedAt`, not via a unique filename - so there's never a
     * stale file left behind in storage to clean up.
     */
    async uploadAvatar(file: File): Promise<void> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('No authenticated user');

        const extension = this.extensionOf(file) ?? 'jpg';
        const path = `${user.id}/avatar.${extension}`;
        const previous = this.profileService.profile();

        const { error } = await this.supabase.storage
            .from(AvatarService.BUCKET)
            .upload(path, file, { upsert: true, contentType: file.type });

        if (error) throw error;

        await this.profileService.updateProfile({
            avatarExtension: extension,
            avatarUpdatedAt: new Date().toISOString(),
        });

        // Falls die Extension sich geändert hat (z.B. png -> jpg), liegt die
        // alte Datei unter anderem Pfad und wird vom upsert oben nicht
        // überschrieben - dann separat aufräumen.
        if (previous?.avatarExtension && previous.avatarExtension !== extension) {
            await this.removeFromStorage(`${user.id}/avatar.${previous.avatarExtension}`);
        }
    }

    /** Removes the current user's avatar, both in storage and in their profile. */
    async removeAvatar(): Promise<void> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('No authenticated user');

        const current = this.profileService.profile();
        if (!current?.avatarExtension) return;

        await this.profileService.updateProfile({
            avatarExtension: null,
            avatarUpdatedAt: null,
        });

        await this.removeFromStorage(`${user.id}/avatar.${current.avatarExtension}`);
    }

    async downloadAvatar(path: string): Promise<Blob | null> {
        const { data, error } = await this.supabase.storage
            .from(AvatarService.BUCKET)
            .download(path);

        return error ? null : data;
    }

    private async removeFromStorage(path: string): Promise<void> {
        // Best-effort cleanup - must never block an otherwise successful upload/removal.
        try {
            await this.supabase.storage.from(AvatarService.BUCKET).remove([path]);
        } catch {
            /* ignore */
        }
    }

    private extensionOf(file: File): string | null {
        const match = /\.([a-zA-Z0-9]+)$/.exec(file.name);
        return match ? match[1].toLowerCase() : null;
    }
}
