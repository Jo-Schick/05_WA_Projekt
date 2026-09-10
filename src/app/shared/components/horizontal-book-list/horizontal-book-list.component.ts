import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { LibraryEntry } from '../../../core/models/library-entry.model';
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
