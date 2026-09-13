import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
    AlertController,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NavController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { star, starOutline } from 'ionicons/icons';

import { ReadingStatus } from '../../core/models/enums';
import {
    LibraryEntryDetail,
    STATUS_LABELS,
    STATUS_ORDER,
} from '../../core/models/library-entry.model';
import { BooksService } from '../../core/services/supabase/books.service';
import {
    CollectionsService,
    CollectionWithBooks,
} from '../../core/services/supabase/collections.service';
import { BookCoverComponent } from '../../shared/components/book-cover/book-cover.component';

const STARS = [1, 2, 3, 4, 5] as const;

@Component({
    selector: 'app-book-detail',
    standalone: true,
    templateUrl: './book-detail.page.html',
    styleUrls: ['./book-detail.page.scss'],
    imports: [
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonBackButton,
        IonIcon,
        IonSpinner,
        BookCoverComponent,
    ],
})
export class BookDetailPage implements OnInit {
    readonly isLoading = signal(true);
    readonly book = signal<LibraryEntryDetail | null>(null);
    protected readonly statusOrder = STATUS_ORDER;
    protected readonly statusLabels = STATUS_LABELS;
    protected readonly stars = STARS;
    private readonly route = inject(ActivatedRoute);
    private readonly navCtrl = inject(NavController);
    private readonly alertCtrl = inject(AlertController);
    private readonly booksService = inject(BooksService);
    private readonly collectionsService = inject(CollectionsService);
    readonly collections = computed(() => this.collectionsService.collectionsWithBooks());
    private readonly userBookId = this.route.snapshot.paramMap.get('id')!;

    constructor() {
        addIcons({ star, starOutline });
    }

    async ngOnInit() {
        await this.load();
    }

    async load() {
        this.isLoading.set(true);
        try {
            this.book.set(await this.booksService.getUserBookById(this.userBookId));
        } catch (e) {
            console.error('Load failed:', e);
        } finally {
            this.isLoading.set(false);
        }
    }

    /* ================= STATUS ================= */

    async setStatus(status: ReadingStatus) {
        const previous = this.book();
        if (!previous || previous.status === status) return;

        this.book.set({ ...previous, status });

        try {
            await this.booksService.updateUserBook(this.userBookId, { reading_status: status });
        } catch (e) {
            this.book.set(previous);
            console.error(e);
        }
    }

    /* ================= RATING ================= */

    async setRating(value: number) {
        const previous = this.book();
        if (!previous) return;

        this.book.set({ ...previous, rating: value });

        try {
            await this.booksService.updateUserBook(this.userBookId, { rating: value });
        } catch (e) {
            this.book.set(previous);
            console.error(e);
        }
    }

    /* ================= LISTEN ================= */

    isInCollection(collection: CollectionWithBooks): boolean {
        return collection.books.some((b) => b.id === this.userBookId);
    }

    async toggleCollection(collection: CollectionWithBooks) {
        if (this.isInCollection(collection)) {
            await this.collectionsService.removeBookFromCollection(collection.id, this.userBookId);
        } else {
            await this.collectionsService.addBookToCollection(collection.id, this.userBookId);
        }
    }

    /* ================= LÖSCHEN ================= */

    async deleteBook() {
        const book = this.book();
        if (!book) return;

        const alert = await this.alertCtrl.create({
            header: 'Buch löschen',
            message: `Möchtest du „${book.publicBook.title}“ wirklich aus deiner Bibliothek entfernen?`,
            buttons: [
                { text: 'Abbrechen', role: 'cancel' },
                {
                    text: 'Löschen',
                    role: 'destructive',
                    handler: async () => {
                        await this.booksService.deleteUserBook(this.userBookId);
                        this.navCtrl.back();
                    },
                },
            ],
        });

        await alert.present();
    }
}
