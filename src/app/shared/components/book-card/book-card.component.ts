import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { LibraryEntry } from '../../../core/services/supabase/books.service';
import { BookCoverComponent, getCoverWidth } from '../book-cover/book-cover.component';

const MAX_TITLE_LENGTH = 30;
const COVER_SCALE = 1.5;

@Component({
    selector: 'app-book-card',
    standalone: true,
    templateUrl: './book-card.component.html',
    styleUrls: ['./book-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [BookCoverComponent],
})
export class BookCardComponent {
    readonly entry = input.required<LibraryEntry>();

    readonly cardClick = output<LibraryEntry>();

    protected readonly coverScale = COVER_SCALE;
    protected readonly containerWidth = computed(() => getCoverWidth(COVER_SCALE));

    readonly truncatedTitle = computed(() => {
        const title = this.entry().publicBook.title;
        return title.length > MAX_TITLE_LENGTH
            ? `${title.slice(0, MAX_TITLE_LENGTH).trimEnd()}…`
            : title;
    });

    onClick() {
        this.cardClick.emit(this.entry());
    }
}
