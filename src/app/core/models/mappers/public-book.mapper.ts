import { Tables, TablesInsert } from '../database.types';
import { PublicBook } from '../public-book.model';

export function toPublicBook(row: Tables<'public_books'>): PublicBook {
  return {
    id: row.id,
    isbn: row.isbn,
    googleBooksId: row.google_books_id,
    title: row.title,
    authors: row.authors,
    coverUuid: row.cover_uuid,
    createdAt: row.created_at,
  };
}

// Used by the findOrCreatePublicBook() flow discussed earlier —
// building the row to upsert when a book is first added by any user.
export function toPublicBookInsertRow(
  book: Pick<PublicBook, 'isbn' | 'googleBooksId' | 'title' | 'authors' | 'coverUuid'>,
): TablesInsert<'public_books'> {
  return {
    isbn: book.isbn,
    google_books_id: book.googleBooksId,
    title: book.title,
    authors: book.authors,
    cover_uuid: book.coverUuid,
  };
}
