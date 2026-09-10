import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
    IonButton,
    IonContent,
    IonDatetime,
    IonDatetimeButton,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonText,
    IonTitle,
    IonToolbar,
    LoadingController,
    ToastController,
} from '@ionic/angular';

import { AuthService, SignUpProfileData } from '../../../core/services/supabase/auth.service';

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
        IonDatetimeButton,
        IonDatetime,
        IonModal,
        IonList,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class RegisterPage implements OnInit {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);

    // Account
    readonly email = signal('jonas.schick72@icloud.com');
    readonly password = signal('12345678');
    readonly confirmPassword = signal('12345678');

    // Profil (== spätere profiles-Zeile, ohne Avatar)
    readonly username = signal('joschick');
    readonly firstName = signal('Jonas');
    readonly lastName = signal('Schick');
    readonly phoneNumber = signal('01738926694');
    readonly dateOfBirth = signal<string | null>('2001-02-07');

    readonly usernameError = signal<string | null>(null);
    readonly today = new Date().toISOString();

    readonly passwordMismatch = computed(() => this.password() !== this.confirmPassword());

    readonly formValid = computed(
        () =>
            this.username().length >= 5 &&
            this.email().length > 5 &&
            this.firstName().trim().length > 0 &&
            this.lastName().trim().length > 0 &&
            !this.passwordMismatch(),
    );

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }

    validateUsername() {
        this.usernameError.set(this.username().length < 5 ? 'Mindestens 5 Zeichen' : null);
    }

    async submit() {
        if (!this.formValid()) return;

        const loader = await this.loadingCtrl.create();
        await loader.present();

        try {
            const profileData: SignUpProfileData = {
                username: this.username(),
                firstName: this.firstName().trim(),
                lastName: this.lastName().trim(),
                phoneNumber: this.phoneNumber().trim() || null,
                dateOfBirth: this.dateOfBirth(),
            };

            const { error } = await this.authService.signUp(
                this.email(),
                this.password(),
                profileData,
            );

            if (error) {
                if (error.message.includes('profiles_username_unique')) {
                    throw new Error('Benutzername ist bereits vergeben');
                }
                throw error;
            }

            await this.router.navigate(['/library'], { replaceUrl: true });
        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: err?.message,
                duration: 3000,
                color: 'danger',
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
        this.router.navigate(['/home'], { replaceUrl: true });
    }
}
