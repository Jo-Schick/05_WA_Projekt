import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonPopover,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { add, addCircle, informationCircleOutline } from 'ionicons/icons';
import { BooksService } from '../../core/services/supabase/books.service';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    IonText,
    IonCard,
    IonPopover,
    IonCardContent,
    IonFabButton,
    IonFab,
  ],
})
export class HomePage implements OnInit {
  private readonly router = inject(Router);
  private readonly booksService = inject(BooksService);

  currentlyReading: any[] = [];
  myLists: any[] = [];
  subCount = 0;

  isLoading = true;

  isSubHintOpen = false;

  constructor() {
    addIcons({ add, addCircle, informationCircleOutline });
  }

  async ngOnInit() {
    await this.loadHome();
  }

  async loadHome() {
    this.isLoading = true;
    try {
      // TODO: Methodennamen an deinen tatsächlichen BooksService anpassen.
      // Angenommen: getUserLibraryGrouped() existiert bereits (aus der Library-Seite)
      // und liefert Record<string, any[]> mit Keys wie 'reading', 'want_to_read', 'finished'.
      const grouped = await this.booksService.getUserLibraryGrouped();

      this.currentlyReading = grouped['reading'] ?? [];
      this.subCount = grouped['want_to_read']?.length ?? 0;

      // TODO: "Meine Listen" braucht vermutlich eine eigene Datenquelle,
      // falls Listen mehr sind als nur die Status-Gruppen (z.B. eigene
      // benutzerdefinierte Listen). Platzhalter, bis geklärt:
      this.myLists = [
        {
          name: 'Lese ich gerade',
          count: this.currentlyReading.length,
          color: 'var(--ion-color-primary)',
        },
        { name: 'SUB — im Besitz', count: this.subCount, color: 'var(--ion-color-secondary)' },
      ];
    } finally {
      this.isLoading = false;
    }
  }

  getProgressPercent(entry: any): number {
    if (!entry.works?.page_count) {
      return 0;
    }
    return Math.round((entry.current_page / entry.works.page_count) * 100);
  }

  async addPages(entry: any, pages: number) {
    // TODO: Passenden Service-Call ergänzen, z.B.
    // await this.booksService.updateProgress(entry.id, entry.current_page + pages);
    entry.current_page = Math.min(
      entry.current_page + pages,
      entry.works?.page_count ?? entry.current_page + pages,
    );
    // Danach ggf. neu laden oder nur lokal aktualisieren
  }

  openPageEntry(entry: any) {
    // TODO: Modal oder Alert zum manuellen Eintragen der Seitenzahl
    // z.B. via ModalController, analog zu goToAddBook() in der Library-Seite
  }

  openList(list: any) {
    // TODO: Navigation zur entsprechenden gefilterten Liste
    // z.B. this.router.navigate(['/library'], { queryParams: { filter: list.key } });
  }

  goToAddBook() {
    // Aus der Library-Seite übernommen, falls der "+"-Button auch hier existiert (Screenshot zeigt ihn ja)
    // TODO: ModalController wieder reinholen, falls diese Methode hier gebraucht wird
  }

  openSubHint(event: Event) {
    this.isSubHintOpen = true;
  }
}
