import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    inject,
    input,
    OnInit,
    output,
    signal,
} from '@angular/core';
import { AlertController, IonButton } from '@ionic/angular';

import { LibraryEntry } from '../../../core/models/library-entry.model';
import { BooksService } from '../../../core/services/supabase/books.service';
import { ReadingLogService } from '../../../core/services/supabase/reading-log.service';
import { BookCoverComponent } from '../book-cover/book-cover.component';

const MAX_TITLE_LENGTH = 40;

@Component({
    selector: 'app-currently-reading-card',
    standalone: true,
    templateUrl: './currently-reading-card.component.html',
    styleUrls: ['./currently-reading-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IonButton, BookCoverComponent],
})
export class CurrentlyReadingCardComponent {
    private readonly booksService = inject(BooksService);
    private readonly readingLogService = inject(ReadingLogService);
    private readonly alertCtrl = inject(AlertController);

    readonly entry = input.required<LibraryEntry>();
    readonly coverUrl = input<string | null>(null);

    readonly cardClick = output<LibraryEntry>();

    readonly currentPage = signal(0);
    readonly isUpdating = signal(false);

    readonly pageCount = computed(() => this.entry().pageCount ?? 0);
    readonly progressPercent = computed(() => {
        const total = this.pageCount();
        if (!total) return 0;
        return Math.min(100, Math.round((this.currentPage() / total) * 100));
    });

    constructor() {
        effect(() => {
            this.booksService.libraryByStatus(); // Signal lesen, damit effect() darauf reagiert
            this.loadProgress();
        });
    }

    private async loadProgress() {
        const latest = await this.readingLogService.getLatestReadingLogEntry(this.entry().id);
        this.currentPage.set(latest?.currentPage ?? 0);
    }

    onClick() {
        this.cardClick.emit(this.entry());
    }

    joinAuthors(authors: string[]): string {
        return authors.join(', ');
    }

    /** +10 Seiten (oder weniger, falls das die Gesamtseitenzahl überschreiten würde). */
    async addPages(event: Event, pages: number) {
        event.stopPropagation(); // Karten-Klick (goToDetail) nicht mitauslösen

        const total = this.pageCount();
        const next = total
            ? Math.min(total, this.currentPage() + pages)
            : this.currentPage() + pages;

        await this.updateProgress(next);
    }

    /** Öffnet einen Dialog zur manuellen Eingabe der aktuellen Seite. */
    async openPageEntry(event: Event) {
        event.stopPropagation();

        const alert = await this.alertCtrl.create({
            header: 'Seite eintragen',
            inputs: [
                {
                    name: 'page',
                    type: 'number',
                    placeholder: 'Aktuelle Seite',
                    value: this.currentPage(),
                    min: 0,
                    max: this.pageCount() || undefined,
                },
            ],
            buttons: [
                { text: 'Abbrechen', role: 'cancel' },
                {
                    text: 'Speichern',
                    handler: async (data) => {
                        const page = Number(data.page);
                        if (Number.isFinite(page) && page >= 0) {
                            await this.updateProgress(page);
                        }
                    },
                },
            ],
        });

        await alert.present();
    }

    private async updateProgress(newPage: number) {
        this.isUpdating.set(true);
        try {
            this.currentPage.set(newPage);

            await this.readingLogService.logReadingProgress(this.entry().id, newPage);
        } finally {
            this.isUpdating.set(false);
        }
    }

    readonly truncatedTitle = computed(() => {
        const title = this.entry().publicBook.title;
        return title.length > MAX_TITLE_LENGTH
            ? `${title.slice(0, MAX_TITLE_LENGTH).trimEnd()}…`
            : title;
    });
}
