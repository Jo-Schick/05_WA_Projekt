import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ActionSheet, ActionSheetButtonStyle } from '@capacitor/action-sheet';
import { Camera, MediaTypeSelection } from '@capacitor/camera';
import {
    AlertController,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    NavController,
    ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, star, starOutline } from 'ionicons/icons';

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
        IonText,
    ],
})
export class BookDetailPage implements OnInit {
    readonly isLoading = signal(true);
    readonly isChangingCover = signal(false);
    readonly book = signal<LibraryEntryDetail | null>(null);
    protected readonly statusOrder = STATUS_ORDER;
    protected readonly statusLabels = STATUS_LABELS;
    protected readonly stars = STARS;
    private readonly route = inject(ActivatedRoute);
    private readonly navCtrl = inject(NavController);
    private readonly alertCtrl = inject(AlertController);
    private readonly toastCtrl = inject(ToastController);
    private readonly booksService = inject(BooksService);
    private readonly collectionsService = inject(CollectionsService);
    readonly collections = computed(() => this.collectionsService.collectionsWithBooks());
    private readonly userBookId = this.route.snapshot.paramMap.get('id')!;

    constructor() {
        addIcons({ star, starOutline, cameraOutline });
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

    /* ================= COVER ================= */

    async changeCover() {
        const hasPrivateCover = !!this.book()?.coverPath;

        const options = [{ title: 'Foto aufnehmen' }, { title: 'Bild auswählen' }];
        if (hasPrivateCover) {
            options.push({
                title: 'Cover löschen',
                style: ActionSheetButtonStyle.Destructive,
            } as any);
        }

        const result = await ActionSheet.showActions({
            title: 'Cover bearbeiten',
            cancelable: true,
            options,
        });

        if (result.canceled) return;

        switch (result.index) {
            case 0:
                return this.pickAndUpload(() => this.takePhoto());
            case 1:
                return this.pickAndUpload(() => this.chooseFromGallery());
            case 2:
                if (hasPrivateCover) return this.removeCover();
                return;
            default:
                return;
        }
    }

    private async takePhoto(): Promise<string | undefined> {
        const photo = await Camera.takePhoto({
            quality: 90,
            editable: 'no',
            webUseInput: false,
        });
        return photo.webPath;
    }

    private async chooseFromGallery(): Promise<string | undefined> {
        const photo = await Camera.chooseFromGallery({
            mediaType: MediaTypeSelection.Photo,
            quality: 90,
            editable: 'no',
            webUseInput: false,
        });
        return photo.results[0]?.webPath;
    }

    private async pickAndUpload(pickImage: () => Promise<string | undefined>) {
        const webPath = await pickImage();
        if (!webPath) return;

        this.isChangingCover.set(true);

        try {
            const file = await this.toFile(webPath, 'cover.jpg');
            await this.booksService.uploadPrivateCover(this.userBookId, file);
            await this.load();
            await this.showToast('Cover aktualisiert', 'success');
        } catch (e) {
            await this.showToast('Cover konnte nicht hochgeladen werden.', 'danger');
            console.error(e);
        } finally {
            this.isChangingCover.set(false);
        }
    }

    private async removeCover() {
        this.isChangingCover.set(true);

        try {
            await this.booksService.removePrivateCover(this.userBookId);
            await this.load();
            await this.showToast('Cover gelöscht', 'success');
        } catch (e) {
            await this.showToast('Cover konnte nicht gelöscht werden.', 'danger');
            console.error(e);
        } finally {
            this.isChangingCover.set(false);
        }
    }

    private async toFile(webPath: string, filename: string): Promise<File> {
        const response = await fetch(webPath);
        const blob = await response.blob();
        return new File([blob], filename, { type: blob.type || 'image/jpeg' });
    }

    private async showToast(message: string, color: 'success' | 'danger') {
        const toast = await this.toastCtrl.create({ message, duration: 2000, color });
        await toast.present();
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

    /* ================= LÖSCHEN (BUCH) ================= */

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
