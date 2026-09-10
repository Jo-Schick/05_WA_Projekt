import { Tables, TablesInsert, TablesUpdate } from '../database.types';
import { toPublicBook } from './public-book.mapper';
import { UserBook, UserBookDraft, UserBookUpdate } from '../user-book.model';

// Shape of a user_books row when queried with the public_books join, e.g.:
//   supabase.from('user_books').select('*, public_books(*)')
export type UserBookRowWithPublicBook = Tables<'user_books'> & {
  public_books: Tables<'public_books'>;
};

export function toUserBook(row: UserBookRowWithPublicBook): UserBook {
  return {
    id: row.id,
    userId: row.user_id,
    publicBook: toPublicBook(row.public_books),

    pageCount: row.page_count,
    language: row.language,
    format: row.format,
    privateCoverUuid: row.private_cover_uuid,
    rating: row.rating,
    notes: row.notes,

    readingStatus: row.reading_status,
    startedAt: row.started_at,
    finishedAt: row.finished_at,

    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toUserBookInsertRow(userId: string, draft: UserBookDraft): TablesInsert<'user_books'> {
  return {
    user_id: userId,
    public_book_id: draft.publicBookId,
    page_count: draft.pageCount ?? null,
    language: draft.language ?? null,
    format: draft.format ?? null,
    reading_status: draft.readingStatus, // omit -> DB default 'want_to_read' applies
  };
}

export function toUserBookUpdateRow(update: UserBookUpdate): TablesUpdate<'user_books'> {
  return {
    ...(update.pageCount !== undefined && { page_count: update.pageCount }),
    ...(update.language !== undefined && { language: update.language }),
    ...(update.format !== undefined && { format: update.format }),
    ...(update.privateCoverUuid !== undefined && { private_cover_uuid: update.privateCoverUuid }),
    ...(update.rating !== undefined && { rating: update.rating }),
    ...(update.notes !== undefined && { notes: update.notes }),
    ...(update.readingStatus !== undefined && { reading_status: update.readingStatus }),
    ...(update.startedAt !== undefined && { started_at: update.startedAt }),
    ...(update.finishedAt !== undefined && { finished_at: update.finishedAt }),
    updated_at: new Date().toISOString(),
  };
}
