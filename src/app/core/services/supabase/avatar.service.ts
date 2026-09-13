import { inject, Injectable } from '@angular/core';

import { getFileExtension } from '../../utils/file-extension.util';

import { AuthService } from './auth.service';
import { ProfileService } from './profile.service';
import { SupabaseClientService } from './supabase-client.service';

@Injectable({ providedIn: 'root' })
export class AvatarService {
    private static readonly BUCKET = 'avatars';

    private supabase = inject(SupabaseClientService).client;
    private auth = inject(AuthService);
    private profileService = inject(ProfileService);

    async uploadAvatar(file: File): Promise<void> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('No authenticated user');

        const extension = getFileExtension(file) ?? 'jpg';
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

        if (previous?.avatarExtension && previous.avatarExtension !== extension) {
            await this.removeFromStorage(`${user.id}/avatar.${previous.avatarExtension}`);
        }
    }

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
        await this.supabase.storage
            .from(AvatarService.BUCKET)
            .remove([path])
            .catch(() => null);
    }
}
