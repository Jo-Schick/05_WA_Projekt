import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    CapacitorBarcodeScanner,
    CapacitorBarcodeScannerTypeHint,
} from '@capacitor/barcode-scanner';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonSkeletonText,
    IonTitle,
    IonToolbar,
    ModalController,
} from '@ionic/angular';
import { InfiniteScrollCustomEvent } from '@ionic/angular/lazy';
import { addIcons } from 'ionicons';
import { cameraOutline } from 'ionicons/icons';

import { GoogleBook } from '../../core/models/google-book.model';
import { GoogleBooksService } from '../../core/services/api/google-books.service';
import { BooksService } from '../../core/services/supabase/books.service';
import { ToastService } from '../../core/services/ui/toast.service';
import { webPathToFile } from '../../core/utils/web-path-to-file.util';
import { BookCoverComponent } from '../../shared/components/book-cover/book-cover.component';

type Step = 'entry' | 'search' | 'preview';
type SearchMode = 'normal' | 'isbn';
type PreviewSource = 'entry' | 'search';

const LANGUAGE_OPTIONS: { code: string; label: string }[] = [
    { code: 'de', label: 'Deutsch' },
    { code: 'en', label: 'Englisch' },
    { code: 'fr', label: 'Französisch' },
    { code: 'es', label: 'Spanisch' },
    { code: 'it', label: 'Italienisch' },
];

@Component({
    selector: 'app-add-book-modal',
    standalone: true,
    templateUrl: './add-book-modal.page.html',
    styleUrls: ['./add-book-modal.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormsModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonBackButton,
        IonIcon,
        IonSearchbar,
        IonList,
        IonItem,
        IonLabel,
        IonSegment,
        IonSegmentButton,
        IonSkeletonText,
        IonInfiniteScroll,
        IonInfiniteScrollContent,
        IonInput,
        IonSelect,
        IonSelectOption,
        BookCoverComponent,
    ],
})
export class AddBookModalPage {
    private readonly google = inject(GoogleBooksService);
    private readonly booksService = inject(BooksService);
    private readonly modalCtrl = inject(ModalController);
    private readonly toastService = inject(ToastService);
    private readonly destroyRef = inject(DestroyRef);

    readonly step = signal<Step>('entry');
    private readonly previewSource = signal<PreviewSource>('entry');

    readonly searchMode = signal<SearchMode>('normal');
    readonly searchTerm = signal('');
    readonly isLoading = signal(false);
    readonly hasMore = signal(true);
    readonly noResults = signal(false);
    readonly results = signal<GoogleBook[]>([]);
    readonly skeletonArray = Array(6);

    private currentQuery = '';
    private startIndex = 0;
    private readonly pageSize = 10;

    private selectedGoogleBook?: GoogleBook;

    readonly title = signal('');
    readonly authors = signal('');
    readonly language = signal<string | null>(null);
    readonly isbn = signal('');
    readonly publishedDate = signal('');
    readonly pageCount = signal<number | null>(null);

    readonly languageOptions = LANGUAGE_OPTIONS;
    readonly canSave = computed(() => this.title().trim().length > 0);

    private googleCoverUrl: string | null = null;

    readonly ownPhotoFile = signal<File | null>(null);
    readonly ownPhotoPreviewUrl = signal<string | undefined>(undefined);

    readonly previewUrl = computed(() => this.ownPhotoPreviewUrl() ?? this.googleCoverUrl);

    constructor() {
        addIcons({ cameraOutline });
        this.destroyRef.onDestroy(() => this.releaseOwnPhotoPreview());
    }

    async close() {
        await this.modalCtrl.dismiss();
    }

    goBack() {
        if (this.step() === 'preview') {
            this.step.set(this.previewSource());
            return;
        }
        if (this.step() === 'search') {
            this.step.set('entry');
            return;
        }
    }

    async scan() {
        const result = await CapacitorBarcodeScanner.scanBarcode({
            hint: CapacitorBarcodeScannerTypeHint.EAN_13,
            scanInstructions: 'ISBN Barcode scannen',
        });

        if (!result?.ScanResult) return;

        const isbn = result.ScanResult.replace(/[^0-9X]/gi, '');
        this.searchMode.set('isbn');
        this.searchTerm.set(isbn);
        this.step.set('search');
        await this.searchBooks();
    }

    enterSearch() {
        this.searchMode.set('isbn');
        this.searchTerm.set('');
        this.resetResults();
        this.step.set('search');
        this.modalCtrl.getTop().then((modal) => {
            modal?.setCurrentBreakpoint(1);
        });
    }

    enterManually() {
        this.resetPreviewFields();
        this.selectedGoogleBook = undefined;
        this.googleCoverUrl = null;
        this.previewSource.set('entry');
        this.step.set('preview');
        this.modalCtrl.getTop().then((modal) => {
            modal?.setCurrentBreakpoint(1);
        });
    }

    selectBook(book: GoogleBook) {
        this.fillPreviewFrom(book);
        this.previewSource.set('search');
        this.step.set('preview');
    }

