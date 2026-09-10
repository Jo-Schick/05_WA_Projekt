import { Tables, TablesInsert, TablesUpdate } from '../database.types';
import { Collection, CollectionDraft, CollectionUpdate } from '../collection.model';

export function toCollection(row: Tables<'collections'>): Collection {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    isPublic: row.is_public,
    createdAt: row.created_at,
  };
}

export function toCollectionInsertRow(userId: string, draft: CollectionDraft): TablesInsert<'collections'> {
  return {
    user_id: userId,
    name: draft.name,
    is_public: draft.isPublic ?? false,
  };
}

export function toCollectionUpdateRow(update: CollectionUpdate): TablesUpdate<'collections'> {
  return {
    ...(update.name !== undefined && { name: update.name }),
    ...(update.isPublic !== undefined && { is_public: update.isPublic }),
  };
}
