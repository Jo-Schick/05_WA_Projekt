import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
    selector: 'app-list-header',
    standalone: true,
    templateUrl: './list-header.component.html',
    styleUrls: ['./list-header.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListHeaderComponent {
    readonly title = input.required<string>();
    readonly count = input<number | null>(null);
    readonly dotColor = input<string>('var(--ion-color-primary)');
    readonly showViewAll = input<boolean>(true);

    readonly viewAllClick = output<void>();
}
