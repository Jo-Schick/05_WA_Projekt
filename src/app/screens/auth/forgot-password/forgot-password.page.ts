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
    ToastController,
} from '@ionic/angular';

import { AuthService } from '../../../core/services/supabase/auth.service';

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
    private readonly toastCtrl = inject(ToastController);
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

            const toast = await this.toastCtrl.create({
                message: 'Falls ein Konto existiert, wurde eine E-Mail versendet.',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();

            await this.navCtrl.navigateRoot(['/login']);
        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: err?.message ?? 'Fehler beim Senden der E-Mail',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();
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
