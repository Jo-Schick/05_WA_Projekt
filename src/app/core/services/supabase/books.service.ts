import {inject, Injectable} from '@angular/core';
import {SupabaseClientService} from './supabase-client.service';
import {GoogleBook} from '../../models/google-book.model';

@Injectable({providedIn: 'root'})
export class BooksService {

    private readonly supabase = inject(SupabaseClientService);

    private get client() {
        return this.supabase.client;
    }

    /* =========================================
       PUBLIC API
    ========================================== */

    async addFromGoogleBook(
        googleBook: GoogleBook,
        selectedCover?: string
    ): Promise<'created' | 'already_exists'> {

        const {data: {user}} = await this.client.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const workData = this.mapToWork(googleBook);
        const userBookData = this.mapToUserBook(googleBook);

        // 1️⃣ Work holen oder erstellen
        const workId = await this.getOrCreateWork(workData);

        // 2️⃣ Prüfen ob User es schon hat
        const exists = await this.userHasBook(user.id, workId);
        if (exists) return 'already_exists';

        // 3️⃣ user_books anlegen (noch ohne Cover)
        const {data: userBook, error} = await this.client
            .from('user_books')
            .insert({
                user_id: user.id,
                work_id: workId,
                status: 'want_to_read',
                rating: null,
                notes: null,
                progress: 0,
                ...userBookData
            })
            .select()
            .single();

        if (error) throw error;

        // 4️⃣ Cover hochladen (falls vorhanden)
        if (selectedCover) {

            const coverUrl = await this.uploadCoverViaEdgeFunction(
                userBook.id,
                selectedCover
            );

            await this.client
                .from('user_books')
                .update({cover_url: coverUrl})
                .eq('id', userBook.id);
        }

        return 'created';
    }


    private async uploadCoverViaEdgeFunction(
        userBookId: string,
        imageUrl: string
    ): Promise<string> {

        const {data, error} = await this.client.functions.invoke(
            'download-cover',
            {
                body: {
                    imageUrl,
                    userBookId
                }
            }
        );

        if (error) throw error;

        return data.publicUrl;
    }

    /* =========================================
       PRIVATE LOGIC
    ========================================== */

    private async getOrCreateWork(work: {
        title: string;
        authors: string;
        publisher: string | null;
    }): Promise<string> {

        const {data: existing} = await this.client
            .from('works')
            .select('id')
            .eq('title', work.title)
            .eq('authors', work.authors)
            .maybeSingle();

        if (existing) return existing.id;

        const {data, error} = await this.client
            .from('works')
            .insert(work)
            .select()
            .single();

        if (error) throw error;

        return data.id;
    }

    private async userHasBook(userId: string, workId: string): Promise<boolean> {

        const {data} = await this.client
            .from('user_books')
            .select('id')
            .eq('user_id', userId)
            .eq('work_id', workId)
            .maybeSingle();

        return !!data;
    }

    /* =========================================
       MAPPING
    ========================================== */

    private mapToWork(googleBook: GoogleBook) {

        const info = googleBook.volumeInfo;

        return {
            title: info.title ?? '',
            authors: info.authors?.join(', ') ?? '',
            publisher: info.publisher ?? null
        };
    }

    private mapToUserBook(
        googleBook: GoogleBook,
        selectedCover?: string
    ) {

        const info = googleBook.volumeInfo;

        return {
            language: info.language ?? null,
            cover_url: selectedCover ?? null,
            published_at: this.normalizeDate(info.publishedDate)
        };
    }

    private normalizeDate(date?: string): string | null {
        if (!date) return null;

        if (/^\d{4}$/.test(date)) return `${date}-01-01`;
        if (/^\d{4}-\d{2}$/.test(date)) return `${date}-01`;

        return date;
    }

    async getUserLibrary(status?: string) {

        const {data: {user}} = await this.client.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        let query = this.client
            .from('user_books')
            .select(`
            id,
            status,
            rating,
            progress,
            notes,
            cover_url,
            published_at,
            works (
                id,
                title,
                authors,
                publisher
            )
        `)
            .eq('user_id', user.id)
            .order('created_at', {ascending: false});

        if (status) {
            query = query.eq('status', status);
        }

        const {data, error} = await query;

        if (error) throw error;

        return data;
    }

    async getUserLibraryGrouped() {

        const {data: {user}} = await this.client.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const {data, error} = await this.client
            .from('user_books')
            .select(`
            id,
            status,
            rating,
            progress,
            cover_url,
            works (
                id,
                title,
                authors
            )
        `)
            .eq('user_id', user.id)
            .order('created_at', {ascending: false});

        if (error) throw error;

        const grouped: Record<string, any[]> = {};

        for (const book of data ?? []) {
            if (!grouped[book.status]) {
                grouped[book.status] = [];
            }
            grouped[book.status].push(book);
        }

        return grouped;
    }

    async getUserBookById(id: string) {

        const {data, error} = await this.client
            .from('user_books')
            .select(`
      *,
      works (
        id,
        title,
        authors,
        publisher
      )
    `)
            .eq('id', id)
            .single();

        if (error) throw error;

        return data;
    }

    async updateUserBook(id: string, payload: any) {

        const {error} = await this.client
            .from('user_books')
            .update(payload)
            .eq('id', id);

        if (error) throw error;
    }

}