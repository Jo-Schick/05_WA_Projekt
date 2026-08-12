import {inject, Injectable} from "@angular/core";
import {SupabaseClientService} from "./supabase-client.service";
import {AuthService} from "./auth.service";
import {ProfileService} from "./profile.service";

@Injectable({providedIn: 'root'})
export class AvatarService {

    private static readonly BUCKET = 'avatars';

    private supabase = inject(SupabaseClientService).client;
    private auth = inject(AuthService);
    private profileService = inject(ProfileService);

    /**
     * Uploads a new avatar for the current user and returns its storage path.
     *
     * The storage key always carries a timestamp (`${userId}/${Date.now()}.<ext>`),
     * so every upload lands on a brand new object instead of overwriting
     * `avatar.jpg` in place. That's what makes "the new picture must show up
     * immediately" trivial: there is no way for the browser, a CDN, or
     * Supabase's own cache to ever serve a stale blob for a key that never
     * existed before - no cache-busting query params needed.
     */
    async uploadAvatar(file: File): Promise<string> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('No authenticated user');

        const path = `${user.id}/${Date.now()}.${this.extensionOf(file) ?? 'jpg'}`;

        const {error} = await this.supabase.storage
            .from(AvatarService.BUCKET)
            .upload(path, file, {upsert: false, contentType: file.type});

        if (error) throw error;

        const previous = await this.profileService.getProfile(user.id);

        await this.profileService.updateProfile({avatar_path: path});

        if (previous?.avatar_path) {
            await this.removeFromStorage(previous.avatar_path);
        }

        return path;
    }

    /** Removes the current user's avatar, both in storage and in their profile. */
    async removeAvatar(): Promise<void> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('No authenticated user');

        const current = await this.profileService.getProfile(user.id);

        await this.profileService.updateProfile({avatar_path: null});

        if (current?.avatar_path) {
            await this.removeFromStorage(current.avatar_path);
        }
    }

    async downloadAvatar(path: string): Promise<Blob | null> {
        const {data, error} = await this.supabase.storage
            .from(AvatarService.BUCKET)
            .download(path);

        return error ? null : data;
    }

    private async removeFromStorage(path: string): Promise<void> {
        // Best-effort cleanup of the previous file - must never block an
        // otherwise successful upload/removal.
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