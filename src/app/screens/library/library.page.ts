import {Component, inject, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSpinner,
    IonTitle,
    IonToolbar,
    ModalController
} from '@ionic/angular/standalone';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {addIcons} from 'ionicons';
import {addCircle} from 'ionicons/icons';
import {BooksService} from '../../core/services/supabase/books.service';
import {AddBookModalPage} from "../add-book/add-book-modal.page";

@Component({
    selector: 'app-library',
    standalone: true,
    templateUrl: './library.page.html',
    styleUrls: ['./library.page.scss'],
    imports: [
        CommonModule,
        FormsModule,
        IonContent,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonIcon,
        IonLabel,
        IonItem,
        IonSpinner,
        IonSegment,
        IonSegmentButton,
        IonList
    ]
})
export class LibraryPage implements OnInit {

    private readonly router = inject(Router);
    private readonly booksService = inject(BooksService);
    private modalCtrl = inject(ModalController);

    groupedBooks: Record<string, any[]> = {};
    selectedFilter: string = 'all';
    isLoading = true;

    statusOrder = ['want_to_read', 'reading', 'finished'];

    constructor() {
        addIcons({addCircle});
    }


    async ngOnInit() {
        await this.loadLibrary();
    }

    async loadLibrary() {
        this.isLoading = true;
        try {
            this.groupedBooks = await this.booksService.getUserLibraryGrouped();
        } finally {
            this.isLoading = false;
        }
    }

    getVisibleStatuses(): string[] {
        if (this.selectedFilter === 'all') {
            return this.statusOrder;
        }
        return [this.selectedFilter];
    }

    async goToAddBook() {

        const modal = await this.modalCtrl.create({
            component: AddBookModalPage,
            presentingElement: document.querySelector('ion-router-outlet')!
        });

        await modal.present();

        const {data} = await modal.onDidDismiss();

        if (data?.refresh) {
            await this.loadLibrary();
        }
    }

    goToDetail(id: string) {
        this.router.navigate(['/library/book', id]);
    }
}