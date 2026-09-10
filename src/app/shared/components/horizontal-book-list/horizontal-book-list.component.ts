import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { LibraryEntry } from '../../../core/services/supabase/books.service';
import { BookCardComponent } from '../book-card/book-card.component';

@Component({
    selector: 'app-horizontal-book-list',
    standalone: true,
    templateUrl: './horizontal-book-list.component.html',
    styleUrls: ['./horizontal-book-list.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [BookCardComponent],
})
export class HorizontalBookListComponent {
    readonly entries = input.required<LibraryEntry[]>();

    readonly bookClick = output<LibraryEntry>();
}
