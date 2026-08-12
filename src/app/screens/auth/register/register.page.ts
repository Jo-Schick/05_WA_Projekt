import {Component, inject, OnInit} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/supabase/auth.service';
import {
    IonButton,
    IonContent,
    IonHeader, IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList, IonText,
    IonTitle,
    IonToolbar, LoadingController, ToastController
} from "@ionic/angular/standalone";
import {FormsModule} from "@angular/forms";

@Component({
    selector: 'app-register',
    templateUrl: './register.page.html',
    styleUrls: ['./register.page.scss'],
    imports: [
        IonHeader,
        IonToolbar,
        IonTitle,
        IonContent,
        IonItem,
        IonLabel,
        IonInput,
        FormsModule,
        IonText,
        IonButton,
    ],
    standalone: true
})
export class RegisterPage implements OnInit {

    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);

    username = '';
    email = '';
    password = '';
    confirmPassword = '';

    usernameError: string | null = null;

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }


    /* ================= VALIDATION ================= */

    get passwordMismatch(): boolean {
        return this.password !== this.confirmPassword;
    }

    get formValid(): boolean {
        return (
            this.username.length >= 5 &&
            this.email.length > 5 &&
            !this.passwordMismatch
        );
    }

    validateUsername() {
        if (this.username.length < 5) {
            this.usernameError = 'Mindestens 5 Zeichen';
        } else {
            this.usernameError = null;
        }
    }

    /* ================= SUBMIT ================= */

    async submit() {
        if (!this.formValid) return;

        const loader = await this.loadingCtrl.create();
        await loader.present();

        try {
            const { error } = await this.authService.signUp(
                this.email,
                this.password,
                this.username
            );

            if (error) {
                if (error.message.includes('profiles_username_unique')) {
                    throw new Error('Benutzername ist bereits vergeben');
                }
                throw error;
            }

            const toast = await this.toastCtrl.create({
                message: 'Bitte bestätige zuerst deine E-Mail-Adresse.',
                duration: 3000,
                color: "danger"
            });
            await toast.present();

            await this.router.navigate(['/login']);

        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: err?.message,
                duration: 3000,
                color: "danger"
            });
            await toast.present();
        } finally {
            await loader.dismiss();
        }
    }

    goToLogin() {
        this.router.navigate(['/login']);
    }

    goToLibrary() {
        this.router.navigate(['/library'], {replaceUrl: true});
    }
}
