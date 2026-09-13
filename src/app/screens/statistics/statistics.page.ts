import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { IonContent, IonHeader, IonSpinner, IonText, IonTitle, IonToolbar } from '@ionic/angular';

import { ReadingStatus } from '../../core/models/enums';
import {
    LibraryEntryDetail,
    STATUS_LABELS,
    STATUS_ORDER,
} from '../../core/models/library-entry.model';
import { BooksService } from '../../core/services/supabase/books.service';
import { ReadingLogService } from '../../core/services/supabase/reading-log.service';

const COLLECTION_COLORS = [
    '#C67139',
    '#B2622D',
    '#9E5424',
    '#8C491A',
    '#A8553F',
    '#7A8A5E',
    '#6B7B50',
    '#5A6A43',
    '#4E5C3A',
    '#645C50',
];

function hashName(name: string): number {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash += name.charCodeAt(i);
    }
    return hash;
}

@Component({
    selector: 'app-statistics',
    standalone: true,
    templateUrl: './statistics.page.html',
    styleUrls: ['./statistics.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IonContent, IonHeader, IonToolbar, IonTitle, IonText, IonSpinner],
})
export class StatisticsPage implements OnInit {
    private readonly booksService = inject(BooksService);
    private readonly readingLogService = inject(ReadingLogService);

    readonly isLoading = signal(true);
    protected readonly statusOrder = STATUS_ORDER;
    protected readonly statusLabels = STATUS_LABELS;

    protected readonly allBooks = signal<LibraryEntryDetail[]>([]);
    protected readonly finishedBooks = signal<LibraryEntryDetail[]>([]);
    private readonly pagesReadByBook = signal<Record<string, number>>({});
    readonly currentStreak = signal(0);

    readonly totalBooksFinished = computed(() => this.finishedBooks().length);

    readonly totalPagesReadAllTime = computed(() => {
        const logTotals = this.pagesReadByBook();

        return this.allBooks().reduce((sum, book) => {
            if (book.status === 'finished') return sum + (book.pageCount ?? 0);
            return sum + (logTotals[book.id] ?? 0);
        }, 0);
    });

    readonly averageRating = computed(() => {
        const rated = this.allBooks().filter((b) => b.rating !== null);
        if (!rated.length) return 0;
        return rated.reduce((sum, b) => sum + (b.rating ?? 0), 0) / rated.length;
    });

    readonly averagePagesPerBook = computed(() => {
        const withPages = this.allBooks().filter((b) => !!b.pageCount);
        if (!withPages.length) return 0;
        return withPages.reduce((sum, b) => sum + (b.pageCount ?? 0), 0) / withPages.length;
    });

    readonly statusCounts = computed<Record<ReadingStatus, number>>(() => {
        const counts = {} as Record<ReadingStatus, number>;
        for (const status of STATUS_ORDER) {
            counts[status] = this.allBooks().filter((b) => b.status === status).length;
        }
        return counts;
    });

    readonly maxStatusCount = computed(() => Math.max(1, ...Object.values(this.statusCounts())));

    readonly statusBarColors = computed<Record<ReadingStatus, string>>(() => {
        const colors = {} as Record<ReadingStatus, string>;
        for (const status of STATUS_ORDER) {
            colors[status] =
                COLLECTION_COLORS[hashName(STATUS_LABELS[status]) % COLLECTION_COLORS.length];
        }
        return colors;
    });

    async ngOnInit() {
        await this.load();
    }

    async ionViewWillEnter() {
        await this.load();
    }

    private async load() {
        this.isLoading.set(true);
        try {
            const [allBooks, finishedBooks, distinctDays, pagesReadByBook] = await Promise.all([
                this.booksService.getUserLibrary(),
                this.booksService.getUserLibrary('finished'),
                this.readingLogService.getDistinctReadingDays(),
                this.readingLogService.getTotalPagesReadByBook(),
            ]);

            this.allBooks.set(allBooks);
            this.finishedBooks.set(finishedBooks);
            this.pagesReadByBook.set(pagesReadByBook);
            this.currentStreak.set(this.computeStreak(distinctDays));
        } finally {
            this.isLoading.set(false);
        }
    }

    private computeStreak(distinctDays: Set<string>): number {
        let streak = 0;
        const cursor = new Date();

        while (distinctDays.has(this.toDateKey(cursor))) {
            streak++;
            cursor.setDate(cursor.getDate() - 1);
        }

        return streak;
    }

    private toDateKey(date: Date): string {
        return date.toISOString().slice(0, 10);
    }

    protected formatDecimal(value: number): string {
        return value.toLocaleString('de-DE', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
        });
    }

    protected formatInt(value: number): string {
        return Math.round(value).toLocaleString('de-DE');
    }
}
