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
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonText,
    IonTitle,
    IonToolbar,
    LoadingController,
    ToastController,
} from '@ionic/angular';

import { AuthService } from '../../../core/services/supabase/auth.service';

type PasswordStrength = 'zu schwach' | 'mittel' | 'stark';

@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.page.html',
    styleUrls: ['./reset-password.page.scss'],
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
        IonText,
        IonButton,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class ResetPasswordPage implements OnInit {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);

    readonly password = signal('');
    readonly confirmPassword = signal('');
    readonly passwordStrength = signal<PasswordStrength>('zu schwach');

    readonly formValid = computed(
        () =>
            this.passwordStrength() !== 'zu schwach' && this.password() === this.confirmPassword(),
    );

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }

    checkPasswordStrength() {
        const pwd = this.password();

        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[^A-Za-z0-9]/.test(pwd)) score++;

        if (score <= 1) this.passwordStrength.set('zu schwach');
        else if (score === 2) this.passwordStrength.set('mittel');
        else this.passwordStrength.set('stark');
    }

    async submit() {
        const loader = await this.loadingCtrl.create();
        await loader.present();

        try {
            const { error } = await this.authService.updatePassword(this.password());
            if (error) throw error;

            const toast = await this.toastCtrl.create({
                message: 'Passwort erfolgreich geändert',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();

            await this.router.navigate(['/login'], { replaceUrl: true });
        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: err?.message ?? 'Fehler beim Aktualisieren',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();
        } finally {
            await loader.dismiss();
        }
    }

    goToLibrary() {
        this.router.navigate(['/library'], { replaceUrl: true });
    }
}
