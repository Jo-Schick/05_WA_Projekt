import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonNav,
    IonTitle,
    IonToolbar,
    ModalController,
    ToastController,
} from '@ionic/angular';

import { GoogleBook } from '../../core/models/google-book.model';
import { BooksService } from '../../core/services/supabase/books.service';

@Component({
    selector: 'app-book-preview',
    standalone: true,
    templateUrl: './book-preview.page.html',
    styleUrls: ['./book-preview.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonItem,
        IonLabel,
        IonButton,
        IonButtons,
        IonBackButton,
        IonList,
    ],
})
export class BookPreviewPage implements OnInit {
    private readonly toastCtrl = inject(ToastController);
    private readonly booksService = inject(BooksService);
    private readonly modalCtrl = inject(ModalController);
    private readonly nav = inject(IonNav);

    // Von IonNav.push(BookPreviewPage, { googleBook }) direkt per Object.assign
    // gesetzt - bewusst kein Signal, siehe Erklärung oben.
    private googleBook?: GoogleBook;

    readonly title = signal('');
    readonly subtitle = signal('');
    readonly authors = signal('');
    readonly publisher = signal('');
    readonly language = signal('');
    readonly isbn = signal('');
    readonly publishedDate = signal('');
    readonly pageCount = signal<number | undefined>(undefined);

    readonly availableCovers = signal<string[]>([]);
    readonly selectedCover = signal<string | undefined>(undefined);

    ngOnInit() {
        if (!this.googleBook) return;

        const info = this.googleBook.volumeInfo;

        this.title.set(info.title ?? '');
        this.subtitle.set(info.subtitle ?? '');
        this.authors.set(info.authors?.join(', ') ?? '');
        this.publisher.set(info.publisher ?? '');
        this.language.set(this.formatLanguage(info.language));
        this.isbn.set(this.extractIsbn(info.industryIdentifiers));
        this.publishedDate.set(this.formatDateForDisplay(info.publishedDate));
        this.pageCount.set(info.pageCount ?? undefined);

        this.setupCoverPicker(info.imageLinks);
    }

    /* ================= COVER PICKER ================= */

    setupCoverPicker(imageLinks?: GoogleBook['volumeInfo']['imageLinks']) {
        if (!imageLinks) return;

        const covers = [
            imageLinks.extraLarge,
            imageLinks.large,
            imageLinks.medium,
            imageLinks.thumbnail,
        ]
            .filter(Boolean)
            .map((url) => url!.replace(/^http:\/\//i, 'https://'));

        const uniqueCovers = [...new Set(covers)];
        this.availableCovers.set(uniqueCovers);
        this.selectedCover.set(uniqueCovers[0]);
    }

    selectCover(url: string) {
        this.selectedCover.set(url);
    }

    /* ================= FORMAT HELPERS ================= */

    extractIsbn(ids?: { type: string; identifier: string }[]): string {
        if (!ids) return '';

        const isbn13 = ids.find((i) => i.type === 'ISBN_13');
        const isbn10 = ids.find((i) => i.type === 'ISBN_10');

        return isbn13?.identifier || isbn10?.identifier || '';
    }

    normalizeDate(date?: string): string {
        if (!date) return '';

        if (/^\d{4}$/.test(date)) return `${date}-01-01`;
        if (/^\d{4}-\d{2}$/.test(date)) return `${date}-01`;

        return date;
    }

    formatDateForDisplay(date?: string): string {
        if (!date) return '';

        const normalized = this.normalizeDate(date);
        const parsed = new Date(normalized);

        if (isNaN(parsed.getTime())) return date;

        return parsed.toLocaleDateString('de-DE', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    }

    formatLanguage(code?: string): string {
        if (!code) return '';

        const map: Record<string, string> = {
            de: 'Deutsch',
            en: 'Englisch',
            fr: 'Französisch',
            es: 'Spanisch',
            it: 'Italienisch',
        };

        return map[code] ?? code.toUpperCase();
    }

    /* ================= SAVE ================= */

    async saveBook() {
        if (!this.googleBook) return;

        try {
            const result = await this.booksService.addFromGoogleBook(
                this.googleBook,
                this.selectedCover(),
            );

            if (result === 'already_exists') {
                const toast = await this.toastCtrl.create({
                    message: 'Dieses Buch ist bereits in deiner Bibliothek.',
                    duration: 2500,
                    color: 'warning',
                });
                await toast.present();
                return;
            }

            const toast = await this.toastCtrl.create({
                message: 'Buch erfolgreich hinzugefügt!',
                duration: 2000,
                color: 'success',
            });
            await toast.present();

            await this.modalCtrl.dismiss({ refresh: true });
        } catch (error) {
            const toast = await this.toastCtrl.create({
                message: 'Fehler beim Speichern.',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();

            console.error(error);
        }
    }

    async goBack() {
        await this.nav.pop();
    }
}
