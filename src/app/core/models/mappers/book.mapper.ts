import { GoogleBook } from '../google-book.model';

export interface PublicBookDraft {
    isbn: string | null;
    title: string;
    authors: string[];
}

/** Maps a Google Book to the fields needed to look up or create its shared public_books row. */
export function toPublicBookDraft(googleBook: GoogleBook): PublicBookDraft {
    const info = googleBook.volumeInfo;
    const isbn13 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_13')?.identifier;
    const isbn10 = info.industryIdentifiers?.find((i) => i.type === 'ISBN_10')?.identifier;

    return {
        isbn: isbn13 ?? isbn10 ?? null,
        title: info.title ?? '',
        authors: info.authors ?? [],
    };
}

export interface UserBookDraftFields {
    language: string | null;
    page_count: number | null;
}

/** Maps a Google Book to the user-specific fields for a new user_books row.
 *  publisher/publishedDate have no home in public_books/user_books yet - see PublicBookDraft. */
export function toUserBookDraftFields(googleBook: GoogleBook): UserBookDraftFields {
    const info = googleBook.volumeInfo;

    return {
        language: info.language ?? null,
        page_count: info.pageCount ?? null,
    };
}
