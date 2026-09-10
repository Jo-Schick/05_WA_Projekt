import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { GoogleBook, GoogleBooksApiResponse } from '../../models/google-book.model';
import { SupabaseClientService } from '../supabase/supabase-client.service';

@Injectable({ providedIn: 'root' })
export class GoogleBooksService {
    private readonly http = inject(HttpClient);
    private readonly supabase = inject(SupabaseClientService).client;

    private readonly baseUrl = `${environment.supabaseUrl}/functions/v1/google-books-search`;

    async search(query: string, startIndex = 0, maxResults = 20): Promise<GoogleBook[]> {
        const { data } = await this.supabase.auth.getSession();

        if (!data.session) {
            throw new Error('Not authenticated');
        }

        const encoded = encodeURIComponent(query);
        const url = `${this.baseUrl}?q=${encoded}&startIndex=${startIndex}&maxResults=${maxResults}`;

        const response = await firstValueFrom(
            this.http.get<GoogleBooksApiResponse>(url, {
                headers: { Authorization: `Bearer ${data.session.access_token}` },
            }),
        );

        return response.items ?? [];
    }

    async searchByIsbn(isbn: string): Promise<GoogleBook[]> {
        return this.search(`isbn:${isbn}`);
    }

    /* ================= COVER ================= */

    async findCoverByTitleAndAuthor(title: string, authors?: string[]): Promise<string | null> {
        if (!title) return null;

        const query = `${title} ${authors?.[0] ?? ''}`.trim();

        const results = await this.search(query);

        if (!results.length) return null;

        const bestMatch = results.find(
            (r) =>
                r.volumeInfo?.imageLinks &&
                r.volumeInfo?.title?.toLowerCase() === title.toLowerCase(),
        );

        return this.getBestCover(bestMatch ?? null);
    }

    getBestCover(book: GoogleBook | null): string | null {
        if (!book) return null;

        const links = book.volumeInfo?.imageLinks;
        if (!links) return null;

        const url = links.extraLarge || links.large || links.medium || links.thumbnail || null;

        return url ? url.replace(/^http:\/\//i, 'https://') : null;
    }
}
