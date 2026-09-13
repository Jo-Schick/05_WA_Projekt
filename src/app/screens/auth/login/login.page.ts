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
    ToastController,
} from '@ionic/angular';

import { AuthService } from '../../../core/services/supabase/auth.service';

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
    readonly email = signal('jonas.schick72@icloud.com');
    readonly password = signal('12345678');
    readonly formValid = computed(() => this.email().length > 5 && this.password().length >= 6);
    private readonly authService = inject(AuthService);
    private readonly navCtrl = inject(NavController);
    private readonly loadingCtrl = inject(LoadingController);
    private readonly toastCtrl = inject(ToastController);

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
                const toast = await this.toastCtrl.create({
                    message: 'Bitte bestätige zuerst deine E-Mail-Adresse.',
                    duration: 3000,
                    color: 'danger',
                });
                await toast.present();
                await this.authService.signOut();
                return;
            }

            this.goToLibrary();
        } catch (err: any) {
            const toast = await this.toastCtrl.create({
                message: 'Login fehlgeschlagen!',
                duration: 3000,
                color: 'danger',
            });
            await toast.present();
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
