import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonProgressBar,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    IonTextarea,
    IonTitle,
    IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { star, starOutline } from 'ionicons/icons';

import { BooksService, ReadingStatus } from '../../core/services/supabase/books.service';

const STARS = [1, 2, 3, 4, 5] as const;

const STATUS_LABELS: Record<ReadingStatus, string> = {
    want_to_read: 'Merkliste',
    sub: 'SUB',
    reading: 'Lese ich',
    finished: 'Gelesen',
};

const LANGUAGE_LABELS: Record<string, string> = {
    de: 'Deutsch',
    en: 'Englisch',
    fr: 'Französisch',
    es: 'Spanisch',
    it: 'Italienisch',
};

@Component({
    selector: 'app-book-detail',
    standalone: true,
    templateUrl: './book-detail.page.html',
    styleUrls: ['./book-detail.page.scss'],
    imports: [
        FormsModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonBackButton,
        IonList,
        IonItem,
        IonLabel,
        IonTextarea,
        IonSelect,
        IonSelectOption,
        IonIcon,
        IonInput,
        IonSpinner,
    ],
})
export class BookDetailPage implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly booksService = inject(BooksService);

    private readonly userBookId = this.route.snapshot.paramMap.get('id')!;

    readonly isLoading = signal(true);
    readonly isEditMode = signal(false);

    readonly title = signal('');
    readonly authors = signal('');
    // publisher existiert nicht in public_books - Spalte müsste ergänzt werden, falls benötigt.
    readonly publisher = signal<string | null>(null);
    readonly coverUrl = signal<string | null>(null);
    // TODO: `progress` gibt es aktuell nicht in user_books. Muss als Spalte
    // ergänzt werden (z.B. `current_page numeric`), bevor das hier wieder
    // funktionale Bedeutung hat. Bis dahin bewusst nicht angebunden.
    // readonly progress = signal(0);

    readonly status = signal<ReadingStatus>('want_to_read');
    readonly rating = signal<number | null>(null);
    readonly notes = signal<string | null>(null);
    readonly language = signal<string | null>(null);
    readonly pageCount = signal<number | null>(null);
    readonly format = signal<string | null>(null);
    readonly startedAt = signal<string | null>(null);
    readonly finishedAt = signal<string | null>(null);

    readonly stars = STARS;

    constructor() {
        addIcons({ star, starOutline });
    }

    async ngOnInit() {
        await this.load();
    }

    async load() {
        this.isLoading.set(true);
        try {
            const book = await this.booksService.getUserBookById(this.userBookId);

            this.title.set(book.publicBook.title);
            this.authors.set(book.publicBook.authors.join(', '));

            // Aktuell nur das öffentliche (geteilte) Cover angebunden.
            // TODO: Falls ein privates Cover gesetzt ist (book.privateCoverExtension),
            // müsste das über einen authentifizierten Download analog zu
            // AvatarService.downloadAvatar() geladen werden - dafür gibt es
            // noch keinen BookCoverService. Bis dahin: öffentliches Cover als Fallback.

            this.status.set(book.status);
            this.rating.set(book.rating);
            this.notes.set(book.notes);
            this.language.set(book.language);
            this.pageCount.set(book.pageCount);
            this.format.set(book.format);
            this.startedAt.set(book.startedAt);
            this.finishedAt.set(book.finishedAt);
        } catch (e) {
            console.error('Load failed:', e);
        } finally {
            this.isLoading.set(false);
        }
    }

    /* ================= RATING ================= */

    setRating(value: number) {
        this.rating.set(value);
    }

    /* ================= EDIT ================= */

    toggleEdit() {
        if (this.isEditMode()) {
            this.save();
        } else {
            this.isEditMode.set(true);
        }
    }

    async save() {
        await this.booksService.updateUserBook(this.userBookId, {
            reading_status: this.status(),
            rating: this.rating(),
            notes: this.notes(),
            language: this.language(),
            page_count: this.pageCount(),
            format: this.format(),
            started_at: this.startedAt(),
            finished_at: this.finishedAt(),
        });

        this.isEditMode.set(false);
    }

    /* ================= LABELS ================= */

    getLanguageLabel(code: string | null): string {
        if (!code) return '—';
        return LANGUAGE_LABELS[code] ?? code.toUpperCase();
    }

    getStatusLabel(status: ReadingStatus): string {
        return STATUS_LABELS[status] ?? status;
    }
}
