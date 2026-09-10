import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface ListSummary {
    name: string;
    count: number;
    color: string;
    statusKey?: string;
    collectionId?: string;
}

@Component({
    selector: 'app-list-summary-card',
    standalone: true,
    templateUrl: './list-summary-card.component.html',
    styleUrls: ['./list-summary-card.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [],
})
export class ListSummaryCardComponent {
    readonly list = input.required<ListSummary>();
    readonly cardClick = output<ListSummary>();

    onClick() {
        this.cardClick.emit(this.list());
    }
}
