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
        FormsModule,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class LoginPage implements OnInit {
    readonly email = signal('max.mustermann@example.com');
    readonly password = signal('Test1234');
    readonly formValid = computed(() => this.email().length > 5 && this.password().length >= 6);
    private readonly authService = inject(AuthService);
    private readonly navCtrl = inject(NavController);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastService = inject(ToastService);

    async ngOnInit() {
        if (await this.authService.isAuthenticated()) {
            this.goToLibrary();
        }
    }

    async submit() {
        if (!this.formValid()) return;

        const loader = await this.loadingCtrl.create({});
        await loader.present();

        try {
            const { data, error } = await this.authService.signIn(this.email(), this.password());
            if (error) throw error;

            const user = data.user;

            if (!user?.email_confirmed_at) {
                await this.toastService.show(
                    'Bitte bestätige zuerst deine E-Mail-Adresse.',
                    'danger',
                );
                await this.authService.signOut();
                return;
            }

            this.goToLibrary();
        } catch {
            await this.toastService.show('Login fehlgeschlagen!', 'danger');
        } finally {
            await loader.dismiss();
        }
    }

    goToRegister() {
        this.navCtrl.navigateRoot(['/register']);
    }

    goToForgotPassword() {
        this.navCtrl.navigateForward(['/forgot-password']);
    }

    goToLibrary() {
        this.navCtrl.navigateRoot(['/home'], { replaceUrl: true });
    }
}
