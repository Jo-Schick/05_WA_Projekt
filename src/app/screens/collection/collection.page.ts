import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
    AlertController,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    NavController,
} from '@ionic/angular';

import { CollectionsService } from '../../core/services/supabase/collections.service';
import { BookGridComponent } from '../../shared/components/book-grid/book-grid.component';

@Component({
    selector: 'app-collection',
    standalone: true,
    templateUrl: './collection.page.html',
    styleUrls: ['./collection.page.scss'],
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
        IonButton,
    ],
})
export class CollectionPage implements OnInit {
    readonly isLoading = signal(true);

    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly tabPrefix = this.router.url.startsWith('/home') ? 'home' : 'library';
    private readonly navCtrl = inject(NavController);
    private readonly collectionsService = inject(CollectionsService);
    private readonly alertCtrl = inject(AlertController);

    private readonly collectionId = signal<string>(this.route.snapshot.paramMap.get('id')!);

    readonly collection = computed(() =>
        this.collectionsService.collectionsWithBooks().find((c) => c.id === this.collectionId()),
    );

    async ngOnInit() {
        await this.load();
    }

    async ionViewWillEnter() {
        await this.load();
    }

    goToDetail(userBookId: string) {
        this.navCtrl.navigateForward([`/${this.tabPrefix}/book`, userBookId]);
    }

    async deleteCollection() {
        const collection = this.collection();
        if (!collection) return;

        const alert = await this.alertCtrl.create({
            header: 'Liste löschen',
            message: `Möchtest du die Liste „${collection.name}“ wirklich löschen?`,
            buttons: [
                { text: 'Abbrechen', role: 'cancel' },
                {
                    text: 'Löschen',
                    role: 'destructive',
                    handler: async () => {
                        await this.collectionsService.deleteCollection(this.collectionId());
                        this.navCtrl.pop();
                    },
                },
            ],
        });

        await alert.present();
    }

    private async load() {
        this.isLoading.set(true);
        try {
            await this.collectionsService.refreshCollections();
        } finally {
            this.isLoading.set(false);
        }
    }
}
