import { BookFormat, ReadingStatus } from './enums';
import { PublicBook, resolvePublicCoverUrl } from './public-book.model';

export interface UserBook {
  id: string;
  userId: string;
  publicBook: PublicBook; // resolved via join, not just the raw FK id

  pageCount: number | null;
  language: string | null;
  format: BookFormat | null;
  privateCoverUuid: string | null;
  rating: number | null;
  notes: string | null;

  readingStatus: ReadingStatus;
  startedAt: string | null;
  finishedAt: string | null;

  createdAt: string;
  updatedAt: string;
}

// Data required to add an existing PublicBook to the user's library.
export interface UserBookDraft {
  publicBookId: string;
  pageCount?: number | null;
  language?: string | null;
  format?: BookFormat | null;
  readingStatus?: ReadingStatus; // defaults to 'want_to_read' in the DB
}

// Fields the user can edit after adding a book (details screen).
export type UserBookUpdate = Partial<
  Pick<
    UserBook,
    | 'pageCount'
    | 'language'
    | 'format'
    | 'privateCoverUuid'
    | 'rating'
    | 'notes'
    | 'readingStatus'
    | 'startedAt'
    | 'finishedAt'
  >
>;

const DUMMY_COVER_URL = 'assets/images/dummy-cover.png';

// Cover resolution rule: private cover (if the user uploaded one) wins,
// then falls back to the shared public_books cover, then a dummy image.
export function resolveCoverUrl(userBook: UserBook, supabaseUrl: string): string {
  if (userBook.privateCoverUuid) {
    return `${supabaseUrl}/storage/v1/object/public/private_covers/${userBook.privateCoverUuid}`;
  }

  const publicCover = resolvePublicCoverUrl(userBook.publicBook, supabaseUrl);
  return publicCover ?? DUMMY_COVER_URL;
}
