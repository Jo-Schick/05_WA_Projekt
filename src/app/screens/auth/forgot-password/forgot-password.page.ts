import {Component, inject, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {AuthService} from '../../../core/services/supabase/auth.service';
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
    ToastController
} from "@ionic/angular/standalone";
import {FormsModule} from "@angular/forms";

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
        IonButton
    ],
    standalone: true
})
export class ForgotPasswordPage implements OnInit {

    private readonly authService = inject(AuthService);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);
    private readonly router = inject(Router);

    email = '';

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }

    async submit() {
        const loader = await this.loadingCtrl.create({
            message: 'Sende E-Mail...'
        });
        await loader.present();

        try {
            const {error} =
                await this.authService.resetPasswordForEmail(this.email);

            if (error) throw error;

            const toast = await this.toastCtrl.create({
                message: 'Falls ein Konto existiert, wurde eine E-Mail versendet.',
                duration: 3000,
                color: "danger"
            });
            await toast.present();

            this.router.navigate(['/login']);

        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: err?.message ?? 'Fehler beim Senden der E-Mail',
                duration: 3000,
                color: "danger"
            });
            await toast.present();
        } finally {
            loader.dismiss();
        }
    }

    goToLogin() {
        this.router.navigate(['/login']);
    }

    goToLibrary() {
        this.router.navigate(['/library'], {replaceUrl: true});
    }
}