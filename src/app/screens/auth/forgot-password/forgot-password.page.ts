import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    IonButton,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar,
    LoadingController,
    NavController,
} from '@ionic/angular';

import { AuthService } from '../../../core/services/supabase/auth.service';
import { ToastService } from '../../../core/services/ui/toast.service';

@Component({
    selector: 'app-forgot-password',
    templateUrl: './forgot-password.page.html',
    styleUrls: ['./forgot-password.page.scss'],
    imports: [
        IonHeader,
        IonToolbar,
        IonTitle,
        IonContent,
        IonList,
        IonItem,
        IonLabel,
        IonInput,
        FormsModule,
        IonButton,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class ForgotPasswordPage implements OnInit {
    readonly email = signal('');
    private readonly authService = inject(AuthService);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastService = inject(ToastService);
    private readonly navCtrl = inject(NavController);

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }

    async submit() {
        const loader = await this.loadingCtrl.create({ message: 'Sende E-Mail...' });
        await loader.present();

        try {
            const { error } = await this.authService.resetPasswordForEmail(this.email());
            if (error) throw error;

            await this.toastService.show(
                'Falls ein Konto existiert, wurde eine E-Mail versendet.',
                'danger',
            );

            await this.navCtrl.navigateRoot(['/login']);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Fehler beim Senden der E-Mail';
            await this.toastService.show(message, 'danger');
        } finally {
            await loader.dismiss();
        }
    }

    goToLogin() {
        this.navCtrl.navigateBack(['/login']);
    }

    goToLibrary() {
        this.navCtrl.navigateRoot(['/library'], { replaceUrl: true });
    }
}
