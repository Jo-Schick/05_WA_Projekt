import { Tables } from '../database.types';
import { ReadingStatus } from '../enums';
import { LibraryEntry, LibraryEntryDetail } from '../library-entry.model';

type PublicBookJoinRow = Pick<Tables<'public_books'>, 'id' | 'title' | 'authors' | 'cover_path'>;

/** Row shape for the reduced library-list selects (getUserLibraryGroupedByStatus). */
export type LibraryRow = Pick<
    Tables<'user_books'>,
    'id' | 'reading_status' | 'rating' | 'page_count' | 'cover_path' | 'updated_at'
> & { public_books: PublicBookJoinRow };

/** Row shape for the full user_books select (getUserLibrary, getUserBookById). */
export type LibraryDetailRow = Tables<'user_books'> & { public_books: PublicBookJoinRow };

export function toLibraryEntry(row: LibraryRow): LibraryEntry {
    return {
        id: row.id,
        status: row.reading_status as ReadingStatus,
        rating: row.rating,
        coverPath: row.cover_path,
        updatedAt: row.updated_at,
        publicBook: {
            id: row.public_books.id,
            title: row.public_books.title,
            authors: row.public_books.authors,
            coverPath: row.public_books.cover_path,
        },
        pageCount: row.page_count,
    };
}

export function toLibraryEntryDetail(row: LibraryDetailRow): LibraryEntryDetail {
    return {
        ...toLibraryEntry(row),
        notes: row.notes,
        language: row.language,
        format: row.format,
        startedAt: row.started_at,
        finishedAt: row.finished_at,
    };
}
