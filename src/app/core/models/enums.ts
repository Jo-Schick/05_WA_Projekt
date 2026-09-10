import { Enums } from './database.types';

// Derived directly from the Postgres enums via the generated types.
// Do NOT redefine these manually — that would create a second source
// of truth that can drift from the actual DB schema.
export type ReadingStatus = Enums<'reading_status'>;
export type BookFormat = Enums<'book_format'>;
