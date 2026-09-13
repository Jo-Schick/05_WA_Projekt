import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import {
    IonContent,
    IonHeader,
    IonIcon,
    IonPopover,
    IonSpinner,
    IonText,
    IonToolbar,
    NavController,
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

function greetingForHour(hour: number): string {
    if (hour < 12) return 'Guten Morgen';
    if (hour < 18) return 'Guten Tag';
    return 'Guten Abend';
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
    readonly todayLabel = new Intl.DateTimeFormat('de-DE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    }).format(new Date());
    readonly greeting = greetingForHour(new Date().getHours());
    private readonly navCtrl = inject(NavController);
    private readonly booksService = inject(BooksService);
    readonly currentlyReading = computed(
        () => this.booksService.libraryByStatus()['reading'] ?? [],
    );
    readonly sub = computed(() => this.booksService.libraryByStatus()['sub'] ?? []);
    private readonly profileService = inject(ProfileService);
    readonly profile = this.profileService.profile;
    readonly profileName = computed(() => this.profile()?.firstName);
    private readonly collectionsService = inject(CollectionsService);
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
        this.navCtrl.navigateForward(['/home/book', entry.id]);
    }

    openList(list: ListSummary) {
        if (list.collectionId) {
            this.navCtrl.navigateForward(['/home/collection', list.collectionId]);
        } else {
            this.navCtrl.navigateForward(['/home/status', list.statusKey]);
        }
    }

    openSubHint() {
        this.isSubHintOpen.set(true);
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
