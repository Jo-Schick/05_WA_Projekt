import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar, ModalController, NavController, ToastController
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { GoogleBook } from '../../core/models/google-book.model';
import { BooksService } from '../../core/services/supabase/books.service';

@Component({
    selector: 'app-book-detail',
    standalone: true,
    templateUrl: './book-preview.page.html',
    styleUrls: ['./book-preview.page.scss'],
    imports: [
        CommonModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonItem,
        IonLabel,
        IonButton,
        IonButtons,
        IonBackButton,
        IonList
    ]
})
export class BookPreviewPage implements OnInit {

    private readonly toastCtrl = inject(ToastController);
    private readonly booksService = inject(BooksService);
    private readonly modalCtrl = inject(ModalController);

    title = '';
    subtitle = '';
    authors = '';
    publisher = '';
    language = '';
    isbn = '';
    publishedDate = '';
    pageCount?: number;

    availableCovers: string[] = [];
    selectedCover?: string;

    private googleBook?: GoogleBook;

    ngOnInit() {

        if (!this.googleBook) return;

        const info = this.googleBook.volumeInfo;

        this.title = info.title ?? '';
        this.subtitle = info.subtitle ?? '';
        this.authors = info.authors?.join(', ') ?? '';
        this.publisher = info.publisher ?? '';
        this.language = this.formatLanguage(info.language);
        this.isbn = this.extractIsbn(info.industryIdentifiers);
        this.publishedDate = this.formatDateForDisplay(info.publishedDate);
        this.pageCount = info.pageCount ?? undefined;

        this.setupCoverPicker(info.imageLinks);
    }

    /* ================= COVER PICKER ================= */

    setupCoverPicker(imageLinks?: GoogleBook['volumeInfo']['imageLinks']) {

        if (!imageLinks) return;

        const covers = [
            imageLinks.extraLarge,
            imageLinks.large,
            imageLinks.medium,
            imageLinks.thumbnail
        ]
            .filter(Boolean)
            .map(url => url!.replace(/^http:\/\//i, 'https://'));

        this.availableCovers = [...new Set(covers)];
        this.selectedCover = this.availableCovers[0];
    }

    selectCover(url: string) {
        this.selectedCover = url;
    }

    /* ================= FORMAT HELPERS ================= */

    extractIsbn(ids?: { type: string; identifier: string }[]): string {
        if (!ids) return '';

        const isbn13 = ids.find(i => i.type === 'ISBN_13');
        const isbn10 = ids.find(i => i.type === 'ISBN_10');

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
            day: 'numeric'
        });
    }

    formatLanguage(code?: string): string {
        if (!code) return '';

        const map: Record<string, string> = {
            de: 'Deutsch',
            en: 'Englisch',
            fr: 'Französisch',
            es: 'Spanisch',
            it: 'Italienisch'
        };

        return map[code] ?? code.toUpperCase();
    }

    /* ================= SAVE ================= */

    async saveBook() {

        if (!this.googleBook) return;

        try {

            const result = await this.booksService.addFromGoogleBook(
                this.googleBook,
                this.selectedCover
            );

            if (result === 'already_exists') {

                const toast = await this.toastCtrl.create({
                    message: 'Dieses Buch ist bereits in deiner Bibliothek.',
                    duration: 2500,
                    color: 'warning'
                });

                await toast.present();
                return;
            }

            const toast = await this.toastCtrl.create({
                message: 'Buch erfolgreich hinzugefügt!',
                duration: 2000,
                color: 'success'
            });

            await toast.present();

            await this.modalCtrl.dismiss({
                refresh: true
            });

        } catch (error) {

            const toast = await this.toastCtrl.create({
                message: 'Fehler beim Speichern.',
                duration: 3000,
                color: 'danger'
            });

            await toast.present();

            console.error(error);
        }
    }
}