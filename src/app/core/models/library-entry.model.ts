import { ReadingStatus } from './enums';

export interface PublicBookSummary {
    id: string;
    title: string;
    authors: string[];
    coverPath: string | null;
}

/** A user_books row joined with its public_books summary - the shape used by all library list/detail views. */
export interface LibraryEntry {
    id: string;
    status: ReadingStatus;
    rating: number | null;
    coverPath: string | null;
    updatedAt: string | null;
    publicBook: PublicBookSummary;
    pageCount: number | null;
}

export interface LibraryEntryDetail extends LibraryEntry {
    notes: string | null;
    language: string | null;
    format: string | null;
    startedAt: string | null;
    finishedAt: string | null;
}

export type LibraryByStatus = Record<string, LibraryEntry[]>;

/** Fields the user can edit after adding a book (book-detail screen). Mirrors user_books row columns directly. */
export interface UserBookUpdate {
    reading_status?: ReadingStatus;
    rating?: number | null;
    notes?: string | null;
    language?: string | null;
    page_count?: number | null;
    format?: string | null;
    started_at?: string | null;
    finished_at?: string | null;
}

export const STATUS_ORDER: ReadingStatus[] = ['reading', 'sub', 'want_to_read', 'finished'];

export const STATUS_LABELS: Record<ReadingStatus, string> = {
    reading: 'Lese ich gerade',
    sub: 'SUB — im Besitz',
    want_to_read: 'Wunschliste',
    finished: 'Gelesen',
};

export const STATUS_COLORS: Record<ReadingStatus, string> = {
    reading: '#C57139',
    sub: '#7A8A5E',
    want_to_read: '#F6A06B',
    finished: '#82796A',
};
