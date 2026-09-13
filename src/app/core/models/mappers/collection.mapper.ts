import { Collection, CollectionDraft, CollectionUpdate } from '../collection.model';
import { Tables, TablesInsert, TablesUpdate } from '../database.types';

export function toCollection(row: Tables<'collections'>): Collection {
    return {
        id: row.id,
        userId: row.user_id,
        name: row.name,
        createdAt: row.created_at,
    };
}

export function toCollectionInsertRow(
    userId: string,
    draft: CollectionDraft,
): TablesInsert<'collections'> {
    return {
        user_id: userId,
        name: draft.name,
    };
}

export function toCollectionUpdateRow(update: CollectionUpdate): TablesUpdate<'collections'> {
    return {
        ...(update.name !== undefined && { name: update.name }),
    };
}
