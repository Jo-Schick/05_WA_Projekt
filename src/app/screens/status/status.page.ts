import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    NavController,
} from '@ionic/angular';

import { ReadingStatus } from '../../core/models/enums';
import { STATUS_LABELS } from '../../core/models/library-entry.model';
import { BooksService } from '../../core/services/supabase/books.service';
import { BookGridComponent } from '../../shared/components/book-grid/book-grid.component';

@Component({
    selector: 'app-status',
    standalone: true,
    templateUrl: './status.page.html',
    styleUrls: ['./status.page.scss'],
    imports: [
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonSpinner,
        IonText,
        BookGridComponent,
        IonBackButton,
        IonButtons,
    ],
})
export class StatusPage implements OnInit {
    readonly isLoading = signal(true);

    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly tabPrefix = this.router.url.startsWith('/home') ? 'home' : 'library';
    private readonly navCtrl = inject(NavController);
    private readonly booksService = inject(BooksService);

    private readonly status = signal<ReadingStatus>(
        this.route.snapshot.paramMap.get('status') as ReadingStatus,
    );

    protected readonly statusLabel = computed(() => STATUS_LABELS[this.status()]);

    readonly books = computed(() => this.booksService.libraryByStatus()[this.status()] ?? []);

    async ngOnInit() {
        await this.load();
    }

    async ionViewWillEnter() {
        await this.load();
    }

    goToDetail(userBookId: string) {
        this.navCtrl.navigateForward([`/${this.tabPrefix}/book`, userBookId]);
    }

    private async load() {
        this.isLoading.set(true);
        try {
            await this.booksService.refreshLibrary();
        } finally {
            this.isLoading.set(false);
        }
    }
}
