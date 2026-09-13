import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
    IonFab,
    IonFabButton,
    IonIcon,
    IonLabel,
    IonTabBar,
    IonTabButton,
    IonTabs,
    ModalController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { statsChart, home, library, personCircle } from 'ionicons/icons';

import { AddBookModalPage } from '../add-book-modal/add-book-modal.page';

@Component({
    selector: 'app-tabs',
    templateUrl: 'tabs.page.html',
    styleUrls: ['tabs.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IonTabs, IonTabButton, IonIcon, IonLabel, IonFabButton, IonFab, IonTabBar],
})
export class TabsPage {
    private readonly modalCtrl = inject(ModalController);

    constructor() {
        addIcons({ home, library, statsChart, personCircle });
    }

    async openAddBook() {
        const modal = await this.modalCtrl.create({
            component: AddBookModalPage,
            breakpoints: [0, 0.4, 0.7, 1],
            initialBreakpoint: 0.5,
        });

        await modal.present();
        await modal.onDidDismiss();
    }
}