    async searchBooks() {
        const query = this.searchTerm().trim();

        if (!query) {
            this.resetResults();
            return;
        }

        if (this.searchMode() === 'isbn') {
            if (!this.isValidIsbn(query)) {
                this.resetResults();
                return;
            }
            await this.performSearch(`isbn:${query}`);
            return;
        }

        if (query.length < 3) {
            this.resetResults();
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

    async loadMore(event: InfiniteScrollCustomEvent) {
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

    onModeChange() {
        this.resetResults();
        this.searchTerm.set('');
    }

    clearResults() {
        this.resetResults();
    }

    private resetResults() {
        this.results.set([]);
        this.startIndex = 0;
        this.hasMore.set(true);
        this.noResults.set(false);
    }

    private isValidIsbn(value: string): boolean {
        const clean = value.replace(/[^0-9X]/gi, '');
        return clean.length === 10 || clean.length === 13;
    }

    getCoverUrl(book: GoogleBook): string | null {
        return this.google.getBestCover(book);
    }

    private resetPreviewFields() {
        this.title.set('');
        this.authors.set('');
        this.language.set(null);
        this.isbn.set('');
        this.publishedDate.set('');
        this.pageCount.set(null);
        this.releaseOwnPhotoPreview();
        this.ownPhotoFile.set(null);
        this.ownPhotoPreviewUrl.set(undefined);
    }

    private fillPreviewFrom(book: GoogleBook) {
        this.selectedGoogleBook = book;
        const info = book.volumeInfo;

        this.title.set(info.title ?? '');
        this.authors.set(info.authors?.join(', ') ?? '');
        this.language.set(info.language ?? null);
        this.isbn.set(this.extractIsbn(info.industryIdentifiers));
        this.publishedDate.set(info.publishedDate ?? '');
        this.pageCount.set(info.pageCount ?? null);

        this.releaseOwnPhotoPreview();
        this.ownPhotoFile.set(null);
        this.ownPhotoPreviewUrl.set(undefined);
        this.googleCoverUrl = this.google.getBestCover(book);
    }

    async pickOwnPhoto() {
        const photo = await Camera.getPhoto({
            resultType: CameraResultType.Uri,
            source: CameraSource.Prompt,
            quality: 80,
            promptLabelHeader: 'Cover auswählen',
            promptLabelPhoto: 'Aus Fotos wählen',
            promptLabelPicture: 'Foto aufnehmen',
        });

        if (!photo.webPath) return;

        const extension = photo.format ?? 'jpeg';
        const file = await webPathToFile(photo.webPath, `cover.${extension}`, `image/${extension}`);

        this.releaseOwnPhotoPreview();
        this.ownPhotoFile.set(file);
        this.ownPhotoPreviewUrl.set(URL.createObjectURL(file));
    }

    private releaseOwnPhotoPreview() {
        const current = this.ownPhotoPreviewUrl();
        if (current) URL.revokeObjectURL(current);
    }

    private extractIsbn(ids?: { type: string; identifier: string }[]): string {
        if (!ids) return '';
        const isbn13 = ids.find((i) => i.type === 'ISBN_13');
        const isbn10 = ids.find((i) => i.type === 'ISBN_10');
        return isbn13?.identifier || isbn10?.identifier || '';
    }

    private buildGoogleBookFromFields(): GoogleBook {
        const cleanIsbn = this.isbn().replace(/[^0-9X]/gi, '');
        const isbnType =
            cleanIsbn.length === 13 ? 'ISBN_13' : cleanIsbn.length === 10 ? 'ISBN_10' : null;

        return {
            id: this.selectedGoogleBook?.id ?? '',
            volumeInfo: {
                title: this.title().trim(),
                authors: this.authors()
                    .split(',')
                    .map((a) => a.trim())
                    .filter(Boolean),
                publishedDate: this.publishedDate().trim() || undefined,
                language: this.language() ?? undefined,
                pageCount: this.pageCount() ?? undefined,
                industryIdentifiers: isbnType
                    ? [{ type: isbnType, identifier: cleanIsbn }]
                    : undefined,
                imageLinks: this.selectedGoogleBook?.volumeInfo.imageLinks,
            },
        };
    }

    async saveBook() {
        if (!this.canSave()) return;

        const book = this.buildGoogleBookFromFields();
        const ownPhoto = this.ownPhotoFile();

        try {
            const result = await this.booksService.addFromGoogleBook(
                book,
                this.googleCoverUrl ?? undefined,
            );

            if (result.status === 'already_exists') {
                await this.toastService.show(
                    'Dieses Buch ist bereits in deiner Bibliothek.',
                    'warning',
                    { duration: 2500 },
                );
                return;
            }

            if (ownPhoto) {
                await this.booksService.uploadPrivateCover(result.userBookId, ownPhoto);
            }

            await this.toastService.show('Buch erfolgreich hinzugefügt!', 'success', {
                duration: 2000,
            });

            await this.modalCtrl.dismiss({ refresh: true });
        } catch (error) {
            await this.toastService.show('Fehler beim Speichern.', 'danger');
            console.error(error);
        }
    }
}
