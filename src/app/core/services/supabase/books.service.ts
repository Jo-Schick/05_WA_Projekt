import { inject, Injectable, signal } from '@angular/core';
import { GoogleBook } from '../../models/google-book.model';

import { SupabaseClientService } from './supabase-client.service';
import { RealtimeChannel } from '@supabase/supabase-js';
import { CollectionsService } from './collections.service';
import { App } from '@capacitor/app';

const TABLE_PUBLIC_BOOKS = 'public_books';
const TABLE_USER_BOOKS = 'user_books';
const DOWNLOAD_COVER_FUNCTION = 'download-cover';
const TABLE_READING_LOG = 'reading_logs';

export interface ReadingLogEntry {
    id: string;
    currentPage: number;
    pagesRead: number;
    createdAt: string;
}
export type ReadingStatus = 'want_to_read' | 'sub' | 'reading' | 'finished';

interface PublicBook {
    id: string;
    isbn: string | null;
    title: string;
    authors: string[];
    coverPath: string | null;
}

interface PublicBookSummary {
    id: string;
    title: string;
    authors: string[];
    coverPath: string | null;
}

export interface LibraryEntry {
    id: string;
    status: ReadingStatus;
    rating: number | null;
    coverPath: string | null;
    updatedAt: string | null;
    publicBook: PublicBookSummary;
    pageCount: number | null;
}

export interface LibraryEntryDetail extends LibraryEntry {
    notes: string | null;
    language: string | null;
    format: string | null;
    startedAt: string | null;
    finishedAt: string | null;
}

export type LibraryByStatus = Record<string, LibraryEntry[]>;

interface UserBookUpdate {
    reading_status?: ReadingStatus;
    rating?: number | null;
    notes?: string | null;
    language?: string | null;
    page_count?: number | null;
    format?: string | null;
    started_at?: string | null;
    finished_at?: string | null;
}

export const STATUS_ORDER: ReadingStatus[] = ['reading', 'sub', 'want_to_read', 'finished'];

export const STATUS_LABELS: Record<ReadingStatus, string> = {
    reading: 'Lese ich gerade',
    sub: 'SUB — im Besitz',
    want_to_read: 'Wunschliste',
    finished: 'Gelesen',
};

export const STATUS_COLORS: Record<ReadingStatus, string> = {
    reading: '#C57139',
    sub: '#7A8A5E',
    want_to_read: '#F6A06B',
    finished: '#82796A',
};

@Injectable({ providedIn: 'root' })
export class BooksService {
    private static readonly PRIVATE_COVERS_BUCKET = 'private-covers';
    private static readonly PUBLIC_COVERS_BUCKET = 'public-covers';

