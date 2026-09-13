import { inject, Injectable, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { RealtimeChannel } from '@supabase/supabase-js';

import { ReadingStatus } from '../../models/enums';
import { GoogleBook } from '../../models/google-book.model';
import {
    LibraryByStatus,
    LibraryEntryDetail,
    UserBookUpdate,
} from '../../models/library-entry.model';
import { toPublicBookDraft, toUserBookDraftFields } from '../../models/mappers/book.mapper';
import {
    LibraryDetailRow,
    LibraryRow,
    toLibraryEntry,
    toLibraryEntryDetail,
} from '../../models/mappers/library-entry.mapper';

import { CollectionsService } from './collections.service';
import { CoverService } from './cover.service';
import { PublicBooksService } from './public-books.service';
import { SupabaseClientService } from './supabase-client.service';

const TABLE_USER_BOOKS = 'user_books';

const LIBRARY_ROW_SELECT = `
    id, reading_status, rating, page_count,
    cover_path, updated_at,
    public_books ( id, title, authors, cover_path )
`;

const LIBRARY_DETAIL_ROW_SELECT = `
    *,
    public_books ( id, title, authors, cover_path )
`;

/**
 * Owns public.user_books - the current user's library - and orchestrates it with the
 * public_books/cover concerns (PublicBooksService, CoverService) and the realtime sync
 * that keeps libraryByStatus() and CollectionsService in step with the database.
 */
@Injectable({ providedIn: 'root' })
export class BooksService {
    private readonly supabase = inject(SupabaseClientService);
    private readonly collectionsService = inject(CollectionsService);
    private readonly publicBooksService = inject(PublicBooksService);
    private readonly coverService = inject(CoverService);

    private readonly _libraryByStatus = signal<LibraryByStatus>({});
    readonly libraryByStatus = this._libraryByStatus.asReadonly();

    private syncChannel?: RealtimeChannel;
    private appStateListenerHandle?: { remove: () => void };
    private isSubscribing = false;

    private get client() {
        return this.supabase.client;
    }

    /* =========================================
         PUBLIC API
      ========================================== */

    async addFromGoogleBook(
        googleBook: GoogleBook,
        selectedCoverImageUrl?: string,
    ): Promise<{ status: 'created'; userBookId: string } | { status: 'already_exists' }> {
        const userId = await this.getCurrentUserIdOrThrow();
        const publicBookId = await this.publicBooksService.getOrCreatePublicBook(
            toPublicBookDraft(googleBook),
        );

        const alreadyInLibrary = await this.userHasBook(userId, publicBookId);
        if (alreadyInLibrary) {
            return { status: 'already_exists' };
        }

        const inserted = await this.insertUserBook(userId, publicBookId, googleBook);

        if (selectedCoverImageUrl) {
            await this.publicBooksService.attachCoverIfMissing(publicBookId, selectedCoverImageUrl);
        }

        await this.refreshLibrary();

        return { status: 'created', userBookId: inserted.id };
    }

    async refreshLibrary(): Promise<void> {
        this._libraryByStatus.set(await this.getUserLibraryGroupedByStatus());
    }

    async updateUserBook(userBookId: string, changes: UserBookUpdate): Promise<void> {
        const { error } = await this.client
            .from(TABLE_USER_BOOKS)
            .update(changes)
            .eq('id', userBookId);

        if (error) throw error;

        await this.refreshLibrary();
    }

    async deleteUserBook(userBookId: string): Promise<void> {
        const { error } = await this.client.from(TABLE_USER_BOOKS).delete().eq('id', userBookId);
        if (error) throw error;
        await this.refreshLibrary();
    }

    async getUserLibrary(status?: ReadingStatus): Promise<LibraryEntryDetail[]> {
        const userId = await this.getCurrentUserIdOrThrow();

        let query = this.client
            .from(TABLE_USER_BOOKS)
            .select(LIBRARY_DETAIL_ROW_SELECT)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (status) {
            query = query.eq('reading_status', status);
        }

        const { data, error } = await query;
        if (error) throw error;

        return (data as unknown as LibraryDetailRow[]).map(toLibraryEntryDetail);
    }

    async getUserLibraryGroupedByStatus(): Promise<LibraryByStatus> {
        const userId = await this.getCurrentUserIdOrThrow();

        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .select(LIBRARY_ROW_SELECT)
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const entriesByStatus: LibraryByStatus = {};
        for (const row of data as unknown as LibraryRow[]) {
            const entry = toLibraryEntry(row);
            const entriesForStatus = entriesByStatus[entry.status] ?? [];
            entriesForStatus.push(entry);
            entriesByStatus[entry.status] = entriesForStatus;
        }
        return entriesByStatus;
    }

    async getUserBookById(userBookId: string): Promise<LibraryEntryDetail> {
        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .select(LIBRARY_DETAIL_ROW_SELECT)
            .eq('id', userBookId)
            .single();

        if (error) throw error;

        return toLibraryEntryDetail(data as unknown as LibraryDetailRow);
    }

    /** Lädt ein neues privates Cover hoch (überschreibt ein vorhandenes). */
    async uploadPrivateCover(userBookId: string, file: File): Promise<void> {
        const userId = await this.getCurrentUserIdOrThrow();
        const coverPath = await this.coverService.uploadPrivateCover(userId, userBookId, file);

        const { error } = await this.client
            .from(TABLE_USER_BOOKS)
            .update({ cover_path: coverPath, updated_at: new Date().toISOString() })
            .eq('id', userBookId);

        if (error) throw error;

        await this.refreshLibrary();
    }

    /** Entfernt das private Cover, sowohl aus Storage als auch aus der DB. */
    async removePrivateCover(userBookId: string): Promise<void> {
        const entry = await this.getUserBookById(userBookId);
        if (!entry.coverPath) return;

        const userId = await this.getCurrentUserIdOrThrow();
        await this.coverService.removePrivateCover(userId, entry.coverPath);

        const { error } = await this.client
            .from(TABLE_USER_BOOKS)
            .update({ cover_path: null, updated_at: new Date().toISOString() })
            .eq('id', userBookId);

        if (error) throw error;

        await this.refreshLibrary();
    }

    /* =========================================
         SYNC LIFECYCLE
      ========================================== */

    async initializeSync(): Promise<void> {
        await Promise.all([this.refreshLibrary(), this.collectionsService.refreshCollections()]);
        await this.subscribeToChanges();

        this.appStateListenerHandle = await App.addListener(
            'appStateChange',
            async ({ isActive }) => {
                if (isActive) {
                    // App kommt aus dem Hintergrund zurück - Realtime könnte
                    // während der Downtime Events verpasst haben, daher einmal
                    // vollständig neu laden, statt uns nur auf verpasste Events
                    // zu verlassen, und den Kanal frisch aufbauen.
                    await Promise.all([
                        this.refreshLibrary(),
                        this.collectionsService.refreshCollections(),
                    ]);
                    await this.subscribeToChanges();
                } else {
                    // App geht in den Hintergrund - Verbindung bewusst kappen,
                    // statt sie dort unnötig offen zu halten (Akku/Netzwerk).
                    this.unsubscribeFromChanges();
                }
            },
        );
    }

    /** Beim Logout aufrufen, um Listener/Kanäle sauber freizugeben. */
    async teardownSync(): Promise<void> {
        this.unsubscribeFromChanges();
        await this.appStateListenerHandle?.remove();
        this.appStateListenerHandle = undefined;
    }

    /* =========================================
         PRIVATE LOGIC
      ========================================== */

    private async getCurrentUserIdOrThrow(): Promise<string> {
        const {
            data: { user },
        } = await this.client.auth.getUser();

        if (!user) throw new Error('Not authenticated');

        return user.id;
    }

    private async userHasBook(userId: string, publicBookId: string): Promise<boolean> {
        const { data } = await this.client
            .from(TABLE_USER_BOOKS)
            .select('id')
            .eq('user_id', userId)
            .eq('public_book_id', publicBookId)
            .maybeSingle();

        return data !== null;
    }

    private async insertUserBook(
        userId: string,
        publicBookId: string,
        googleBook: GoogleBook,
    ): Promise<{ id: string }> {
        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .insert({
                user_id: userId,
                public_book_id: publicBookId,
                reading_status: 'want_to_read' satisfies ReadingStatus,
                rating: null,
                notes: null,
                ...toUserBookDraftFields(googleBook),
            })
            .select()
            .single();

        if (error) throw error;

        return data;
    }

    private async subscribeToChanges(): Promise<void> {
        if (this.isSubscribing) return;
        this.isSubscribing = true;

        try {
            this.unsubscribeFromChanges();
            const userId = await this.getCurrentUserIdOrThrow();

            const handleChange = () => {
                this.refreshLibrary();
                this.collectionsService.refreshCollections();
            };

            this.syncChannel = this.client
                .channel('library-sync')
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: TABLE_USER_BOOKS,
                        filter: `user_id=eq.${userId}`,
                    },
                    handleChange,
                )
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'reading_logs',
                        filter: `user_id=eq.${userId}`,
                    },
                    handleChange,
                )
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'collections',
                        filter: `user_id=eq.${userId}`,
                    },
                    handleChange,
                )
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'collection_items' },
                    handleChange,
                )
                .subscribe();
        } finally {
            this.isSubscribing = false;
        }
    }

    private unsubscribeFromChanges(): void {
        if (this.syncChannel) {
            const channel = this.syncChannel;
            this.syncChannel = undefined;
            this.client.removeChannel(channel);
        }
    }
}
