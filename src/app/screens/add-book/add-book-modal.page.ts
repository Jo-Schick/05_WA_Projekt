import { AfterViewInit, ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import { IonNav } from '@ionic/angular';

import { AddBookPage } from './add-book.page';

@Component({
    standalone: true,
    template: `<ion-nav #nav></ion-nav>`,
    imports: [IonNav],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddBookModalPage implements AfterViewInit {
    @ViewChild('nav', { static: true }) nav!: IonNav;

    async ngAfterViewInit() {
        await this.nav.setRoot(AddBookPage);
    }
}
