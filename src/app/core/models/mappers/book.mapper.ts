import { GoogleBook } from '../google-book.model';
import { PublicBook } from '../public-book.model';

export type PublicBookDraft = Pick<
    PublicBook,
    'isbn' | 'googleBooksId' | 'title' | 'authors' | 'coverUuid'
>;

function extractIsbn13(book: GoogleBook): string | null {
    const identifiers = book.volumeInfo?.industryIdentifiers ?? [];
    const isbn13 = identifiers.find((i) => i.type === 'ISBN_13');
    const isbn10 = identifiers.find((i) => i.type === 'ISBN_10');
    return isbn13?.identifier ?? isbn10?.identifier ?? null;
}

export function toPublicBookDraft(book: GoogleBook): PublicBookDraft {
    return {
        isbn: extractIsbn13(book),
        googleBooksId: book.id,
        title: book.volumeInfo?.title ?? 'Unknown title',
        authors: book.volumeInfo?.authors ?? [],
        coverUuid: null,
    };
}
