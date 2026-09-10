import { inject, Injectable } from '@angular/core';

import { PublicBookDraft } from '../../models/mappers/book.mapper';

import { CoverService } from './cover.service';
import { SupabaseClientService } from './supabase-client.service';

const TABLE_PUBLIC_BOOKS = 'public_books';

/** Manages public.public_books - the shared catalog of book titles/editions, deduplicated across users. */
@Injectable({ providedIn: 'root' })
export class PublicBooksService {
    private readonly supabase = inject(SupabaseClientService);
    private readonly coverService = inject(CoverService);

    private get client() {
        return this.supabase.client;
    }

    /** Returns the id of a matching public book (by ISBN, or title+authors), creating it first if none exists. */
    async getOrCreatePublicBook(draft: PublicBookDraft): Promise<string> {
        const existing = await this.findMatchingPublicBook(draft);
        if (existing) return existing.id;

        const { data, error } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .insert({
                isbn: draft.isbn,
                title: draft.title,
                authors: draft.authors,
            })
            .select()
            .single();

        if (error) throw error;

        return data.id;
    }

    /** Buchcover ist Eigenschaft des public_books-Eintrags (geteilt zwischen
     *  allen Usern, die dasselbe Buch haben) - wird nur gesetzt, falls noch
     *  keins existiert. */
    async attachCoverIfMissing(publicBookId: string, sourceImageUrl: string): Promise<void> {
        const { data: existing, error: fetchError } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .select('cover_path')
            .eq('id', publicBookId)
            .single();

        if (fetchError) throw fetchError;
        if (existing.cover_path) return;

        const coverPath = await this.coverService.downloadCoverViaEdgeFunction(
            publicBookId,
            sourceImageUrl,
        );

        const { error } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .update({ cover_path: coverPath })
            .eq('id', publicBookId);

        if (error) throw error;
    }

    private async findMatchingPublicBook(draft: PublicBookDraft): Promise<{ id: string } | null> {
        // ISBN ist der zuverlässigste Schlüssel, wenn vorhanden.
        if (draft.isbn) {
            const { data } = await this.client
                .from(TABLE_PUBLIC_BOOKS)
                .select('id')
                .eq('isbn', draft.isbn)
                .maybeSingle();

            if (data) return data;
        }

        // Fallback: Titel + exakt gleiches Autoren-Array (Reihenfolge muss
        // übereinstimmen, da Postgres-Array-Vergleich ordnungsabhängig ist -
        // in der Praxis meist ok, da beide Seiten von derselben Google-Books-API kommen).
        const { data } = await this.client
            .from(TABLE_PUBLIC_BOOKS)
            .select('id')
            .eq('title', draft.title)
            .contains('authors', draft.authors)
            .maybeSingle();

        return data;
    }
}
