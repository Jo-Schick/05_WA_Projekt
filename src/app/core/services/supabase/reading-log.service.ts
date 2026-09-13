import { inject, Injectable } from '@angular/core';

import { ReadingLogEntry } from '../../models/reading-log.model';

import { AuthService } from './auth.service';
import { SupabaseClientService } from './supabase-client.service';

const TABLE_READING_LOG = 'reading_logs';

interface ReadingLogRow {
    id: number;
    current_page: number;
    pages_read: number;
    created_at: string;
}

/** Manages public.reading_logs - per-user page-progress snapshots for a user_book over time. */
@Injectable({ providedIn: 'root' })
export class ReadingLogService {
    private readonly supabase = inject(SupabaseClientService);
    private readonly auth = inject(AuthService);

    private get client() {
        return this.supabase.client;
    }

    async getLatestReadingLogEntry(userBookId: string): Promise<ReadingLogEntry | null> {
        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('id, current_page, pages_read, created_at')
            .eq('user_book_id', userBookId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        if (!data) return null;

        return this.toReadingLogEntry(data);
    }

    async getReadingLogHistory(userBookId: string): Promise<ReadingLogEntry[]> {
        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('id, current_page, pages_read, created_at')
            .eq('user_book_id', userBookId)
            .order('created_at', { ascending: true });

        if (error) throw error;

        return (data ?? []).map((row) => this.toReadingLogEntry(row));
    }

    /** Logs a new current-page snapshot, deriving pagesRead from the previous entry (or 0 if there is none). */
    async logReadingProgress(userBookId: string, newCurrentPage: number): Promise<void> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const previous = await this.getLatestReadingLogEntry(userBookId);
        const pagesRead = newCurrentPage - (previous?.currentPage ?? 0);

        const { error } = await this.client.from(TABLE_READING_LOG).insert({
            user_id: user.id,
            user_book_id: userBookId,
            current_page: newCurrentPage,
            pages_read: pagesRead,
        });

        if (error) throw error;
    }

    async getReadingStatsByPeriod(period: 'week' | 'month'): Promise<Record<string, number>> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('pages_read, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true });

        if (error) throw error;

        const stats: Record<string, number> = {};

        for (const row of data ?? []) {
            const key = this.periodKey(new Date(row.created_at), period);
            stats[key] = (stats[key] ?? 0) + row.pages_read;
        }

        return stats;
    }

    private toReadingLogEntry(row: ReadingLogRow): ReadingLogEntry {
        return {
            id: row.id,
            currentPage: row.current_page,
            pagesRead: row.pages_read,
            createdAt: row.created_at,
        };
    }

    private periodKey(date: Date, period: 'week' | 'month'): string {
        if (period === 'month') {
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        }

        const target = new Date(date.valueOf());
        const dayNumber = (date.getUTCDay() + 6) % 7;
        target.setUTCDate(target.getUTCDate() - dayNumber + 3);
        const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
        const week =
            1 +
            Math.round(
                ((target.getTime() - firstThursday.getTime()) / 86400000 -
                    3 +
                    ((firstThursday.getUTCDay() + 6) % 7)) /
                    7,
            );

        return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
    }

    /** Alle Kalendertage (yyyy-MM-dd), an denen mindestens ein Leseeintrag existiert - Basis für die Serien-Berechnung. */
    async getDistinctReadingDays(): Promise<Set<string>> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('created_at')
            .eq('user_id', user.id)
            .gt('pages_read', 0);

        if (error) throw error;

        return new Set((data ?? []).map((row) => row.created_at.slice(0, 10)));
    }

    async getTotalPagesReadByBook(): Promise<Record<string, number>> {
        const user = await this.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { data, error } = await this.client
            .from(TABLE_READING_LOG)
            .select('user_book_id, pages_read')
            .eq('user_id', user.id);

        if (error) throw error;

        const totals: Record<string, number> = {};
        for (const row of data ?? []) {
            totals[row.user_book_id] = (totals[row.user_book_id] ?? 0) + row.pages_read;
        }
        return totals;
    }
}
