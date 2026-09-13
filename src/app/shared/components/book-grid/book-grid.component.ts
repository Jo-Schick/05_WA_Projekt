import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { LibraryEntry } from '../../../core/models/library-entry.model';
import { BookCardComponent } from '../book-card/book-card.component';

@Component({
    selector: 'app-book-grid',
    standalone: true,
    templateUrl: './book-grid.component.html',
    styleUrls: ['./book-grid.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [BookCardComponent],
})
export class BookGridComponent {
    readonly entries = input.required<LibraryEntry[]>();

    readonly bookClick = output<LibraryEntry>();
}
