export interface PublicBook {
    id: string;
    isbn: string | null;
    googleBooksId: string | null;
    title: string;
    authors: string[];
    coverUuid: string | null;
    createdAt: string;
}

// Resolves the public cover to a full URL, or null if none exists.
// Callers combine this with a private cover override — see UserBook.
export function resolvePublicCoverUrl(book: PublicBook, supabaseUrl: string): string | null {
    if (!book.coverUuid) return null;
    return `${supabaseUrl}/storage/v1/object/public/public_covers/${book.coverUuid}`;
}
