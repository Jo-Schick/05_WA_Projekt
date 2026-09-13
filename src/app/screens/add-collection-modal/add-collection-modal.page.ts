import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonTitle,
    IonToolbar,
    ModalController,
    ToastController,
} from '@ionic/angular';

import { GoogleBook } from '../../core/models/google-book.model';
import { GoogleBooksService } from '../../core/services/api/google-books.service';
import { BooksService } from '../../core/services/supabase/books.service';
import { CollectionsService } from '../../core/services/supabase/collections.service';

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
    selector: 'app-add-collection-modal',
    standalone: true,
    templateUrl: './add-collection-modal.page.html',
    styleUrls: ['./add-collection-modal.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormsModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonList,
        IonItem,
        IonInput,
    ],
})
export class AddCollectionModalPage {
    readonly name = signal('');

    /* ================= PREVIEW STATE ================= */
    readonly canSave = computed(() => this.name().trim().length > 0);
    private readonly collectionsService = inject(CollectionsService);
    private readonly modalCtrl = inject(ModalController);

    /* ================= NAVIGATION ================= */

    async close() {
        await this.modalCtrl.dismiss();
    }

    async createCollection() {
        this.collectionsService.createCollection(this.name());
        this.modalCtrl.dismiss();
    }
}
