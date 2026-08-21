import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
  IonTextarea,
  IonSelect,
  IonSelectOption,
  IonProgressBar,
  IonText,
  IonIcon,
  IonInput,
} from '@ionic/angular/standalone';
import { ActivatedRoute } from '@angular/router';
import { BooksService } from '../../core/services/supabase/books.service';
import { FormsModule } from '@angular/forms';
import { addIcons } from 'ionicons';
import { star, starOutline } from 'ionicons/icons';

@Component({
  selector: 'app-book-detail',
  standalone: true,
  templateUrl: './book-detail.page.html',
  styleUrls: ['./book-detail.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonBackButton,
    IonList,
    IonItem,
    IonLabel,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonProgressBar,
    IonText,
    IonIcon,
    IonInput,
  ],
})
export class BookDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly booksService = inject(BooksService);

  bookId!: string;
  book: any;

  isEditMode = false;

  constructor() {
    addIcons({ star, starOutline });
  }

  async ngOnInit() {
    this.bookId = this.route.snapshot.paramMap.get('id')!;
    await this.load();
  }

  async load() {
    try {
      this.book = await this.booksService.getUserBookById(this.bookId);
    } catch (e) {
      console.error('Load failed:', e);
    }
  }

  /* ================= RATING ================= */

  setRating(value: number) {
    this.book.rating = value;
  }

  get stars(): number[] {
    return [1, 2, 3, 4, 5];
  }

  /* ================= PROGRESS ================= */

  getProgressPercent(): number {
    if (!this.book?.progress) return 0;
    return Math.min(this.book.progress, 100);
  }

  /* ================= EDIT ================= */

  toggleEdit() {
    if (this.isEditMode) {
      this.save();
    } else {
      this.isEditMode = true;
    }
  }

  async save() {
    await this.booksService.updateUserBook(this.bookId, {
      status: this.book.status,
      rating: this.book.rating,
      notes: this.book.notes,
      language: this.book.language,
      page_count: this.book.page_count,
    });

    this.isEditMode = false;
  }

  getLanguageLabel(code?: string): string {
    if (!code) return '—';

    const map: Record<string, string> = {
      de: 'Deutsch',
      en: 'Englisch',
      fr: 'Französisch',
      es: 'Spanisch',
      it: 'Italienisch',
    };

    return map[code] ?? code.toUpperCase();
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      want_to_read: 'Merkliste',
      reading: 'Lese ich',
      finished: 'Gelesen',
    };
    return map[status] ?? status;
  }
}
