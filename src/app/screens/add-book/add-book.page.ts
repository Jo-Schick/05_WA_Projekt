import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    CapacitorBarcodeScanner,
    CapacitorBarcodeScannerTypeHint,
} from '@capacitor/barcode-scanner';
import {
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonItem,
    IonLabel,
    IonList,
    IonNav,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonSkeletonText,
    IonTitle,
    IonToolbar,
    ModalController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { barcodeOutline } from 'ionicons/icons';

import { GoogleBook } from '../../core/models/google-book.model';
import { GoogleBooksService } from '../../core/services/api/google-books.service';
import { BookPreviewPage } from '../book-preview/book-preview.page';

type SearchMode = 'normal' | 'isbn';

@Component({
    selector: 'app-add-book',
    standalone: true,
    templateUrl: './add-book.page.html',
    styleUrls: ['./add-book.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormsModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonSearchbar,
        IonButtons,
        IonButton,
        IonIcon,
        IonList,
        IonItem,
        IonLabel,
        IonSegment,
        IonSegmentButton,
        IonSkeletonText,
        IonInfiniteScroll,
        IonInfiniteScrollContent,
    ],
})
export class AddBookPage {
    private readonly google = inject(GoogleBooksService);
    private nav = inject(IonNav);
    private readonly modalCtrl = inject(ModalController);

    readonly searchMode = signal<SearchMode>('normal');
    readonly searchTerm = signal('');

    readonly isLoading = signal(false);
    readonly hasMore = signal(true);
    readonly noResults = signal(false);

    private currentQuery = '';
    private startIndex = 0;
    private readonly pageSize = 10;

    readonly results = signal<GoogleBook[]>([]);
    readonly skeletonArray = Array(6);

    constructor() {
        addIcons({ barcodeOutline });
    }

    /* ================= SEARCH ================= */

    async searchBooks() {
        const query = this.searchTerm().trim();

        if (!query) {
            this.resetState();
            return;
        }

        if (this.searchMode() === 'isbn') {
            if (!this.isValidIsbn(query)) {
                this.resetState();
                return;
            }
            await this.performSearch(`isbn:${query}`);
            return;
        }

        if (query.length < 3) {
            this.resetState();
            return;
        }

        await this.performSearch(query);
    }

    private async performSearch(query: string) {
        this.isLoading.set(true);
        this.currentQuery = query;
        this.startIndex = 0;
        this.hasMore.set(true);
        this.results.set([]);

        try {
            const newResults = await this.google.search(query, this.startIndex, this.pageSize);

            this.results.set(newResults);
            this.startIndex += this.pageSize;

            if (newResults.length === 0) {
                this.noResults.set(true);
                this.hasMore.set(false);
            }

            if (newResults.length < this.pageSize) {
                this.hasMore.set(false);
            }
        } finally {
            this.isLoading.set(false);
        }
    }

    /* ================= INFINITE SCROLL ================= */

    async loadMore(event: any) {
        if (!this.hasMore()) {
            event.target.disabled = true;
            event.target.complete();
            return;
        }

        const newResults = await this.google.search(
            this.currentQuery,
            this.startIndex,
            this.pageSize,
        );

        this.results.update((current) => [...current, ...newResults]);
        this.startIndex += this.pageSize;

        if (newResults.length < this.pageSize) {
            this.hasMore.set(false);
            event.target.disabled = true;
        }

        event.target.complete();
    }

    /* ================= HELPERS ================= */

    private isValidIsbn(value: string): boolean {
        const clean = value.replace(/[^0-9X]/gi, '');
        return clean.length === 10 || clean.length === 13;
    }

    getCoverUrl(book: GoogleBook): string | null {
        return this.google.getBestCover(book);
    }

    onModeChange() {
        this.resetState();
        this.searchTerm.set('');
    }

    clearResults() {
        this.resetState();
    }

    private resetState() {
        this.results.set([]);
        this.startIndex = 0;
        this.hasMore.set(true);
        this.noResults.set(false);
    }

    async openBarcodeScanner() {
        // Nativer Plugin-Call, der bisher außerhalb der Angular-Zone auflöste
        // (genau das Symptom, das zuvor auf der Home-Page beobachtet wurde).
        // Signal-Writes unten benachrichtigen den Renderer unabhängig vom
        // Zone-Kontext des Promise-Callbacks - das Problem ist hier strukturell behoben.
        const result = await CapacitorBarcodeScanner.scanBarcode({
            hint: CapacitorBarcodeScannerTypeHint.EAN_13,
            scanInstructions: 'ISBN Barcode scannen',
        });

        if (!result?.ScanResult) return;

        const isbn = result.ScanResult.replace(/[^0-9X]/gi, '');

        this.searchMode.set('isbn');
        this.searchTerm.set(isbn);

        await this.searchBooks();
    }

    async close() {
        await this.modalCtrl.dismiss();
    }

    selectBook(book: GoogleBook) {
        this.nav.push(BookPreviewPage, { googleBook: book });
    }
}
