export interface Collection {
    id: string;
    userId: string;
    name: string;
    createdAt: string;
}

export interface CollectionDraft {
    name: string;
}

export type CollectionUpdate = Partial<Pick<Collection, 'name'>>;

// A collection with its books resolved, for detail views.
// The generic keeps this decoupled from the exact UserBook shape.
export interface CollectionWithBooks<TBook = { id: string }> extends Collection {
    books: TBook[];
}
