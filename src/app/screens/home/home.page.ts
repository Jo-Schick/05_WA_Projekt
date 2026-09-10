import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { Router } from '@angular/router';
import {
    IonContent,
    IonHeader,
    IonIcon,
    IonPopover,
    IonSpinner,
    IonText,
    IonToolbar,
    ModalController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, addCircle, informationCircleOutline } from 'ionicons/icons';

import { ReadingStatus } from '../../core/models/enums';
import { LibraryEntry, STATUS_COLORS, STATUS_LABELS } from '../../core/models/library-entry.model';
import { BooksService } from '../../core/services/supabase/books.service';
import { CollectionsService } from '../../core/services/supabase/collections.service';
import { ProfileService } from '../../core/services/supabase/profile.service';
import { CurrentlyReadingCardComponent } from '../../shared/components/currently-reading-card/currently-reading-card.component';
import { HorizontalBookListComponent } from '../../shared/components/horizontal-book-list/horizontal-book-list.component';
import {
    ListSummary,
    ListSummaryCardComponent,
} from '../../shared/components/list-summary-card/list-summary-card.component';
import { AddBookModalPage } from '../add-book/add-book-modal.page';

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
    selector: 'app-home',
    standalone: true,
    templateUrl: './home.page.html',
    styleUrls: ['./home.page.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        IonContent,
        IonIcon,
        IonSpinner,
        IonText,
        IonPopover,
        IonHeader,
        IonToolbar,
        ListSummaryCardComponent,
        CurrentlyReadingCardComponent,
        HorizontalBookListComponent,
    ],
})
export class HomePage implements OnInit {
    readonly isLoading = signal(true);
    readonly isSubHintOpen = signal(false);

    private readonly router = inject(Router);
    private readonly modalCtrl = inject(ModalController);
    private readonly booksService = inject(BooksService);
    private readonly profileService = inject(ProfileService);
    private readonly collectionsService = inject(CollectionsService);

    readonly profile = this.profileService.profile;
    readonly profileName = computed(() => this.profile()?.firstName);

    readonly currentlyReading = computed(
        () => this.booksService.libraryByStatus()['reading'] ?? [],
    );
    readonly sub = computed(() => this.booksService.libraryByStatus()['sub'] ?? []);

    private readonly standardLists = computed<ListSummary[]>(() => {
        const grouped = this.booksService.libraryByStatus();

        return (Object.keys(STATUS_LABELS) as ReadingStatus[]).map((status) => ({
            name: STATUS_LABELS[status],
            count: grouped[status]?.length ?? 0,
            color: STATUS_COLORS[status],
            statusKey: status,
        }));
    });

    private readonly customCollectionLists = computed<ListSummary[]>(() =>
        this.collectionsService.collectionsWithBooks().map((c) => ({
            name: c.name,
            count: c.books.length,
            color: '#645C50',
            collectionId: c.id,
        })),
    );

    readonly myLists = computed<ListSummary[]>(() => [
        ...this.standardLists(),
        ...this.customCollectionLists(),
    ]);

    constructor() {
        addIcons({ add, addCircle, informationCircleOutline });
    }

    async ngOnInit() {
        await this.load();
    }

    async ionViewWillEnter() {
        await this.load();
    }

    joinAuthors(authors: string[]): string {
        return authors.join(', ');
    }

    goToDetail(entry: LibraryEntry) {
        this.router.navigate(['/library/book', entry.id]);
    }

    openList(list: ListSummary) {
        if (list.collectionId) {
            this.router.navigate(['/library'], {
                queryParams: { collectionId: list.collectionId },
            });
        } else {
            this.router.navigate(['/library'], { queryParams: { filter: list.statusKey } });
        }
    }

    async goToAddBook() {
        const modal = await this.modalCtrl.create({
            component: AddBookModalPage,
            presentingElement: document.querySelector('ion-router-outlet')!,
        });

        await modal.present();
        await modal.onDidDismiss();
    }

    openSubHint(event: Event) {
        this.isSubHintOpen.set(true);
    }

    protected collectionColor(name: string): string {
        return COLLECTION_COLORS[hashName(name) % COLLECTION_COLORS.length];
    }

    private async load() {
        this.isLoading.set(true);
        try {
            await Promise.all([
                this.booksService.refreshLibrary(),
                this.profileService.loadCurrentProfile(),
                this.collectionsService.refreshCollections(),
            ]);
        } finally {
            this.isLoading.set(false);
        }
    }
}
