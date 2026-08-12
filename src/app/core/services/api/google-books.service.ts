import {inject, Injectable} from "@angular/core";
import {HttpClient} from "@angular/common/http";
import {firstValueFrom} from "rxjs";
import {GoogleBook, GoogleBooksApiResponse} from "../../models/google-book.model";
import {environment} from "../../../../environments/environment";

@Injectable({providedIn: 'root'})
export class GoogleBooksService {

    private readonly http = inject(HttpClient);

    /* ================= SEARCH ================= */

    async search(query: string, startIndex: number = 0, maxResults: number = 20): Promise<GoogleBook[]> {

        const encoded = encodeURIComponent(query);

        const url = `https://www.googleapis.com/books/v1/volumes` +
            `?q=${encoded}` +
            `&startIndex=${startIndex}` +
            `&maxResults=${maxResults}` +
            `&key=${environment.googleBooksApiKey}`;

        const response = await firstValueFrom(
            this.http.get<GoogleBooksApiResponse>(url)
        );

        return response.items ?? [];
    }

    async searchByIsbn(isbn: string): Promise<GoogleBook[]> {
        return this.search(`isbn:${isbn}`);
    }

    /* ================= COVER ================= */

    async findCoverByTitleAndAuthor(
        title: string,
        authors?: string[]
    ): Promise<string | null> {

        if (!title) return null;

        const query = `${title} ${authors?.[0] ?? ''}`.trim();

        const results = await this.search(query);

        if (!results.length) return null;

        const bestMatch = results.find(r =>
            r.volumeInfo?.imageLinks &&
            r.volumeInfo?.title?.toLowerCase() === title.toLowerCase()
        );

        return this.getBestCover(bestMatch ?? null);
    }

    getBestCover(book: GoogleBook | null): string | null {

        if (!book) return null;

        const links = book.volumeInfo?.imageLinks;
        if (!links) return null;

        const url =
            links.extraLarge ||
            links.large ||
            links.medium ||
            links.thumbnail ||
            null;

        return url ? url.replace(/^http:\/\//i, 'https://') : null;
    }
}