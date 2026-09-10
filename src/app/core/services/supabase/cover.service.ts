import { inject, Injectable } from '@angular/core';

import { SupabaseClientService } from './supabase-client.service';

const DOWNLOAD_COVER_FUNCTION = 'download-cover';

/** Handles storage/edge-function access for both cover buckets. Knows nothing about
 *  public_books or user_books rows - callers own attaching a coverPath to those. */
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

    async getSignedPublicCoverUrl(coverPath: string): Promise<string | null> {
        const { data, error } = await this.client.storage
            .from(CoverService.PUBLIC_COVERS_BUCKET)
            .createSignedUrl(coverPath, 3600); // 1 Stunde gültig

        return error ? null : data.signedUrl;
    }

    /** Downloads the source image and re-hosts it in the public covers bucket, returning its storage path. */
    async downloadCoverViaEdgeFunction(publicBookId: string, imageUrl: string): Promise<string> {
        const { data, error } = await this.client.functions.invoke(DOWNLOAD_COVER_FUNCTION, {
            body: { imageUrl, publicBookId },
        });

        if (error) throw error;

        return data.path;
    }

    /**
     * Lädt ein privates Cover authentifiziert herunter. `coverPath` ist nur
     * Dateiname.Extension (z.B. "a1b2c3.jpg") - der Ordner ({user_id}/) wird
     * aus der übergebenen userId rekonstruiert, da er nie mitgespeichert wird
     * und für den eingeloggten User immer eindeutig feststeht.
     */
    async downloadPrivateCover(userId: string, coverPath: string): Promise<Blob | null> {
        const { data, error } = await this.client.storage
            .from(CoverService.PRIVATE_COVERS_BUCKET)
            .download(this.privateCoverStoragePath(userId, coverPath));

        return error ? null : data;
    }

    /** Uploads a new private cover file, returning the coverPath the caller should store on the user_books row. */
    async uploadPrivateCover(userId: string, userBookId: string, file: File): Promise<string> {
        const extension = this.extensionOf(file) ?? 'jpg';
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

    /** Removes a private cover file from storage. Caller owns clearing the coverPath on the row. */
    async removePrivateCover(userId: string, coverPath: string): Promise<void> {
        const { error } = await this.client.storage
            .from(CoverService.PRIVATE_COVERS_BUCKET)
            .remove([this.privateCoverStoragePath(userId, coverPath)]);

        if (error) throw error;
    }

    private privateCoverStoragePath(userId: string, coverPath: string): string {
        return `${userId}/${coverPath}`;
    }

    private extensionOf(file: File): string | null {
        const match = /\.([a-zA-Z0-9]+)$/.exec(file.name);
        return match ? match[1].toLowerCase() : null;
    }
}
