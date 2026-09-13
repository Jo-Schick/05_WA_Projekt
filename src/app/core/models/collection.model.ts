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

export interface CollectionWithBooks<TBook = { id: string }> extends Collection {
    books: TBook[];
}
