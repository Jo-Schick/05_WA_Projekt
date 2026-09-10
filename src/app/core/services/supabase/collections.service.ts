import { inject, Injectable, signal } from '@angular/core';

import { SupabaseClientService } from './supabase-client.service';
import { LibraryEntry } from './books.service';

const TABLE_COLLECTIONS = 'collections';
const TABLE_COLLECTION_ITEMS = 'collection_items';

export interface CollectionSummary {
    id: string;
    name: string;
    isPublic: boolean;
}

export interface CollectionWithBooks extends CollectionSummary {
    books: LibraryEntry[];
}

@Injectable({ providedIn: 'root' })
export class CollectionsService {
    private readonly supabase = inject(SupabaseClientService);
    private get client() {
        return this.supabase.client;
    }

    private readonly _collectionsWithBooks = signal<CollectionWithBooks[]>([]);
    readonly collectionsWithBooks = this._collectionsWithBooks.asReadonly();

    /**
     * Lädt alle Collections des Users inklusive ihrer Bücher in einem Rutsch.
     * Nutzt dieselbe verschachtelte Select-Syntax wie BooksService, nur über
     * collection_items -> user_books -> public_books als zusätzliche Join-Ebene.
     */
    async refreshCollections(): Promise<void> {
        const {
            data: { user },
        } = await this.client.auth.getUser();

        if (!user) {
            this._collectionsWithBooks.set([]);
            return;
        }

        const { data, error } = await this.client
            .from(TABLE_COLLECTIONS)
            .select(
                `
                id, name, is_public,
                collection_items (
                    user_books (
                        id, reading_status, rating, page_count,
                        cover_path, updated_at,
                        public_books ( id, title, authors, cover_path )
                    )
                )
                `,
            )
            .eq('user_id', user.id)
            .order('created_at', { ascending: true });

        if (error) throw error;

        this._collectionsWithBooks.set(
            (data ?? []).map((row: any) => ({
                id: row.id,
                name: row.name,
                isPublic: row.is_public,
                books: (row.collection_items ?? [])
                    .map((item: any) => item.user_books)
                    .filter(Boolean)
                    .map((userBook: any) => this.toLibraryEntry(userBook)),
            })),
        );
    }

    async createCollection(name: string, isPublic = false): Promise<void> {
        const {
            data: { user },
        } = await this.client.auth.getUser();

        if (!user) throw new Error('Not authenticated');

        const { error } = await this.client
            .from(TABLE_COLLECTIONS)
            .insert({ user_id: user.id, name, is_public: isPublic });

        if (error) throw error;

        await this.refreshCollections();
    }

    async addBookToCollection(collectionId: string, userBookId: string): Promise<void> {
        const { error } = await this.client
            .from(TABLE_COLLECTION_ITEMS)
            .insert({ collection_id: collectionId, user_book_id: userBookId });

        if (error) throw error;

        await this.refreshCollections();
    }

    async removeBookFromCollection(collectionId: string, userBookId: string): Promise<void> {
        const { error } = await this.client
            .from(TABLE_COLLECTION_ITEMS)
            .delete()
            .eq('collection_id', collectionId)
            .eq('user_book_id', userBookId);

        if (error) throw error;

        await this.refreshCollections();
    }

    async deleteCollection(collectionId: string): Promise<void> {
        const { error } = await this.client.from(TABLE_COLLECTIONS).delete().eq('id', collectionId);

        if (error) throw error;

        await this.refreshCollections();
    }

    // Identisch zu BooksService.toLibraryEntry() - dupliziert, weil beide
    // Services unabhängig voneinander die gleiche Mapping-Logik brauchen.
    // TODO: Könnte in eine gemeinsame Mapper-Datei ausgelagert werden, falls
    // sich das Mapping künftig öfter wiederholt.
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
}
