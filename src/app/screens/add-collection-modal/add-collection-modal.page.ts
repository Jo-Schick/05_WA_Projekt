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
} from '@ionic/angular';

import { CollectionsService } from '../../core/services/supabase/collections.service';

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
    readonly canSave = computed(() => this.name().trim().length > 0);

    private readonly collectionsService = inject(CollectionsService);
    private readonly modalCtrl = inject(ModalController);

    async close() {
        await this.modalCtrl.dismiss();
    }

    async createCollection() {
        this.collectionsService.createCollection(this.name());
        this.modalCtrl.dismiss();
    }
}
