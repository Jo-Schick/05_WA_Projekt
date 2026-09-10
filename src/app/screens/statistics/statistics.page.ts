import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonText, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
    selector: 'app-reading',
    templateUrl: './statistics.page.html',
    styleUrls: ['./statistics.page.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IonContent, IonHeader, IonTitle, IonToolbar, FormsModule, IonText],
})
export class StatisticsPage implements OnInit {
    constructor() {}

    ngOnInit() {}
}
