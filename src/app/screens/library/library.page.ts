import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
    IonButton,
    IonContent,
    IonHeader,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    ModalController,
    NavController,
} from '@ionic/angular';

import { ReadingStatus } from '../../core/models/enums';
import { STATUS_COLORS, STATUS_LABELS, STATUS_ORDER } from '../../core/models/library-entry.model';
import { BooksService } from '../../core/services/supabase/books.service';
import { CollectionsService } from '../../core/services/supabase/collections.service';
import { HorizontalBookListComponent } from '../../shared/components/horizontal-book-list/horizontal-book-list.component';
import { ListHeaderComponent } from '../../shared/components/list-header/list-header.component';
import { AddCollectionModalPage } from '../add-collection-modal/add-collection-modal.page';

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
    selector: 'app-library',
    standalone: true,
    templateUrl: './library.page.html',
    styleUrls: ['./library.page.scss'],
    imports: [
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonSpinner,
        IonText,
        IonButton,
        ListHeaderComponent,
        HorizontalBookListComponent,
    ],
})
export class LibraryPage implements OnInit {
    readonly isLoading = signal(true);
    readonly totalBookCount = computed(() =>
        STATUS_ORDER.reduce((sum, status) => sum + (this.groupedBooks()[status]?.length ?? 0), 0),
    );
    readonly listCount = computed(() => STATUS_ORDER.length + this.collections().length);
    protected readonly STATUS_ORDER = STATUS_ORDER;
    protected readonly statusLabels = STATUS_LABELS;
    protected readonly statusColors = STATUS_COLORS;
    private readonly navCtrl = inject(NavController);
    private readonly booksService = inject(BooksService);
    readonly groupedBooks = computed(() => this.booksService.libraryByStatus());
    private readonly collectionsService = inject(CollectionsService);
    readonly collections = computed(() => this.collectionsService.collectionsWithBooks());
    private readonly modalCtrl = inject(ModalController);

    async ngOnInit() {
        await this.load();
    }

    async ionViewWillEnter() {
        await this.load();
    }

    goToDetail(userBookId: string) {
        this.navCtrl.navigateForward(['/library/book', userBookId]);
    }

    goToStatusList(status: ReadingStatus) {
        this.navCtrl.navigateForward(['/library/status', status]);
    }

    goToCollection(collectionId: string) {
        this.navCtrl.navigateForward(['/library/collection', collectionId]);
    }

    async createNewList() {
        const modal = await this.modalCtrl.create({
            component: AddCollectionModalPage,
            presentingElement: document.querySelector('ion-router-outlet')!,
        });

        await modal.present();
        await modal.onDidDismiss();
    }

    protected collectionColor(name: string): string {
        return COLLECTION_COLORS[hashName(name) % COLLECTION_COLORS.length];
    }

    private async load() {
        this.isLoading.set(true);
        try {
            await Promise.all([
                this.booksService.refreshLibrary(),
                this.collectionsService.refreshCollections(),
            ]);
        } finally {
            this.isLoading.set(false);
        }
    }
}
