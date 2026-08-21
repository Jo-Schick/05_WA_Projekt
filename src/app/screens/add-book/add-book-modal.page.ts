import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { IonNav } from '@ionic/angular/standalone';
import { AddBookPage } from './add-book.page';

@Component({
  standalone: true,
  template: `<ion-nav #nav></ion-nav>`,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IonNav],
})
export class AddBookModalPage {
  @ViewChild('nav', { static: true }) nav!: IonNav;

  async ngAfterViewInit() {
    await this.nav.setRoot(AddBookPage);
  }
}
