import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    OnInit,
    signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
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
    NavController,
} from '@ionic/angular';

import { AuthService, SignUpProfileData } from '../../../core/services/supabase/auth.service';
import { ToastService } from '../../../core/services/ui/toast.service';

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
    readonly email = signal('max.mustermann@example.com');
    readonly password = signal('Test1234');
    readonly confirmPassword = signal('Test1234');
    readonly username = signal('maxmustermann');
    readonly firstName = signal('Max');
    readonly lastName = signal('Mustermann');
    readonly phoneNumber = signal('01512345678');
    readonly dateOfBirth = signal<string | null>('2000-01-01');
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
    private readonly authService = inject(AuthService);
    private readonly navCtrl = inject(NavController);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastService = inject(ToastService);

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToHome();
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

            await this.navCtrl.navigateRoot(['/library'], { replaceUrl: true });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Registrierung fehlgeschlagen';
            await this.toastService.show(message, 'danger');
        } finally {
            await loader.dismiss();
        }
    }

    goToLogin() {
        this.navCtrl.navigateRoot(['/login']);
    }

    goToHome() {
        this.navCtrl.navigateRoot(['/home'], { replaceUrl: true });
    }
}
