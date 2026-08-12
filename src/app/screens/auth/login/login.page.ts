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
    selector: 'app-login',
    templateUrl: './login.page.html',
    styleUrls: ['./login.page.scss'],
    imports: [
        IonButton,
        IonItem,
        IonLabel,
        IonInput,
        IonHeader,
        IonToolbar,
        IonTitle,
        IonContent,
        IonList,
        FormsModule
    ],
    standalone: true
})
export class LoginPage implements OnInit {

    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);

    email = '';
    password = '';


    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }


    get formValid(): boolean {
        return this.email.length > 5 && this.password.length >= 6;
    }

    async submit() {
        if (!this.formValid) return;

        const loader = await this.loadingCtrl.create({});
        await loader.present();

        try {
            const {data, error} = await this.authService.signIn(
                this.email,
                this.password
            );

            if (error) throw error;

            // Email Confirmation prüfen
            const user = data.user;

            if (!user?.email_confirmed_at) {
                const toast = await this.toastCtrl.create({
                    message: 'Bitte bestätige zuerst deine E-Mail-Adresse.',
                    duration: 3000,
                    color: "danger"
                });
                await toast.present();
                await this.authService.signOut();
                return;
            }

            // Erfolgreich eingeloggt
            this.goToLibrary();

        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: 'Login fehlgeschlagen!',
                duration: 3000,
                color: "danger"
            });
            await toast.present();
        } finally {
            loader.dismiss();
        }
    }

    goToRegister() {
        this.router.navigate(['/register']);
    }

    goToForgotPassword() {
        this.router.navigate(['/forgot-password']);
    }

    goToLibrary() {
        this.router.navigate(['/library'], {replaceUrl: true});
    }
}