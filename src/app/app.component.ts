import { Component, inject, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { AuthService } from './core/services/supabase/auth.service';
import { BooksService } from './core/services/supabase/books.service';

@Component({
    selector: 'app-root',
    templateUrl: 'app.component.html',
    imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnInit {
    readonly authService = inject(AuthService);
    readonly booksService = inject(BooksService);

    async ngOnInit() {
        const isAuthenticated = await this.authService.isAuthenticated();
        if (isAuthenticated) {
            await this.booksService.initializeSync();
        }
    }
}
