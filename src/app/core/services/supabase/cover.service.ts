import { inject, Injectable } from '@angular/core';

import { getFileExtension } from '../../utils/file-extension.util';

import { SupabaseClientService } from './supabase-client.service';

const DOWNLOAD_COVER_FUNCTION = 'download-cover';

@Injectable({ providedIn: 'root' })
export class CoverService {
    private static readonly PUBLIC_COVERS_BUCKET = 'public-covers';
    private static readonly PRIVATE_COVERS_BUCKET = 'private-covers';

    private readonly supabase = inject(SupabaseClientService);

    private get client() {
        return this.supabase.client;
    }

    async downloadPublicCover(coverPath: string): Promise<Blob | null> {
        const { data, error } = await this.client.storage
            .from(CoverService.PUBLIC_COVERS_BUCKET)
            .download(coverPath);

        return error ? null : data;
    }

    async downloadCoverViaEdgeFunction(publicBookId: string, imageUrl: string): Promise<string> {
        const { data, error } = await this.client.functions.invoke(DOWNLOAD_COVER_FUNCTION, {
            body: { imageUrl, publicBookId },
        });

        if (error) throw error;

        return data.path;
    }

    async downloadPrivateCover(userId: string, coverPath: string): Promise<Blob | null> {
        const { data, error } = await this.client.storage
            .from(CoverService.PRIVATE_COVERS_BUCKET)
            .download(this.privateCoverStoragePath(userId, coverPath));

        return error ? null : data;
    }

    async uploadPrivateCover(userId: string, userBookId: string, file: File): Promise<string> {
        const extension = getFileExtension(file) ?? 'jpg';
        const coverPath = `${userBookId}.${extension}`;

        const { error } = await this.client.storage
            .from(CoverService.PRIVATE_COVERS_BUCKET)
            .upload(this.privateCoverStoragePath(userId, coverPath), file, {
                upsert: true,
                contentType: file.type,
            });

        if (error) throw error;

        return coverPath;
    }

    async removePrivateCover(userId: string, coverPath: string): Promise<void> {
        const { error } = await this.client.storage
            .from(CoverService.PRIVATE_COVERS_BUCKET)
            .remove([this.privateCoverStoragePath(userId, coverPath)]);

        if (error) throw error;
    }

    private privateCoverStoragePath(userId: string, coverPath: string): string {
        return `${userId}/${coverPath}`;
    }
}