    private readonly supabase = inject(SupabaseClientService);
    private readonly collectionsService = inject(CollectionsService);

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
    ): Promise<'created' | 'already_exists'> {
        const userId = await this.getCurrentUserIdOrThrow();
        const publicBookId = await this.getOrCreatePublicBook(this.mapToPublicBook(googleBook));

        const alreadyInLibrary = await this.userHasBook(userId, publicBookId);
        if (alreadyInLibrary) {
            return 'already_exists';
        }

        await this.insertUserBook(userId, publicBookId, googleBook);

        if (selectedCoverImageUrl) {
            await this.attachCoverToPublicBookIfMissing(publicBookId, selectedCoverImageUrl);
        }

        await this.refreshLibrary();

        return 'created';
    }

    async refreshLibrary(): Promise<void> {
        this._libraryByStatus.set(await this.fetchUserLibraryGroupedByStatus());
    }

    async updateUserBook(userBookId: string, changes: UserBookUpdate): Promise<void> {
        const { error } = await this.client
            .from(TABLE_USER_BOOKS)
            .update(changes)
            .eq('id', userBookId);

        if (error) throw error;

        await this.refreshLibrary();
    }

    async getUserLibrary(status?: ReadingStatus): Promise<LibraryEntryDetail[]> {
        const userId = await this.getCurrentUserIdOrThrow();

        let query = this.client
            .from(TABLE_USER_BOOKS)
            .select(
                `
        id,
        reading_status,
        rating,
        notes,
        language,
        page_count,
        format,
        started_at,
        finished_at,
        cover_path,
        updated_at,
        public_books (
          id,
          title,
          authors,
          cover_path
        )
      `,
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (status) {
            query = query.eq('reading_status', status);
        }

        const { data, error } = await query;
        if (error) throw error;

        return (data ?? []).map((row) => this.toLibraryEntryDetail(row));
    }

    async getUserLibraryGroupedByStatus(): Promise<LibraryByStatus> {
        const userId = await this.getCurrentUserIdOrThrow();

        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .select(
                `
        id,
        reading_status,
        rating,
        page_count,
        cover_path,
        updated_at,
        public_books (
          id,
          title,
          authors,
          cover_path
        )
      `,
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const entriesByStatus: LibraryByStatus = {};

        for (const row of data ?? []) {
            const entry = this.toLibraryEntry(row);
            const entriesForStatus = entriesByStatus[entry.status] ?? [];
            entriesForStatus.push(entry);
            entriesByStatus[entry.status] = entriesForStatus;
        }

        return entriesByStatus;
    }

    async getUserBookById(userBookId: string): Promise<LibraryEntryDetail> {
        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .select(
                `
        *,
        public_books (
          id,
          title,
          authors,
          cover_path
        )
      `,
            )
            .eq('id', userBookId)
            .single();

        if (error) throw error;

        return this.toLibraryEntryDetail(data);
    }

    async downloadPublicCover(coverPath: string): Promise<Blob | null> {
        const { data, error } = await this.client.storage
            .from(BooksService.PUBLIC_COVERS_BUCKET)
            .download(coverPath);

        return error ? null : data;
    }

    async getSignedPublicCoverUrl(coverPath: string): Promise<string | null> {
        const { data, error } = await this.client.storage
            .from(BooksService.PUBLIC_COVERS_BUCKET)
            .createSignedUrl(coverPath, 3600); // 1 Stunde gültig

        return error ? null : data.signedUrl;
    }

    /**
     * Lädt ein privates Cover authentifiziert herunter. `coverPath` ist nur
     * Dateiname.Extension (z.B. "a1b2c3.jpg") - der Ordner ({user_id}/) wird
     * hier aus der aktuellen Session rekonstruiert, da er nie mitgespeichert
     * wird und für den eingeloggten User immer eindeutig feststeht.
     */
    async downloadPrivateCover(coverPath: string): Promise<Blob | null> {
        const userId = await this.getCurrentUserIdOrThrow();
        const storagePath = this.buildPrivateCoverStoragePath(userId, coverPath);

        const { data, error } = await this.client.storage
            .from(BooksService.PRIVATE_COVERS_BUCKET)
            .download(storagePath);

        return error ? null : data;
    }

    /** Lädt ein neues privates Cover hoch (überschreibt ein vorhandenes). */
    async uploadPrivateCover(userBookId: string, file: File): Promise<void> {
        const userId = await this.getCurrentUserIdOrThrow();
        const extension = this.extensionOf(file) ?? 'jpg';
        const coverPath = `${userBookId}.${extension}`;
        const storagePath = this.buildPrivateCoverStoragePath(userId, coverPath);

        const { error: uploadError } = await this.client.storage
            .from(BooksService.PRIVATE_COVERS_BUCKET)
            .upload(storagePath, file, { upsert: true, contentType: file.type });

        if (uploadError) throw uploadError;

        const { error: updateError } = await this.client
            .from(TABLE_USER_BOOKS)
            .update({
                cover_path: coverPath,
                updated_at: new Date().toISOString(),
            })
            .eq('id', userBookId);

        if (updateError) throw updateError;

        await this.refreshLibrary();
    }

    /** Entfernt das private Cover, sowohl aus Storage als auch aus der DB. */
    async removePrivateCover(userBookId: string): Promise<void> {
        const entry = await this.getUserBookById(userBookId);
        if (!entry.coverPath) return;

        const userId = await this.getCurrentUserIdOrThrow();
        const storagePath = this.buildPrivateCoverStoragePath(userId, entry.coverPath);

        await this.client.storage.from(BooksService.PRIVATE_COVERS_BUCKET).remove([storagePath]);

        const { error } = await this.client
            .from(TABLE_USER_BOOKS)
            .update({ cover_path: null, updated_at: new Date().toISOString() })
            .eq('id', userBookId);

        if (error) throw error;

        await this.refreshLibrary();
    }

    async getLatestReadingLogEntry(userBookId: string): Promise<ReadingLogEntry | null> {
        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('id, current_page, pages_read, created_at')
            .eq('user_book_id', userBookId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        if (!data) return null;

        return {
            id: data.id,
            currentPage: data.current_page,
            pagesRead: data.pages_read,
            createdAt: data.created_at,
        };
    }

    async getReadingLogHistory(userBookId: string): Promise<ReadingLogEntry[]> {
        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('id, current_page, pages_read, created_at')
            .eq('user_book_id', userBookId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        return (data ?? []).map((row) => ({
            id: row.id,
            currentPage: row.current_page,
            pagesRead: row.pages_read,
            createdAt: row.created_at,
        }));
    }

    async logReadingProgress(userBookId: string, newCurrentPage: number): Promise<void> {
        console.log('logReadingProgress gestartet', { userBookId, newCurrentPage });

        const userId = await this.getCurrentUserIdOrThrow();
        const previous = await this.getLatestReadingLogEntry(userBookId);
        console.log('Vorheriger Stand:', previous);

        const pagesRead = Math.max(0, newCurrentPage - (previous?.currentPage ?? 0));

        const { error } = await this.client.from(TABLE_READING_LOG).insert({
            user_id: userId,
            user_book_id: userBookId,
            current_page: newCurrentPage,
            pages_read: pagesRead,
        });

        if (error) {
            console.error('Insert fehlgeschlagen:', error);
            throw error;
        }

        console.log('logReadingProgress erfolgreich abgeschlossen');
    }

    async getReadingStatsByPeriod(period: 'week' | 'month'): Promise<Record<string, number>> {
        const userId = await this.getCurrentUserIdOrThrow();

        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('pages_read, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        const stats: Record<string, number> = {};

        for (const row of data ?? []) {
            const key = this.periodKey(new Date(row.created_at), period);
            stats[key] = (stats[key] ?? 0) + row.pages_read;
        }

        return stats;
    }

    /* =========================================
         PRIVATE LOGIC — READ PATH
      ========================================== */

    async initializeSync(): Promise<void> {
        console.log('initializeSync() gestartet');
        await Promise.all([this.refreshLibrary(), this.collectionsService.refreshCollections()]);
        await this.subscribeToChanges();
        console.log('Sync-Kanal aufgebaut, Status:', this.syncChannel?.state);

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
         PRIVATE LOGIC — WRITE PATH
      ========================================== */

    private async fetchUserLibraryGroupedByStatus(): Promise<LibraryByStatus> {
        const userId = await this.getCurrentUserIdOrThrow();

        const { data, error } = await this.client
            .from(TABLE_USER_BOOKS)
            .select(
                `
                id, reading_status, rating, page_count,
                cover_path, updated_at,
                public_books ( id, title, authors, cover_path )
            `,
            )
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const entriesByStatus: LibraryByStatus = {};
        for (const row of data ?? []) {
            const entry = this.toLibraryEntry(row);
            const entriesForStatus = entriesByStatus[entry.status] ?? [];
            entriesForStatus.push(entry);
            entriesByStatus[entry.status] = entriesForStatus;
        }
        return entriesByStatus;
    }

    private async getCurrentUserIdOrThrow(): Promise<string> {
        const {
            data: { user },
        } = await this.client.auth.getUser();

        if (!user) throw new Error('Not authenticated');

        return user.id;
    }

    private async getOrCreatePublicBook(
        book: Omit<PublicBook, 'id' | 'coverPath'>,
    ): Promise<string> {
        const existing = await this.findMatchingPublicBook(book);
        if (existing) return existing.id;

        const { data, error } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .insert({
                isbn: book.isbn,
                title: book.title,
                authors: book.authors,
            })
            .select()
            .single();

        if (error) throw error;

        return data.id;
    }

    private async findMatchingPublicBook(
        book: Omit<PublicBook, 'id' | 'coverPath'>,
    ): Promise<{ id: string } | null> {
        // ISBN ist der zuverlässigste Schlüssel, wenn vorhanden.
        if (book.isbn) {
            const { data } = await this.client
                .from(TABLE_PUBLIC_BOOKS)
                .select('id')
                .eq('isbn', book.isbn)
                .maybeSingle();

            if (data) return data;
        }

        // Fallback: Titel + exakt gleiches Autoren-Array (Reihenfolge muss
        // übereinstimmen, da Postgres-Array-Vergleich ordnungsabhängig ist -
        // in der Praxis meist ok, da beide Seiten von derselben Google-Books-API kommen).
        const { data } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .select('id')
            .eq('title', book.title)
            .contains('authors', book.authors)
            .maybeSingle();

        return data;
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
                ...this.mapToUserBookFields(googleBook),
            })
            .select()
            .single();

        if (error) throw error;

        return data;
    }

    /** Buchcover ist Eigenschaft des public_books-Eintrags (geteilt zwischen
     *  allen Usern, die dasselbe Buch haben) - wird nur gesetzt, falls noch
     *  keins existiert. */
    private async attachCoverToPublicBookIfMissing(
        publicBookId: string,
        sourceImageUrl: string,
    ): Promise<void> {
        const { data: existing, error: fetchError } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .select('cover_path')
            .eq('id', publicBookId)
            .single();

        if (fetchError) throw fetchError;
        if (existing.cover_path) {
            console.log('Cover bereits vorhanden, überspringe:', existing.cover_path);
            return;
        }

        console.log('Rufe download-cover auf mit:', { publicBookId, sourceImageUrl });
        const coverPath = await this.downloadCoverViaEdgeFunction(publicBookId, sourceImageUrl);
        console.log('Cover-Path von der Function erhalten:', coverPath);

        const { error } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .update({ cover_path: coverPath })
            .eq('id', publicBookId);

        if (error) {
            console.error('Update von cover_path fehlgeschlagen:', error);
            throw error;
        }

        console.log('cover_path erfolgreich aktualisiert');
    }

    private async downloadCoverViaEdgeFunction(
        publicBookId: string,
        imageUrl: string,
    ): Promise<string> {
        const { data, error } = await this.client.functions.invoke(DOWNLOAD_COVER_FUNCTION, {
            body: { imageUrl, publicBookId },
        });

        if (error) throw error;

        return data.path;
    }

    /* =========================================
         MAPPING
      ========================================== */

    /** Fügt den User-Ordner vor den (nur als Dateiname gespeicherten)
     *  coverPath, um den tatsächlichen Storage-Pfad für private-covers zu
     *  erhalten. Wird nie in der DB gespeichert, da er aus der aktuellen
     *  Session immer eindeutig ableitbar ist. */
    private buildPrivateCoverStoragePath(userId: string, coverPath: string): string {
        return `${userId}/${coverPath}`;
    }

    private extensionOf(file: File): string | null {
        const match = /\.([a-zA-Z0-9]+)$/.exec(file.name);
        return match ? match[1].toLowerCase() : null;
    }

    private mapToPublicBook(googleBook: GoogleBook): Omit<PublicBook, 'id' | 'coverPath'> {
        const info = googleBook.volumeInfo;
        const isbn13 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier;
        const isbn10 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_10')?.identifier;

        return {
            isbn: isbn13 ?? isbn10 ?? null,
            title: info.title ?? '',
            authors: info.authors ?? [],
        };
    }

    private mapToUserBookFields(googleBook: GoogleBook) {
        const info = googleBook.volumeInfo;

        return {
            language: info.language ?? null,
            page_count: info.pageCount ?? null,
            // publisher/publishedDate existieren nicht in user_books/public_books -
            // falls benötigt, muss public_books um diese Spalten erweitert werden.
        };
    }

    private toLibraryEntry(row: any): LibraryEntry {
        return {
            id: row.id,
            status: row.reading_status,
            rating: row.rating,
            coverPath: row.cover_path,
            updatedAt: row.updated_at,
            publicBook: {
                id: row.public_books.id,
                title: row.public_books.title,
                authors: row.public_books.authors,
                coverPath: row.public_books.cover_path,
            },
            pageCount: row.page_count ?? null,
        };
    }

    private toLibraryEntryDetail(row: any): LibraryEntryDetail {
        return {
            ...this.toLibraryEntry(row),
            notes: row.notes,
            language: row.language,
            pageCount: row.page_count,
            format: row.format,
            startedAt: row.started_at,
            finishedAt: row.finished_at,
        };
    }

    private periodKey(date: Date, period: 'week' | 'month'): string {
        if (period === 'month') {
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        }

        const target = new Date(date.valueOf());
        const dayNumber = (date.getUTCDay() + 6) % 7;
        target.setUTCDate(target.getUTCDate() - dayNumber + 3);
        const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
        const week =
            1 +
            Math.round(
                ((target.getTime() - firstThursday.getTime()) / 86400000 -
                    3 +
                    ((firstThursday.getUTCDay() + 6) % 7)) /
                    7,
            );

        return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    }

    private async subscribeToChanges(): Promise<void> {
        if (this.isSubscribing) return;
        this.isSubscribing = true;

        try {
            this.unsubscribeFromChanges();
            const userId = await this.getCurrentUserIdOrThrow();
            console.log('Subscribe für User:', userId);

            const handleChange = () => {
                console.log('Realtime-Event empfangen, refreshe Library/Collections');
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
                        table: TABLE_READING_LOG,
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
                .subscribe((status) => {
                    console.log('Channel-Status:', status);
                });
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
