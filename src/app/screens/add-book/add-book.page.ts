import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonNav,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular/standalone';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { barcodeOutline } from 'ionicons/icons';
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerTypeHint,
} from '@capacitor/barcode-scanner';
import { GoogleBooksService } from '../../core/services/api/google-books.service';
import { GoogleBook } from '../../core/models/google-book.model';
import { BookPreviewPage } from '../book-preview/book-preview.page';

@Component({
  selector: 'app-add-book',
  standalone: true,
  templateUrl: './add-book.page.html',
  styleUrls: ['./add-book.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonSearchbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    IonSkeletonText,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
  ],
})
export class AddBookPage {
  private readonly google = inject(GoogleBooksService);
  private nav = inject(IonNav);
  private readonly modalCtrl = inject(ModalController);

  searchMode: 'normal' | 'isbn' = 'normal';
  searchTerm = '';

  isLoading = false;
  hasMore = true;
  noResults = false;

  private currentQuery = '';
  private startIndex = 0;
  private readonly pageSize = 10; // Google Default

  results: GoogleBook[] = [];
  skeletonArray = Array(6);

  constructor() {
    addIcons({ barcodeOutline });
  }

  /* ================= SEARCH ================= */

  async searchBooks() {
    const query = this.searchTerm.trim();

    if (!query) {
      this.resetState();
      return;
    }

    if (this.searchMode === 'isbn') {
      if (!this.isValidIsbn(query)) {
        this.resetState();
        return;
      }
      await this.performSearch(`isbn:${query}`);
      return;
    }

    if (query.length < 3) {
      this.resetState();
      return;
    }

    await this.performSearch(query);
  }

  private async performSearch(query: string) {
    this.isLoading = true;
    this.currentQuery = query;
    this.startIndex = 0;
    this.hasMore = true;
    this.results = [];

    try {
      const newResults = await this.google.search(query, this.startIndex, this.pageSize);

      this.results = newResults;
      this.startIndex += this.pageSize;

      if (newResults.length === 0) {
        this.noResults = true;
        this.hasMore = false;
      }

      if (newResults.length < this.pageSize) {
        this.hasMore = false;
      }
    } finally {
      this.isLoading = false;
    }
  }

  /* ================= INFINITE SCROLL ================= */

  async loadMore(event: any) {
    if (!this.hasMore) {
      event.target.disabled = true;
      event.target.complete();
      return;
    }

    const newResults = await this.google.search(this.currentQuery, this.startIndex, this.pageSize);

    this.results = [...this.results, ...newResults];
    this.startIndex += this.pageSize;

    if (newResults.length < this.pageSize) {
      this.hasMore = false;
      event.target.disabled = true;
    }

    event.target.complete();
  }

  /* ================= HELPERS ================= */

  private isValidIsbn(value: string): boolean {
    const clean = value.replace(/[^0-9X]/gi, '');
    return clean.length === 10 || clean.length === 13;
  }

  getCoverUrl(book: GoogleBook): string | null {
    return this.google.getBestCover(book);
  }

  onModeChange() {
    this.resetState();
    this.searchTerm = '';
  }

  clearResults() {
    this.resetState();
  }

  private resetState() {
    this.results = [];
    this.startIndex = 0;
    this.hasMore = true;
    this.noResults = false;
  }

  async openBarcodeScanner() {
    const result = await CapacitorBarcodeScanner.scanBarcode({
      hint: CapacitorBarcodeScannerTypeHint.EAN_13,
      scanInstructions: 'ISBN Barcode scannen',
    });

    if (!result?.ScanResult) return;

    const isbn = result.ScanResult.replace(/[^0-9X]/gi, '');

    this.searchMode = 'isbn';
    this.searchTerm = isbn;

    await this.searchBooks();
  }

  async close() {
    await this.modalCtrl.dismiss();
  }

  selectBook(book: GoogleBook) {
    this.nav.push(BookPreviewPage, { googleBook: book });
  }
}
